import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { Card, EmptyState, Note, Timeline } from '@binarygarden/flora/ui';
import { IconArrow, IconGithub } from '@binarygarden/flora/icons';
import { Button } from '@binarygarden/flora/form';
import { ProductPage } from '@/components/product/product-page';
import { format } from '@/lib/format';
import { getI18n, type Locale } from '@/lib/i18n';
import {
  TOPICS,
  getArticles,
  getBriefing,
  getHistory,
  getThoughts,
  listDays,
  isTopic,
  type Thought,
  type Topic,
} from '@/lib/news';
import { newsAddress } from '@/products/news/address';
import { NewsTopics } from '@/products/news/news-topics';
import { news } from '@/products/news/meta';
import en from '@/products/news/copy.en.json';
import es from '@/products/news/copy.es.json';

// Typed against English, so a key missing from copy.es.json fails the build.
const copy: Record<Locale, typeof en> = { en, es };


/** `2026-12-16` as `dec 16`, in the reader's language. */
const shortDate = (date: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
    .format(new Date(date))
    .toLowerCase();

/**
 * The product page: one day's briefing, the latest when no date is given. The
 * query says which topic and story are on screen. Its `lang` only mirrors the
 * reader's language, so a link made in another language is sent to theirs.
 */
export async function NewsPage({
  date,
  query,
}: {
  date?: string;
  query: Record<string, string | string[] | undefined>;
}) {
  const { locale, t } = await getI18n();
  const n = t.news;
  const days = await listDays();
  const day = date ?? days[0];
  const at = days.indexOf(day);
  const { topic = 'general', story, lang } = query;
  if ((date && at < 0) || typeof topic !== 'string' || !isTopic(topic)) {
    notFound();
  }
  const view = {
    topic,
    story: typeof story === 'string' ? story : undefined,
    lang: locale,
  };
  if (day && lang !== undefined && lang !== locale) {
    redirect(newsAddress(day, view));
  }

  const [thoughts, ...topics] = day
    ? await Promise.all([
        getThoughts(day, locale),
        ...TOPICS.map((id) => loadTopic(day, locale, id)),
      ])
    : [[]];
  // A thought about one story sits under that story; the rest are the day's.
  const dayThoughts = thoughts.filter((thought) => thought.stories.length !== 1);
  const older = days[at + 1];
  const newer = days[at - 1];

  return (
    <ProductPage
      product={news}
      title={copy[locale].title}
      subtitle={copy[locale].subtitle}
      actions={
        <Button
          variant="secondary"
          href="https://github.com/thebinarygarden/shed/tree/main/src/shed/jobs/news"
          iconLeft={<IconGithub size={16} />}
        >
          {t.product.source}
        </Button>
      }
    >
      <section className="news">
        {!day ? (
          <EmptyState>{n.none}</EmptyState>
        ) : (
          <>
            <nav className="news-days">
              {older && (
                <Link href={newsAddress(older, { topic, lang: locale })}>
                  <IconArrow orientation="left" size={14} />
                  {shortDate(older, locale)}
                </Link>
              )}
              <span aria-current="date">{shortDate(day, locale)}</span>
              {newer && (
                <Link href={newsAddress(newer, { topic, lang: locale })}>
                  {shortDate(newer, locale)}
                  <IconArrow orientation="right" size={14} />
                </Link>
              )}
            </nav>

            <NewsTopics
              // a new day starts over; within a day the tabs keep their place
              key={day}
              day={day}
              view={view}
              thoughts={
                dayThoughts.length > 0 && (
                  <Card as="section" variant="sunken" className="news-thoughts">
                    <h2>{n.thoughts}</h2>
                    <ol>
                      {dayThoughts.map((thought) => (
                        <li key={thought.text}>
                          <p>{thought.text}</p>
                          <div className="news-links">
                            {/* one link per topic, to its first story named */}
                            {TOPICS.map((id) => {
                              const number = thought.stories
                                .find((name) => name.startsWith(`${id}/`))
                                ?.split('/')[1];
                              return (
                                number && (
                                  <a
                                    key={id}
                                    href={newsAddress(day, {
                                      topic: id,
                                      story: number,
                                      lang: locale,
                                    })}
                                    data-topic={id}
                                    data-story={number}
                                  >
                                    {n.topics[id]}
                                  </a>
                                )
                              );
                            })}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </Card>
                )
              }
              topics={TOPICS.map((id, i) => ({
                id,
                label: n.topics[id],
                stories: (
                  <Stories
                    {...topics[i]}
                    topic={id}
                    day={day}
                    thoughts={thoughts}
                    locale={locale}
                    labels={n}
                  />
                ),
              }))}
            />
          </>
        )}
      </section>
    </ProductPage>
  );
}

/** A topic's stories for the day, with their articles and earlier days. */
async function loadTopic(day: string, locale: Locale, topic: Topic) {
  const [briefing, articles] = await Promise.all([
    getBriefing(day, locale, topic),
    getArticles(day, topic),
  ]);
  const stories = briefing?.stories ?? [];
  const histories = await Promise.all(
    stories.map((story) => getHistory(story.previous, locale))
  );
  return { stories, articles, histories };
}

function Stories({
  stories,
  articles,
  histories,
  topic,
  day,
  thoughts,
  locale,
  labels: n,
}: Awaited<ReturnType<typeof loadTopic>> & {
  topic: Topic;
  day: string;
  thoughts: Thought[];
  locale: Locale;
  labels: Awaited<ReturnType<typeof getI18n>>['t']['news'];
}) {
  if (stories.length === 0) return <EmptyState>{n.skipped}</EmptyState>;
  return (
    <ol className="news-stories">
      {stories.map((story, i) => (
        <li key={i} id={`story-${i + 1}`} className="news-story">
          <h2>
            <a
              href={newsAddress(day, {
                topic,
                story: String(i + 1),
                lang: locale,
              })}
              data-topic={topic}
              data-story={i + 1}
            >
              {story.headline}
            </a>
          </h2>
          <p>{story.summary}</p>
          <div className="news-links">
            {story.article_ids.map((id) => {
              const article = articles.get(id);
              return (
                article && (
                  <a
                    key={id}
                    href={article.url}
                    title={article.title}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {article.publisher}
                  </a>
                )
              );
            })}
          </div>
          {thoughts
            .filter(
              (thought) =>
                thought.stories.length === 1 &&
                thought.stories[0] === `${topic}/${i + 1}`
            )
            .map((thought) => (
              <Note key={thought.text} label={n.note}>
                {thought.text}
              </Note>
            ))}
          {histories[i].length > 0 && (
            <details className="news-earlier">
              <summary>
                {format(n.since, {
                  date: shortDate(story.thread.slice(0, 10), locale),
                })}
              </summary>
              <Timeline
                items={histories[i].map((earlier) => ({
                  label: shortDate(earlier.date, locale),
                  content: (
                    <Link
                      href={newsAddress(earlier.date, {
                        topic: earlier.topic as Topic,
                        story: earlier.number,
                        lang: locale,
                      })}
                    >
                      {earlier.headline}
                    </Link>
                  ),
                }))}
              />
            </details>
          )}
        </li>
      ))}
    </ol>
  );
}
