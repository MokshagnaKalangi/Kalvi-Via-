import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import {
  getVerifiedPeopleForSkill,
  type VerifiedPersonProfile,
} from '../data/verifiedPeople';
import { buildAllSkillTargets } from '../lib/checkIns';
import {
  buildDefaultOutreachMessage,
  getPlatformMeta,
  getSafeHttpsUrl,
  getVisibilityLabel,
  PLATFORM_OPTIONS,
  PLATFORM_SEARCH_GUIDES,
  PROFILE_LINK_LIMITS,
  validateProfileLinkFields,
  type ProfileLinkValidationErrors,
} from '../lib/profileLinks';
import type {
  AppView,
  CustomTopic,
  ProfileLinkFields,
  ProfileLinkPlatform,
  ProfileLinkRecord,
  ProfileLinkVisibility,
  SkillCheckIn,
  StudentProfile,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface ConnectPeopleViewProps {
  initialSkillKey?: string;
  user: User | null;
  authReady: boolean;
  profile: StudentProfile | null;
  customTopics: CustomTopic[];
  checkIns: SkillCheckIn[];
  profileLinks: ProfileLinkRecord[];
  profileLinksLoading: boolean;
  profileLinksError: string | null;
  onRetryProfileLinks: () => void;
  onSaveProfileLink: (
    fields: ProfileLinkFields,
    existingRecord: ProfileLinkRecord | undefined,
  ) => Promise<ProfileLinkRecord>;
  onDeleteProfileLink: (linkId: ProfileLinkPlatform) => Promise<void>;
  onSelectSkillKey: (skillKey: string) => void;
  onNavigate: (view: AppView) => void;
}

function makeEmptyLinkFields(platform: ProfileLinkPlatform): ProfileLinkFields {
  return {
    platform,
    label: getPlatformMeta(platform).defaultLabel,
    url: '',
    // Always default new links to private (owner-only)
    visibility: 'private',
  };
}

const INITIAL_PEOPLE_VISIBLE = 3;

interface LiveSearchState {
  skillQuery: string;
  people: VerifiedPersonProfile[];
  unmatchedSources: Array<{ url: string; title: string }>;
  message: string;
  checkedDate: string;
}

export function ConnectPeopleView({
  initialSkillKey,
  user,
  authReady,
  profile,
  customTopics,
  checkIns,
  profileLinks,
  profileLinksLoading,
  profileLinksError,
  onRetryProfileLinks,
  onSaveProfileLink,
  onDeleteProfileLink,
  onSelectSkillKey,
  onNavigate,
}: ConnectPeopleViewProps) {
  const hasProfile = profile !== null;
  const canSaveLinks = Boolean(user && hasProfile && user.emailVerified);

  const skillTargets = useMemo(
    () => buildAllSkillTargets(customTopics, checkIns),
    [customTopics, checkIns],
  );

  const [selectedSkillKey, setSelectedSkillKey] = useState<string>(() => initialSkillKey ?? '');
  const [customSearchText, setCustomSearchText] = useState('');
  const [showAllPeople, setShowAllPeople] = useState(false);
  const [draftRecipient, setDraftRecipient] = useState<string | null>(null);
  const [outreachText, setOutreachText] = useState<string>(() =>
    buildDefaultOutreachMessage('this skill'),
  );
  const [outreachEdited, setOutreachEdited] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [liveSearching, setLiveSearching] = useState(false);
  const [liveSearchError, setLiveSearchError] = useState<string | null>(null);
  const [liveSearchResult, setLiveSearchResult] = useState<LiveSearchState | null>(null);
  const draftTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState<ProfileLinkPlatform | null>(null);
  const [linkFields, setLinkFields] = useState<ProfileLinkFields>(() =>
    makeEmptyLinkFields('linkedin'),
  );
  const [fieldErrors, setFieldErrors] = useState<ProfileLinkValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [togglingPlatform, setTogglingPlatform] = useState<ProfileLinkPlatform | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ProfileLinkRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (initialSkillKey) {
      setSelectedSkillKey(initialSkillKey);
      setCustomSearchText('');
      setOutreachEdited(false);
      setDraftRecipient(null);
      setShowAllPeople(false);
      setLiveSearchResult(null);
      setLiveSearchError(null);
    }
  }, [initialSkillKey]);

  useEffect(() => {
    if (selectedSkillKey && skillTargets.some((t) => t.skillKey === selectedSkillKey)) return;
    if (skillTargets.length > 0) {
      setSelectedSkillKey(skillTargets[0].skillKey);
    }
  }, [selectedSkillKey, skillTargets]);

  const selectedTarget = useMemo(
    () => skillTargets.find((t) => t.skillKey === selectedSkillKey) ?? null,
    [skillTargets, selectedSkillKey],
  );

  const activeSkillLabel = customSearchText.trim() || selectedTarget?.title || 'this skill';

  const curatedPeople = useMemo(
    () => getVerifiedPeopleForSkill(selectedSkillKey, customSearchText),
    [selectedSkillKey, customSearchText],
  );

  const activeLivePeople =
    liveSearchResult &&
    liveSearchResult.skillQuery.toLowerCase() === activeSkillLabel.toLowerCase()
      ? liveSearchResult.people
      : null;

  const suggestedPeople = useMemo(() => {
    if (activeLivePeople && activeLivePeople.length > 0) {
      const seen = new Set(curatedPeople.map((p) => p.name.toLowerCase()));
      return [...curatedPeople, ...activeLivePeople.filter((p) => !seen.has(p.name.toLowerCase()))];
    }
    return curatedPeople;
  }, [curatedPeople, activeLivePeople]);

  const visiblePeople = showAllPeople
    ? suggestedPeople
    : suggestedPeople.slice(0, INITIAL_PEOPLE_VISIBLE);
  const hiddenPeopleCount = Math.max(0, suggestedPeople.length - INITIAL_PEOPLE_VISIBLE);

  useEffect(() => {
    if (!outreachEdited) {
      setOutreachText(buildDefaultOutreachMessage(activeSkillLabel, draftRecipient ?? undefined));
    }
  }, [activeSkillLabel, draftRecipient, outreachEdited]);

  const handleDraftForPerson = (person: VerifiedPersonProfile) => {
    setDraftRecipient(person.name);
    setOutreachEdited(false);
    setOutreachText(buildDefaultOutreachMessage(activeSkillLabel, person.name));
    setCopyFeedback(null);
    setCopyError(null);
    draftTextareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    draftTextareaRef.current?.focus();
  };

  const handleLivePeopleSearch = async () => {
    if (liveSearching) return;
    const query = activeSkillLabel.trim();
    if (query.length < 2 || query === 'this skill') {
      setLiveSearchError('Choose a skill or enter a keyword (at least 2 characters) first.');
      return;
    }
    setLiveSearching(true);
    setLiveSearchError(null);
    setLiveSearchResult(null);
    try {
      const response = await fetch('/api/find-people', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillName: query }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        people?: VerifiedPersonProfile[];
        unmatchedSources?: Array<{ url: string; title: string }>;
        message?: string;
        checkedDate?: string;
      };
      if (!response.ok) {
        setLiveSearchError(
          data.error ||
            'Live web profile search is unavailable right now. Use the manual platform search links below.',
        );
        return;
      }
      setLiveSearchResult({
        skillQuery: query,
        people: Array.isArray(data.people) ? data.people : [],
        unmatchedSources: Array.isArray(data.unmatchedSources) ? data.unmatchedSources : [],
        message: data.message || '',
        checkedDate: data.checkedDate || '',
      });
      setShowAllPeople(false);
    } catch {
      setLiveSearchError(
        'Could not reach the server for live web search. Check your connection or use the manual platform search links below.',
      );
    } finally {
      setLiveSearching(false);
    }
  };

  const existingByPlatform = useMemo(() => {
    const map: Partial<Record<ProfileLinkPlatform, ProfileLinkRecord>> = {};
    for (const rec of profileLinks) {
      map[rec.platform] = rec;
    }
    return map;
  }, [profileLinks]);

  const handleCopyMessage = async () => {
    setCopyFeedback(null);
    setCopyError(null);
    const trimmed = outreachText.trim();
    if (!trimmed) {
      setCopyError('Write a short message first before copying.');
      return;
    }
    try {
      await navigator.clipboard.writeText(trimmed);
      setCopyFeedback(
        'Copied to your clipboard. Paste and send it yourself when ready—nothing is sent automatically.',
      );
    } catch {
      setCopyError(
        'Could not copy automatically in this browser. Your message is still in the box so you can copy it manually.',
      );
    }
  };

  const openAddForm = (platform: ProfileLinkPlatform) => {
    const existing = existingByPlatform[platform];
    setEditingPlatform(existing ? existing.platform : null);
    setLinkFields(
      existing
        ? {
            platform: existing.platform,
            label: existing.label,
            url: existing.url,
            visibility: existing.visibility,
          }
        : makeEmptyLinkFields(platform),
    );
    setFieldErrors({});
    setSaveError(null);
    setSaveSuccess(null);
    setFormOpen(true);
  };

  const openEditForm = (record: ProfileLinkRecord) => {
    setEditingPlatform(record.platform);
    setLinkFields({
      platform: record.platform,
      label: record.label,
      url: record.url,
      visibility: record.visibility,
    });
    setFieldErrors({});
    setSaveError(null);
    setSaveSuccess(null);
    setFormOpen(true);
  };

  const handlePlatformChange = (nextPlatform: ProfileLinkPlatform) => {
    const existing = existingByPlatform[nextPlatform];
    setEditingPlatform(existing ? existing.platform : null);
    setLinkFields(
      existing
        ? {
            platform: existing.platform,
            label: existing.label,
            url: existing.url,
            visibility: existing.visibility,
          }
        : makeEmptyLinkFields(nextPlatform),
    );
    setFieldErrors({});
    setSaveError(null);
  };

  const persistLink = async () => {
    if (!canSaveLinks || saving) return;
    setSaveError(null);
    setSaveSuccess(null);
    const errors = validateProfileLinkFields(linkFields);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      const existing = existingByPlatform[linkFields.platform];
      const saved = await onSaveProfileLink(linkFields, existing);
      setSaveSuccess(
        saved.visibility === 'signed-in'
          ? `Saved ${saved.label}. It is now visible to signed-in students (never signed-out visitors).`
          : `Saved ${saved.label} privately. Only you can view it.`,
      );
      setFormOpen(false);
      setEditingPlatform(null);
    } catch (error) {
      setSaveError(
        error instanceof Error && error.message
          ? `${error.message} Your entered link is still in the form.`
          : 'Could not save this profile link right now. Your entered link is still in the form—please retry.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await persistLink();
  };

  const handleToggleVisibility = async (record: ProfileLinkRecord) => {
    if (!canSaveLinks || togglingPlatform !== null) return;
    const nextVisibility: ProfileLinkVisibility =
      record.visibility === 'private' ? 'signed-in' : 'private';
    setTogglingPlatform(record.platform);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      const saved = await onSaveProfileLink(
        {
          platform: record.platform,
          label: record.label,
          url: record.url,
          visibility: nextVisibility,
        },
        record,
      );
      setSaveSuccess(
        saved.visibility === 'signed-in'
          ? `${saved.label} is now visible to signed-in students only.`
          : `${saved.label} is now private (only you can see it).`,
      );
    } catch (error) {
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not update visibility right now. Please try again.',
      );
    } finally {
      setTogglingPlatform(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setSaveError(null);
    setSaveSuccess(null);
    try {
      await onDeleteProfileLink(pendingDelete.platform);
      if (formOpen && linkFields.platform === pendingDelete.platform) {
        setFormOpen(false);
        setEditingPlatform(null);
      }
      setSaveSuccess(`Removed ${pendingDelete.label} link from your profile.`);
      setPendingDelete(null);
    } catch (error) {
      setPendingDelete(null);
      setSaveError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not remove this link right now. Please try again.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const platformMeta = getPlatformMeta(linkFields.platform);
  const availableNewPlatforms = PLATFORM_OPTIONS.filter((opt) => !existingByPlatform[opt.id]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="border-b border-border-hairline pb-6">
        <p className="text-xs text-ink-muted">
          Verified public profiles · Optional outreach · Self-entered profile links · No mobile numbers
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">
          Find people to learn from
        </h1>
        <p className="mt-2.5 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
          Explore real practitioners, educators, researchers, and creators with public work tied to
          a skill, open platform searches yourself, and draft a short polite message. Nothing is
          sent automatically, no private contact details are shown, and your own profile links stay
          private unless you opt in.
        </p>
      </header>

      {/* Section A: Suggested verified people + manual search + editable draft message */}
      <section aria-labelledby="find-people-heading" className="mt-8 space-y-6">
        <div className="flex flex-col gap-5 rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
            <h2 id="find-people-heading" className="text-xl font-semibold text-ink">
              People with public work in this skill
            </h2>
          </div>

          <p className="max-w-[68ch] text-xs leading-relaxed text-ink-muted">
            Pick a skill or type a keyword. Suggested profiles below include a supporting source
            explaining why each person’s public work matches. Outreach is completely optional—no
            person listed here has agreed to respond, and you decide whether to open a profile or
            send a message yourself.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="connect-skill-select"
                className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Choose a skill or path
              </label>
              <select
                id="connect-skill-select"
                value={selectedSkillKey}
                onChange={(e) => {
                  setSelectedSkillKey(e.target.value);
                  setCustomSearchText('');
                  setOutreachEdited(false);
                  setDraftRecipient(null);
                  setShowAllPeople(false);
                  setLiveSearchError(null);
                  onSelectSkillKey(e.target.value);
                }}
                className="mt-1.5 block min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none sm:min-h-[40px]"
              >
                <optgroup label="Exploration paths">
                  {skillTargets
                    .filter((t) => t.skillType === 'path')
                    .map((t) => (
                      <option key={t.skillKey} value={t.skillKey}>
                        {t.title}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Starter activities">
                  {skillTargets
                    .filter((t) => t.skillType === 'activity')
                    .map((t) => (
                      <option key={t.skillKey} value={t.skillKey}>
                        {t.title}
                      </option>
                    ))}
                </optgroup>
                {skillTargets.some((t) => t.skillType === 'custom-topic') && (
                  <optgroup label="Your private topics">
                    {skillTargets
                      .filter((t) => t.skillType === 'custom-topic')
                      .map((t) => (
                        <option key={t.skillKey} value={t.skillKey}>
                          {t.title}
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="connect-custom-search"
                className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Or type any skill keyword (optional)
              </label>
              <input
                id="connect-custom-search"
                type="text"
                maxLength={80}
                value={customSearchText}
                onChange={(e) => {
                  setCustomSearchText(e.target.value);
                  setOutreachEdited(false);
                  setDraftRecipient(null);
                  setShowAllPeople(false);
                  setLiveSearchError(null);
                }}
                placeholder="e.g., spreadsheets, PCB design, video editing"
                className="mt-1.5 block min-h-[44px] w-full rounded-md border border-border-hairline bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none sm:min-h-[40px]"
              />
            </div>
          </div>

          {/* Verified suggested people list */}
          <div className="space-y-4 border-t border-border-hairline pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-ink">
                  Suggested people for <span className="text-accent">{activeSkillLabel}</span>
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Optional outreach only. No private contact details are shown, and none of these
                  people have agreed to respond.
                </p>
              </div>
              {suggestedPeople.length > 0 && (
                <span className="text-xs font-semibold text-ink-muted">
                  Showing {visiblePeople.length} of {suggestedPeople.length} verified
                </span>
              )}
            </div>

            {visiblePeople.length > 0 ? (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  {visiblePeople.map((person) => (
                    <article
                      key={person.id}
                      className="flex flex-col rounded-md border border-border-hairline bg-canvas p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-base font-semibold text-ink">{person.name}</h4>
                        </div>
                        <p className="text-xs font-semibold text-accent">{person.role}</p>
                        <p className="text-xs leading-relaxed text-ink-muted">{person.headline}</p>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-ink">
                        <span className="font-semibold">Why relevant:</span> {person.whyRelevant}
                      </p>

                      <div className="mt-3 space-y-1 border-t border-border-hairline pt-2.5 text-[11px] leading-relaxed text-ink-muted">
                        <p>
                          <span className="font-semibold text-ink">Source:</span>{' '}
                          <a
                            href={person.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-accent underline underline-offset-2 hover:text-accent-hover"
                          >
                            <span>{person.sourceTitle}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                          </a>
                        </p>
                        <p>Checked {person.checkedDate}</p>
                      </div>

                      <div className="mt-auto space-y-2.5 pt-4">
                        <div className="flex flex-wrap gap-1.5">
                          {person.platforms.map((link) => {
                            const safeUrl = getSafeHttpsUrl(link.url);
                            if (!safeUrl) return null;
                            return (
                              <a
                                key={`${person.id}-${link.platform}-${link.url}`}
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[32px] items-center gap-1 rounded border border-border-hairline bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                              >
                                {link.platform === 'website' && (
                                  <Globe className="h-3 w-3 shrink-0 text-ink-muted" strokeWidth={1.75} />
                                )}
                                <span>{link.label}</span>
                                <ExternalLink className="h-3 w-3 shrink-0 text-ink-muted" strokeWidth={1.75} />
                              </a>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDraftForPerson(person)}
                          className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-accent-soft"
                        >
                          <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Draft message</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {hiddenPeopleCount > 0 && (
                  <div className="flex justify-start">
                    <button
                      type="button"
                      onClick={() => setShowAllPeople((prev) => !prev)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                    >
                      {showAllPeople ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Show fewer</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>
                            Show more ({hiddenPeopleCount} additional verified{' '}
                            {hiddenPeopleCount === 1 ? 'person' : 'people'})
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-md border border-dashed border-border-hairline bg-surface-muted/40 p-5 space-y-3">
                <p className="text-sm font-semibold text-ink">
                  No verified public profiles saved for “{activeSkillLabel}” yet
                </p>
                <p className="max-w-[64ch] text-xs leading-relaxed text-ink-muted">
                  We never invent names, roles, or profile links. You can run a live grounded web
                  search (which only shows links returned directly in Google Search citations) or
                  use the manual platform search links below.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={liveSearching}
                    onClick={() => void handleLivePeopleSearch()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                  >
                    {liveSearching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                    ) : (
                      <Search className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>{liveSearching ? 'Searching live web...' : 'Search verified public profiles'}</span>
                  </button>
                </div>
              </div>
            )}

            {liveSearchError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{liveSearchError}</span>
              </div>
            )}

            {liveSearchResult &&
              liveSearchResult.skillQuery.toLowerCase() === activeSkillLabel.toLowerCase() && (
                <div className="rounded-md border border-border-hairline bg-canvas px-4 py-3 text-xs leading-relaxed text-ink-muted space-y-2">
                  <p>{liveSearchResult.message}</p>
                  {liveSearchResult.people.length === 0 &&
                    liveSearchResult.unmatchedSources.length > 0 && (
                      <div>
                        <p className="font-semibold text-ink">
                          Related search sources returned (verify individual profiles directly):
                        </p>
                        <ul className="mt-1 space-y-1">
                          {liveSearchResult.unmatchedSources.map((src) => {
                            const safeHref = getSafeHttpsUrl(src.url);
                            if (!safeHref) return null;
                            return (
                              <li key={safeHref}>
                                <a
                                  href={safeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-accent underline underline-offset-2 hover:text-accent-hover"
                                >
                                  <span>{src.title}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                </div>
              )}
          </div>

          {/* Manual platform search links */}
          <div className="space-y-3 border-t border-border-hairline pt-5">
            <div>
              <h3 className="text-base font-semibold text-ink">
                Or search platforms yourself
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Open each platform’s own search page in a new tab to browse additional people and
                verify their work directly.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_SEARCH_GUIDES.map((guide) => {
                const searchUrl = guide.buildSearchUrl(activeSkillLabel);
                return (
                  <article
                    key={guide.id}
                    className="flex flex-col rounded-md border border-border-hairline bg-canvas p-4"
                  >
                    <h4 className="text-sm font-semibold text-ink">{guide.name}</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                      {guide.howToSearch}
                    </p>
                    <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-ink">
                      {guide.searchTips.slice(0, 2).map((tip) => (
                        <li key={tip} className="flex gap-2">
                          <span aria-hidden="true" className="text-accent">
                            ·
                          </span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                      <span className="font-semibold text-ink">Look for:</span>{' '}
                      {guide.whatToLookFor}
                    </p>
                    <a
                      href={searchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3 py-2 text-xs font-semibold text-accent transition-colors hover:border-accent hover:bg-accent-soft"
                    >
                      <span>Search {guide.name}</span>
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </a>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Editable example outreach message */}
          <div className="border-t border-border-hairline pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label
                htmlFor="connect-outreach-draft"
                className="text-sm font-semibold text-ink"
              >
                Editable draft message (never sent automatically)
              </label>
              <div className="flex items-center gap-3">
                {draftRecipient && (
                  <span className="text-xs text-ink-muted">
                    Drafted for <strong className="text-ink">{draftRecipient}</strong>
                  </span>
                )}
                {(outreachEdited || draftRecipient) && (
                  <button
                    type="button"
                    onClick={() => {
                      setOutreachEdited(false);
                      setDraftRecipient(null);
                      setOutreachText(buildDefaultOutreachMessage(activeSkillLabel));
                      setCopyFeedback(null);
                    }}
                    className="text-xs font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
                  >
                    Reset draft
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              This is only a <strong className="text-ink">draft</strong>. Edit it in your own words
              to ask one focused question about{' '}
              <span className="font-semibold text-ink">{activeSkillLabel}</span>, then copy and send
              it yourself if you choose.
            </p>
            <textarea
              ref={draftTextareaRef}
              id="connect-outreach-draft"
              rows={4}
              maxLength={800}
              value={outreachText}
              onChange={(e) => {
                setOutreachEdited(true);
                setOutreachText(e.target.value);
                setCopyFeedback(null);
                setCopyError(null);
              }}
              className="mt-2 block w-full rounded-md border border-border-hairline bg-canvas px-3 py-2.5 text-sm leading-relaxed text-ink focus:border-accent focus:bg-surface focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCopyMessage()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Copy draft</span>
              </button>
              <span className="text-xs text-ink-muted">
                No messages are sent from this workspace.
              </span>
            </div>
            <div aria-live="polite" className="mt-3">
              {copyFeedback && (
                <p className="flex items-start gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3 py-2 text-xs font-semibold text-accent">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span>{copyFeedback}</span>
                </p>
              )}
              {copyError && (
                <p className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-semibold text-danger">
                  {copyError}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section B: Optional self-entered profile links with per-link Firestore privacy */}
      <section aria-labelledby="profile-links-heading" className="mt-8">
        <div className="rounded-lg border border-border-hairline bg-surface p-5 sm:p-6">
          <div className="flex flex-col gap-3 border-b border-border-hairline pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} />
                <h2 id="profile-links-heading" className="text-xl font-semibold text-ink">
                  Your optional profile links
                </h2>
              </div>
              <p className="mt-1.5 max-w-[64ch] text-xs leading-relaxed text-ink-muted">
                Add links to your own LinkedIn, X, Instagram, or portfolio page if you want. Every
                link is <strong>optional</strong>, must be entered by you, and is{' '}
                <strong>private by default</strong> (only you can see it). A link is shown to other
                signed-in students only if you explicitly switch it to visible—and links are{' '}
                <strong>never</strong> shown to signed-out visitors. We do not collect or display
                mobile numbers here.
              </p>
            </div>
            {canSaveLinks && !formOpen && availableNewPlatforms.length > 0 && (
              <button
                type="button"
                onClick={() => openAddForm(availableNewPlatforms[0].id)}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:min-h-[38px]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Add profile link</span>
              </button>
            )}
          </div>

          {!authReady ? (
            <div className="mt-5 h-20 animate-pulse rounded-md bg-surface-muted" />
          ) : !user ? (
            <div className="mt-5 rounded-md border border-border-hairline bg-canvas p-5">
              <p className="text-sm font-semibold text-ink">
                Sign in to manage optional profile links
              </p>
              <p className="mt-1.5 max-w-[58ch] text-xs leading-relaxed text-ink-muted">
                Profile links are stored privately under your own account and are never visible to
                signed-out visitors. There is no public student directory.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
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
            <div className="mt-5 space-y-5">
              {!hasProfile && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
                  <p>
                    <span className="font-semibold text-caution">Profile needed before saving:</span>{' '}
                    Set up your student profile first so Firestore security rules allow saving your
                    optional profile links.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'profile-setup' })}
                    className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                  >
                    <span>Set up profile</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
              )}

              {hasProfile && !user.emailVerified && (
                <div className="rounded-md border border-caution/30 bg-caution-soft px-4 py-3 text-xs leading-relaxed text-ink">
                  Your email address is not verified yet, so adding or changing profile links is
                  paused by Firestore security rules. You can still read any existing saved links.
                </div>
              )}

              {profileLinksError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>{profileLinksError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onRetryProfileLinks}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger-soft"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              <div aria-live="polite" className="space-y-2">
                {saveSuccess && (
                  <p className="flex items-start gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{saveSuccess}</span>
                  </p>
                )}
                {saveError && !formOpen && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    <span>{saveError}</span>
                  </p>
                )}
              </div>

              {/* Add / Edit profile link form */}
              {formOpen && canSaveLinks && (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="space-y-4 rounded-md border border-border-hairline bg-canvas p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink">
                      {editingPlatform
                        ? `Edit ${getPlatformMeta(editingPlatform).defaultLabel} link`
                        : 'Add an optional profile link'}
                    </h3>
                    <span className="text-xs text-ink-muted">Private by default</span>
                  </div>

                  {saveError && (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                        <span>{saveError}</span>
                      </div>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void persistLink()}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-danger/30 bg-surface px-3 py-1 text-xs font-semibold text-danger hover:bg-danger-soft"
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Retry save</span>
                      </button>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="link-platform"
                        className="block text-xs font-semibold text-ink"
                      >
                        Platform
                      </label>
                      <select
                        id="link-platform"
                        disabled={editingPlatform !== null || saving}
                        value={linkFields.platform}
                        onChange={(e) =>
                          handlePlatformChange(e.target.value as ProfileLinkPlatform)
                        }
                        className="mt-1.5 block min-h-[42px] w-full rounded-md border border-border-hairline bg-surface px-3 py-2 text-sm text-ink disabled:opacity-65 focus:border-accent focus:outline-none"
                      >
                        {PLATFORM_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.defaultLabel}
                            {existingByPlatform[opt.id] && editingPlatform !== opt.id
                              ? ' (edit existing)'
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="link-label" className="block text-xs font-semibold text-ink">
                        Display label
                      </label>
                      <input
                        id="link-label"
                        type="text"
                        disabled={saving}
                        maxLength={PROFILE_LINK_LIMITS.labelMax}
                        value={linkFields.label}
                        onChange={(e) => {
                          setLinkFields((prev) => ({ ...prev, label: e.target.value }));
                          if (fieldErrors.label) {
                            setFieldErrors((prev) => ({ ...prev, label: undefined }));
                          }
                        }}
                        className="mt-1.5 block min-h-[42px] w-full rounded-md border border-border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                      />
                      {fieldErrors.label && (
                        <p className="mt-1 text-xs font-semibold text-danger">
                          {fieldErrors.label}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="link-url" className="block text-xs font-semibold text-ink">
                      Your profile URL (HTTPS)
                    </label>
                    <p id="link-url-help" className="mt-0.5 text-xs text-ink-muted">
                      {platformMeta.hint}
                    </p>
                    <input
                      id="link-url"
                      type="url"
                      disabled={saving}
                      maxLength={PROFILE_LINK_LIMITS.urlMax}
                      aria-describedby={
                        fieldErrors.url ? 'link-url-help link-url-error' : 'link-url-help'
                      }
                      aria-invalid={Boolean(fieldErrors.url)}
                      value={linkFields.url}
                      onChange={(e) => {
                        setLinkFields((prev) => ({ ...prev, url: e.target.value }));
                        if (fieldErrors.url) {
                          setFieldErrors((prev) => ({ ...prev, url: undefined }));
                        }
                      }}
                      placeholder={platformMeta.placeholder}
                      className="mt-1.5 block min-h-[42px] w-full rounded-md border border-border-hairline bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                    />
                    {fieldErrors.url && (
                      <p
                        id="link-url-error"
                        className="mt-1 text-xs font-semibold text-danger"
                      >
                        {fieldErrors.url}
                      </p>
                    )}
                  </div>

                  <fieldset className="space-y-2.5 rounded-md border border-border-hairline bg-surface p-3.5">
                    <legend className="px-1 text-xs font-semibold text-ink">
                      Who can view this link?
                    </legend>
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed">
                      <input
                        type="radio"
                        name="link-visibility"
                        value="private"
                        checked={linkFields.visibility === 'private'}
                        onChange={() =>
                          setLinkFields((prev) => ({ ...prev, visibility: 'private' }))
                        }
                        className="mt-0.5 accent-accent"
                      />
                      <span>
                        <strong className="text-ink">Private (default — only you)</strong>
                        <span className="block text-ink-muted">
                          Firestore security rules block every other user and all signed-out
                          visitors from reading this link.
                        </span>
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed">
                      <input
                        type="radio"
                        name="link-visibility"
                        value="signed-in"
                        checked={linkFields.visibility === 'signed-in'}
                        onChange={() =>
                          setLinkFields((prev) => ({ ...prev, visibility: 'signed-in' }))
                        }
                        className="mt-0.5 accent-accent"
                      />
                      <span>
                        <strong className="text-ink">Visible to signed-in students</strong>
                        <span className="block text-ink-muted">
                          Opt in to let other signed-in students read this link document. Never
                          shown publicly to signed-out visitors.
                        </span>
                      </span>
                    </label>
                  </fieldset>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                    >
                      {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />}
                      <span>{saving ? 'Saving...' : editingPlatform ? 'Save changes' : 'Save link'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        setFormOpen(false);
                        setEditingPlatform(null);
                        setFieldErrors({});
                        setSaveError(null);
                      }}
                      className="inline-flex min-h-[42px] items-center px-3 text-xs font-semibold text-ink-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Saved links list */}
              {profileLinksLoading ? (
                <div className="space-y-2" aria-busy="true">
                  <div className="h-16 animate-pulse rounded-md bg-surface-muted" />
                  <div className="h-16 animate-pulse rounded-md bg-surface-muted" />
                </div>
              ) : profileLinks.length === 0 ? (
                <div className="rounded-md border border-dashed border-border-hairline bg-surface-muted/40 p-5">
                  <p className="text-sm font-semibold text-ink">No profile links added yet</p>
                  <p className="mt-1 max-w-[58ch] text-xs leading-relaxed text-ink-muted">
                    Adding links is completely optional. If you want to save your own LinkedIn, X,
                    Instagram, or portfolio link, it starts private unless you explicitly choose to
                    make it visible to signed-in students.
                  </p>
                  {canSaveLinks && !formOpen && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {PLATFORM_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => openAddForm(opt.id)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Add {opt.defaultLabel}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <ul className="space-y-3">
                  {profileLinks.map((record) => {
                    const safeHref = getSafeHttpsUrl(record.url);
                    const isSignedInVisible = record.visibility === 'signed-in';
                    const isToggling = togglingPlatform === record.platform;
                    return (
                      <li
                        key={record.id}
                        className="flex flex-col gap-3 rounded-md border border-border-hairline bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink">{record.label}</span>
                            <span
                              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                                isSignedInVisible
                                  ? 'bg-accent-soft text-accent'
                                  : 'bg-surface-muted text-ink-muted'
                              }`}
                            >
                              {isSignedInVisible ? (
                                <Eye className="h-3 w-3" strokeWidth={1.75} />
                              ) : (
                                <Lock className="h-3 w-3" strokeWidth={1.75} />
                              )}
                              {getVisibilityLabel(record.visibility)}
                            </span>
                          </div>
                          {safeHref && (
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex max-w-full items-center gap-1 break-all text-xs text-accent underline underline-offset-2 hover:text-accent-hover"
                            >
                              <span>{record.url}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                            </a>
                          )}
                        </div>

                        {canSaveLinks && (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isToggling}
                              onClick={() => void handleToggleVisibility(record)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
                            >
                              {isToggling ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                              ) : isSignedInVisible ? (
                                <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                              ) : (
                                <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                              )}
                              <span>
                                {isSignedInVisible ? 'Make private' : 'Make visible'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditForm(record)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                            >
                              <Edit3 className="h-3 w-3" strokeWidth={1.75} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(record)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-border-hairline bg-surface px-3 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-danger-soft"
                            >
                              <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                              <span>Remove</span>
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              <p className="border-t border-border-hairline pt-4 text-xs leading-relaxed text-ink-muted">
                How privacy is enforced: each link is stored in its own document at{' '}
                <code className="rounded bg-surface-muted px-1 py-0.5 text-[11px] text-ink">
                  users/{user.uid}/profileLinks/&lt;platform&gt;
                </code>
                . Firestore Security Rules block signed-out visitors completely and block other
                signed-in accounts from reading any document marked{' '}
                <code className="rounded bg-surface-muted px-1 py-0.5 text-[11px] text-ink">
                  private
                </code>
                . Your main profile document and mobile number are never exposed with these links.
              </p>
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete ? `Remove ${pendingDelete.label} link?` : 'Remove link?'}
        body="This removes the link document from your account. You can add it again anytime."
        confirmLabel="Remove link"
        destructive
        busy={deleting}
        busyLabel="Removing..."
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
