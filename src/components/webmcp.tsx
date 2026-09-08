'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Dataset } from '@/types/domain';
type ModelContext = {
  registerTool: (
    tool: {
      name: string;
      title: string;
      description: string;
      inputSchema: object;
      annotations: { readOnlyHint: boolean; untrustedContentHint: boolean };
      execute: (input: unknown) => unknown;
    },
    options: { signal: AbortSignal },
  ) => void | Promise<void>;
};
export function ResearchTools({ data }: { data: Dataset }) {
  const router = useRouter();
  useEffect(() => {
    const context = (document as Document & { modelContext?: ModelContext }).modelContext;
    if (!context?.registerTool) return;
    const lifetime = new AbortController();
    const register = (tool: Parameters<ModelContext['registerTool']>[0]) => {
      try {
        void Promise.resolve(context.registerTool(tool, { signal: lifetime.signal })).catch(
          () => {},
        );
      } catch {}
    };
    register({
      name: 'read_available_signals',
      title: 'Read available signals',
      description:
        'Read the same plan-authorized research opportunities currently available in this workspace. Demo results are synthetic.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      execute: () => ({
        mode: data.mode,
        signals: data.topics.map((t) => ({
          topic_id: t.id,
          slug: t.slug,
          name: t.name,
          score: t.score.total,
          competition: t.competition,
          momentum: t.momentum,
          is_demo: t.is_demo,
        })),
      }),
    });
    register({
      name: 'track_topic',
      title: 'Track a topic',
      description:
        'Add or remove an available topic from the visible user watchlist. Uses the same permissions as the Track button.',
      inputSchema: {
        type: 'object',
        properties: { topic_id: { type: 'string' }, tracked: { type: 'boolean' } },
        required: ['topic_id', 'tracked'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute: async (input) => {
        if (
          !input ||
          typeof input !== 'object' ||
          !('topic_id' in input) ||
          !('tracked' in input) ||
          typeof input.topic_id !== 'string' ||
          typeof input.tracked !== 'boolean' ||
          !data.topics.some((t) => t.id === input.topic_id)
        )
          throw new Error('Select an available topic and a boolean tracking state.');
        const response = await fetch('/api/watchlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        router.refresh();
        return result;
      },
    });
    return () => lifetime.abort();
  }, [data, router]);
  return null;
}
