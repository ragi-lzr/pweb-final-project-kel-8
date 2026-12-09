// Komponen bersama: menampilkan pesan error & daftar errors validasi dari API.
// Pemakaian: <ErrorAlert error={error} onRetry={load} />
export default function ErrorAlert({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
      <p className="font-medium">{error.message}</p>
      {error.errors?.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-sm">
          {error.errors.map((item) => (
            <li key={`${item.field}-${item.message}`}>{item.message}</li>
          ))}
        </ul>
      )}
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-3 text-sm font-medium underline">
          Coba lagi
        </button>
      )}
    </div>
  );
}
