import type { Metadata } from 'next';
import { NewsPage } from '@/products/news/news-page';

export const metadata: Metadata = { title: 'news' };

/** The latest day. */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <NewsPage query={await searchParams} />;
}
