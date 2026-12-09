// Person D — tabel produk terlaris
import { formatRupiah } from '../../services/api.js';

export default function TopProductsTable({ data }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase text-slate-500">
          <tr>
            <th className="py-2 pr-2">#</th>
            <th className="py-2 pr-2">Produk</th>
            <th className="py-2 pr-2 text-right">Terjual</th>
            <th className="py-2 text-right">Omzet</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.map((product, index) => (
            <tr key={product.productId}>
              <td className="py-2 pr-2 text-slate-400">{index + 1}</td>
              <td className="py-2 pr-2">
                <p className="font-medium">{product.name}</p>
                <p className="text-xs text-slate-500">{product.categoryName}</p>
              </td>
              <td className="py-2 pr-2 text-right">{product.quantity}</td>
              <td className="py-2 text-right">{formatRupiah(product.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
