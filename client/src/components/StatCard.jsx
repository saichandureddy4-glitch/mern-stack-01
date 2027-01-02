const accents = {
  violet: 'bg-brand-100 text-brand-700',
  teal: 'bg-teal-50 text-teal-700',
  amber: 'bg-amber-50 text-amber-800',
};

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'violet' }) {
  return (
    <div className="stat-card surface">
      {Icon && <span className={'stat-icon ' + accents[accent]}><Icon size={20} strokeWidth={1.8} /></span>}
      <div className="min-w-0">
        <p className="stat-label">{title}</p>
        <p className="stat-value tabular-nums">{value}</p>
        {subtitle && <p className="stat-subtitle">{subtitle}</p>}
      </div>
    </div>
  );
}
