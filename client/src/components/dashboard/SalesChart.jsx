// Person D — grafik omzet per hari / per bulan
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatRupiah } from '../../services/api.js';

// 120000 → "120rb" agar label sumbu Y tidak terlalu panjang
function shortRupiah(value) {
  if (value >= 1_000_000) return `${value / 1_000_000}jt`;
  if (value >= 1_000) return `${value / 1_000}rb`;
  return String(value);
}

export default function SalesChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="period" tick={{ fontSize: 11 }} />
        <YAxis tickFormatter={shortRupiah} tick={{ fontSize: 12 }} />
        <Tooltip
          formatter={(value) => [formatRupiah(value), 'Omzet']}
          labelFormatter={(period, payload) => `${period} · ${payload?.[0]?.payload.orders ?? 0} order`}
        />
        <Bar dataKey="revenue" fill="#059669" radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
