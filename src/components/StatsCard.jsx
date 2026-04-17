import React from 'react';

export default function StatsCard({ icon, value, label, trend, trendUp, color, delay = 0 }) {
  return (
    <div className="stats-card glass animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="stats-card-top">
        <div className="stats-card-icon" style={{ background: color ? `${color}15` : undefined, color: color || 'var(--accent-primary-light)' }}>
          {icon}
        </div>
        {trend !== undefined && (
          <span className={`stats-card-trend ${trendUp ? 'up' : 'down'}`}>
            {trendUp ? '↑' : '↓'} {trend}%
          </span>
        )}
      </div>
      <div className="stats-card-value">{value}</div>
      <div className="stats-card-label">{label}</div>

      <style>{`
        .stats-card {
          padding: var(--space-lg);
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        .stats-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .stats-card-icon {
          width: 40px;
          height: 40px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.25rem;
          background: var(--accent-primary-glow);
        }

        .stats-card-trend {
          font-size: 0.75rem;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: var(--radius-full);
        }

        .stats-card-trend.up {
          color: var(--accent-success);
          background: rgba(0, 184, 148, 0.1);
        }

        .stats-card-trend.down {
          color: var(--accent-danger);
          background: rgba(255, 107, 107, 0.1);
        }

        .stats-card-value {
          font-family: var(--font-heading);
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--text-primary);
          line-height: 1;
          animation: countUp 0.6s var(--ease-out) both;
        }

        .stats-card-label {
          font-size: 0.8125rem;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
}
