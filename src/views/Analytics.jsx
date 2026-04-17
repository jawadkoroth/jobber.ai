import React, { useMemo } from 'react';
import Charts from '../components/Charts';
import { mockJobs, platforms } from '../data/mockJobs';
import { mockResume } from '../data/mockResume';
import { calculateMatch } from '../utils/matcher';
import { getApplications } from '../utils/storage';

export default function Analytics() {
  const apps = getApplications();

  const jobsWithMatch = useMemo(() =>
    mockJobs.map(j => ({ ...j, match: calculateMatch(j, mockResume) })),
  []);

  // Platform distribution
  const platformData = platforms.map(p => ({
    label: p,
    value: jobsWithMatch.filter(j => j.platform === p).length,
    color: { LinkedIn: '#0A66C2', Naukri: '#4A90D9', Indeed: '#2164F3', Hirist: '#FF6B35' }[p],
  }));

  // Application funnel
  const funnelData = [
    { label: 'Jobs Found', value: jobsWithMatch.length, color: '#6C5CE7' },
    { label: 'Applied', value: apps.filter(a => a.status !== 'wishlist').length || 3, color: '#A29BFE' },
    { label: 'Screening', value: apps.filter(a => a.status === 'screening').length || 1, color: '#00CEC9' },
    { label: 'Interview', value: apps.filter(a => a.status === 'interview').length || 1, color: '#55EFC4' },
    { label: 'Offer', value: apps.filter(a => a.status === 'offer').length || 0, color: '#00B894' },
  ];

  // Match score distribution
  const matchDist = [
    { label: '90+', value: jobsWithMatch.filter(j => j.match.total >= 90).length, color: 'linear-gradient(180deg, #A29BFE, #6C5CE7)' },
    { label: '75-89', value: jobsWithMatch.filter(j => j.match.total >= 75 && j.match.total < 90).length, color: 'linear-gradient(180deg, #55EFC4, #00CEC9)' },
    { label: '60-74', value: jobsWithMatch.filter(j => j.match.total >= 60 && j.match.total < 75).length, color: 'linear-gradient(180deg, #00B894, #00CEC9)' },
    { label: '40-59', value: jobsWithMatch.filter(j => j.match.total >= 40 && j.match.total < 60).length, color: 'linear-gradient(180deg, #FDCB6E, #FD79A8)' },
    { label: '<40', value: jobsWithMatch.filter(j => j.match.total < 40).length, color: 'linear-gradient(180deg, #FF6B6B, #ee5a5a)' },
  ];

  // Salary breakdown
  const salaryRanges = [
    { label: '<10L', value: jobsWithMatch.filter(j => j.salary.max < 10).length, color: 'linear-gradient(180deg, #FF6B6B, #ee5a5a)' },
    { label: '10-18L', value: jobsWithMatch.filter(j => j.salary.max >= 10 && j.salary.max < 18).length, color: 'linear-gradient(180deg, #FDCB6E, #FD79A8)' },
    { label: '18-25L', value: jobsWithMatch.filter(j => j.salary.max >= 18 && j.salary.max < 25).length, color: 'linear-gradient(180deg, #00CEC9, #55EFC4)' },
    { label: '25-35L', value: jobsWithMatch.filter(j => j.salary.max >= 25 && j.salary.max < 35).length, color: 'linear-gradient(180deg, #6C5CE7, #A29BFE)' },
    { label: '35L+', value: jobsWithMatch.filter(j => j.salary.max >= 35).length, color: 'linear-gradient(180deg, #A29BFE, #6C5CE7)' },
  ];

  // Weekly trend (mock data)
  const weeklyTrend = [
    { label: 'Mon', value: 8 },
    { label: 'Tue', value: 12 },
    { label: 'Wed', value: 6 },
    { label: 'Thu', value: 15 },
    { label: 'Fri', value: 10 },
    { label: 'Sat', value: 4 },
    { label: 'Sun', value: 2 },
  ];

  // Work type breakdown
  const workTypeData = [
    { label: 'Remote', value: jobsWithMatch.filter(j => j.workType === 'Remote').length, color: '#00B894' },
    { label: 'Hybrid', value: jobsWithMatch.filter(j => j.workType === 'Hybrid').length, color: '#6C5CE7' },
    { label: 'Onsite', value: jobsWithMatch.filter(j => j.workType === 'Onsite').length, color: '#FDCB6E' },
  ];

  // Top skill demand
  const skillDemand = useMemo(() => {
    const counts = {};
    jobsWithMatch.forEach(j => j.skills.forEach(s => { counts[s] = (counts[s] || 0) + 1; }));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([label, value]) => ({ label, value, color: 'linear-gradient(180deg, #6C5CE7, #A29BFE)' }));
  }, [jobsWithMatch]);

  return (
    <div className="page-enter">
      <div className="view-header">
        <h1>Analytics ◫</h1>
        <p>Insights into your job search performance and market trends</p>
      </div>

      <div className="an-grid">
        {/* Application Funnel */}
        <div className="glass-static an-card animate-fade-in">
          <h3 className="card-title">📊 Application Funnel</h3>
          <Charts type="funnel" data={funnelData} height={180} />
        </div>

        {/* Platform Distribution */}
        <div className="glass-static an-card animate-fade-in stagger-1">
          <h3 className="card-title">🌐 Jobs by Platform</h3>
          <Charts type="donut" data={platformData} height={160} />
        </div>

        {/* Match Score Distribution */}
        <div className="glass-static an-card animate-fade-in stagger-2">
          <h3 className="card-title">🎯 Match Score Distribution</h3>
          <Charts type="bar" data={matchDist} height={160} />
        </div>

        {/* Work Type */}
        <div className="glass-static an-card animate-fade-in stagger-3">
          <h3 className="card-title">🏢 Work Type Breakdown</h3>
          <Charts type="donut" data={workTypeData} height={160} />
        </div>

        {/* Salary Range */}
        <div className="glass-static an-card animate-fade-in stagger-4">
          <h3 className="card-title">💰 Salary Distribution</h3>
          <Charts type="bar" data={salaryRanges} height={160} />
        </div>

        {/* Weekly Activity */}
        <div className="glass-static an-card animate-fade-in stagger-5">
          <h3 className="card-title">📈 Weekly Job Posting Trend</h3>
          <Charts type="line" data={weeklyTrend} height={160} color="var(--accent-secondary)" />
        </div>

        {/* Top Skills Demand */}
        <div className="glass-static an-card an-card-wide animate-fade-in stagger-6">
          <h3 className="card-title">🔥 Top 10 In-Demand Skills</h3>
          <Charts type="bar" data={skillDemand} height={180} />
        </div>

        {/* Key Metrics */}
        <div className="glass-static an-card animate-fade-in stagger-7">
          <h3 className="card-title">📌 Key Metrics</h3>
          <div className="an-metrics">
            <div className="an-metric-item">
              <span className="an-metric-label">Average Match</span>
              <span className="an-metric-value gradient-text">
                {Math.round(jobsWithMatch.reduce((s, j) => s + j.match.total, 0) / (jobsWithMatch.length || 1))}%
              </span>
            </div>
            <div className="an-metric-item">
              <span className="an-metric-label">Avg Salary Range</span>
              <span className="an-metric-value">₹{Math.round(jobsWithMatch.reduce((s, j) => s + (j.salary.min + j.salary.max) / 2, 0) / (jobsWithMatch.length || 1))}L</span>
            </div>
            <div className="an-metric-item">
              <span className="an-metric-label">Remote Jobs</span>
              <span className="an-metric-value">{Math.round(jobsWithMatch.filter(j => j.workType === 'Remote').length / jobsWithMatch.length * 100)}%</span>
            </div>
            <div className="an-metric-item">
              <span className="an-metric-label">Easy Apply</span>
              <span className="an-metric-value">{Math.round(jobsWithMatch.filter(j => j.isEasyApply).length / jobsWithMatch.length * 100)}%</span>
            </div>
            <div className="an-metric-item">
              <span className="an-metric-label">90%+ Matches</span>
              <span className="an-metric-value" style={{ color: 'var(--accent-primary-light)' }}>{jobsWithMatch.filter(j => j.match.total >= 90).length}</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .an-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: var(--space-md);
        }

        .an-card {
          padding: var(--space-lg);
        }

        .an-card h3 {
          margin-bottom: var(--space-md);
        }

        .an-card-wide {
          grid-column: span 2;
        }

        .an-metrics {
          display: flex;
          flex-direction: column;
          gap: var(--space-md);
        }

        .an-metric-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--space-sm) 0;
          border-bottom: 1px solid var(--border-glass);
        }

        .an-metric-item:last-child { border-bottom: none; }

        .an-metric-label {
          font-size: 0.8125rem;
          color: var(--text-secondary);
        }

        .an-metric-value {
          font-family: var(--font-heading);
          font-size: 1.1rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        @media (max-width: 1100px) {
          .an-grid { grid-template-columns: repeat(2, 1fr); }
          .an-card-wide { grid-column: span 2; }
        }

        @media (max-width: 700px) {
          .an-grid { grid-template-columns: 1fr; }
          .an-card-wide { grid-column: span 1; }
        }
      `}</style>
    </div>
  );
}
