import { Card, PageHeader } from "@/components/shell";

export default function AttributionPage() {
  return (
    <div>
      <PageHeader title="Attribution" subtitle="Cross-platform ROAS tidak dijumlahkan secara naif." />
      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <div className="text-xs text-zinc-500">Platform ROAS</div>
          <p className="mt-2 text-sm text-zinc-400">Konversi sesuai model atribusi native masing-masing platform.</p>
        </Card>
        <Card>
          <div className="text-xs text-zinc-500">Blended ROAS</div>
          <p className="mt-2 text-sm text-zinc-400">Hanya jika revenue workspace tidak double-count. Belum diaktifkan tanpa sumber CRM.</p>
        </Card>
        <Card>
          <div className="text-xs text-zinc-500">CRM Revenue ROAS</div>
          <p className="mt-2 text-sm text-zinc-400">Menunggu integrasi revenue. Jangan samakan dengan purchase_roas Meta.</p>
        </Card>
      </div>
    </div>
  );
}
