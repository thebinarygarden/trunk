'use client';

import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { Tabs } from '@binarygarden/flora/navigation';
import type { Topic } from '@/lib/news';
import { newsAddress, type View } from '@/products/news/address';

/**
 * The day's thoughts and its topics, switched without loading a page. The
 * address always names the topic and story on screen, so it can be shared.
 *
 * A link inside with `data-topic` (and `data-story`) is followed here: it
 * switches the tab and scrolls to the story.
 */
export function NewsTopics({
  day,
  view,
  thoughts,
  topics,
}: {
  day: string;
  /** what the address asked for */
  view: View;
  thoughts: ReactNode;
  topics: { id: Topic; label: string; stories: ReactNode }[];
}) {
  const [shown, setShown] = useState(view);

  const show = (topic: Topic, story?: string) => {
    const next = { topic, story, lang: view.lang };
    setShown(next);
    window.history.replaceState(null, '', newsAddress(day, next));
  };

  // The stories are rendered on the server, so the selected one is marked and
  // scrolled to here, and unmarked when the selection moves on.
  useEffect(() => {
    const selected =
      shown.story && document.getElementById(`story-${shown.story}`);
    if (!selected) return;
    selected.setAttribute('data-selected', '');
    selected.scrollIntoView();
    return () => selected.removeAttribute('data-selected');
  }, [shown]);

  const follow = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-topic]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const { topic, story } = link.dataset;
    // The selected story again: unselect it.
    const again = topic === shown.topic && story === shown.story;
    show(topic as Topic, again ? undefined : story);
  };

  return (
    <div className="news-topics" onClick={follow}>
      {thoughts}
      <Tabs
        value={shown.topic}
        onChange={(topic) => show(topic as Topic)}
        items={topics.map(({ id, label, stories }) => ({
          value: id,
          label,
          content: stories,
        }))}
      />
    </div>
  );
}
