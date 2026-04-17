import React, { useState, useMemo } from 'react';
import { commonQuestions, questionCategories, generateCoverLetter, coverLetterTemplates } from '../data/questions';
import { mockJobs } from '../data/mockJobs';
import { mockResume } from '../data/mockResume';
import { calculateMatch } from '../utils/matcher';
import { showToast } from '../components/Toast';

export default function AITools() {
  const [activeTab, setActiveTab] = useState('answers');
  const [catFilter, setCatFilter] = useState('All');
  const [expandedQ, setExpandedQ] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [clTone, setClTone] = useState('modern');
  const [interviewRole, setInterviewRole] = useState('DevOps Engineer');

  const topJobs = useMemo(() => {
    return mockJobs.map(j => ({ ...j, match: calculateMatch(j, mockResume) }))
      .sort((a, b) => b.match.total - a.match.total)
      .slice(0, 15);
  }, []);

  const selectedJob = topJobs.find(j => j.id === selectedJobId) || topJobs[0];

  const filteredQuestions = catFilter === 'All'
    ? commonQuestions
    : commonQuestions.filter(q => q.category === catFilter);

  const interviewQuestions = [
    { q: 'Walk me through your approach to designing a CI/CD pipeline for a microservices architecture.', difficulty: 'Hard' },
    { q: 'How would you handle a situation where your Kubernetes cluster is running out of resources during peak traffic?', difficulty: 'Medium' },
    { q: 'Explain the differences between Terraform and CloudFormation. When would you choose one over the other?', difficulty: 'Easy' },
    { q: 'Describe how you would implement a zero-downtime deployment strategy.', difficulty: 'Medium' },
    { q: 'What monitoring and alerting strategy would you implement for a production system with 100+ microservices?', difficulty: 'Hard' },
    { q: 'How do you manage secrets in a Kubernetes environment? Walk through your approach.', difficulty: 'Medium' },
    { q: 'Tell me about a time you resolved a critical production incident. What was your process?', difficulty: 'Easy' },
    { q: 'How would you design an infrastructure disaster recovery plan with RTO under 30 minutes?', difficulty: 'Hard' },
  ];

  const emailTemplates = [
    {
      title: 'Post-Application Follow-up',
      timing: 'Send 5-7 days after applying',
      body: `Dear Hiring Team,\n\nI hope this message finds you well. I recently applied for the ${selectedJob?.title || 'DevOps Engineer'} position and wanted to express my continued enthusiasm for the role.\n\nWith my ${mockResume.totalExperience} years of experience in DevOps and cloud infrastructure, including hands-on work with ${mockResume.skills.slice(0, 3).join(', ')}, I'm confident I would be a strong addition to your team.\n\nI would welcome the opportunity to discuss how my background aligns with your needs. Please don't hesitate to reach out if you need any additional information.\n\nBest regards,\n${mockResume.name}`
    },
    {
      title: 'Post-Interview Thank You',
      timing: 'Send within 24 hours of interview',
      body: `Dear [Interviewer Name],\n\nThank you for taking the time to interview me for the ${selectedJob?.title || 'DevOps Engineer'} position today. I really enjoyed learning more about the team and the challenges you're tackling.\n\nOur conversation about [specific topic discussed] further reinforced my excitement about the opportunity. I'm particularly drawn to the chance to contribute to your infrastructure scaling efforts.\n\nPlease let me know if there's anything else I can provide. I'm very enthusiastic about the possibility of joining your team.\n\nWarm regards,\n${mockResume.name}`
    },
    {
      title: 'LinkedIn Recruiter Outreach',
      timing: 'Use for cold outreach',
      body: `Hi [Recruiter Name],\n\nI came across your profile and noticed you recruit for DevOps/Cloud roles at ${selectedJob?.company || 'your company'}. I'm a ${mockResume.title} with ${mockResume.totalExperience} years of experience and certifications in AWS, CKA, and Terraform.\n\nI'd love to connect and learn about any relevant opportunities. I'm currently exploring new roles where I can contribute to infrastructure at scale.\n\nLooking forward to connecting!\n\nBest,\n${mockResume.name}`
    }
  ];

  return (
    <div className="page-enter">
      <div className="view-header">
        <h1>AI Tools ✦</h1>
        <p>AI-powered tools to supercharge your job search</p>
      </div>

      <div className="tabs animate-fade-in" style={{ marginBottom: 'var(--space-lg)', display: 'inline-flex' }}>
        {[
          { id: 'answers', label: '💬 Answer Bank' },
          { id: 'cover', label: '✉️ Cover Letter' },
          { id: 'interview', label: '🎯 Interview Prep' },
          { id: 'emails', label: '📧 Email Templates' },
        ].map(tab => (
          <button key={tab.id} className={`tab ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Answer Bank */}
      {activeTab === 'answers' && (
        <div className="animate-fade-in">
          <div className="ai-cat-filter">
            {questionCategories.map(cat => (
              <button key={cat} className={`tag ${catFilter === cat ? 'tag-active' : ''}`} onClick={() => setCatFilter(cat)}>
                {cat}
              </button>
            ))}
          </div>

          <div className="ai-qa-list">
            {filteredQuestions.map(q => (
              <div key={q.id} className="ai-qa-item glass-static">
                <button className="ai-qa-question" onClick={() => setExpandedQ(expandedQ === q.id ? null : q.id)}>
                  <span className="badge badge-neutral" style={{ fontSize: '0.6rem', flexShrink: 0 }}>{q.category}</span>
                  <span style={{ flex: 1, textAlign: 'left' }}>{q.question}</span>
                  <span style={{ transform: expandedQ === q.id ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }}>▾</span>
                </button>
                {expandedQ === q.id && (
                  <div className="ai-qa-answer">
                    <p style={{ whiteSpace: 'pre-line', fontSize: '0.875rem', lineHeight: 1.8 }}>{q.answer}</p>
                    <button className="btn btn-ghost btn-sm" style={{ marginTop: 'var(--space-sm)', alignSelf: 'flex-end' }}
                      onClick={() => { navigator.clipboard.writeText(q.answer); showToast('Answer copied!', 'success'); }}>
                      📋 Copy
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cover Letter Generator */}
      {activeTab === 'cover' && (
        <div className="animate-fade-in">
          <div className="ai-cl-layout">
            <div className="glass-static" style={{ padding: 'var(--space-lg)' }}>
              <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>Select a Job</h3>
              <div className="ai-cl-job-list">
                {topJobs.map(j => (
                  <button key={j.id}
                    className={`ai-cl-job-item ${selectedJobId === j.id ? 'active' : ''}`}
                    onClick={() => setSelectedJobId(j.id)}
                  >
                    <div className="company-logo avatar-sm" style={{ background: `${j.companyColor}20`, color: j.companyColor }}>{j.company.charAt(0)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="truncate" style={{ fontSize: '0.8125rem', fontWeight: 500 }}>{j.title}</div>
                      <div className="truncate" style={{ fontSize: '0.6875rem', color: 'var(--text-dim)' }}>{j.company}</div>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary-light)' }}>{j.match.total}%</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-static" style={{ padding: 'var(--space-lg)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
                <h3 className="card-title">Generated Cover Letter</h3>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {coverLetterTemplates.map(t => (
                    <button key={t.id} className={`btn ${clTone === t.id ? 'btn-primary' : 'btn-ghost'} btn-sm`} onClick={() => setClTone(t.id)}>
                      {t.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {selectedJob && (
                <div className="ai-cl-output">
                  <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-body)', fontSize: '0.85rem', lineHeight: 1.7, color: 'var(--text-secondary)' }}>
                    {generateCoverLetter(selectedJob, mockResume, clTone)}
                  </pre>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-sm)', marginTop: 'var(--space-md)' }}>
                <button className="btn btn-secondary" onClick={() => {
                  navigator.clipboard.writeText(generateCoverLetter(selectedJob, mockResume, clTone));
                  showToast('Cover letter copied!', 'success');
                }}>📋 Copy</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interview Prep */}
      {activeTab === 'interview' && (
        <div className="animate-fade-in">
          <div className="glass-static" style={{ padding: 'var(--space-lg)', marginBottom: 'var(--space-md)' }}>
            <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>🎯 Practice Questions for {interviewRole}</h3>
            <div className="ai-interview-list">
              {interviewQuestions.map((iq, i) => (
                <div key={i} className="ai-interview-item animate-fade-in" style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="ai-interview-num">{i + 1}</div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: 4 }}>{iq.q}</p>
                  </div>
                  <span className={`badge ${iq.difficulty === 'Hard' ? 'badge-danger' : iq.difficulty === 'Medium' ? 'badge-warning' : 'badge-success'}`}>
                    {iq.difficulty}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Email Templates */}
      {activeTab === 'emails' && (
        <div className="animate-fade-in">
          <div className="ai-email-grid">
            {emailTemplates.map((tmpl, i) => (
              <div key={i} className="glass-static animate-fade-in" style={{ padding: 'var(--space-lg)', animationDelay: `${i * 100}ms` }}>
                <h3 style={{ fontSize: '1rem', marginBottom: 4 }}>{tmpl.title}</h3>
                <span className="badge badge-neutral" style={{ marginBottom: 'var(--space-md)', display: 'inline-block' }}>⏰ {tmpl.timing}</span>
                <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-body)', fontSize: '0.825rem', lineHeight: 1.7, color: 'var(--text-secondary)', background: 'var(--bg-glass)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)', maxHeight: 250, overflow: 'auto' }}>
                  {tmpl.body}
                </pre>
                <button className="btn btn-ghost btn-sm" style={{ marginTop: 'var(--space-sm)' }}
                  onClick={() => { navigator.clipboard.writeText(tmpl.body); showToast('Template copied!', 'success'); }}>
                  📋 Copy Template
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .ai-cat-filter {
          display: flex;
          gap: var(--space-xs);
          margin-bottom: var(--space-lg);
          flex-wrap: wrap;
        }

        .ai-qa-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        .ai-qa-item {
          overflow: hidden;
        }

        .ai-qa-question {
          width: 100%;
          display: flex;
          align-items: center;
          gap: var(--space-md);
          padding: var(--space-md) var(--space-lg);
          background: transparent;
          border: none;
          color: var(--text-primary);
          cursor: pointer;
          font-family: var(--font-body);
          font-size: 0.875rem;
          font-weight: 500;
          text-align: left;
          transition: background var(--duration-fast);
        }

        .ai-qa-question:hover {
          background: var(--bg-glass);
        }

        .ai-qa-answer {
          padding: 0 var(--space-lg) var(--space-lg);
          display: flex;
          flex-direction: column;
          animation: fadeIn 0.2s ease-out;
        }

        .ai-cl-layout {
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: var(--space-lg);
          align-items: start;
        }

        .ai-cl-job-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
          max-height: 500px;
          overflow-y: auto;
        }

        .ai-cl-job-item {
          display: flex;
          align-items: center;
          gap: var(--space-sm);
          padding: var(--space-sm) var(--space-md);
          border: none;
          background: transparent;
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: background var(--duration-fast);
          font-family: var(--font-body);
          color: var(--text-primary);
        }

        .ai-cl-job-item:hover { background: var(--bg-glass); }
        .ai-cl-job-item.active { background: var(--bg-glass-active); }

        .ai-cl-output {
          background: var(--bg-glass);
          padding: var(--space-lg);
          border-radius: var(--radius-md);
          border: 1px solid var(--border-glass);
          max-height: 450px;
          overflow-y: auto;
        }

        .ai-interview-list {
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        .ai-interview-item {
          display: flex;
          align-items: flex-start;
          gap: var(--space-md);
          padding: var(--space-md);
          border-radius: var(--radius-md);
          border: 1px solid var(--border-glass);
          background: var(--bg-glass);
        }

        .ai-interview-num {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: var(--accent-primary-glow);
          color: var(--accent-primary-light);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 700;
          flex-shrink: 0;
        }

        .ai-email-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: var(--space-md);
        }

        @media (max-width: 900px) {
          .ai-cl-layout {
            grid-template-columns: 1fr;
          }
          .ai-cl-job-list {
            max-height: 200px;
          }
        }
      `}</style>
    </div>
  );
}
