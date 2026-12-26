import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Ban,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Info,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  RotateCcw,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  computeDiscussionEligibility,
  DISCUSSION_LIMITS,
  getDefaultDiscussionPreferences,
  getDiscussableSkillOptions,
  validateDiscussionPreferences,
  type DiscussionPreferencesErrors,
} from '../lib/discussions';
import type {
  AppView,
  DiscussionPreferences,
  DiscussionPreferencesFields,
  ProfileLinkRecord,
  SkillCheckIn,
  StudentProfile,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface DiscussionsViewProps {
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  checkIns: SkillCheckIn[];
  checkInsLoading: boolean;
  profileLinks: ProfileLinkRecord[];
  discussionPrefs: DiscussionPreferences | null;
  discussionPrefsLoading: boolean;
  discussionPrefsError: string | null;
  onRetryDiscussionPrefs: () => void;
  onSaveDiscussionPrefs: (fields: DiscussionPreferencesFields) => Promise<DiscussionPreferences>;
  onDeleteDiscussionPrefs: () => Promise<void>;
  onNavigate: (view: AppView) => void;
}

function formatDateLabel(iso: string | null): string {
  if (!iso) return 'Unavailable';
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function DiscussionsView({
  user,
  authReady,
  profile,
  checkIns,
  checkInsLoading,
  profileLinks,
  discussionPrefs,
  discussionPrefsLoading,
  discussionPrefsError,
  onRetryDiscussionPrefs,
  onSaveDiscussionPrefs,
  onDeleteDiscussionPrefs,
  onNavigate,
}: DiscussionsViewProps) {
  const hasProfile = profile !== null;
  const eligibility = useMemo(
    () => computeDiscussionEligibility(user?.metadata.creationTime, profile, checkIns),
    [user?.metadata.creationTime, profile, checkIns],
  );
  const skillOptions = useMemo(() => getDiscussableSkillOptions(), []);
  const sharedLinksCount = useMemo(
    () => profileLinks.filter((l) => l.visibility === 'signed-in').length,
    [profileLinks],
  );

  const canSavePrefs = Boolean(user && hasProfile && user.emailVerified && eligibility.isEligible);

  const [fields, setFields] = useState<DiscussionPreferencesFields>(() =>
    getDefaultDiscussionPreferences(),
  );
  const [errors, setErrors] = useState<DiscussionPreferencesErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (discussionPrefs) {
      setFields({
        optedIn: discussionPrefs.optedIn,
        discussionAlias: discussionPrefs.discussionAlias,
        selectedSkillKeys: discussionPrefs.selectedSkillKeys,
        shareDisplayName: discussionPrefs.shareDisplayName,
        shareCourseAndYear: discussionPrefs.shareCourseAndYear,
        shareSignedInProfileLinks: discussionPrefs.shareSignedInProfileLinks,
      });
    } else {
      setFields(getDefaultDiscussionPreferences());
    }
  }, [discussionPrefs]);

  const toggleSkillKey = (skillKey: string) => {
    setSaveSuccess(null);
    setSaveError(null);
    setFields((prev) => {
      const exists = prev.selectedSkillKeys.includes(skillKey);
      if (exists) {
        return {
          ...prev,
          selectedSkillKeys: prev.selectedSkillKeys.filter((k) => k !== skillKey),
        };
      }
      if (prev.selectedSkillKeys.length >= DISCUSSION_LIMITS.maxSelectedSkills) {
        setErrors((e) => ({
          ...e,
          selectedSkillKeys: `You can choose up to ${DISCUSSION_LIMITS.maxSelectedSkills} skills or paths.`,
        }));
        return prev;
      }
      setErrors((e) => ({ ...e, selectedSkillKeys: undefined }));
      return {
        ...prev,
        selectedSkillKeys: [...prev.selectedSkillKeys, skillKey],
      };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSavePrefs || saving) return;
    setSaveSuccess(null);
    setSaveError(null);
    const validation = validateDiscussionPreferences(fields);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const saved = await onSaveDiscussionPrefs(fields);
      setSaveSuccess(
        saved.optedIn
          ? 'Saved your opt-in preferences privately to your account. No one will be matched or messaged until moderated live chat is enabled.'
          : 'Saved your preferences (opted out). You will not be included in future peer discussions.',
      );
    } catch (error) {
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not save your discussion preferences right now. Your selections remain on screen—please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      await onDeleteDiscussionPrefs();
      setFields(getDefaultDiscussionPreferences());
      setConfirmDeleteOpen(false);
      setSaveSuccess('Deleted your saved discussion preferences from your account.');
    } catch (error) {
      setConfirmDeleteOpen(false);
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not delete your saved discussion preferences right now.',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="border-b border-border-hairline pb-6">
        <p className="text-xs text-ink-muted">
          Optional peer feature · Participation-based only · Separate from scoring &amp; fit
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">
          Student discussions
        </h1>
        <p className="mt-2.5 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
          An optional space to talk about skills you are exploring with other students after
          sustained participation. Messages are strictly peer-to-peer—never verified expert
          advice—and nobody is automatically matched or contacted without opting in.
        </p>
      </header>

      {/* Live Messaging Status Banner — honest disclosure, no fake chat */}
      <section
        aria-labelledby="messaging-status-heading"
        className="mt-8 rounded-lg border border-caution/35 bg-caution-soft/60 p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-caution" strokeWidth={1.75} />
          <div className="space-y-2">
            <h2 id="messaging-status-heading" className="text-base font-semibold text-ink">
              Live messaging is paused pending moderation backend
            </h2>
            <p className="max-w-[70ch] text-xs leading-relaxed text-ink">
              This page shows your real eligibility count, privacy boundaries, and (once eligible)
              real Firestore-saved opt-in preferences. <strong>Live student-to-student chat is
              not enabled yet</strong> because safe real-time messaging requires server-side
              moderation, reporting review, mutual block enforcement, eligibility checks, and
              automated data-retention controls that do not exist in the current client-only
              Firebase setup. No fake threads or simulated messages are shown here.
            </p>
          </div>
        </div>
      </section>

      {/* Section 1: Clear Participation-Only Eligibility Status */}
      <section aria-labelledby="eligibility-heading" className="mt-8">
        <div className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
              <h2 id="eligibility-heading" className="text-xl font-semibold text-ink">
                Eligibility rule &amp; your current count
              </h2>
            </div>
            {user && !checkInsLoading && (
              <span
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-semibold ${
                  eligibility.isEligible
                    ? 'bg-accent-soft text-accent'
                    : 'bg-surface-muted text-ink-muted'
                }`}
              >
                {eligibility.isEligible ? (
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} />
                ) : (
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{eligibility.isEligible ? 'Eligible to opt in' : 'Not yet eligible'}</span>
              </span>
            )}
          </div>

          <p className="mt-4 max-w-[70ch] text-xs leading-relaxed text-ink-muted">
            Eligibility depends <strong className="text-ink">only on participation</strong>: your
            account must be at least <strong className="text-ink">8 weeks (56 days) old</strong> and
            you must have saved at least <strong className="text-ink">6 check-ins</strong> across
            that period. It never uses reported mood, learning feelings, skill level, task
            completion, or AI judgments of progress.
          </p>

          {!authReady ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2" aria-busy="true">
              <div className="h-28 animate-pulse rounded-md bg-surface-muted" />
              <div className="h-28 animate-pulse rounded-md bg-surface-muted" />
            </div>
          ) : !user ? (
            <div className="mt-5 rounded-md border border-border-hairline bg-canvas p-5">
              <p className="text-sm font-semibold text-ink">
                Sign in to see your account age and check-in count
              </p>
              <p className="mt-1.5 max-w-[60ch] text-xs leading-relaxed text-ink-muted">
                Requirements stay visible to everyone: 8+ weeks on the platform and 6+ saved
                check-ins. We never hide this feature without explaining what is needed.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'login' })}
                  className="inline-flex min-h-[40px] items-center rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'signup' })}
                  className="inline-flex min-h-[40px] items-center rounded-md border border-border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                >
                  Sign up
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Account age requirement */}
                <div className="rounded-md border border-border-hairline bg-canvas p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                        Requirement 1 · Account age
                      </p>
                      <p className="mt-1 text-lg font-semibold text-ink">
                        {eligibility.accountAgeDays} / {eligibility.requiredDays} days
                      </p>
                      <p className="text-xs text-ink-muted">
                        ({eligibility.accountAgeWeeks} of {eligibility.requiredWeeks} weeks · Joined{' '}
                        {formatDateLabel(eligibility.accountCreatedAtIso)})
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        eligibility.meetsAccountAge ? 'text-accent' : 'text-ink-muted'
                      }`}
                    >
                      {eligibility.meetsAccountAge
                        ? 'Met'
                        : `${eligibility.daysRemaining}d left`}
                    </span>
                  </div>
                  <progress
                    max={eligibility.requiredDays}
                    value={Math.min(eligibility.accountAgeDays, eligibility.requiredDays)}
                    aria-label="Account age toward 56 days"
                    className="block h-2 w-full overflow-hidden rounded-full bg-surface-muted accent-accent [&::-webkit-progress-bar]:bg-surface-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-accent"
                  />
                </div>

                {/* Check-in count requirement */}
                <div className="rounded-md border border-border-hairline bg-canvas p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                        Requirement 2 · Saved check-ins
                      </p>
                      <p className="mt-1 text-lg font-semibold text-ink">
                        {checkInsLoading ? 'Loading...' : `${eligibility.checkInCount} / ${eligibility.requiredCheckIns} check-ins`}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Counted across any skill or path (no mood or skill check)
                      </p>
                    </div>
                    {!checkInsLoading && (
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          eligibility.meetsCheckInCount ? 'text-accent' : 'text-ink-muted'
                        }`}
                      >
                        {eligibility.meetsCheckInCount
                          ? 'Met'
                          : `${eligibility.checkInsRemaining} more`}
                      </span>
                    )}
                  </div>
                  <progress
                    max={eligibility.requiredCheckIns}
                    value={Math.min(eligibility.checkInCount, eligibility.requiredCheckIns)}
                    aria-label="Saved check-ins toward 6"
                    className="block h-2 w-full overflow-hidden rounded-full bg-surface-muted accent-accent [&::-webkit-progress-bar]:bg-surface-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-accent"
                  />
                  {!checkInsLoading && !eligibility.meetsCheckInCount && (
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'check-ins' })}
                      className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                    >
                      <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Go to Check-ins</span>
                    </button>
                  )}
                </div>
              </div>

              {!eligibility.isEligible && (
                <p className="text-xs leading-relaxed text-ink-muted">
                  Until both counts reach the minimum, opting in stays locked. Meanwhile, you can
                  review the privacy boundaries and planned safety controls below.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Opt-in Preferences (unlocked & Firestore-persisted only when eligible) */}
      <section aria-labelledby="preferences-heading" className="mt-8">
        <div className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-hairline pb-4">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
              <h2 id="preferences-heading" className="text-xl font-semibold text-ink">
                Opt-in &amp; sharing preferences
              </h2>
            </div>
            <span className="text-xs text-ink-muted">Private to your account · Default off</span>
          </div>

          <div className="mt-4 rounded-md border border-border-hairline bg-canvas p-4">
            <p className="text-xs font-semibold text-ink">
              What is never shared in student discussions
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Private activity reflections, weekly check-in notes, optional learning feelings/mood
              tags, your email address, your phone number, your private custom topic names, and any
              profile link set to <strong>Private</strong> are never exposed to other students.
            </p>
          </div>

          {user && discussionPrefsError && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{discussionPrefsError}</span>
              </div>
              <button
                type="button"
                onClick={onRetryDiscussionPrefs}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1 text-xs font-semibold text-danger"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {!user || !eligibility.isEligible ? (
            <div className="mt-5 rounded-md border border-dashed border-border-hairline bg-surface-muted/40 p-5">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                <div className="space-y-2 text-xs leading-relaxed text-ink-muted">
                  <p className="font-semibold text-ink">
                    Opt-in controls unlock once both participation requirements are met
                  </p>
                  <p>
                    Once eligible, you will be able to opt in voluntarily, pick which shared skills
                    or paths you want to discuss, and explicitly toggle whether to share your
                    display name, course/branch/year, or profile links already set to{' '}
                    <strong>Visible to signed-in students</strong>. You are never enrolled
                    automatically.
                  </p>
                </div>
              </div>
            </div>
          ) : discussionPrefsLoading ? (
            <div className="mt-5 h-36 animate-pulse rounded-md bg-surface-muted" />
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
              {!hasProfile && (
                <div className="rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs text-ink">
                  Set up your student profile before saving discussion preferences.
                </div>
              )}
              {hasProfile && !user.emailVerified && (
                <div className="rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs text-ink">
                  Your email address is not verified yet, so saving preferences is paused by
                  Firestore security rules.
                </div>
              )}

              <div aria-live="polite" className="space-y-2">
                {saveSuccess && (
                  <p className="flex items-start gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{saveSuccess}</span>
                  </p>
                )}
                {saveError && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{saveError}</span>
                  </p>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-md border border-border-hairline bg-canvas p-4">
                <input
                  type="checkbox"
                  disabled={!canSavePrefs || saving}
                  checked={fields.optedIn}
                  onChange={(e) => {
                    setSaveSuccess(null);
                    setFields((prev) => ({ ...prev, optedIn: e.target.checked }));
                  }}
                  className="mt-0.5 h-4 w-4 accent-accent"
                />
                <span className="text-xs leading-relaxed">
                  <strong className="block text-sm text-ink">
                    Opt in to future student-to-student skill discussions
                  </strong>
                  <span className="text-ink-muted">
                    Saves your voluntary participation preference privately under your account.
                    This does not open live chat or match you with anyone yet.
                  </span>
                </span>
              </label>

              <div>
                <label htmlFor="discussion-alias" className="block text-xs font-semibold text-ink">
                  Optional discussion alias (used instead of your real name)
                </label>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Letters, numbers, spaces, dots, hyphens, or underscores only (max{' '}
                  {DISCUSSION_LIMITS.aliasMax} characters). Do not enter your email or phone number.
                </p>
                <input
                  id="discussion-alias"
                  type="text"
                  disabled={!canSavePrefs || saving}
                  maxLength={DISCUSSION_LIMITS.aliasMax}
                  value={fields.discussionAlias}
                  onChange={(e) => {
                    setFields((prev) => ({ ...prev, discussionAlias: e.target.value }));
                    if (errors.discussionAlias) {
                      setErrors((prev) => ({ ...prev, discussionAlias: undefined }));
                    }
                  }}
                  placeholder="e.g., curious-builder"
                  className="mt-1.5 block min-h-[42px] w-full max-w-sm rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:bg-surface focus:outline-none"
                />
                {errors.discussionAlias && (
                  <p className="mt-1 text-xs font-semibold text-danger">
                    {errors.discussionAlias}
                  </p>
                )}
              </div>

              <fieldset className="space-y-3">
                <legend className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Skills or paths you want to discuss ({fields.selectedSkillKeys.length}/
                  {DISCUSSION_LIMITS.maxSelectedSkills})
                </legend>
                <p className="text-xs text-ink-muted">
                  Only shared catalog paths and starter activities are listed here so your private
                  custom topic names stay strictly private.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {skillOptions.map((opt) => {
                    const checked = fields.selectedSkillKeys.includes(opt.skillKey);
                    return (
                      <label
                        key={opt.skillKey}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 text-xs transition-colors ${
                          checked
                            ? 'border-accent bg-accent-soft/50 text-ink'
                            : 'border-border-hairline bg-canvas text-ink-muted hover:border-accent/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!canSavePrefs || saving}
                          checked={checked}
                          onChange={() => toggleSkillKey(opt.skillKey)}
                          className="mt-0.5 accent-accent"
                        />
                        <span>
                          <strong className="block text-ink">{opt.label}</strong>
                          <span>{opt.group}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.selectedSkillKeys && (
                  <p className="text-xs font-semibold text-danger">
                    {errors.selectedSkillKeys}
                  </p>
                )}
              </fieldset>

              <fieldset className="space-y-2.5 rounded-md border border-border-hairline bg-canvas p-4">
                <legend className="px-1 text-xs font-semibold text-ink">
                  Explicit profile details to share (all off by default)
                </legend>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed">
                  <input
                    type="checkbox"
                    disabled={!canSavePrefs || saving}
                    checked={fields.shareDisplayName}
                    onChange={(e) =>
                      setFields((prev) => ({ ...prev, shareDisplayName: e.target.checked }))
                    }
                    className="mt-0.5 accent-accent"
                  />
                  <span>
                    <strong className="text-ink">Share my display name</strong>
                    <span className="block text-ink-muted">
                      If unchecked, peers will only see your optional alias or a generic label.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed">
                  <input
                    type="checkbox"
                    disabled={!canSavePrefs || saving}
                    checked={fields.shareCourseAndYear}
                    onChange={(e) =>
                      setFields((prev) => ({ ...prev, shareCourseAndYear: e.target.checked }))
                    }
                    className="mt-0.5 accent-accent"
                  />
                  <span>
                    <strong className="text-ink">Share my course, branch, and year of study</strong>
                    <span className="block text-ink-muted">
                      Optional academic context only—never grades, college name, or student ID.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed">
                  <input
                    type="checkbox"
                    disabled={!canSavePrefs || saving}
                    checked={fields.shareSignedInProfileLinks}
                    onChange={(e) =>
                      setFields((prev) => ({
                        ...prev,
                        shareSignedInProfileLinks: e.target.checked,
                      }))
                    }
                    className="mt-0.5 accent-accent"
                  />
                  <span>
                    <strong className="text-ink">
                      Share profile links already marked “Visible to signed-in students” (
                      {sharedLinksCount} currently eligible)
                    </strong>
                    <span className="block text-ink-muted">
                      Links marked Private are never shared here. You can manage link visibility on
                      the Find people page.
                    </span>
                  </span>
                </label>
              </fieldset>

              <p className="text-xs leading-relaxed text-ink-muted">
                <strong>Peer disclaimer:</strong> Any future messages in this space are between
                students sharing personal experiences and are <strong>not</strong> verified expert
                advice.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={!canSavePrefs || saving}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />}
                  <span>{saving ? 'Saving...' : 'Save preferences'}</span>
                </button>
                {discussionPrefs && canSavePrefs && (
                  <button
                    type="button"
                    disabled={saving || deleting}
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Delete saved preferences</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Section 3: Safety controls & backend moderation requirements */}
      <section aria-labelledby="safety-heading" className="mt-8">
        <div className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-border-hairline pb-4">
            <Shield className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
            <h2 id="safety-heading" className="text-xl font-semibold text-ink">
              Safety controls &amp; what is needed before live chat
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-md border border-border-hairline bg-canvas p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <LogOut className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
                <span>Leave discussion</span>
              </div>
              <p className="text-xs leading-relaxed text-ink-muted">
                Planned control letting you exit any peer thread immediately and stop future
                notifications or replies.
              </p>
              <p className="text-[11px] font-semibold text-caution">
                Pending live messaging backend
              </p>
            </div>
            <div className="rounded-md border border-border-hairline bg-canvas p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Ban className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
                <span>Block another user</span>
              </div>
              <p className="text-xs leading-relaxed text-ink-muted">
                Planned server-enforced mutual block preventing direct contact or shared room
                placement between blocked accounts.
              </p>
              <p className="text-[11px] font-semibold text-caution">
                Pending server-side enforcement
              </p>
            </div>
            <div className="rounded-md border border-border-hairline bg-canvas p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Flag className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
                <span>Report message or user</span>
              </div>
              <p className="text-xs leading-relaxed text-ink-muted">
                Planned intake queue preserving reported context for human moderator review,
                escalation, and account action.
              </p>
              <p className="text-[11px] font-semibold text-caution">
                Pending moderation queue
              </p>
            </div>
          </div>

          <div className="rounded-md border border-border-hairline bg-canvas p-4 space-y-2">
            <h3 className="text-sm font-semibold text-ink">
              Backend work required before enabling real-time chat
            </h3>
            <ul className="space-y-1.5 text-xs leading-relaxed text-ink-muted">
              <li>
                · <strong className="text-ink">Server-verified eligibility:</strong> Firestore
                Security Rules cannot read Auth <code className="text-ink">creationTime</code> or
                count documents in <code className="text-ink">checkIns</code>, so a trusted
                backend must verify the 8-week and 6-check-in rule before issuing room access.
              </li>
              <li>
                · <strong className="text-ink">Moderation &amp; reporting workflow:</strong> A
                protected moderation queue, assigned moderator roles, automated spam/PII screening,
                and account suspension or token revocation (requires IAM/Admin SDK or dedicated
                backend—unavailable on the current Starter Tier setup).
              </li>
              <li>
                · <strong className="text-ink">Server-enforced blocking:</strong> Mutual block
                lists enforced outside the client so blocked users cannot bypass filters by calling
                Firestore directly.
              </li>
              <li>
                · <strong className="text-ink">Data retention &amp; deletion policy:</strong>{' '}
                Scheduled TTL cleanup for old messages, resolved reports, and deleted accounts,
                plus clear retention windows disclosed to students before chat turns on.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete saved discussion preferences?"
        body="This permanently removes your opt-in settings and selected skills from your account. It does not affect your profile, reflections, or check-ins."
        confirmLabel="Delete preferences"
        destructive
        busy={deleting}
        busyLabel="Deleting..."
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
