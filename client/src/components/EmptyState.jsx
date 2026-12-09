// Komponen bersama: data kosong.
export default function EmptyState({ text = 'Belum ada data.', children }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center text-slate-500">
      <p>{text}</p>
      {children}
    </div>
  );
}
