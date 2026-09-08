import { getDataset } from '@/lib/data';
import { CompetitorsView } from '@/components/competitors';
export const metadata = { title: 'Competitors' };
export default async function Competitors() {
  return <CompetitorsView data={await getDataset()} />;
}
