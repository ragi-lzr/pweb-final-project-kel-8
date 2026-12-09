// Komponen bersama: judul halaman + catatan pemilik (hapus catatan "owner" saat halaman jadi).
export default function PageHeader({ title, owner, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {owner && <p className="text-sm text-slate-500">TODO {owner}: halaman ini masih kerangka.</p>}
      </div>
      {children}
    </div>
  );
}
