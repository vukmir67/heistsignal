import { getDataset } from '@/lib/data';
import { RadarView } from '@/components/radar';
import { radarData } from '@/lib/ui-data';
import { EventTracker } from '@/components/event-tracker';
export const metadata = { title: 'Trend Radar' };
export default async function Radar() {
  return (
    <>
      <EventTracker event="signal_viewed" />
      <RadarView data={radarData(await getDataset())} />
    </>
  );
}
