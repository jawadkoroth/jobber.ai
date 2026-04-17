import React, { useState, useMemo } from 'react';
import JobCard from '../components/JobCard';
import MatchBadge from '../components/MatchBadge';
import Modal from '../components/Modal';
import { showToast } from '../components/Toast';
import { mockJobs, platforms } from '../data/mockJobs';
import { mockResume } from '../data/mockResume';
import { calculateMatch, getMatchColor } from '../utils/matcher';
import { toggleSaveJob, getSavedJobs, getDismissedJobs, dismissJob, addApplication } from '../utils/storage';
import { generateCoverLetter } from '../data/questions';
import { formatRelativeTime } from '../utils/notifications';

const SORT_OPTIONS = [
  { id: 'match', label: 'Best Match' },
  { id: 'date', label: 'Most Recent' },
  { id: 'salary', label: 'Highest Salary' },
];

export default function JobFeed() {
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [workTypeFilter, setWorkTypeFilter] = useState('All');
  const [maxDays, setMaxDays] = useState(3);
  const [sortBy, setSortBy] = useState('match');
  const [selectedJob, setSelectedJob] = useState(null);
  const [savedJobs, setSavedJobs] = useState(getSavedJobs());
  const [dismissedJobs, setDismissedJobs] = useState(getDismissedJobs());
  const [showCoverLetter, setShowCoverLetter] = useState(false);
  const [coverLetterTone, setCoverLetterTone] = useState('modern');
  
  const jobsWithMatch = useMemo(() => {
    return mockJobs.map(job => ({
      ...job,
      match: calculateMatch(job, mockResume),
    }));
  }, []);

  const filteredJobs = useMemo(() => {
    let filtered = jobsWithMatch.filter(j => {
      if (dismissedJobs.includes(j.id)) return false;
      if (j.daysAgo > maxDays) return false;
      if (platformFilter !== 'All' && j.platform !== platformFilter) return false;
      if (workTypeFilter !== 'All' && j.workType !== workTypeFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return j.title.toLowerCase().includes(q) ||
               j.company.toLowerCase().includes(q) ||
               j.skills.some(s => s.toLowerCase().includes(q));
      }
      return true;
    });

    if (sortBy === 'match') filtered.sort((a, b) => b.match.total - a.match.total);
    else if (sortBy === 'date') filtered.sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt));
    else if (sortBy === 'salary') filtered.sort((a, b) => (b.salary?.max || 0) - (a.salary?.max || 0));

    return filtered;
  }, [jobsWithMatch, search, platformFilter, workTypeFilter, maxDays, sortBy, dismissedJobs]);

  const handleSave = (jobId) => {
    const updated = toggleSaveJob(jobId);
    setSavedJobs(updated);
    showToast(updated.includes(jobId) ? 'Job saved!' : 'Removed from saved', 'success');
  };

  const handleDismiss = (jobId) => {
    dismissJob(jobId);
    setDismissedJobs([...dismissedJobs, jobId]);
    if (selectedJob?.id === jobId) setSelectedJob(null);
    showToast('Job dismissed', 'info');
  };

  const handleApply = (job) => {
    addApplication(job, 'applied');
    showToast(`Applied to ${job.title} at ${job.company}!`, 'success');
  };

  return (
    <div className="page-enter">
      <div className="view-header">
        <h1>Job Feed ⟐</h1>
        <p>{filteredJobs.length} jobs matching your profile</p>
      </div>

      {/* Filters */}
      <div className="jf-filters glass-static animate-fade-in">
        <input
          className="input input-search"
          placeholder="Search jobs, companies, skills..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          id="job-search-input"
        />
        
        <div className="jf-filter-row">
          {/* Platform tabs */}
          <div className="tabs">
            {['All', ...platforms].map(p => (
              <button
                key={p}
                className={`tab ${platformFilter === p ? 'active' : ''}`}
                onClick={() => setPlatformFilter(p)}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="jf-filter-controls">
            <select className="input" value={workTypeFilter} onChange={e => setWorkTypeFilter(e.target.value)} style={{ width: '130px' }}>
              <option value="All">All Types</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Onsite">Onsite</option>
            </select>

            <select className="input" value={maxDays} onChange={e => setMaxDays(Number(e.target.value))} style={{ width: '130px' }}>
              <option value={1}>Today</option>
              <option value={3}>Last 3 days</option>
              <option value={7}>Last 7 days</option>
            </select>

            <select className="input" value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ width: '140px' }}>
              {SORT_OPTIONS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Job List */}
      <div className="jf-layout">
        <div className="jf-list">
          {filteredJobs.length === 0 ? (
            <div className="empty-state glass-static">
              <div className="empty-state-icon">🔍</div>
              <h3>No jobs found</h3>
              <p>Try adjusting your filters or search query</p>
            </div>
          ) : (
            filteredJobs.map((job, idx) => (
              <div key={job.id} className="animate-fade-in" style={{ animationDelay: `${Math.min(idx, 10) * 50}ms` }}>
                <JobCard
                  job={job}
                  matchScore={job.match.total}
                  matchData={job.match}
                  onClick={() => setSelectedJob(job)}
                  onSave={() => handleSave(job.id)}
                  onDismiss={() => handleDismiss(job.id)}
                  onApply={() => handleApply(job)}
                  saved={savedJobs.includes(job.id)}
                />
              </div>
            ))
          )}
        </div>

        {/* Detail Panel */}
        {selectedJob && (
          <div className="jf-detail glass-static animate-slide-right">
            <div className="jf-detail-header">
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedJob(null)}>← Back</button>
              <button className="btn btn-ghost btn-icon" onClick={() => handleSave(selectedJob.id)}>
                {savedJobs.includes(selectedJob.id) ? '★' : '☆'}
              </button>
            </div>

            <div className="jf-detail-top">
              <div className="company-logo" style={{ width: 56, height: 56, fontSize: '1.5rem', background: `${selectedJob.companyColor}18`, color: selectedJob.companyColor }}>
                {selectedJob.company.charAt(0)}
              </div>
              <div>
                <h2>{selectedJob.title}</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>{selectedJob.company} · {selectedJob.industry}</p>
              </div>
              <MatchBadge score={selectedJob.match.total} size="lg" />
            </div>

            <div className="jf-detail-meta">
              <div className="jf-detail-meta-item">📍 {selectedJob.location}</div>
              <div className="jf-detail-meta-item">💼 {selectedJob.experience}</div>
              <div className="jf-detail-meta-item">💰 {selectedJob.salaryDisplay}</div>
              <div className="jf-detail-meta-item">🏢 {selectedJob.workType}</div>
              <div className="jf-detail-meta-item">📅 Posted {formatRelativeTime(selectedJob.postedAt)}</div>
              <div className="jf-detail-meta-item">👥 {selectedJob.applicants} applicants</div>
            </div>

            <div className="divider" />

            <h4 style={{ marginBottom: 'var(--space-sm)' }}>Description</h4>
            <p style={{ fontSize: '0.875rem', lineHeight: 1.8 }}>{selectedJob.description}</p>

            <div className="divider" />

            <h4 style={{ marginBottom: 'var(--space-sm)' }}>Skills Match</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {selectedJob.match.matchedSkills.map(s => (
                <span key={s} className="tag tag-match">✓ {s}</span>
              ))}
              {selectedJob.match.missingSkills.map(s => (
                <span key={s} className="tag tag-missing">✗ {s}</span>
              ))}
            </div>

            {/* Match Breakdown */}
            <div className="divider" />
            <h4 style={{ marginBottom: 'var(--space-sm)' }}>Match Breakdown</h4>
            <div className="jf-breakdown">
              {Object.entries(selectedJob.match.breakdown).map(([key, val]) => (
                <div key={key} className="jf-breakdown-item">
                  <span className="jf-breakdown-label">{key}</span>
                  <div className="progress-bar" style={{ flex: 1 }}>
                    <div className="progress-fill" style={{ width: `${val}%` }} />
                  </div>
                  <span className="jf-breakdown-val">{val}%</span>
                </div>
              ))}
            </div>

            <div className="divider" />

            <div className="jf-detail-actions">
              <button className="btn btn-primary btn-lg" onClick={() => handleApply(selectedJob)} style={{ flex: 1 }}>
                Apply Now →
              </button>
              <button className="btn btn-secondary" onClick={() => setShowCoverLetter(true)}>
                ✦ Cover Letter
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cover Letter Modal */}
      <Modal isOpen={showCoverLetter} onClose={() => setShowCoverLetter(false)} title="Generated Cover Letter" wide>
        {selectedJob && (
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: 'var(--space-md)' }}>
              {['formal', 'modern', 'startup'].map(tone => (
                <button
                  key={tone}
                  className={`btn ${coverLetterTone === tone ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                  onClick={() => setCoverLetterTone(tone)}
                >
                  {tone.charAt(0).toUpperCase() + tone.slice(1)}
                </button>
              ))}
            </div>
            <pre style={{
              whiteSpace: 'pre-wrap',
              fontFamily: 'var(--font-body)',
              fontSize: '0.875rem',
              lineHeight: 1.7,
              color: 'var(--text-secondary)',
              background: 'var(--bg-glass)',
              padding: 'var(--space-lg)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-glass)',
              maxHeight: '400px',
              overflow: 'auto',
            }}>
              {generateCoverLetter(selectedJob, mockResume, coverLetterTone)}
            </pre>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => {
                navigator.clipboard.writeText(generateCoverLetter(selectedJob, mockResume, coverLetterTone));
                showToast('Cover letter copied to clipboard!', 'success');
              }}>
                📋 Copy
              </button>
              <button className="btn btn-primary" onClick={() => setShowCoverLetter(false)}>Done</button>
            </div>
          </div>
        )}
      </Modal>

      <style>{`
        .jf-filters {
          padding: var(--space-lg);
          margin-bottom: var(--space-lg);
          display: flex;
          flex-direction: column;
          gap: var(--space-md);
        }

        .jf-filter-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--space-md);
          flex-wrap: wrap;
        }

        .jf-filter-controls {
          display: flex;
          gap: var(--space-sm);
          flex-wrap: wrap;
        }

        .jf-layout {
          display: grid;
          grid-template-columns: 1fr 420px;
          gap: var(--space-lg);
          align-items: start;
        }

        .jf-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-md);
        }

        .jf-detail {
          position: sticky;
          top: var(--space-lg);
          padding: var(--space-lg);
          max-height: calc(100vh - 40px);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: var(--space-md);
        }

        .jf-detail-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .jf-detail-top {
          display: flex;
          align-items: flex-start;
          gap: var(--space-md);
        }

        .jf-detail-top h2 {
          font-size: 1.25rem;
        }

        .jf-detail-meta {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--space-sm);
        }

        .jf-detail-meta-item {
          font-size: 0.8125rem;
          color: var(--text-secondary);
        }

        .jf-breakdown {
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        .jf-breakdown-item {
          display: flex;
          align-items: center;
          gap: var(--space-sm);
        }

        .jf-breakdown-label {
          font-size: 0.75rem;
          color: var(--text-secondary);
          width: 70px;
          text-transform: capitalize;
        }

        .jf-breakdown-val {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-primary);
          width: 36px;
          text-align: right;
        }

        .jf-detail-actions {
          display: flex;
          gap: var(--space-sm);
        }

        @media (max-width: 1100px) {
          .jf-layout {
            grid-template-columns: 1fr;
          }
          .jf-detail {
            position: fixed;
            top: 0;
            right: 0;
            bottom: 0;
            width: 100%;
            max-width: 480px;
            max-height: 100vh;
            z-index: 60;
            border-radius: var(--radius-xl) 0 0 var(--radius-xl);
            box-shadow: var(--shadow-lg);
          }
        }

        @media (max-width: 600px) {
          .jf-filter-row {
            flex-direction: column;
            align-items: stretch;
          }
          .tabs {
            overflow-x: auto;
          }
          .jf-filter-controls {
            flex-direction: column;
          }
          .jf-filter-controls .input {
            width: 100% !important;
          }
          .jf-detail {
            max-width: 100%;
            border-radius: 0;
          }
        }
      `}</style>
    </div>
  );
}
