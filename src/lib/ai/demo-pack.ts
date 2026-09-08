import type { Topic } from '@/types/domain';
import type { ContentPack } from './schema';
export function demoPack(topic: Topic, angle = 'Evidence-first analysis'): ContentPack {
  const name = topic.name;
  return {
    primary_title: `GTA 6 ${name}: What We Can Actually Say`,
    alternative_titles: [
      `The ${name} Debate: Evidence vs Speculation`,
      `GTA 6 ${name} — The Questions That Matter`,
      `Before You Believe That ${name} Claim…`,
      `${name}: A Closer Look at the Conversation`,
      `Why Creators Are Talking About ${name}`,
    ],
    thumbnail_concept:
      'An original, simple split composition: a magnifying glass over a generic evidence checklist on one side, a large question mark on the other. Use your own assets; avoid unlicensed game artwork. Keep the uncertainty visible.',
    thumbnail_text: ['FACT OR THEORY?', 'LOOK CLOSER', 'WHAT WE KNOW'],
    opening_hook: `Everyone has a take on ${name.toLowerCase()}. But which parts can we actually back up? Before we repeat another claim, let’s separate what a source shows, what creators infer, and what we still do not know.`,
    video_thesis: `Use ${angle.toLowerCase()} to help viewers understand the discussion around ${name.toLowerCase()} without turning an interpretation into a confirmed GTA VI feature.`,
    outline: [
      {
        section: '0:00 — The question',
        talking_points: [
          `Introduce the discussion around ${name}.`,
          'State that this draft uses synthetic demo analytics and needs verified sources before publication.',
        ],
        suggested_visual: 'Original question card; no copied thumbnails.',
      },
      {
        section: '0:35 — Follow the sources',
        talking_points: [
          'Locate the original source behind each claim.',
          'Check its date, context, and whether it comes from an authoritative source.',
        ],
        suggested_visual: 'A source checklist with links and dates.',
      },
      {
        section: '2:00 — What is observable?',
        talking_points: [
          'Present only details independently checked in authorized source material.',
          'Keep visible evidence separate from interpretation.',
        ],
        suggested_visual: 'Your own annotated notes; only use footage you are entitled to use.',
      },
      {
        section: '4:00 — What remains uncertain?',
        talking_points: [
          'Explain plausible interpretations without asserting a mechanic exists.',
          'Show what evidence would change the conclusion.',
        ],
        suggested_visual: 'Three columns: observed, inferred, unknown.',
      },
      {
        section: '6:00 — A useful takeaway',
        talking_points: [
          'Recap the strongest verified observations.',
          'Ask viewers which question deserves the next evidence-led investigation.',
        ],
        suggested_visual: 'A concise recap card and source list.',
      },
    ],
    key_evidence: [
      `DEMO ONLY: synthetic score ${topic.score.total}/100.`,
      `DEMO ONLY: ${topic.video_count} sample videos and ${topic.breakout_count} synthetic breakouts.`,
      `Claim classification in this sample: ${topic.confidence}.`,
      'No official game-feature evidence was supplied. Replace demo examples with verified research before publication.',
    ],
    uncertainties: [
      'This is a deterministic sample content pack based on synthetic data, not an AI-generated live research result.',
      'Topic names and creator video titles are not confirmation of gameplay mechanics.',
      'Do not present any feature, release detail, map location, or rumor as confirmed without an authoritative source.',
    ],
    short_script: `Everyone is talking about ${name.toLowerCase()} in GTA 6. Before you repeat the most exciting claim, ask three questions. Where did it come from? What does the original source actually show? And which part is somebody’s interpretation? A video title is not confirmation, and lots of views do not make a rumor true. Start with the original material, label what you can observe, and keep your theories separate. That makes for a much more useful conversation. Which claim should we trace back to its source next?`,
    x_post: `Taking a closer look at the ${name.toLowerCase()} conversation: what is observable, what is interpretation, and what still needs a source. Views are not verification.`,
    youtube_description: `An evidence-first look at ${name.toLowerCase()} in the GTA VI creator conversation.\n\nDRAFT — created from a synthetic HeistSignal sample. Verify all source material before publishing.\n\nIn this video: the core question, source checks, observations, interpretations, and remaining uncertainties.\n\nSources: add independently verified original sources here before publication.\n\nIndependent commentary. Not affiliated with Rockstar Games or Take-Two Interactive.`,
  };
}
