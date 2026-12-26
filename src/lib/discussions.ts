import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { EXAMPLE_ACTIVITIES, EXPLORATION_PATHS } from '../data/catalog';
import type {
  DiscussionEligibilitySummary,
  DiscussionPreferences,
  DiscussionPreferencesFields,
  SkillCheckIn,
  StudentProfile,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

/* Synchronized verbatim with firebase-blueprint.json and firestore.rules */
export const DISCUSSION_LIMITS = {
  requiredWeeks: 8,
  requiredDays: 56,
  requiredCheckIns: 6,
  aliasMax: 30,
  maxSelectedSkills: 12,
  skillKeyMin: 3,
  skillKeyMax: 120,
} as const;

const DISCUSSION_SKILL_KEY_PATTERN = /^(path|activity):[a-zA-Z0-9_-]+$/;
const ALIAS_PATTERN = /^[a-zA-Z0-9 _.-]*$/;
const DOC_ID = 'preferences';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface DiscussableSkillOption {
  skillKey: string;
  label: string;
  group: 'Exploration path' | 'Starter activity';
}

/**
 * Only shared catalog exploration paths and starter activities can be selected
 * as discussion topics here, so a student's private custom topics are never
 * exposed or published into shared discussion settings.
 */
export function getDiscussableSkillOptions(): DiscussableSkillOption[] {
  const paths: DiscussableSkillOption[] = EXPLORATION_PATHS.map((p) => ({
    skillKey: `path:${p.id}`,
    label: p.title,
    group: 'Exploration path',
  }));
  const activities: DiscussableSkillOption[] = EXAMPLE_ACTIVITIES.map((a) => ({
    skillKey: `activity:${a.id}`,
    label: a.namedSkill,
    group: 'Starter activity',
  }));
  return [...paths, ...activities];
}

export function getDefaultDiscussionPreferences(): DiscussionPreferencesFields {
  return {
    optedIn: false,
    discussionAlias: '',
    selectedSkillKeys: [],
    shareDisplayName: false,
    shareCourseAndYear: false,
    shareSignedInProfileLinks: false,
  };
}

/**
 * Computes the clear, non-performance-based participation eligibility rule:
 * - Account is at least 8 weeks (56 days) old (using Firebase Auth creationTime,
 *   falling back to profile.createdAt only if creationTime is absent).
 * - Student has completed at least 6 saved check-ins across that period.
 * Never evaluates mood, learning feelings, skill level, task completion, or AI judgment.
 */
export function computeDiscussionEligibility(
  authCreationTime: string | undefined,
  profile: StudentProfile | null,
  checkIns: SkillCheckIn[],
): DiscussionEligibilitySummary {
  let createdMs: number | null = null;
  let accountCreatedAtIso: string | null = null;

  if (authCreationTime) {
    const parsed = Date.parse(authCreationTime);
    if (!Number.isNaN(parsed)) {
      createdMs = parsed;
      accountCreatedAtIso = new Date(parsed).toISOString();
    }
  }

  if (createdMs === null && profile?.createdAt) {
    try {
      const date = profile.createdAt.toDate();
      createdMs = date.getTime();
      accountCreatedAtIso = date.toISOString();
    } catch {
      createdMs = null;
    }
  }

  const nowMs = Date.now();
  const rawAgeDays =
    createdMs !== null ? Math.max(0, Math.floor((nowMs - createdMs) / MS_PER_DAY)) : 0;
  const accountAgeWeeks = Math.floor(rawAgeDays / 7);
  const daysRemaining = Math.max(0, DISCUSSION_LIMITS.requiredDays - rawAgeDays);
  const checkInCount = checkIns.length;
  const checkInsRemaining = Math.max(0, DISCUSSION_LIMITS.requiredCheckIns - checkInCount);

  const meetsAccountAge = createdMs !== null && rawAgeDays >= DISCUSSION_LIMITS.requiredDays;
  const meetsCheckInCount = checkInCount >= DISCUSSION_LIMITS.requiredCheckIns;

  return {
    requiredDays: DISCUSSION_LIMITS.requiredDays,
    requiredWeeks: DISCUSSION_LIMITS.requiredWeeks,
    requiredCheckIns: DISCUSSION_LIMITS.requiredCheckIns,
    accountCreatedAtIso,
    accountAgeDays: rawAgeDays,
    accountAgeWeeks,
    daysRemaining,
    checkInCount,
    checkInsRemaining,
    meetsAccountAge,
    meetsCheckInCount,
    isEligible: meetsAccountAge && meetsCheckInCount,
  };
}

export interface DiscussionPreferencesErrors {
  discussionAlias?: string;
  selectedSkillKeys?: string;
}

export function validateDiscussionPreferences(
  fields: DiscussionPreferencesFields,
): DiscussionPreferencesErrors {
  const errors: DiscussionPreferencesErrors = {};
  const alias = fields.discussionAlias.trim();

  if (alias.length > DISCUSSION_LIMITS.aliasMax) {
    errors.discussionAlias = `Keep your discussion alias under ${DISCUSSION_LIMITS.aliasMax} characters.`;
  } else if (!ALIAS_PATTERN.test(alias)) {
    errors.discussionAlias =
      'Use letters, numbers, spaces, dots, hyphens, or underscores only (no email addresses or @ symbols).';
  }

  if (fields.selectedSkillKeys.length > DISCUSSION_LIMITS.maxSelectedSkills) {
    errors.selectedSkillKeys = `Choose at most ${DISCUSSION_LIMITS.maxSelectedSkills} skills or paths to discuss.`;
  } else if (fields.optedIn && fields.selectedSkillKeys.length === 0) {
    errors.selectedSkillKeys = 'Select at least one skill or path before opting in.';
  } else if (
    fields.selectedSkillKeys.some(
      (k) =>
        k.length < DISCUSSION_LIMITS.skillKeyMin ||
        k.length > DISCUSSION_LIMITS.skillKeyMax ||
        !DISCUSSION_SKILL_KEY_PATTERN.test(k),
    )
  ) {
    errors.selectedSkillKeys = 'One of the selected skill keys is invalid.';
  }

  return errors;
}

function parseDiscussionPreferences(
  data: Record<string, unknown>,
  fallbackUserId: string,
): DiscussionPreferences {
  const rawSkills = Array.isArray(data.selectedSkillKeys) ? data.selectedSkillKeys : [];
  const selectedSkillKeys = rawSkills
    .filter((item): item is string => typeof item === 'string' && DISCUSSION_SKILL_KEY_PATTERN.test(item))
    .slice(0, DISCUSSION_LIMITS.maxSelectedSkills);

  return {
    userId: typeof data.userId === 'string' ? data.userId : fallbackUserId,
    optedIn: data.optedIn === true,
    discussionAlias:
      typeof data.discussionAlias === 'string'
        ? data.discussionAlias.trim().slice(0, DISCUSSION_LIMITS.aliasMax)
        : '',
    selectedSkillKeys,
    shareDisplayName: data.shareDisplayName === true,
    shareCourseAndYear: data.shareCourseAndYear === true,
    shareSignedInProfileLinks: data.shareSignedInProfileLinks === true,
    createdAt: (data.createdAt as DiscussionPreferences['createdAt']) ?? null,
    updatedAt: (data.updatedAt as DiscussionPreferences['updatedAt']) ?? null,
  };
}

export async function getDiscussionPreferences(
  userId: string,
): Promise<DiscussionPreferences | null> {
  const path = `users/${userId}/discussionSettings/${DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'discussionSettings', DOC_ID));
    if (!snap.exists()) return null;
    return parseDiscussionPreferences(snap.data(), userId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveDiscussionPreferences(
  userId: string,
  fields: DiscussionPreferencesFields,
  existing: DiscussionPreferences | null,
): Promise<DiscussionPreferences> {
  const path = `users/${userId}/discussionSettings/${DOC_ID}`;
  const ref = doc(db, 'users', userId, 'discussionSettings', DOC_ID);

  const sanitizedSkills = Array.from(
    new Set(
      fields.selectedSkillKeys
        .map((k) => k.trim())
        .filter((k) => DISCUSSION_SKILL_KEY_PATTERN.test(k)),
    ),
  ).slice(0, DISCUSSION_LIMITS.maxSelectedSkills);

  const payload = {
    optedIn: fields.optedIn === true,
    discussionAlias: fields.discussionAlias.trim().slice(0, DISCUSSION_LIMITS.aliasMax),
    selectedSkillKeys: sanitizedSkills,
    shareDisplayName: fields.shareDisplayName === true,
    shareCourseAndYear: fields.shareCourseAndYear === true,
    shareSignedInProfileLinks: fields.shareSignedInProfileLinks === true,
    updatedAt: serverTimestamp(),
  };

  if (existing) {
    try {
      await updateDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        userId,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Could not reload your saved discussion preferences.');
    }
    return parseDiscussionPreferences(snap.data(), userId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteDiscussionPreferences(userId: string): Promise<void> {
  const path = `users/${userId}/discussionSettings/${DOC_ID}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'discussionSettings', DOC_ID));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
