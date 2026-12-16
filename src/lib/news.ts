import { Storage } from '@google-cloud/storage';
import type { Locale } from '@/lib/i18n';

// The daily briefing, read from the files shed's news job writes. The
// paths and shapes here are a contract with shed (`files.py` there): change
// them in both repos together.

export const TOPICS = [
  'general',
  'world',
  'business',
  'technology',
  'science',
  'health',
  'sports',
  'entertainment',
] as const;
export type Topic = (typeof TOPICS)[number];

export const isTopic = (value: string): value is Topic =>
  TOPICS.includes(value as Topic);

export interface Story {
  headline: string;
  summary: string;
  article_ids: string[];
  /** the first story of the thread this one belongs to: `<date>/<topic>/<number>` */
  thread: string;
  /** the story this one continues, on an earlier day */
  previous: string | null;
}

export interface Briefing {
  status: 'published' | 'skipped';
  stories: Story[];
}

export interface Thought {
  text: string;
  /** the stories it is about, `<topic>/<number>`; none means the whole day */
  stories: string[];
}

export interface Article {
  id: string;
  title: string;
  url: string;
  publisher: string;
}

/** An earlier story in a thread. */
export interface Earlier {
  date: string;
  topic: string;
  number: string;
  headline: string;
}

const bucket = new Storage().bucket('binarygarden-news');

// the job dates a briefing in this timezone, and only rewrites a file on
// the day it is for. So a file from an earlier day never changes again.
const today = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(
    new Date()
  );
const kept = new Map<string, unknown>();

async function read<T>(path: string): Promise<T | null> {
  if (kept.has(path)) return kept.get(path) as T;
  const [exists] = await bucket.file(path).exists();
  if (!exists) return null;
  const [bytes] = await bucket.file(path).download();
  const data = JSON.parse(bytes.toString()) as T;
  if (path.slice(0, 10) < today()) kept.set(path, data);
  return data;
}

/** The days that have a briefing, newest first. */
export async function listDays(): Promise<string[]> {
  const [, , response] = await bucket.getFiles({
    delimiter: '/',
    autoPaginate: false,
  });
  // With a delimiter the days come back as folder prefixes: `2026-12-16/`.
  const { data } = response as { data: { prefixes?: string[] } };
  return (data.prefixes ?? [])
    .map((prefix) => prefix.slice(0, -1))
    .sort()
    .reverse();
}

export const getBriefing = (date: string, locale: Locale, topic: string) =>
  read<Briefing>(`${date}/${locale}/${topic}.json`);

/** The day's thoughts; none when they were not written. */
export async function getThoughts(date: string, locale: Locale) {
  const day = await read<{ thoughts: Thought[] }>(`${date}/${locale}/day.json`);
  return day?.thoughts ?? [];
}

/** Every article collected for the topic that day, by id. */
export async function getArticles(date: string, topic: string) {
  const articles = await read<Article[]>(`${date}/articles/${topic}.json`);
  return new Map((articles ?? []).map((article) => [article.id, article]));
}

/** The stories before one in its thread, newest first, from its `previous`. */
export async function getHistory(previous: string | null, locale: Locale) {
  const earlier: Earlier[] = [];
  let name = previous;
  while (name) {
    const [date, topic, number] = name.split('/');
    const story = (await getBriefing(date, locale, topic))?.stories[
      Number(number) - 1
    ];
    if (!story) break;
    earlier.push({ date, topic, number, headline: story.headline });
    name = story.previous;
  }
  return earlier;
}
