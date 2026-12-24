import { Button } from "@/components/ui/button";
import { Notice } from "@/components/shared/Notice";

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <Notice
      tone="danger"
      title="Data belum bisa dimuat"
      action={<Button variant="outline" onClick={onRetry}>Coba lagi</Button>}
    >
      Periksa koneksi internet, lalu coba lagi.
    </Notice>
  );
}
