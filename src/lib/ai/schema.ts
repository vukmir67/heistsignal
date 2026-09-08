import { z } from 'zod';
export const ContentPackSchema = z.object({
  primary_title: z.string(),
  alternative_titles: z.array(z.string()).length(5),
  thumbnail_concept: z.string(),
  thumbnail_text: z.array(z.string()).length(3),
  opening_hook: z.string(),
  video_thesis: z.string(),
  outline: z.array(
    z.object({
      section: z.string(),
      talking_points: z.array(z.string()),
      suggested_visual: z.string(),
    }),
  ),
  key_evidence: z.array(z.string()),
  uncertainties: z.array(z.string()),
  short_script: z.string(),
  x_post: z.string(),
  youtube_description: z.string(),
});
export type ContentPack = z.infer<typeof ContentPackSchema>;
