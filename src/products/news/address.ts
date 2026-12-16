import type { Topic } from '@/lib/news';

// Safe in client components: no server imports.

/** What of a day's briefing is on screen. */
export interface View {
  topic: Topic;
  /** the number of the story scrolled to */
  story?: string;
  lang: string;
}

/**
 * The address of a day's briefing: the day is the page, and the query says how
 * it is being read. `/projects/news/2026-12-16?topic=health&story=3&lang=en`
 */
export const newsAddress = (day: string, { topic, story, lang }: View) =>
  `/projects/news/${day}?${new URLSearchParams({
    topic,
    ...(story && { story }),
    lang,
  })}`;
