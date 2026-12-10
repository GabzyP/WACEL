import { Card } from '@/components/ui/Card';

export function LainnyaPage() {
  return (
    <section aria-label="Lainnya" className="flex flex-col gap-gutter-md">
      <Card className="p-gutter-xl flex flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-md text-on-surface">
          Lainnya
        </h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Kerangka halaman Lainnya WACEL siap diisi pada Fase 2.
        </p>
      </Card>
    </section>
  );
}
