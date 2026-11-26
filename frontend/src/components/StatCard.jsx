export default function StatCard({ label, value, meta, icon: Icon, tone = 'blue' }) {
  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value tabular">{value}</div>
        {meta ? <div className="stat-meta">{meta}</div> : null}
      </div>
      {Icon ? (
        <div className={`stat-icon ${tone}`}>
          <Icon size={21} />
        </div>
      ) : null}
    </div>
  );
}
