import { Card } from '@/components/ui/Card';

export function EtalasePage() {
  return (
    <section aria-label="Etalase" className="flex flex-col gap-gutter-md">
      <Card className="p-gutter-xl flex flex-col gap-gutter-xs">
        <h2 className="font-headline text-headline-md text-on-surface">
          Etalase
        </h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Kerangka halaman Etalase WACEL siap diisi pada Fase 2.
        </p>
      </Card>
    </section>
  );
}
