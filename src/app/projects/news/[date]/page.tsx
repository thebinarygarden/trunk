import type { Metadata } from 'next';
import { NewsPage } from '@/products/news/news-page';

export const metadata: Metadata = { title: 'news' };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ date: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { date } = await params;
  return <NewsPage date={date} query={await searchParams} />;
}
