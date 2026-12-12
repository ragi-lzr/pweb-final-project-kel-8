// Komponen bersama: kotak bergaya "jendela" komputer era 2000-an.
// Ada bilah judul mengilap dengan tombol −, ▢, ✕ (hanya hiasan, tidak bisa diklik).
// Pemakaian: <Window title="Masuk">...isi...</Window>

export function Orb({ className = 'h-5 w-5' }) {
  // Bola kecil bergradasi langit + rumput, mirip ikon aplikasi lama
  return (
    <span
      className={`inline-block shrink-0 rounded-full border border-white/80 bg-[radial-gradient(circle_at_35%_30%,#fff_0_12%,#8fd4ff_35%,#1f86e0_62%,#8fd94f_63%,#4fb52b_100%)] shadow ${className}`}
      aria-hidden="true"
    />
  );
}

function ControlDot({ children, danger = false }) {
  return (
    <span
      className={`gloss flex h-5 w-5 items-center justify-center rounded-full border border-navy/20 text-[10px] font-bold leading-none ${
        danger ? 'bg-hotpink text-white' : 'bg-white text-navy/70'
      }`}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

export default function Window({ title, children, className = '', bodyClassName = 'p-5' }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-frame bg-white shadow-[0_12px_32px_rgb(50_80_170/0.2)] ${className}`}>
      <div className="gloss flex items-center gap-2 border-b border-frame bg-[#dcebfb] px-3 py-2">
        <Orb className="h-4 w-4" />
        <span className="truncate text-sm font-semibold text-navy">{title}</span>
        <span className="ml-1 hidden tracking-[0.3em] text-navy/30 sm:inline">•••••</span>
        <span className="ml-auto flex gap-1.5">
          <ControlDot>−</ControlDot>
          <ControlDot>▢</ControlDot>
          <ControlDot danger>✕</ControlDot>
        </span>
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}
