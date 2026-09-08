import { getDataset } from '@/lib/data';
import { Generator } from '@/components/generator';
import { generationHistory } from '@/lib/ai/history';
import { hasGenerationProvider } from '@/lib/env';
export const metadata = { title: 'Content Studio' };
export default async function Generate({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const params = await searchParams;
  return (
    <Generator
      data={await getDataset()}
      initialTopic={params.topic}
      providerAvailable={hasGenerationProvider()}
      history={await generationHistory()}
    />
  );
}
