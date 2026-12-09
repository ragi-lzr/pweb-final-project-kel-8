// Person D — filter dashboard: rentang tanggal, kategori, dan pengelompokan grafik
export default function DashboardFilter({ filter, onChange, onReset, categories }) {
  // Satu handler untuk semua input: atribut name menentukan field yang diubah
  function handleChange(event) {
    onChange({ ...filter, [event.target.name]: event.target.value });
  }

  const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';

  return (
    <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-5">
      <label className="text-sm">
        <span className="mb-1 block text-slate-600">Dari tanggal</span>
        <input type="date" name="from" value={filter.from} onChange={handleChange} className={inputClass} />
      </label>
      <label className="text-sm">
        <span className="mb-1 block text-slate-600">Sampai tanggal</span>
        <input type="date" name="to" value={filter.to} onChange={handleChange} className={inputClass} />
      </label>
      <label className="text-sm">
        <span className="mb-1 block text-slate-600">Kategori</span>
        <select
          name="categoryId"
          value={filter.categoryId}
          onChange={handleChange}
          disabled={categories === null}
          className={inputClass}
        >
          <option value="">{categories === null ? 'Belum tersedia' : 'Semua kategori'}</option>
          {categories?.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        <span className="mb-1 block text-slate-600">Grafik per</span>
        <select name="groupBy" value={filter.groupBy} onChange={handleChange} className={inputClass}>
          <option value="day">Hari</option>
          <option value="month">Bulan</option>
        </select>
      </label>
      <div className="flex items-end">
        <button
          type="button"
          onClick={onReset}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
        >
          Reset filter
        </button>
      </div>
    </div>
  );
}
