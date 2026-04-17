import React from 'react';
import MatchBadge from './MatchBadge';
import { formatRelativeTime } from '../utils/notifications';

const platformColors = {
  LinkedIn: { color: '#0A66C2', bg: 'rgba(10, 102, 194, 0.12)' },
  Naukri: { color: '#4A90D9', bg: 'rgba(74, 144, 217, 0.12)' },
  Indeed: { color: '#2164F3', bg: 'rgba(33, 100, 243, 0.12)' },
  Hirist: { color: '#FF6B35', bg: 'rgba(255, 107, 53, 0.12)' },
};

export default function JobCard({ job, matchScore, matchData, onClick, onSave, onDismiss, onApply, compact = false, saved = false }) {
  const platform = platformColors[job.platform] || { color: '#7C8DB5', bg: 'rgba(124, 141, 181, 0.1)' };
  const initial = job.company.charAt(0);

  if (compact) {
    return (
      <div className="job-card-compact card-interactive" onClick={onClick}>
        <div className="job-card-compact-left">
          <div className="company-logo" style={{ background: `${job.companyColor}22`, color: job.companyColor }}>
            {initial}
          </div>
          <div className="job-card-compact-info">
            <div className="job-card-compact-title">{job.title}</div>
            <div className="job-card-compact-company">{job.company} · {job.location}</div>
          </div>
        </div>
        <MatchBadge score={matchScore} size="sm" />
        <style>{compactStyles}</style>
      </div>
    );
  }

  return (
    <div className="job-card card card-interactive card-glow" onClick={onClick}>
      <div className="job-card-top">
        <div className="job-card-header">
          <div className="company-logo" style={{ background: `${job.companyColor}18`, color: job.companyColor, border: `1px solid ${job.companyColor}25` }}>
            {initial}
          </div>
          <div className="job-card-title-group">
            <h3 className="job-card-title">{job.title}</h3>
            <div className="job-card-company">
              {job.company}
              <span className="job-card-dot">·</span>
              <span className="job-card-industry">{job.industry}</span>
            </div>
          </div>
          <MatchBadge score={matchScore} />
        </div>

        <div className="job-card-meta">
          <span className="job-card-meta-item">📍 {job.location}</span>
          <span className="job-card-meta-item">💼 {job.experience}</span>
          <span className="job-card-meta-item">💰 {job.salaryDisplay}</span>
          <span className="job-card-meta-item job-card-worktype" data-type={job.workType.toLowerCase()}>
            {job.workType}
          </span>
        </div>

        <div className="job-card-skills">
          {matchData && matchData.matchedSkills.slice(0, 4).map(skill => (
            <span key={skill} className="tag tag-match">✓ {skill}</span>
          ))}
          {matchData && matchData.missingSkills.slice(0, 2).map(skill => (
            <span key={skill} className="tag tag-missing">{skill}</span>
          ))}
          {job.skills.length > 6 && (
            <span className="tag">+{job.skills.length - 6}</span>
          )}
        </div>
      </div>

      <div className="job-card-footer">
        <div className="job-card-footer-left">
          <span className="badge badge-neutral badge-platform" style={{ background: platform.bg, color: platform.color, borderColor: `${platform.color}30` }}>
            {job.platform}
          </span>
          <span className="text-dim" style={{ fontSize: '0.75rem' }}>
            {formatRelativeTime(job.postedAt)}
          </span>
          {job.isEasyApply && (
            <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>⚡ Easy Apply</span>
          )}
        </div>
        <div className="job-card-actions" onClick={e => e.stopPropagation()}>
          <button
            className={`btn btn-ghost btn-icon ${saved ? 'job-card-saved' : ''}`}
            onClick={onSave}
            title={saved ? 'Unsave' : 'Save'}
          >
            {saved ? '★' : '☆'}
          </button>
          <button className="btn btn-ghost btn-icon" onClick={onDismiss} title="Dismiss">✕</button>
          <button className="btn btn-primary btn-sm" onClick={onApply}>Apply →</button>
        </div>
      </div>

      <style>{cardStyles}</style>
    </div>
  );
}

const cardStyles = `
  .job-card {
    padding: var(--space-lg);
    display: flex;
    flex-direction: column;
    gap: var(--space-md);
  }

  .job-card-header {
    display: flex;
    align-items: flex-start;
    gap: var(--space-md);
  }

  .job-card-title-group {
    flex: 1;
    min-width: 0;
  }

  .job-card-title {
    font-family: var(--font-heading);
    font-size: 1rem;
    font-weight: 600;
    color: var(--text-primary);
    margin-bottom: 2px;
  }

  .job-card-company {
    font-size: 0.8125rem;
    color: var(--text-secondary);
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }

  .job-card-dot {
    color: var(--text-dim);
  }

  .job-card-industry {
    color: var(--text-dim);
    font-size: 0.75rem;
  }

  .job-card-meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-sm);
  }

  .job-card-meta-item {
    font-size: 0.8125rem;
    color: var(--text-secondary);
    white-space: nowrap;
  }

  .job-card-worktype {
    padding: 1px 8px;
    border-radius: var(--radius-full);
    font-size: 0.75rem;
    font-weight: 500;
  }

  .job-card-worktype[data-type="remote"] {
    background: rgba(0, 184, 148, 0.1);
    color: var(--accent-success);
  }
  .job-card-worktype[data-type="hybrid"] {
    background: rgba(108, 92, 231, 0.1);
    color: var(--accent-primary-light);
  }
  .job-card-worktype[data-type="onsite"] {
    background: rgba(253, 203, 110, 0.1);
    color: var(--accent-warm-light);
  }

  .job-card-skills {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-xs);
  }

  .job-card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: var(--space-sm);
    border-top: 1px solid var(--border-glass);
    gap: var(--space-sm);
  }

  .job-card-footer-left {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    flex-wrap: wrap;
  }

  .job-card-actions {
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    flex-shrink: 0;
  }

  .job-card-saved {
    color: var(--accent-warm) !important;
  }

  @media (max-width: 600px) {
    .job-card { padding: var(--space-md); }
    .job-card-header { flex-wrap: wrap; }
    .job-card-footer { flex-direction: column; align-items: flex-start; }
    .job-card-actions { width: 100%; justify-content: flex-end; }
  }
`;

const compactStyles = `
  .job-card-compact {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-sm) var(--space-md);
    border-radius: var(--radius-md);
    background: var(--bg-glass);
    border: 1px solid var(--border-glass);
    cursor: pointer;
    transition: all var(--duration-fast) var(--ease-out);
    gap: var(--space-md);
  }

  .job-card-compact:hover {
    background: var(--bg-glass-hover);
    border-color: var(--border-glass-hover);
  }

  .job-card-compact-left {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    min-width: 0;
    flex: 1;
  }

  .job-card-compact .company-logo {
    width: 32px;
    height: 32px;
    font-size: 0.8rem;
    border-radius: var(--radius-sm);
  }

  .job-card-compact-info {
    min-width: 0;
  }

  .job-card-compact-title {
    font-size: 0.8125rem;
    font-weight: 500;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .job-card-compact-company {
    font-size: 0.6875rem;
    color: var(--text-dim);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;
