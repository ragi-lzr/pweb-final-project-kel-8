// Person C - lencana status pesanan.
// Label diambil dari STATUS_INFO milik Person D agar tulisannya sama dengan dashboard.
import { STATUS_INFO } from '../dashboard/statusInfo.js';

const BADGE_CLASS = {
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_CLASS[status] ?? 'bg-slate-100 text-slate-700'}`}>
      {STATUS_INFO[status]?.label ?? status}
    </span>
  );
}
