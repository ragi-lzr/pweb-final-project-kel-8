// Komponen bersama: keadaan memuat.
export default function LoadingState({ text = 'Memuat data...' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-emerald-600" />
      {text}
    </div>
  );
}
