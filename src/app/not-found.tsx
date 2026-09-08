import { Brand } from '@/components/brand';
import { EmptyState } from '@/components/radar';
export default function NotFound() {
  return (
    <main id="main-content" className="legal-page">
      <Brand />
      <EmptyState
        title="This signal isn’t here."
        body="The page may have moved, or this topic is outside your available signals."
        href="/radar"
        label="Back to radar"
      />
    </main>
  );
}
