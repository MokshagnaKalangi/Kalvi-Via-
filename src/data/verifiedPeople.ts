export type VerifiedPersonPlatform =
  | 'linkedin'
  | 'x'
  | 'instagram'
  | 'youtube'
  | 'website'
  | 'bluesky';

export interface VerifiedPersonProfileLink {
  platform: VerifiedPersonPlatform;
  url: string;
  label: string;
}

export interface VerifiedPersonProfile {
  id: string;
  name: string;
  role: string;
  headline: string;
  skillKeys: string[];
  keywords: string[];
  platforms: VerifiedPersonProfileLink[];
  whyRelevant: string;
  sourceTitle: string;
  sourceUrl: string;
  checkedDate: string;
}

export const VERIFIED_PEOPLE_CHECKED_DATE = '2026-12-26';

export function getVerifiedPlatformLabel(platform: VerifiedPersonPlatform): string {
  switch (platform) {
    case 'linkedin':
      return 'LinkedIn';
    case 'x':
      return 'X';
    case 'instagram':
      return 'Instagram';
    case 'youtube':
      return 'YouTube';
    case 'bluesky':
      return 'Bluesky';
    case 'website':
      return 'Website';
  }
}

/**
 * Curated directory of real public figures whose profiles and supporting
 * sources were checked via web search (and live HTTP checks for public sites
 * and YouTube channels) on 2026-12-26. No private contact details are stored,
 * and none of these people have agreed to respond to messages.
 */
