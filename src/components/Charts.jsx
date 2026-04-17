import React from 'react';

export default function Charts({ type, data, height = 200, color = 'var(--accent-primary)' }) {
  if (type === 'bar') return <BarChart data={data} height={height} color={color} />;
  if (type === 'donut') return <DonutChart data={data} height={height} />;
  if (type === 'funnel') return <FunnelChart data={data} height={height} />;
  if (type === 'line') return <LineChart data={data} height={height} color={color} />;
  return null;
}

function BarChart({ data, height, color }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="chart-bar" style={{ height }}>
      <div className="chart-bar-bars">
        {data.map((d, i) => (
          <div key={i} className="chart-bar-item">
            <div className="chart-bar-track">
              <div
                className="chart-bar-fill"
                style={{
                  height: `${(d.value / max) * 100}%`,
                  background: d.color || `linear-gradient(180deg, ${color}, ${color}88)`,
                  animationDelay: `${i * 80}ms`,
                }}
              />
            </div>
            <span className="chart-bar-label">{d.label}</span>
          </div>
        ))}
      </div>
      <style>{barStyles}</style>
    </div>
  );
}

function DonutChart({ data, height }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const size = Math.min(height, 160);
  const r = size / 2 - 15;
  const circumference = 2 * Math.PI * r;
  let accumulated = 0;

  return (
    <div className="chart-donut" style={{ height }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {data.map((d, i) => {
          const pct = d.value / total;
          const offset = circumference * (1 - pct);
          const rotation = (accumulated / total) * 360;
          accumulated += d.value;
          return (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={12}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              style={{
                transform: `rotate(${rotation - 90}deg)`,
                transformOrigin: 'center',
                transition: 'stroke-dashoffset 0.8s ease-out',
              }}
            />
          );
        })}
        <text x="50%" y="50%" textAnchor="middle" dy="-4" fill="var(--text-primary)" fontFamily="var(--font-heading)" fontWeight="700" fontSize="1.2rem">
          {total}
        </text>
        <text x="50%" y="50%" textAnchor="middle" dy="14" fill="var(--text-dim)" fontSize="0.65rem">
          Total
        </text>
      </svg>
      <div className="chart-donut-legend">
        {data.map((d, i) => (
          <div key={i} className="chart-donut-legend-item">
            <span className="chart-donut-dot" style={{ background: d.color }} />
            <span className="chart-donut-legend-label">{d.label}</span>
            <span className="chart-donut-legend-value">{d.value}</span>
          </div>
        ))}
      </div>
      <style>{donutStyles}</style>
    </div>
  );
}

function FunnelChart({ data, height }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="chart-funnel" style={{ minHeight: height }}>
      {data.map((d, i) => (
        <div key={i} className="chart-funnel-step" style={{ animationDelay: `${i * 100}ms` }}>
          <div className="chart-funnel-bar-wrapper">
            <div
              className="chart-funnel-bar"
              style={{
                width: `${Math.max((d.value / max) * 100, 8)}%`,
                background: d.color || `linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))`,
              }}
            />
          </div>
          <div className="chart-funnel-info">
            <span className="chart-funnel-label">{d.label}</span>
            <span className="chart-funnel-value">{d.value}</span>
          </div>
        </div>
      ))}
      <style>{funnelStyles}</style>
    </div>
  );
}

function LineChart({ data, height, color }) {
  if (!data.length) return null;
  const max = Math.max(...data.map(d => d.value), 1);
  const w = 300;
  const h = height - 30;
  const points = data.map((d, i) => ({
    x: (i / (data.length - 1)) * w,
    y: h - (d.value / max) * (h - 10) - 5,
  }));
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = pathD + ` L ${w} ${h} L 0 ${h} Z`;

  return (
    <div className="chart-line" style={{ height }}>
      <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#lineGrad)" />
        <path d={pathD} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill={color} />
        ))}
      </svg>
      <div className="chart-line-labels">
        {data.map((d, i) => (
          <span key={i} className="chart-line-label">{d.label}</span>
        ))}
      </div>
      <style>{lineStyles}</style>
    </div>
  );
}

const barStyles = `
  .chart-bar-bars {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    height: calc(100% - 24px);
    padding: 0 4px;
  }
  .chart-bar-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    height: 100%;
  }
  .chart-bar-track {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: flex-end;
    border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  }
  .chart-bar-fill {
    width: 100%;
    border-radius: var(--radius-sm) var(--radius-sm) 0 0;
    min-height: 4px;
    animation: barGrow 0.6s var(--ease-out) both;
  }
  @keyframes barGrow {
    from { height: 0 !important; }
  }
  .chart-bar-label {
    font-size: 0.6rem;
    color: var(--text-dim);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
`;

const donutStyles = `
  .chart-donut {
    display: flex;
    align-items: center;
    gap: var(--space-lg);
    justify-content: center;
  }
  .chart-donut-legend {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .chart-donut-legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .chart-donut-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .chart-donut-legend-label {
    font-size: 0.75rem;
    color: var(--text-secondary);
    flex: 1;
  }
  .chart-donut-legend-value {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-primary);
  }
`;

const funnelStyles = `
  .chart-funnel {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .chart-funnel-step {
    display: flex;
    align-items: center;
    gap: var(--space-md);
    animation: fadeIn 0.4s var(--ease-out) both;
  }
  .chart-funnel-bar-wrapper {
    flex: 1;
    height: 28px;
    background: var(--bg-glass);
    border-radius: var(--radius-sm);
    overflow: hidden;
  }
  .chart-funnel-bar {
    height: 100%;
    border-radius: var(--radius-sm);
    transition: width 0.8s var(--ease-out);
  }
  .chart-funnel-info {
    display: flex;
    gap: var(--space-sm);
    min-width: 120px;
  }
  .chart-funnel-label {
    font-size: 0.75rem;
    color: var(--text-secondary);
    flex: 1;
  }
  .chart-funnel-value {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-primary);
  }
`;

const lineStyles = `
  .chart-line {
    display: flex;
    flex-direction: column;
  }
  .chart-line svg {
    flex: 1;
  }
  .chart-line-labels {
    display: flex;
    justify-content: space-between;
    padding: 4px 4px 0;
  }
  .chart-line-label {
    font-size: 0.6rem;
    color: var(--text-dim);
  }
`;
