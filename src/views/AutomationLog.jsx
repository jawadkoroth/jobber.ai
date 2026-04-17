import React, { useState, useEffect, useCallback } from 'react';
import { showToast } from '../components/Toast';

const API = 'http://localhost:3001/api';

export default function AutomationLog() {
  const [status, setStatus] = useState(null);
  const [runs, setRuns] = useState([]);
  const [logs, setLogs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [activeTab, setActiveTab] = useState('live');
  const [selectedRun, setSelectedRun] = useState(null);
  const [serverOnline, setServerOnline] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API}/status`);
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
        setServerOnline(true);
      }
    } catch {
      setServerOnline(false);
    }
  }, []);

  const fetchRuns = useCallback(async () => {
    try {
      const res = await fetch(`${API}/runs?limit=15`);
      if (res.ok) setRuns(await res.json());
    } catch {}
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      const url = selectedRun ? `${API}/logs?runId=${selectedRun}&limit=100` : `${API}/logs?limit=100`;
      const res = await fetch(url);
      if (res.ok) setLogs(await res.json());
    } catch {}
  }, [selectedRun]);

  const fetchApplied = useCallback(async () => {
    try {
      const res = await fetch(`${API}/jobs/applied?limit=30`);
      if (res.ok) setAppliedJobs(await res.json());
    } catch {}
  }, []);

  useEffect(() => {
    fetchStatus();
    fetchRuns();
    fetchLogs();
    fetchApplied();
    const interval = setInterval(() => {
      fetchStatus();
      if (status?.isRunning) { fetchLogs(); fetchRuns(); }
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchStatus, fetchRuns, fetchLogs, fetchApplied]);

  const handleRunNow = async () => {
    try {
      const res = await fetch(`${API}/run`, { method: 'POST' });
      if (res.ok) {
        showToast('Automation started!', 'success');
        setTimeout(fetchStatus, 1000);
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to start', 'error');
      }
    } catch {
      showToast('Server not reachable. Start the backend first.', 'error');
    }
  };

  const handleStop = async () => {
    try {
      const res = await fetch(`${API}/stop`, { method: 'POST' });
      if (res.ok) showToast('Stop signal sent', 'info');
    } catch {}
  };

  const getLevelColor = (level) => ({
    info: 'var(--accent-secondary)',
    warn: 'var(--accent-warm)',
    error: 'var(--accent-danger)',
  }[level] || 'var(--text-secondary)');

  const getStatusBadge = (s) => {
    if (!s) return null;
    const map = {
      running: { cls: 'badge-primary', icon: '⟳', label: 'Running' },
      completed: { cls: 'badge-success', icon: '✓', label: 'Completed' },
      failed: { cls: 'badge-danger', icon: '✕', label: 'Failed' },
    };
    const badge = map[s] || { cls: 'badge-neutral', icon: '·', label: s };
    return <span className={`badge ${badge.cls}`}>{badge.icon} {badge.label}</span>;
  };

  return (
    <div className="page-enter">
      <div className="view-header">
        <h1>Automation ⚡</h1>
        <p>Monitor and control auto-apply automation</p>
      </div>

      {/* Server Status + Controls */}
      <div className="auto-control glass-accent animate-fade-in">
        <div className="auto-control-left">
          <div className="auto-status-indicator" style={{ background: serverOnline ? (status?.isRunning ? 'var(--accent-primary)' : 'var(--accent-success)') : 'var(--accent-danger)' }} />
          <div>
            <h3 style={{ fontSize: '1rem', marginBottom: 2 }}>
              {!serverOnline ? 'Server Offline' : status?.isRunning ? 'Running...' : 'Ready'}
            </h3>
            <p className="text-dim" style={{ fontSize: '0.8125rem' }}>
              {serverOnline
                ? `Next run: ${status?.nextRun?.label || '—'} · Today: ${status?.stats?.todayStats?.total_applied || 0} applied`
                : 'Start the backend: cd server && npm run dev'}
            </p>
          </div>
        </div>
        <div className="auto-control-actions">
          {status?.isRunning ? (
            <button className="btn btn-danger" onClick={handleStop}>⬛ Stop</button>
          ) : (
            <button className="btn btn-primary" onClick={handleRunNow} disabled={!serverOnline}>
              ▶ Run Now
            </button>
          )}
        </div>
      </div>

      {/* Stats Row */}
      {serverOnline && status?.stats && (
        <div className="bento-grid" style={{ marginTop: 'var(--space-md)', gridAutoRows: 'auto' }}>
          <div className="glass-static auto-stat animate-fade-in stagger-1">
            <div className="auto-stat-value gradient-text">{status.stats.totalApplied}</div>
            <div className="auto-stat-label">Total Applied</div>
          </div>
          <div className="glass-static auto-stat animate-fade-in stagger-2">
            <div className="auto-stat-value" style={{ color: 'var(--accent-secondary)' }}>{status.stats.todayStats?.total_applied || 0}</div>
            <div className="auto-stat-label">Applied Today</div>
          </div>
          <div className="glass-static auto-stat animate-fade-in stagger-3">
            <div className="auto-stat-value" style={{ color: 'var(--accent-success)' }}>{status.stats.totalRuns}</div>
            <div className="auto-stat-label">Total Runs</div>
          </div>
          <div className="glass-static auto-stat animate-fade-in stagger-4">
            <div className="auto-stat-value" style={{ color: 'var(--accent-danger)' }}>{status.stats.totalFailed}</div>
            <div className="auto-stat-label">Failed</div>
          </div>
        </div>
      )}

      {/* Content Tabs */}
      <div className="tabs animate-fade-in" style={{ marginTop: 'var(--space-lg)', marginBottom: 'var(--space-md)', display: 'inline-flex' }}>
        {[
          { id: 'live', label: '⟳ Live Feed' },
          { id: 'runs', label: '📋 Run History' },
          { id: 'applied', label: '✓ Applied Jobs' },
        ].map(tab => (
          <button key={tab.id} className={`tab ${activeTab === tab.id ? 'active' : ''}`} onClick={() => { setActiveTab(tab.id); if (tab.id === 'runs') fetchRuns(); if (tab.id === 'applied') fetchApplied(); }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Live Feed */}
      {activeTab === 'live' && (
        <div className="glass-static animate-fade-in" style={{ padding: 'var(--space-lg)' }}>
          <div className="card-header">
            <h3 className="card-title">Activity Feed</h3>
            <button className="btn btn-ghost btn-sm" onClick={fetchLogs}>↻ Refresh</button>
          </div>
          {logs.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
              <div className="empty-state-icon">📡</div>
              <h3>No activity yet</h3>
              <p>Click "Run Now" to start automation and see live activity here.</p>
            </div>
          ) : (
            <div className="auto-feed">
              {logs.map((log, i) => (
                <div key={log.id} className="auto-feed-item animate-fade-in" style={{ animationDelay: `${Math.min(i, 15) * 30}ms` }}>
                  <div className="auto-feed-dot" style={{ background: getLevelColor(log.level) }} />
                  <div className="auto-feed-content">
                    <div className="auto-feed-header">
                      {log.platform && <span className="badge badge-neutral" style={{ fontSize: '0.6rem' }}>{log.platform}</span>}
                      <span className="auto-feed-action">{log.action?.replace(/_/g, ' ')}</span>
                      <span className="auto-feed-time">{new Date(log.timestamp + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    {log.details && <p className="auto-feed-details">{log.details}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Run History */}
      {activeTab === 'runs' && (
        <div className="glass-static animate-fade-in" style={{ padding: 'var(--space-lg)' }}>
          {runs.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
              <div className="empty-state-icon">📊</div>
              <h3>No runs yet</h3>
              <p>Automation runs will appear here after you start one.</p>
            </div>
          ) : (
            <div className="auto-runs-list">
              {runs.map(run => (
                <div key={run.id} className="auto-run-item" onClick={() => { setSelectedRun(run.id); setActiveTab('live'); fetchLogs(); }}>
                  <div className="auto-run-header">
                    <span className="auto-run-id">#{run.id}</span>
                    {getStatusBadge(run.status)}
                    <span className="text-dim" style={{ fontSize: '0.75rem', marginLeft: 'auto' }}>
                      {run.started_at ? new Date(run.started_at + 'Z').toLocaleString('en-IN') : ''}
                    </span>
                  </div>
                  <div className="auto-run-stats">
                    <span>🔍 {run.jobs_found} found</span>
                    <span>✓ {run.jobs_applied} applied</span>
                    <span>⊘ {run.jobs_skipped} skipped</span>
                    <span>✕ {run.jobs_failed} failed</span>
                    {run.duration_ms > 0 && <span>⏱ {Math.round(run.duration_ms / 1000)}s</span>}
                  </div>
                  <div className="text-dim" style={{ fontSize: '0.6875rem' }}>
                    {run.trigger_type?.replace(/_/g, ' ')} · Platforms: {run.platforms || '—'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Applied Jobs */}
      {activeTab === 'applied' && (
        <div className="glass-static animate-fade-in" style={{ padding: 'var(--space-lg)' }}>
          {appliedJobs.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
              <div className="empty-state-icon">📨</div>
              <h3>No applications yet</h3>
              <p>Jobs applied to via automation will appear here with proof screenshots.</p>
            </div>
          ) : (
            <div className="auto-applied-list">
              {appliedJobs.map((job, i) => (
                <div key={job.id} className="auto-applied-item animate-fade-in" style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="auto-applied-header">
                    <div>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{job.title}</div>
                      <div className="text-dim" style={{ fontSize: '0.8125rem' }}>{job.company} · {job.location}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className="badge badge-neutral" style={{ fontSize: '0.6rem' }}>{job.platform}</span>
                      <div className="text-dim" style={{ fontSize: '0.6875rem', marginTop: 4 }}>
                        {job.applied_at ? new Date(job.applied_at + 'Z').toLocaleDateString('en-IN') : ''}
                      </div>
                    </div>
                  </div>
                  {job.match_score > 0 && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary-light)' }}>Match: {job.match_score}%</div>
                  )}
                  {job.screenshot_path && (
                    <a href={`http://localhost:3001/${job.screenshot_path}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm" style={{ fontSize: '0.6875rem', alignSelf: 'flex-start' }}>
                      📸 View Screenshot
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <style>{`
        .auto-control {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: var(--space-lg) var(--space-xl);
          border-radius: var(--radius-xl);
          gap: var(--space-lg);
        }

        .auto-control-left {
          display: flex;
          align-items: center;
          gap: var(--space-md);
        }

        .auto-status-indicator {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          flex-shrink: 0;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .auto-control-actions {
          display: flex;
          gap: var(--space-sm);
        }

        .auto-stat {
          padding: var(--space-lg);
          text-align: center;
        }
        .auto-stat-value {
          font-family: var(--font-heading);
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        .auto-stat-label {
          font-size: 0.75rem;
          color: var(--text-secondary);
          margin-top: 4px;
        }

        .auto-feed {
          display: flex;
          flex-direction: column;
          gap: 2px;
          max-height: 500px;
          overflow-y: auto;
        }

        .auto-feed-item {
          display: flex;
          gap: var(--space-sm);
          padding: var(--space-sm) 0;
          border-bottom: 1px solid var(--border-glass);
        }

        .auto-feed-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-top: 6px;
          flex-shrink: 0;
        }

        .auto-feed-content { flex: 1; min-width: 0; }

        .auto-feed-header {
          display: flex;
          align-items: center;
          gap: var(--space-sm);
        }

        .auto-feed-action {
          font-size: 0.8125rem;
          font-weight: 500;
          color: var(--text-primary);
          text-transform: capitalize;
        }

        .auto-feed-time {
          font-size: 0.6875rem;
          color: var(--text-dim);
          margin-left: auto;
        }

        .auto-feed-details {
          font-size: 0.75rem;
          color: var(--text-secondary);
          margin-top: 2px;
        }

        .auto-runs-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        .auto-run-item {
          padding: var(--space-md);
          border: 1px solid var(--border-glass);
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: background var(--duration-fast);
          display: flex;
          flex-direction: column;
          gap: var(--space-xs);
        }

        .auto-run-item:hover { background: var(--bg-glass); }

        .auto-run-header {
          display: flex;
          align-items: center;
          gap: var(--space-sm);
        }

        .auto-run-id {
          font-family: var(--font-heading);
          font-weight: 600;
          font-size: 0.875rem;
          color: var(--text-primary);
        }

        .auto-run-stats {
          display: flex;
          gap: var(--space-md);
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .auto-applied-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        .auto-applied-item {
          padding: var(--space-md);
          border: 1px solid var(--border-glass);
          border-radius: var(--radius-md);
          display: flex;
          flex-direction: column;
          gap: var(--space-xs);
        }

        .auto-applied-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }

        @media (max-width: 600px) {
          .auto-control {
            flex-direction: column;
            text-align: center;
          }
          .auto-control-left {
            flex-direction: column;
          }
          .auto-run-stats {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </div>
  );
}
