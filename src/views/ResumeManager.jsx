import React, { useState } from 'react';
import { mockResume } from '../data/mockResume';
import MatchBadge from '../components/MatchBadge';

export default function ResumeManager() {
  const [activeTab, setActiveTab] = useState('overview');
  const resume = mockResume;

  return (
    <div className="page-enter">
      <div className="view-header">
        <h1>Resume Manager ◧</h1>
        <p>View and manage your resume profile for AI matching</p>
      </div>

      {/* Tabs */}
      <div className="tabs animate-fade-in" style={{ marginBottom: 'var(--space-lg)', display: 'inline-flex' }}>
        {['overview', 'skills', 'experience', 'preferences'].map(tab => (
          <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="rm-overview animate-fade-in">
          {/* Profile Card */}
          <div className="glass-accent rm-profile-card">
            <div className="rm-profile-header">
              <div className="avatar avatar-lg" style={{ fontSize: '1.5rem' }}>
                {resume.name.charAt(0)}
              </div>
              <div className="rm-profile-info">
                <h2>{resume.name}</h2>
                <p style={{ color: 'var(--accent-primary-light)', fontSize: '0.9375rem', fontWeight: 500 }}>{resume.title}</p>
                <div className="rm-profile-meta">
                  <span>📧 {resume.email}</span>
                  <span>📱 {resume.phone}</span>
                  <span>📍 {resume.location}</span>
                  <span>💼 {resume.totalExperience} years exp</span>
                </div>
              </div>
            </div>

            <div className="divider" />

            <p style={{ fontSize: '0.875rem', lineHeight: 1.8 }}>{resume.summary}</p>

            <div className="divider" />

            <h4 style={{ marginBottom: 'var(--space-sm)' }}>🎓 Certifications</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {resume.certifications.map(cert => (
                <div key={cert.name} className="badge badge-primary" style={{ padding: '6px 12px' }}>
                  {cert.name} ({cert.year})
                </div>
              ))}
            </div>
          </div>

          {/* Upload Zone */}
          <div className="glass-static rm-upload animate-fade-in stagger-2">
            <div className="rm-upload-zone">
              <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-md)', opacity: 0.5 }}>📄</div>
              <h3>Upload Your Resume</h3>
              <p style={{ fontSize: '0.875rem', maxWidth: 300, margin: '8px auto 16px' }}>Drop your PDF resume here or click to browse. AI will extract and update your profile.</p>
              <button className="btn btn-primary">Choose File</button>
              <p className="text-dim" style={{ marginTop: 'var(--space-sm)', fontSize: '0.75rem' }}>Supports PDF • Max 5MB</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'skills' && (
        <div className="animate-fade-in">
          <div className="glass-static" style={{ padding: 'var(--space-lg)' }}>
            <div className="card-header">
              <h3 className="card-title">Technical Skills ({resume.skills.length})</h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {resume.skills.map(skill => (
                <span key={skill} className="tag tag-skill" style={{ padding: '6px 14px', fontSize: '0.8125rem' }}>
                  {skill}
                </span>
              ))}
            </div>

            <div className="divider" />

            <h4 style={{ marginBottom: 'var(--space-sm)' }}>ATS Score Simulation</h4>
            <p className="text-secondary" style={{ fontSize: '0.8125rem', marginBottom: 'var(--space-md)' }}>
              Based on your skills coverage for common DevOps job requirements
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-lg)' }}>
              <MatchBadge score={82} size="xl" />
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Strong Profile</div>
                <p style={{ fontSize: '0.8125rem' }}>Your resume covers 82% of commonly requested skills. Consider adding: <span style={{ color: 'var(--accent-warm)' }}>Go, Service Mesh, Istio</span></p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'experience' && (
        <div className="animate-fade-in">
          <div className="rm-timeline">
            {resume.experience.map((exp, i) => (
              <div key={i} className="rm-timeline-item glass-static animate-fade-in" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="rm-timeline-dot" />
                <div className="rm-timeline-content">
                  <div className="rm-timeline-header">
                    <div>
                      <h3 style={{ fontSize: '1rem' }}>{exp.role}</h3>
                      <p style={{ color: 'var(--accent-primary-light)', fontSize: '0.875rem', fontWeight: 500 }}>{exp.company}</p>
                    </div>
                    <span className="badge badge-neutral">{exp.duration}</span>
                  </div>
                  <ul className="rm-timeline-list">
                    {exp.highlights.map((h, j) => (
                      <li key={j}>{h}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-static animate-fade-in stagger-4" style={{ padding: 'var(--space-lg)', marginTop: 'var(--space-md)' }}>
            <h4 style={{ marginBottom: 'var(--space-sm)' }}>🎓 Education</h4>
            {resume.education.map((edu, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{edu.degree}</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{edu.university}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="text-dim">{edu.year}</div>
                  <div className="badge badge-success">{edu.gpa}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'preferences' && (
        <div className="animate-fade-in">
          <div className="glass-static" style={{ padding: 'var(--space-lg)' }}>
            <h3 className="card-title" style={{ marginBottom: 'var(--space-lg)' }}>Job Preferences</h3>
            
            <div className="rm-pref-grid">
              <div className="rm-pref-item">
                <label className="input-label">Target Roles</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {resume.preferences.targetRoles.map(r => (
                    <span key={r} className="tag tag-active">{r}</span>
                  ))}
                </div>
              </div>

              <div className="rm-pref-item">
                <label className="input-label">Preferred Locations</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {resume.preferences.locations.map(l => (
                    <span key={l} className="tag tag-active">{l}</span>
                  ))}
                </div>
              </div>

              <div className="rm-pref-item">
                <label className="input-label">Work Type</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {resume.preferences.workType.map(w => (
                    <span key={w} className="tag tag-active">{w}</span>
                  ))}
                </div>
              </div>

              <div className="rm-pref-item">
                <label className="input-label">Minimum Salary</label>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{resume.preferences.minSalary} LPA</span>
              </div>

              <div className="rm-pref-item">
                <label className="input-label">Notice Period</label>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{resume.preferences.noticePeriod}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .rm-overview {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: var(--space-lg);
          align-items: start;
        }

        .rm-profile-card {
          padding: var(--space-xl);
        }

        .rm-profile-header {
          display: flex;
          align-items: flex-start;
          gap: var(--space-lg);
        }

        .rm-profile-meta {
          display: flex;
          flex-wrap: wrap;
          gap: var(--space-md);
          margin-top: var(--space-sm);
          font-size: 0.8125rem;
          color: var(--text-secondary);
        }

        .rm-upload {
          padding: var(--space-lg);
        }

        .rm-upload-zone {
          border: 2px dashed var(--border-glass);
          border-radius: var(--radius-lg);
          padding: var(--space-2xl);
          text-align: center;
          transition: border-color var(--duration-normal);
        }

        .rm-upload-zone:hover {
          border-color: var(--accent-primary);
        }

        .rm-timeline {
          display: flex;
          flex-direction: column;
          gap: var(--space-md);
          position: relative;
          padding-left: var(--space-xl);
        }

        .rm-timeline::before {
          content: '';
          position: absolute;
          left: 11px;
          top: 0;
          bottom: 0;
          width: 2px;
          background: linear-gradient(180deg, var(--accent-primary), var(--accent-secondary), transparent);
        }

        .rm-timeline-item {
          position: relative;
          padding: var(--space-lg);
        }

        .rm-timeline-dot {
          position: absolute;
          left: calc(-1 * var(--space-xl) + 4px);
          top: var(--space-xl);
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--accent-primary);
          border: 3px solid var(--bg-void);
        }

        .rm-timeline-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: var(--space-sm);
          gap: var(--space-md);
        }

        .rm-timeline-list {
          list-style: none;
          padding: 0;
        }

        .rm-timeline-list li {
          font-size: 0.8125rem;
          color: var(--text-secondary);
          padding: 4px 0;
          padding-left: 16px;
          position: relative;
          line-height: 1.6;
        }

        .rm-timeline-list li::before {
          content: '›';
          position: absolute;
          left: 0;
          color: var(--accent-primary-light);
          font-weight: 700;
        }

        .rm-pref-grid {
          display: flex;
          flex-direction: column;
          gap: var(--space-lg);
        }

        .rm-pref-item {
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        @media (max-width: 900px) {
          .rm-overview {
            grid-template-columns: 1fr;
          }
          .rm-profile-header {
            flex-direction: column;
            align-items: center;
            text-align: center;
          }
          .rm-profile-meta {
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
}
