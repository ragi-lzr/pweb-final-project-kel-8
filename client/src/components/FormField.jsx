// Komponen bersama: input berlabel + pesan error per field dari API.
// Pemakaian: <FormField label="Email" name="email" type="email" value={email}
//              onChange={(e) => setEmail(e.target.value)} error={fieldErrors.email} />
export default function FormField({ label, name, error, ...inputProps }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500 ${
          error ? 'border-red-400' : 'border-slate-300'
        }`}
        {...inputProps}
      />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

// Mengubah errors API [{ field, message }] menjadi { email: 'pesan', ... }
export function toFieldErrors(errors = []) {
  const result = {};
  for (const item of errors) {
    if (item.field && !result[item.field]) result[item.field] = item.message;
  }
  return result;
}
