import type { ComponentType } from 'react';

export type CategoryId =
  | 'science' | 'whatif' | 'body' | 'space' | 'math' | 'nature'
  | 'everyday' | 'history' | 'visual' | 'brain' | 'creative'
  | 'chem' | 'tech' | 'tools';

export type Difficulty = 'easy' | 'medium' | 'advanced';

/** "Explore by question" facets. */
export type QType = 'how' | 'why' | 'whatif' | 'howbig' | 'howfast' | 'difference' | 'calculate' | 'play';

export interface Source {
  /** Human-readable publisher/title, e.g. "NASA Planetary Fact Sheet". */
  name: string;
  /** Only link to URLs listed in docs/EXPERIENCE_GUIDE.md (verified stable roots). */
  url?: string;
}

export interface ExperienceProps {
  /** The experience's own metadata (handy for titles inside a visual). */
  meta: ExperienceMeta;
}

export interface ExperienceMeta {
  id: string;                    // unique, kebab-case, used in URL /lab/:id
  title: string;
  category: CategoryId;
  question: string;              // curiosity hook shown on cards ("What if gravity were half as strong?")
  description: string;           // 1-2 plain-language sentences
  difficulty: Difficulty;
  minutes: number;               // estimated exploration time
  qtype: QType;
  tags: string[];                // extra search keywords
  hue: number;                   // 0-360, drives the generated thumbnail colour
  glyph: string;                 // single emoji used as thumbnail artwork
  fact: string;                  // one verified, surprising fact
  explanation: string[];         // 2-4 short paragraphs, simple language
  limits?: string;               // "About this model": simplifications / assumptions
  related: string[];             // ids of related experiences
  sources: Source[];
  wait?: boolean;                // show in the "Wait... What?" section
  featured?: boolean;            // eligible for the homepage featured slot
  popular?: number;              // rank hint for the "Popular experiments" row (1 = highest)
  /** Lazy-loaded interactive component (default export). */
  load: () => Promise<{ default: ComponentType<ExperienceProps> }>;
}

export type FactKind = 'fact' | 'myth' | 'strange' | 'explain60';

export interface Fact {
  id: string;
  kind: FactKind;
  topic: 'science' | 'space' | 'nature' | 'body' | 'math' | 'history' | 'technology' | 'animals' | 'everyday';
  title: string;                 // short headline / question
  text: string;                  // the fact (or for myth: the reality)
  myth?: string;                 // for kind === 'myth': the common belief
  steps?: string[];              // for explain60: 4-6 short steps
  source: Source;
  verified: string;              // verification note: what it was checked against + date/precision
  experience?: string;           // optional related experience id
}

export type PuzzleKind =
  | 'logic' | 'pattern' | 'memory' | 'number' | 'visual' | 'spatial' | 'riddle' | 'guess' | 'knowledge';

export interface Puzzle {
  id: string;
  kind: PuzzleKind;
  level: 1 | 2 | 3;
  prompt: string;
  /** Optional large visual (emoji sequence, short ASCII layout...). Plain text, shown above options. */
  visual?: string;
  options: string[];
  answer: number;                // index into options
  hint: string;
  explanation: string;
}

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
  tagline: string;
  description: string;
  hue: number;
  glyph: string;
}
