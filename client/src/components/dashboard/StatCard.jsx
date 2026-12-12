// Person D — kartu statistik dashboard, berupa ubin bergradasi yang mengilap.
// Contoh: <StatCard label="Omzet" value={formatRupiah(revenue)} tone="pink" />
const TONES = {
  pink: 'from-[#ff9ccf] to-[#ff3d9a]',
  aqua: 'from-[#9ad9ff] to-[#1f86e0]',
  lilac: 'from-[#d4c2ff] to-[#8a63f0]',
  grass: 'from-[#c6f29a] to-[#4fb52b]',
};

export default function StatCard({ label, value, hint, tone = 'aqua' }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/70 bg-gradient-to-b p-4 text-white shadow-[0_10px_24px_rgb(70_110_200/0.22)] ${TONES[tone] ?? TONES.aqua}`}
    >
      {/* Kilap kaca di separuh atas kartu */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/25" aria-hidden="true" />
      <p className="relative text-xs font-bold uppercase tracking-wider [text-shadow:0_1px_1px_rgb(0_0_0/0.2)]">{label}</p>
      <p className="relative mt-2 whitespace-nowrap font-display text-2xl xl:text-[1.7rem] [text-shadow:0_2px_3px_rgb(0_0_0/0.2)]">{value}</p>
      {hint && <p className="relative mt-1 text-xs text-white/90">{hint}</p>}
    </div>
  );
}
