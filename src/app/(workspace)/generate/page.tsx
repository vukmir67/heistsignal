import { getDataset } from '@/lib/data';
import { Generator } from '@/components/generator';
import { generationHistory } from '@/lib/ai/history';
import { hasGenerationProvider } from '@/lib/env';
import { currentUser } from '@/lib/auth';
import { generationProfiles } from '@/lib/ai/profiles';
export const metadata = { title: 'Content Studio' };
export default async function Generate({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const params = await searchParams;
  const data = await getDataset();
  const user = await currentUser();
  return (
    <Generator
      data={data}
      initialTopic={params.topic}
      providerAvailable={hasGenerationProvider()}
      history={await generationHistory()}
      profiles={user ? await generationProfiles(user.id, data.plan) : []}
    />
  );
}
