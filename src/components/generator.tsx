'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Copy, RotateCcw, Loader2, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { EmptyState } from './radar';
import { BriefDownload } from './brief-download';
import { researchBrief, briefFilename } from '@/lib/research-brief';
import type { Dataset } from '@/types/domain';
import type { ContentPack } from '@/lib/ai/schema';
import type { GenerationProfile } from '@/lib/ai/profiles';
export function Generator({
  data,
  initialTopic,
  providerAvailable,
  history = [],
  profiles = [],
}: {
  data: Dataset;
  initialTopic?: string;
  providerAvailable: boolean;
  history?: { id: string; pack: ContentPack; created_at: string }[];
  profiles?: GenerationProfile[];
}) {
  const [selected, setSelected] = useState(
    data.topics.find((t) => t.slug === initialTopic)?.id || data.topics[0]?.id || '',
  );
  const [angle, setAngle] = useState('Evidence-first analysis');
  const [profileId, setProfileId] = useState(profiles[0]?.id || '');
  const [format, setFormat] = useState(profiles[0]?.content_type || 'Both');
  const [busy, setBusy] = useState(false);
  const [pack, setPack] = useState<ContentPack | null>(null);
  const [packTopic, setPackTopic] = useState('');
  const [remaining, setRemaining] = useState(Math.max(0, data.generation_limit - data.usage));
  const [error, setError] = useState('');
  const canGenerate = data.mode === 'demo' || providerAvailable;
  const topic = data.topics.find((t) => t.id === selected);
  async function generate() {
    if (!topic || !canGenerate || busy || remaining <= 0 || !angle.trim()) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic_id: topic.id,
          angle,
          format,
          request_id: crypto.randomUUID(),
          ...(profileId ? { profile_id: profileId } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setPack(result.pack);
      setPackTopic(topic.name);
      setRemaining(result.remaining);
      toast.success(data.mode === 'demo' ? 'Sample content pack ready' : 'Content pack generated');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to generate.');
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    if (!pack) return;
    const text = [
      pack.primary_title,
      '\nAlternative titles',
      ...pack.alternative_titles,
      '\nThumbnail concept',
      pack.thumbnail_concept,
      ...pack.thumbnail_text,
      '\nOpening hook',
      pack.opening_hook,
      '\nVideo thesis',
      pack.video_thesis,
      '\nOutline',
      ...pack.outline.flatMap((s) => [
        s.section,
        ...s.talking_points,
        `Visual: ${s.suggested_visual}`,
      ]),
      '\nEvidence',
      ...pack.key_evidence,
      '\nUncertainties',
      ...pack.uncertainties,
      '\nShort script',
      pack.short_script,
      '\nX post',
      pack.x_post,
      '\nYouTube description',
      pack.youtube_description,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Content pack copied');
    } catch {
      toast.error('Clipboard access is unavailable. Select the text to copy it.');
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">EVIDENCE IN. IDEAS OUT.</div>
          <h1>
            Content Studio<span className="heading-dot">.</span>
          </h1>
          <p>Turn a promising signal into a content pack with a point of view.</p>
        </div>
        <span className="tag">
          {remaining} / {data.generation_limit} PACKS REMAINING
        </span>
      </div>
      <div className="generator-grid">
        <section className="panel generator-controls">
          <h2>Your creative brief</h2>
          {!canGenerate && (
            <div className="notice" role="status" style={{ margin: '16px 0' }}>
              AI content generation is not available yet. You can still review the evidence and
              download a research brief. Downloads do not use your content-pack allowance.
            </div>
          )}
          {history.length > 0 && (
            <div className="field">
              <label htmlFor="saved-pack">Recent content packs</label>
              <select
                id="saved-pack"
                defaultValue=""
                disabled={busy}
                onChange={(e) => {
                  const entry = history.find((h) => h.id === e.target.value);
                  if (entry) {
                    setPack(entry.pack);
                    setPackTopic('Saved content pack');
                  }
                }}
              >
                <option value="">Open a saved pack…</option>
                {history.map((h) => (
                  <option key={h.id} value={h.id}>
                    {new Date(h.created_at).toLocaleDateString('en', { timeZone: 'UTC' })} ·{' '}
                    {h.pack.primary_title}
                  </option>
                ))}
              </select>
            </div>
          )}
          {profiles.length > 0 && (
            <div className="field">
              <label htmlFor="gen-profile">Creator profile</label>
              <select
                id="gen-profile"
                value={profileId}
                disabled={busy}
                onChange={(e) => {
                  setProfileId(e.target.value);
                  const profile = profiles.find((entry) => entry.id === e.target.value);
                  if (profile) setFormat(profile.content_type);
                }}
              >
                {profiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.name}
                  </option>
                ))}
              </select>
              <p style={{ fontSize: 11, marginTop: 8 }}>
                Drafts use this profile’s format and production preferences.{' '}
                <Link href="/settings">Edit profiles</Link>.
              </p>
            </div>
          )}
          <div className="field">
            <label htmlFor="gen-topic">Topic opportunity</label>
            <select
              id="gen-topic"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              disabled={busy}
            >
              {data.topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · {t.score.total}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="gen-format">Primary format</label>
            <select
              id="gen-format"
              disabled={busy}
              value={format}
              onChange={(e) => setFormat(e.target.value as GenerationProfile['content_type'])}
            >
              <option>Both</option>
              <option>Long-form</option>
              <option>Shorts</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="gen-angle">Your angle</label>
            <textarea
              id="gen-angle"
              disabled={busy}
              value={angle}
              onChange={(e) => setAngle(e.target.value)}
              maxLength={300}
              placeholder="What makes your take different?"
            />
          </div>
          {topic && (
            <div className="context-chip">
              <strong>GROUNDED IN THIS SIGNAL</strong>
              {topic.video_count} recent videos · {topic.breakout_count} breakouts
              <br />
              Score {topic.score.total} · {topic.competition.toLowerCase()} competition
              <br />
              Claim evidence: {topic.confidence}
              <br />
              <Link
                className="text-link"
                href={`/topics/${topic.slug}`}
                style={{ marginTop: 9, fontSize: 11 }}
              >
                Review the evidence <ArrowUpRight size={12} />
              </Link>
            </div>
          )}
          <Button
            onClick={generate}
            disabled={!canGenerate || busy || !topic || remaining <= 0 || !angle.trim()}
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{' '}
            {busy
              ? 'Building your pack…'
              : data.mode === 'demo'
                ? 'Create sample pack'
                : canGenerate
                  ? 'Generate content pack'
                  : 'AI generation unavailable'}
          </Button>
          <p style={{ fontSize: 11, marginTop: 14, lineHeight: 1.7 }}>
            {data.mode === 'demo'
              ? 'Demo packs use a labeled template, not the AI provider. Three samples per week in this browser.'
              : canGenerate
                ? 'Uses one generation. Failed requests do not consume your allowance.'
                : 'Research remains available while AI generation is being prepared.'}
          </p>
          {topic && (
            <div style={{ marginTop: 20 }}>
              <BriefDownload text={researchBrief(topic)} filename={briefFilename(topic.slug)} />
              <p style={{ fontSize: 11, marginTop: 10 }}>
                A text file with observed analytics, source links, and space for your notes. No AI
                generation.
              </p>
            </div>
          )}
        </section>
        <section className="panel">
          {error && (
            <div className="notice notice-error" role="alert" style={{ margin: 20 }}>
              {error}
            </div>
          )}
          {pack ? (
            <article className="content-output">
              <div className="copy-header">
                <div className="eyebrow">
                  {data.mode === 'demo' ? 'DEMO TEMPLATE' : 'CONTENT PACK'} · {packTopic}
                </div>
                <div style={{ display: 'flex', gap: 7 }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canGenerate || busy || !topic || remaining <= 0 || !angle.trim()}
                    onClick={generate}
                  >
                    <RotateCcw size={13} />
                    Regenerate
                  </Button>
                  <Button variant="outline" size="sm" onClick={copy}>
                    <Copy size={13} />
                    Copy all
                  </Button>
                </div>
              </div>
              <h2>{pack.primary_title}</h2>
              <p style={{ fontSize: 12 }}>
                Draft for editorial review. Verify facts and source permissions before publishing.
              </p>
              <div className="content-block">
                <h3>5 alternative titles</h3>
                <ol>
                  {pack.alternative_titles.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ol>
              </div>
              <div className="content-block">
                <h3>Thumbnail direction</h3>
                <p>{pack.thumbnail_concept}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 15 }}>
                  {pack.thumbnail_text.map((t) => (
                    <span className="tag" key={t}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="content-block">
                <h3>The opening hook</h3>
                <p>{pack.opening_hook}</p>
              </div>
              <div className="content-block">
                <h3>Video thesis</h3>
                <p>{pack.video_thesis}</p>
              </div>
              <div className="content-block">
                <h3>Full video outline</h3>
                {pack.outline.map((s) => (
                  <div key={s.section} style={{ marginBottom: 23 }}>
                    <h4 style={{ fontSize: 15, marginBottom: 9 }}>{s.section}</h4>
                    <ul>
                      {s.talking_points.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                    <p style={{ fontSize: 12, color: '#8fa975' }}>Visual: {s.suggested_visual}</p>
                  </div>
                ))}
              </div>
              <div className="content-block">
                <h3>Key evidence to mention</h3>
                <ul>
                  {pack.key_evidence.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
              <div className="content-block">
                <h3>Uncertainties — never present as confirmed</h3>
                <ul>
                  {pack.uncertainties.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
              <div className="content-block">
                <h3>30–45 second Short / TikTok script</h3>
                <p>{pack.short_script}</p>
              </div>
              <div className="content-block">
                <h3>X / Twitter post</h3>
                <p>{pack.x_post}</p>
              </div>
              <div className="content-block">
                <h3>YouTube description</h3>
                <p>{pack.youtube_description}</p>
              </div>
            </article>
          ) : (
            <EmptyState
              title="The signal is just the beginning."
              body={
                canGenerate
                  ? 'Choose a topic and an angle. Get titles, a thumbnail concept, a hook, an evidence-led outline, a Short, and social copy in one content pack.'
                  : 'Choose a topic, review its evidence, and download a research brief to develop your own script. AI content packs will be available when generation is connected.'
              }
            />
          )}
        </section>
      </div>
    </>
  );
}