export const VERIFIED_PEOPLE: VerifiedPersonProfile[] = [
  // --- RESEARCH (5 verified profiles) ---
  {
    id: 'andrej-karpathy',
    name: 'Andrej Karpathy',
    role: 'Researcher & Educator',
    headline: 'AI researcher and educator publishing neural network walkthroughs',
    skillKeys: ['path:research', 'activity:research-paper-breakdown'],
    keywords: ['research', 'paper', 'deep learning', 'neural network', 'llm', 'machine learning', 'ai'],
    platforms: [
      { platform: 'website', url: 'https://karpathy.ai/', label: 'karpathy.ai' },
      { platform: 'youtube', url: 'https://www.youtube.com/@AndrejKarpathy', label: 'YouTube' },
      { platform: 'x', url: 'https://x.com/karpathy', label: 'X (@karpathy)' },
    ],
    whyRelevant:
      'Publishes clear, from-scratch technical explanations and video walkthroughs that demonstrate how researchers read and rebuild core ideas step by step.',
    sourceTitle: 'Andrej Karpathy official website',
    sourceUrl: 'https://karpathy.ai/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'sebastian-raschka',
    name: 'Sebastian Raschka',
    role: 'Researcher & Educator',
    headline: 'Machine learning researcher, author, and former statistics professor',
    skillKeys: [
      'path:research',
      'activity:research-paper-breakdown',
      'activity:research-compare-approaches',
    ],
    keywords: [
      'research',
      'paper',
      'machine learning',
      'deep learning',
      'llm',
      'statistics',
      'comparison',
    ],
    platforms: [
      { platform: 'website', url: 'https://sebastianraschka.com/', label: 'sebastianraschka.com' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/sebastianraschka', label: 'LinkedIn' },
      { platform: 'youtube', url: 'https://www.youtube.com/@SebastianRaschka', label: 'YouTube' },
      { platform: 'x', url: 'https://x.com/rasbt', label: 'X (@rasbt)' },
    ],
    whyRelevant:
      'Writes structured research summaries comparing model architectures and methods in his Ahead of AI publication, showing how to break down papers methodically.',
    sourceTitle: 'Ahead of AI — Sebastian Raschka',
    sourceUrl: 'https://magazine.sebastianraschka.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'yannic-kilcher',
    name: 'Yannic Kilcher',
    role: 'Researcher & Creator',
    headline: 'Machine learning PhD (ETH Zurich) and research paper explainer',
    skillKeys: ['path:research', 'activity:research-paper-breakdown'],
    keywords: ['research', 'paper', 'arxiv', 'machine learning', 'deep learning', 'ai'],
    platforms: [
      { platform: 'youtube', url: 'https://www.youtube.com/@YannicKilcher', label: 'YouTube' },
      { platform: 'website', url: 'https://www.ykilcher.com/', label: 'ykilcher.com' },
      { platform: 'x', url: 'https://twitter.com/ykilcher', label: 'X (@ykilcher)' },
    ],
    whyRelevant:
      'Walks through full AI and machine learning papers line by line on YouTube, highlighting assumptions, methodology choices, and limitations.',
    sourceTitle: 'ykilcher.com — papers & community feed',
    sourceUrl: 'https://www.ykilcher.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'arvind-narayanan',
    name: 'Arvind Narayanan',
    role: 'Researcher & Professor',
    headline: 'Professor of Computer Science at Princeton University',
    skillKeys: ['path:research', 'activity:research-compare-approaches'],
    keywords: [
      'research',
      'computer science',
      'evaluation',
      'evidence',
      'ai',
      'critical reading',
      'reproducibility',
    ],
    platforms: [
      {
        platform: 'website',
        url: 'https://www.cs.princeton.edu/~arvindn/',
        label: 'Princeton CS page',
      },
      {
        platform: 'bluesky',
        url: 'https://bsky.app/profile/randomwalker.bsky.social',
        label: 'Bluesky',
      },
    ],
    whyRelevant:
      'Publishes academic research, teaching materials, and critical evaluations of technical claims—helpful for learning how to spot weak assumptions and check evidence.',
    sourceTitle: 'Princeton University CS faculty profile',
    sourceUrl: 'https://www.cs.princeton.edu/~arvindn/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'andrew-ng',
    name: 'Andrew Ng',
    role: 'Researcher & Educator',
    headline: 'Founder of DeepLearning.AI and AI educator',
    skillKeys: ['path:research'],
    keywords: ['research', 'machine learning', 'deep learning', 'ai', 'courses'],
    platforms: [
      { platform: 'website', url: 'https://www.andrewng.org/', label: 'andrewng.org' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/andrewyng', label: 'LinkedIn' },
      { platform: 'youtube', url: 'https://www.youtube.com/@Deeplearningai', label: 'DeepLearning.AI YouTube' },
      { platform: 'x', url: 'https://twitter.com/AndrewYNg', label: 'X (@AndrewYNg)' },
    ],
    whyRelevant:
      'Shares introductory machine learning talks, courses, and engineering notes grounded in both academic research and applied lab workflows.',
    sourceTitle: 'DeepLearning.AI platform',
    sourceUrl: 'https://www.deeplearning.ai/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },

  // --- STARTUPS (5 verified profiles) ---
  {
    id: 'rob-fitzpatrick',
    name: 'Rob Fitzpatrick',
    role: 'Practitioner & Author',
    headline: 'Entrepreneur and author of The Mom Test',
    skillKeys: ['path:startups', 'activity:startups-problem-map'],
    keywords: ['startup', 'startups', 'customer discovery', 'user interviews', 'problem', 'validation'],
    platforms: [
      { platform: 'website', url: 'https://robfitz.com/', label: 'robfitz.com' },
      { platform: 'youtube', url: 'https://www.youtube.com/c/robfitzpatrick', label: 'YouTube' },
      { platform: 'x', url: 'https://twitter.com/robfitz', label: 'X (@robfitz)' },
    ],
    whyRelevant:
      'Teaches how to ask neutral, non-leading customer discovery questions about past behavior instead of pitching an idea too early.',
    sourceTitle: 'The Mom Test official book site',
    sourceUrl: 'https://www.momtestbook.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'steve-blank',
    name: 'Steve Blank',
    role: 'Educator & Researcher',
    headline: 'Creator of the Customer Development methodology',
    skillKeys: ['path:startups', 'activity:startups-problem-map', 'activity:startups-assumption-test'],
    keywords: ['startup', 'startups', 'customer development', 'hypothesis', 'assumption', 'validation'],
    platforms: [
      { platform: 'website', url: 'https://steveblank.com/', label: 'steveblank.com' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/steveblank/', label: 'LinkedIn' },
    ],
    whyRelevant:
      'Publishes free essays and lectures framing early ventures as unproven hypotheses that should be tested outside the building before scaling.',
    sourceTitle: 'Steve Blank official website & blog',
    sourceUrl: 'https://steveblank.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'ash-maurya',
    name: 'Ash Maurya',
    role: 'Practitioner & Author',
    headline: 'Creator of Lean Canvas and founder of LEANSTACK',
    skillKeys: ['path:startups', 'activity:startups-assumption-test'],
    keywords: ['startup', 'startups', 'lean canvas', 'assumption', 'validation', 'mvp', 'experiment'],
    platforms: [
      { platform: 'website', url: 'https://leanstack.com/', label: 'LEANSTACK' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/ashmaurya', label: 'LinkedIn' },
      { platform: 'x', url: 'https://twitter.com/ashmaurya', label: 'X (@ashmaurya)' },
    ],
    whyRelevant:
      'Focuses on one-page problem/solution framing and small validation experiments to test risky assumptions before committing heavy build time.',
    sourceTitle: 'LEANSTACK official website',
    sourceUrl: 'https://leanstack.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'michael-seibel',
    name: 'Michael Seibel',
    role: 'Practitioner & Advisor',
    headline: 'Former CEO of Y Combinator Startup Accelerator; co-founder of Justin.tv/Twitch',
    skillKeys: ['path:startups', 'activity:startups-assumption-test'],
    keywords: ['startup', 'startups', 'mvp', 'founder', 'product', 'y combinator'],
    platforms: [
      {
        platform: 'website',
        url: 'https://www.ycombinator.com/people/michael-seibel',
        label: 'YC Profile',
      },
      { platform: 'youtube', url: 'https://www.youtube.com/@ycombinator', label: 'Y Combinator YouTube' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/michael-seibel-1b071a1/', label: 'LinkedIn' },
      { platform: 'x', url: 'https://x.com/mwseibel', label: 'X (@mwseibel)' },
    ],
    whyRelevant:
      'Shares plain-language lectures on scoping minimal first versions, talking to real users, and avoiding premature scaling on Y Combinator’s public channel.',
    sourceTitle: 'Y Combinator — Michael Seibel profile',
    sourceUrl: 'https://www.ycombinator.com/people/michael-seibel',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'paul-graham',
    name: 'Paul Graham',
    role: 'Writer & Co-founder',
    headline: 'Co-founder of Y Combinator and essayist on startups and programming',
    skillKeys: ['path:startups'],
    keywords: ['startup', 'startups', 'essays', 'founder', 'y combinator'],
    platforms: [
      { platform: 'website', url: 'https://paulgraham.com/', label: 'paulgraham.com' },
      { platform: 'x', url: 'https://x.com/paulg', label: 'X (@paulg)' },
    ],
    whyRelevant:
      'Maintains an open archive of foundational essays examining how early problems turn into viable products and how founders work through uncertainty.',
    sourceTitle: 'Paul Graham essays',
    sourceUrl: 'https://paulgraham.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },

  // --- FREELANCING (4 verified profiles) ---
  {
    id: 'jonathan-stark',
    name: 'Jonathan Stark',
    role: 'Practitioner & Educator',
    headline: 'Independent consultant and host of Ditching Hourly',
    skillKeys: [
      'path:freelancing',
      'activity:freelancing-scope-note',
      'activity:freelancing-time-estimates',
    ],
    keywords: ['freelancing', 'freelance', 'consulting', 'pricing', 'scope', 'estimation', 'client'],
    platforms: [
      { platform: 'website', url: 'https://jonathanstark.com/', label: 'jonathanstark.com' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/jonathanstark/', label: 'LinkedIn' },
      { platform: 'x', url: 'https://twitter.com/jonathanstark', label: 'X (@jonathanstark)' },
    ],
    whyRelevant:
      'Explains how independent professionals clarify deliverables, scope boundaries, and project pricing before writing code or starting client work.',
    sourceTitle: 'Ditching Hourly official site',
    sourceUrl: 'https://ditchinghourly.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'brennan-dunn',
    name: 'Brennan Dunn',
    role: 'Practitioner & Educator',
    headline: 'Founder of Double Your Freelancing',
    skillKeys: [
      'path:freelancing',
      'activity:freelancing-scope-note',
      'activity:freelancing-time-estimates',
    ],
    keywords: ['freelancing', 'freelance', 'proposal', 'scope', 'estimation', 'client'],
    platforms: [
      {
        platform: 'website',
        url: 'https://doubleyourfreelancing.com/',
        label: 'Double Your Freelancing',
      },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/brennandunn', label: 'LinkedIn' },
      { platform: 'x', url: 'https://twitter.com/brennandunn', label: 'X (@brennandunn)' },
    ],
    whyRelevant:
      'Writes practical guides on discovery conversations, project scoping, proposals, and managing expectations with independent clients.',
    sourceTitle: 'Double Your Freelancing official website',
    sourceUrl: 'https://doubleyourfreelancing.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'chris-do',
    name: 'Chris Do',
    role: 'Creator & Educator',
    headline: 'Designer, director, and founder of The Futur',
    skillKeys: ['path:freelancing', 'activity:freelancing-scope-note'],
    keywords: ['freelancing', 'freelance', 'client', 'scope', 'pricing', 'design business', 'ui'],
    platforms: [
      { platform: 'website', url: 'https://thefutur.com/', label: 'The Futur' },
      { platform: 'youtube', url: 'https://www.youtube.com/@thefutur', label: 'YouTube' },
      { platform: 'instagram', url: 'https://www.instagram.com/thechrisdo/', label: 'Instagram' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/thechrisdo/', label: 'LinkedIn' },
      { platform: 'x', url: 'https://twitter.com/thechrisdo', label: 'X (@thechrisdo)' },
    ],
    whyRelevant:
      'Publishes walkthroughs and role-play critiques showing how freelancers handle vague briefs, scope revisions, and client communication.',
    sourceTitle: 'The Futur official website',
    sourceUrl: 'https://thefutur.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'blair-enns',
    name: 'Blair Enns',
    role: 'Practitioner & Author',
    headline: 'Founder of Win Without Pitching',
    skillKeys: ['path:freelancing'],
    keywords: ['freelancing', 'freelance', 'consulting', 'proposal', 'client', 'scope'],
    platforms: [
      {
        platform: 'website',
        url: 'https://www.winwithoutpitching.com/',
        label: 'Win Without Pitching',
      },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/blairenns/', label: 'LinkedIn' },
      { platform: 'x', url: 'https://twitter.com/BlairEnns', label: 'X (@BlairEnns)' },
    ],
    whyRelevant:
      'Writes about scoping, setting clear boundaries, and leading structured conversations with prospective clients before quoting work.',
    sourceTitle: 'Win Without Pitching official website',
    sourceUrl: 'https://www.winwithoutpitching.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },

  // --- PRACTICAL SKILL BUILDING (5 verified profiles across spreadsheets & video editing) ---
  {
    id: 'leila-gharani',
    name: 'Leila Gharani',
    role: 'Educator & Creator',
    headline: 'Microsoft MVP and founder of XelPlus (Excel & spreadsheet training)',
    skillKeys: ['path:practical-skills', 'activity:practical-spreadsheet-cleanup'],
    keywords: ['spreadsheet', 'spreadsheets', 'excel', 'formulas', 'data cleaning', 'table'],
    platforms: [
      { platform: 'youtube', url: 'https://www.youtube.com/@LeilaGharani', label: 'YouTube' },
      { platform: 'website', url: 'https://www.xelplus.com/', label: 'XelPlus' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/leilagharani', label: 'LinkedIn' },
      { platform: 'x', url: 'https://x.com/LeilaGharani', label: 'X (@LeilaGharani)' },
    ],
    whyRelevant:
      'Creates concise, example-driven tutorials on cleaning messy tables, fixing formats, and writing summary formulas like COUNTIF and SUMIF.',
    sourceTitle: 'XelPlus official website',
    sourceUrl: 'https://www.xelplus.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'ben-collins',
    name: 'Ben Collins',
    role: 'Educator & Creator',
    headline: 'Google Sheets educator and founder of The Collins School of Data',
    skillKeys: ['path:practical-skills', 'activity:practical-spreadsheet-cleanup'],
    keywords: ['spreadsheet', 'spreadsheets', 'google sheets', 'formulas', 'data cleaning'],
    platforms: [
      { platform: 'website', url: 'https://www.benlcollins.com/', label: 'benlcollins.com' },
      { platform: 'youtube', url: 'https://www.youtube.com/@benlcollins', label: 'YouTube' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/benlcollins/', label: 'LinkedIn' },
      { platform: 'x', url: 'https://twitter.com/benlcollins', label: 'X (@benlcollins)' },
    ],
    whyRelevant:
      'Publishes free step-by-step guides focused specifically on Google Sheets formulas, data cleanup workflows, and simple summaries.',
    sourceTitle: 'The Collins School of Data',
    sourceUrl: 'https://courses.benlcollins.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'kevin-stratvert',
    name: 'Kevin Stratvert',
    role: 'Educator & Creator',
    headline: 'Former Microsoft Product Manager creating beginner software tutorials',
    skillKeys: [
      'path:practical-skills',
      'activity:practical-spreadsheet-cleanup',
      'activity:practical-video-edit',
    ],
    keywords: ['spreadsheet', 'excel', 'video editing', 'tutorials', 'productivity', 'software'],
    platforms: [
      { platform: 'youtube', url: 'https://www.youtube.com/@KevinStratvert', label: 'YouTube' },
      { platform: 'website', url: 'https://kevinstratvert.com/', label: 'kevinstratvert.com' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/kevinstratvert/', label: 'LinkedIn' },
      { platform: 'x', url: 'https://twitter.com/kevstrat', label: 'X (@kevstrat)' },
    ],
    whyRelevant:
      'Walks beginners through free everyday tools—including spreadsheets, audio/video editors, and captioning—in calm, practical step-by-step videos.',
    sourceTitle: 'Kevin Stratvert official website',
    sourceUrl: 'https://kevinstratvert.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'justin-brown',
    name: 'Justin Brown',
    role: 'Creator & Educator',
    headline: 'Co-founder of Primal Video',
    skillKeys: ['path:practical-skills', 'activity:practical-video-edit'],
    keywords: ['video editing', 'video', 'captioning', 'short form', 'audio', 'editing'],
    platforms: [
      { platform: 'youtube', url: 'https://www.youtube.com/@PrimalVideo', label: 'YouTube' },
      { platform: 'website', url: 'https://primalvideo.com/', label: 'Primal Video' },
      { platform: 'instagram', url: 'https://www.instagram.com/justinbrownpv/', label: 'Instagram' },
      { platform: 'x', url: 'https://twitter.com/justinbrownpv', label: 'X (@justinbrownpv)' },
    ],
    whyRelevant:
      'Covers practical beginner video editing workflows across free phone and desktop editors, including trimming pauses, pacing, and readable captions.',
    sourceTitle: 'Primal Video official website',
    sourceUrl: 'https://primalvideo.com/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
  {
    id: 'casey-faris',
    name: 'Casey Faris',
    role: 'Creator & Educator',
    headline: 'Video editor and DaVinci Resolve instructor at Ground Control',
    skillKeys: ['path:practical-skills', 'activity:practical-video-edit'],
    keywords: ['video editing', 'video', 'davinci resolve', 'editing', 'captions', 'audio'],
    platforms: [
      { platform: 'youtube', url: 'https://www.youtube.com/@CaseyFaris', label: 'YouTube' },
      { platform: 'website', url: 'https://groundcontrol.film/', label: 'Ground Control' },
    ],
    whyRelevant:
      'Publishes free DaVinci Resolve tutorials breaking down timeline cutting, basic audio leveling, and on-screen text for beginners.',
    sourceTitle: 'Ground Control official website',
    sourceUrl: 'https://groundcontrol.film/',
    checkedDate: VERIFIED_PEOPLE_CHECKED_DATE,
  },
];

/**
 * Returns verified people directly linked to the selected skill key or
 * strongly matching a typed keyword. Never returns unrelated fallbacks.
 */
export function getVerifiedPeopleForSkill(
  skillKey: string,
  customSearchText: string,
): VerifiedPersonProfile[] {
  const query = customSearchText.trim().toLowerCase();
  if (query.length > 0) {
    return VERIFIED_PEOPLE.filter((person) => {
      if (person.name.toLowerCase().includes(query)) return true;
      return person.keywords.some((kw) => kw.includes(query) || query.includes(kw));
    });
  }
  if (!skillKey) return [];
  return VERIFIED_PEOPLE.filter((person) => person.skillKeys.includes(skillKey));
}
