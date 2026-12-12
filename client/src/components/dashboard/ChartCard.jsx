// Person D — bingkai untuk grafik/tabel dashboard, berbentuk "jendela".
import Window from '../Window.jsx';

export default function ChartCard({ title, subtitle, children }) {
  return (
    <Window title={title} bodyClassName="p-4">
      {subtitle && <p className="text-xs text-navy/80">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </Window>
  );
}
