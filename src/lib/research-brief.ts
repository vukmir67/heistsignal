import type { Topic } from '@/types/domain';

const number = (value: number) =>
  Number.isFinite(value)
    ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value)
    : 'Unavailable';
const date = (value: string) =>
  Number.isFinite(Date.parse(value)) ? new Date(value).toUTCString() : 'Unavailable';

export function briefFilename(slug: string) {
  return `heistsignal-${
    slug
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .slice(0, 80) || 'topic'
  }-research.txt`;
}

/** Uses only the topic already authorized for the current workspace. No AI or provider calls. */
export function researchBrief(topic: Topic) {
  const sources = [...topic.videos]
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
    .slice(0, 10);
  const lines = [
    'HEISTSIGNAL — RESEARCH BRIEF',
    topic.name,
    topic.is_demo
      ? 'DEMO DATA — SYNTHETIC EXAMPLE, NOT LIVE'
      : 'Collected YouTube research — not an AI-generated content pack',
    `Data as of: ${date(topic.updated_at)}`,
    'This is a static copy. Recheck the topic in HeistSignal before using these observations.',
    '',
    'TOPIC SUMMARY',
    topic.summary,
    '',
    'OBSERVED ANALYTICS',
    `Opportunity estimate: ${number(topic.score.total)}/100 (not a prediction or guarantee of views)`,
    `Views gained in the measured window: ${number(topic.views_gained)}`,
    `View velocity: ${number(topic.velocity)} views/hour`,
    `Momentum: ${topic.momentum === null ? 'Unavailable — more history needed' : `${number(topic.momentum)}% relative to the prior observed window`}`,
    `Competition in the collected sample: ${topic.competition}`,
    `Recent videos (72 hours): ${number(topic.video_count)}`,
    `Breakout videos (7 days): ${number(topic.breakout_count)}`,
    `Data confidence: ${number(topic.statistical_confidence)}/100 — coverage and freshness, not claim confirmation`,
    '',
    'CLAIM EVIDENCE',
    `Classification: ${topic.confidence}`,
    'Popularity and source video titles do not confirm a GTA VI feature. Check original evidence.',
    '',
    'OBSERVED CREATOR COVERAGE',
    ...(topic.observed_coverage.length
      ? topic.observed_coverage.map((item) => `- ${item}`)
      : ['No coverage observations available.']),
    '',
    'SUGGESTED ANGLE — CREATIVE HYPOTHESIS, NOT A MEASURED GAP',
    topic.content_gap,
    '',
    'SOURCE VIDEOS — LATEST 10 IN THE AVAILABLE SAMPLE',
    'Titles are creator claims, not verified facts. The list is not comprehensive.',
  ];
  for (const [index, video] of sources.entries()) {
    lines.push(
      '',
      `${index + 1}. ${video.title}`,
      `Channel: ${video.channel.title}`,
      `Published: ${date(video.published_at)}`,
    );
    if (topic.is_demo || video.is_demo) lines.push('Synthetic demo upload — no real video URL.');
    else
      lines.push(`https://www.youtube.com/watch?v=${encodeURIComponent(video.youtube_video_id)}`);
  }
  if (!sources.length) lines.push('No source videos available.');
  lines.push(
    '',
    'YOUR EDITORIAL NOTES',
    'Working title:',
    'Your angle:',
    'Evidence to verify:',
    'Questions still open:',
    '',
    'HeistSignal is independent and is not affiliated with Rockstar Games or Take-Two Interactive.',
    '',
  );
  return lines.join('\n');
}
