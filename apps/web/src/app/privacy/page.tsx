export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-sm text-zinc-300">
      <h1 className="font-display text-4xl text-white">Privacy Policy</h1>
      <p className="mt-4">AdsCenter menyimpan token iklan terenkripsi (AES-256-GCM), tidak menampilkan raw token di UI, dan hanya mengambil data owned ads atas izin OAuth user. Data kompetitor hanya dari API/public library resmi.</p>
      <p className="mt-2">Hapus akun/workspace menghapus data terhubung sesuai retensi paket. Hubungi support untuk permintaan penghapusan.</p>
    </main>
  );
}
