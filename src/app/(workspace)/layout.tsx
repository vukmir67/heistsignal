import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
import { getDataset } from '@/lib/data';
import { ResearchTools } from '@/components/webmcp';
import { radarData } from '@/lib/ui-data';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const data = await getDataset();
  return (
    <Shell
      demo={data.mode === 'demo'}
      admin={data.is_admin}
      email={data.email}
      plan={data.plan}
      reviewUntil={data.reviewUntil}
    >
      <ResearchTools data={radarData(data)} />
      {children}
    </Shell>
  );
}
