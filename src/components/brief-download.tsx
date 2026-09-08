'use client';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';

export function BriefDownload({ text, filename }: { text: string; filename: string }) {
  function download() {
    let url: string | undefined;
    let anchor: HTMLAnchorElement | undefined;
    try {
      url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
    } catch {
      toast.error('The brief could not be downloaded. Please try again.');
    } finally {
      anchor?.remove();
      if (url) {
        const objectUrl = url;
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
    }
  }
  return (
    <Button variant="outline" onClick={download}>
      <Download size={15} />
      Download research brief
    </Button>
  );
}
