'use client';
import { useEffect } from 'react';
export function EventTracker({
  event,
  topicId,
}: {
  event: 'signal_viewed' | 'topic_analyzed';
  topicId?: string;
}) {
  useEffect(() => {
    void fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, topic_id: topicId }),
    }).catch(() => {});
  }, [event, topicId]);
  return null;
}
