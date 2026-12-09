// Person D — penjualan per kategori, dengan bar sederhana sebagai pembanding
import { formatRupiah } from '../../services/api.js';

export default function CategoryTable({ data }) {
  const maxRevenue = Math.max(...data.map((item) => item.revenue), 1);

  return (
    <ul className="space-y-3">
      {data.map((category) => (
        <li key={category.categoryId}>
          <div className="flex justify-between text-sm">
            <span className="font-medium">{category.name}</span>
            <span className="text-slate-600">
              {category.quantity} item · {formatRupiah(category.revenue)}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-emerald-500"
              style={{ width: `${(category.revenue / maxRevenue) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
