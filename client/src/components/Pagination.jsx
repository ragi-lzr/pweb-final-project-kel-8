// Komponen bersama: navigasi halaman untuk respons berbentuk { data, meta }.
// Pemakaian: <Pagination meta={result.meta} onChange={setPage} />
export default function Pagination({ meta, onChange }) {
  if (!meta || meta.totalPages <= 1) return null;

  const { page, totalPages, total } = meta;
  const buttonClass = 'rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-slate-500">
        Halaman {page} dari {totalPages} ({total} data)
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} className={buttonClass}>
          Sebelumnya
        </button>
        <button type="button" onClick={() => onChange(page + 1)} disabled={page >= totalPages} className={buttonClass}>
          Berikutnya
        </button>
      </div>
    </div>
  );
}
