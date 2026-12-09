// Person D — grafik batang jumlah order per status
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { STATUS_INFO } from './statusInfo.js';

export default function StatusChart({ data }) {
  // Ubah kode status (PENDING) menjadi label yang mudah dibaca (Menunggu)
  const rows = data.map((item) => ({ ...item, label: STATUS_INFO[item.status]?.label ?? item.status }));

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip formatter={(value) => [value, 'Order']} />
        {/* Animasi dimatikan agar grafik tidak "bergerak" setiap auto-refresh */}
        <Bar dataKey="count" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {rows.map((row) => (
            <Cell key={row.status} fill={STATUS_INFO[row.status]?.color ?? '#64748b'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
