import 'server-only';
import { adminClient, checked } from '@/lib/supabase/server';
import { PLANS } from '@/config/plans';
import type { Plan } from '@/types/domain';
import type { DbProfile } from '@/types/database';
import { AppError } from '@/lib/auth';

export type GenerationProfile = Pick<
  DbProfile,
  'id' | 'name' | 'content_type' | 'upload_frequency' | 'topics_of_interest' | 'subscriber_range'
>;
export async function generationProfiles(userId: string, plan: Plan): Promise<GenerationProfile[]> {
  return (
    checked(
      await adminClient()
        .from('profiles')
        .select('id,name,content_type,upload_frequency,topics_of_interest,subscriber_range')
        .eq('user_id', userId)
        .order('created_at')
        .limit(PLANS[plan].profiles),
    ) || []
  );
}
export function selectGenerationProfile(profiles: GenerationProfile[], id?: string) {
  const profile = id ? profiles.find((entry) => entry.id === id) : profiles[0];
  if (!profile)
    throw new AppError(
      'Choose a creator profile available in your current plan. You can manage profiles in Settings.',
      403,
    );
  return profile;
}
