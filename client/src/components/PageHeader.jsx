// Komponen bersama: judul halaman + catatan pemilik (hapus catatan "owner" saat halaman jadi).
// Gaya judul (font & gradasi biru mengilap) diatur global untuk <h1> di index.css.
export default function PageHeader({ title, owner, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-3xl">{title}</h1>
        {owner && <p className="text-sm text-navy/80">TODO {owner}: halaman ini masih kerangka.</p>}
      </div>
      {children}
    </div>
  );
}
