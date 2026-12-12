// Komponen bersama: data kosong.
export default function EmptyState({ text = 'Belum ada data.', children }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-frame bg-white/85 px-4 py-10 text-center text-navy/80">
      <p className="mb-1 text-2xl text-hotpink" aria-hidden="true">✦</p>
      <p>{text}</p>
      {children}
    </div>
  );
}
