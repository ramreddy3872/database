const STATUS_COLORS = {
  delivered: '#059669',
  shipped: '#0284c7',
  processing: '#6366f1',
  pending: '#d97706',
  cancelled: '#dc2626',
};

const BAR_COLORS = ['#2563eb', '#0ea5e9', '#4f46e5', '#059669', '#d97706', '#7c3aed'];

export function RevenueByCategoryChart({ data = [] }) {
  if (!data.length) {
    return <div className="empty-state">No category revenue data recorded yet.</div>;
  }

  const maxRevenue = Math.max(...data.map((d) => Number(d.revenue) || 0), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {data.map((item, idx) => {
        const revenue = Number(item.revenue) || 0;
        const widthPct = Math.max((revenue / maxRevenue) * 100, revenue > 0 ? 6 : 2);
        const color = BAR_COLORS[idx % BAR_COLORS.length];

        return (
          <div key={item.category}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '13px',
                marginBottom: '6px',
              }}
            >
              <span style={{ fontWeight: 600 }}>{item.category}</span>
              <span className="tabular" style={{ color: '#475569' }}>
                ${revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                <span style={{ color: '#94a3b8' }}>({item.orderCount} orders)</span>
              </span>
            </div>
            <div
              style={{
                height: '10px',
                background: '#f1f5f9',
                borderRadius: '999px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${widthPct}%`,
                  height: '100%',
                  background: color,
                  borderRadius: '999px',
                  transition: 'width 0.35s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function OrderStatusDonutChart({ data = [] }) {
  const total = data.reduce((sum, item) => sum + Number(item.count || 0), 0);

  if (total === 0) {
    return <div className="empty-state">No orders placed yet.</div>;
  }

  const size = 164;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0' }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {data.map((item) => {
            const count = Number(item.count || 0);
            const fraction = count / total;
            const dashLength = fraction * circumference;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += dashLength;

            return (
              <circle
                key={item.status}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={STATUS_COLORS[item.status] || '#64748b'}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${circumference - dashLength}`}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
          })}
          <text
            x="50%"
            y="48%"
            textAnchor="middle"
            dominantBaseline="middle"
            style={{ fontSize: '22px', fontWeight: 700, fill: '#0f172a' }}
          >
            {total}
          </text>
          <text
            x="50%"
            y="63%"
            textAnchor="middle"
            dominantBaseline="middle"
            style={{ fontSize: '11px', fontWeight: 500, fill: '#64748b' }}
          >
            Total Orders
          </text>
        </svg>
      </div>

      <div className="chart-legend">
        {data.map((item) => (
          <div key={item.status} className="legend-item">
            <div className="legend-left">
              <span
                className="legend-swatch"
                style={{ background: STATUS_COLORS[item.status] || '#64748b' }}
              />
              <span>{item.status}</span>
            </div>
            <span className="tabular" style={{ fontWeight: 600 }}>
              {item.count} ({Math.round((Number(item.count) / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
