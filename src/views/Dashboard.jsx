import React, { useMemo } from 'react';
import StatsCard from '../components/StatsCard';
import MatchBadge from '../components/MatchBadge';
import Charts from '../components/Charts';
import JobCard from '../components/JobCard';
import { mockJobs } from '../data/mockJobs';
import { mockResume } from '../data/mockResume';
import { calculateMatch } from '../utils/matcher';
import { getApplicationStats } from '../utils/storage';
import { getNextDigestTime } from '../utils/notifications';

export default function Dashboard({ onNavigate, onSelectJob }) {
  const jobsWithMatch = useMemo(() => {
    return mockJobs.map(job => ({
      ...job,
      match: calculateMatch(job, mockResume),
    })).sort((a, b) => b.match.total - a.match.total);
  }, []);

  const recentJobs = jobsWithMatch.filter(j => j.daysAgo <= 3);
  const topMatches = jobsWithMatch.slice(0, 5);
  const stats = getApplicationStats();
  const nextDigest = getNextDigestTime();

  const avgMatch = Math.round(recentJobs.reduce((s, j) => s + j.match.total, 0) / (recentJobs.length || 1));

  const skillDemand = useMemo(() => {
    const counts = {};
    recentJobs.forEach(j => j.skills.forEach(s => { counts[s] = (counts[s] || 0) + 1; }));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, value]) => ({ label, value, color: 'linear-gradient(180deg, #6C5CE7, #A29BFE)' }));
  }, [recentJobs]);

  const pipelineData = [
    { label: 'Applied', value: stats.applied, color: '#6C5CE7' },
    { label: 'Screening', value: stats.screening, color: '#00CEC9' },
    { label: 'Interview', value: stats.interview, color: '#55EFC4' },
    { label: 'Offer', value: stats.offer, color: '#00B894' },
    { label: 'Rejected', value: stats.rejected, color: '#FF6B6B' },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="page-enter">
      {/* Hero */}
      <div className="dash-hero glass-accent animate-fade-in">
        <div className="dash-hero-content">
          <h1>{greeting}, {mockResume.name.split(' ')[0]} 👋</h1>
          <p className="dash-hero-subtitle">
            {recentJobs.length} new matches found in the last 3 days · Next digest at <strong>{nextDigest.label}</strong>
          </p>
          <div className="dash-hero-actions">
            <button className="btn btn-primary" onClick={() => onNavigate('jobs')}>
              Browse Jobs →
            </button>
            <button className="btn btn-secondary" onClick={() => onNavigate('ai-tools')}>
              ✦ AI Tools
            </button>
          </div>
        </div>
        <div className="dash-hero-score">
          <MatchBadge score={avgMatch} size="xl" />
          <span className="dash-hero-score-label">Avg Match</span>
        </div>
      </div>

      {/* Stats Row */}
      <div className="bento-grid" style={{ marginTop: 'var(--space-lg)', gridAutoRows: 'auto' }}>
        <StatsCard icon="🔍" value={recentJobs.length} label="New Matches (3 days)" trend={12} trendUp={true} color="#6C5CE7" delay={100} />
        <StatsCard icon="📨" value={stats.total || 0} label="Total Applications" color="#00CEC9" delay={200} />
        <StatsCard icon="💬" value={stats.interview || 0} label="Interviews" trend={stats.interview > 0 ? 8 : 0} trendUp={true} color="#55EFC4" delay={300} />
        <StatsCard icon="⚡" value={`${avgMatch}%`} label="Avg Match Score" color="#A29BFE" delay={400} />
      </div>

      {/* Two Column Section */}
      <div className="dash-two-col">
        {/* Top Matches */}
        <div className="glass-static animate-fade-in stagger-3" style={{ padding: 'var(--space-lg)' }}>
          <div className="card-header">
            <h3 className="card-title">🏆 Top Matches Today</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('jobs')}>View all</button>
          </div>
          <div className="dash-top-list">
            {topMatches.map(job => (
              <JobCard
                key={job.id}
                job={job}
                matchScore={job.match.total}
                compact
                onClick={() => onSelectJob(job)}
              />
            ))}
          </div>
        </div>

        {/* Skill Demand */}
        <div className="glass-static animate-fade-in stagger-4" style={{ padding: 'var(--space-lg)' }}>
          <div className="card-header">
            <h3 className="card-title">📊 Skill Demand</h3>
            <span className="text-dim" style={{ fontSize: '0.75rem' }}>From recent jobs</span>
          </div>
          <Charts type="bar" data={skillDemand} height={200} />
        </div>
      </div>

      {/* Pipeline */}
      <div className="glass-static animate-fade-in stagger-5" style={{ padding: 'var(--space-lg)', marginTop: 'var(--space-md)' }}>
        <div className="card-header">
          <h3 className="card-title">📋 Application Pipeline</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('applications')}>Manage →</button>
        </div>
        {stats.total > 0 ? (
          <Charts type="funnel" data={pipelineData} height={180} />
        ) : (
          <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
            <div className="empty-state-icon">🚀</div>
            <h3>No applications yet</h3>
            <p>Start browsing jobs and applying to see your pipeline here.</p>
          </div>
        )}
      </div>

      <style>{`
        .dash-hero {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-xl) var(--space-2xl);
          border-radius: var(--radius-xl);
          gap: var(--space-xl);
          position: relative;
          overflow: hidden;
        }

        .dash-hero::before {
          content: '';
          position: absolute;
          top: -50%;
          right: -20%;
          width: 300px;
          height: 300px;
          background: radial-gradient(circle, rgba(108, 92, 231, 0.15) 0%, transparent 70%);
          border-radius: 50%;
          filter: blur(40px);
          pointer-events: none;
        }

        .dash-hero h1 {
          font-size: 1.75rem;
          margin-bottom: var(--space-xs);
        }

        .dash-hero-subtitle {
          color: var(--text-secondary);
          font-size: 0.9375rem;
          margin-bottom: var(--space-lg);
        }

        .dash-hero-actions {
          display: flex;
          gap: var(--space-sm);
          flex-wrap: wrap;
        }

        .dash-hero-score {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-sm);
          flex-shrink: 0;
        }

        .dash-hero-score-label {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .dash-two-col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--space-md);
          margin-top: var(--space-md);
        }

        .dash-top-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        @media (max-width: 900px) {
          .dash-two-col {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .dash-hero {
            flex-direction: column;
            padding: var(--space-lg);
            text-align: center;
          }
          .dash-hero-actions {
            justify-content: center;
          }
          .dash-hero h1 {
            font-size: 1.3rem;
          }
        }
      `}</style>
    </div>
  );
}
