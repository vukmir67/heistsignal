import 'server-only';
import { currentUser } from '@/lib/auth';
import { adminClient, checked } from '@/lib/supabase/server';
import { ContentPackSchema } from './schema';
export async function generationHistory() {
  const user = await currentUser();
  if (!user) return [];
  try {
    const records =
      checked(
        await adminClient()
          .from('content_generations')
          .select('id,output,created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
      ) || [];
    return records.flatMap((record) => {
      const pack = ContentPackSchema.safeParse(record.output);
      return pack.success
        ? [{ id: record.id, pack: pack.data, created_at: record.created_at }]
        : [];
    });
  } catch {
    return [];
  }
}
