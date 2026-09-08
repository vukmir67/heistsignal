import { getDataset } from '@/lib/data';
import { RadarView } from '@/components/radar';
import { radarData } from '@/lib/ui-data';
import { EventTracker } from '@/components/event-tracker';
import { DashboardResearch } from '@/components/dashboard-research';
export const metadata = { title: 'Overview' };
export default async function Dashboard() {
  const data = await getDataset();
  return (
    <>
      <EventTracker event="signal_viewed" />
      <RadarView data={radarData(data)} overview />
      <DashboardResearch data={data} />
    </>
  );
}
