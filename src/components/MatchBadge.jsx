import React from 'react';
import { getMatchColor } from '../utils/matcher';

export default function MatchBadge({ score, size = 'md' }) {
  const { color, bg, label } = getMatchColor(score);

  const sizes = {
    sm: { width: 36, height: 36, fontSize: '0.7rem', strokeWidth: 3, r: 14 },
    md: { width: 48, height: 48, fontSize: '0.8rem', strokeWidth: 3.5, r: 19 },
    lg: { width: 72, height: 72, fontSize: '1.1rem', strokeWidth: 4, r: 30 },
    xl: { width: 100, height: 100, fontSize: '1.5rem', strokeWidth: 5, r: 42 },
  };

  const s = sizes[size];
  const circumference = 2 * Math.PI * s.r;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="match-badge" title={`${label}: ${score}% match`}>
      <svg width={s.width} height={s.height} viewBox={`0 0 ${s.width} ${s.height}`}>
        <circle
          cx={s.width / 2}
          cy={s.height / 2}
          r={s.r}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={s.strokeWidth}
        />
        <circle
          cx={s.width / 2}
          cy={s.height / 2}
          r={s.r}
          fill="none"
          stroke={color}
          strokeWidth={s.strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)', transform: 'rotate(-90deg)', transformOrigin: 'center' }}
        />
      </svg>
      <span
        className="match-badge-label"
        style={{ fontSize: s.fontSize, color }}
      >
        {score}%
      </span>

      <style>{`
        .match-badge {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .match-badge-label {
          position: absolute;
          font-family: var(--font-heading);
          font-weight: 700;
        }
      `}</style>
    </div>
  );
}
