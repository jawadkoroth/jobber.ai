import React, { useState, useEffect } from 'react';
import { showToast } from '../components/Toast';
import { getApplications, updateApplication, removeApplication } from '../utils/storage';
import { formatRelativeTime } from '../utils/notifications';

const STAGES = [
  { id: 'wishlist', label: 'Wishlist', icon: '☆', color: '#7C8DB5' },
  { id: 'applied', label: 'Applied', icon: '📨', color: '#6C5CE7' },
  { id: 'screening', label: 'Screening', icon: '🔍', color: '#00CEC9' },
  { id: 'interview', label: 'Interview', icon: '💬', color: '#55EFC4' },
  { id: 'offer', label: 'Offer', icon: '🎉', color: '#00B894' },
  { id: 'rejected', label: 'Rejected', icon: '✕', color: '#FF6B6B' },
];

export default function Applications() {
  const [apps, setApps] = useState(getApplications());
  const [dragItem, setDragItem] = useState(null);
  const [editingApp, setEditingApp] = useState(null);
  const [noteText, setNoteText] = useState('');

  const refresh = () => setApps(getApplications());

  const handleDragStart = (app) => {
    setDragItem(app);
  };

  const handleDrop = (stageId) => {
    if (dragItem && dragItem.status !== stageId) {
      updateApplication(dragItem.id, { status: stageId });
      showToast(`Moved to ${STAGES.find(s => s.id === stageId).label}`, 'success');
      refresh();
    }
    setDragItem(null);
  };

  const handleRemove = (appId) => {
    removeApplication(appId);
    showToast('Application removed', 'info');
    refresh();
  };

  const handleSaveNote = (app) => {
    updateApplication(app.id, { notes: noteText });
    showToast('Note saved', 'success');
    setEditingApp(null);
    refresh();
  };

  return (
    <div className="page-enter">
      <div className="view-header">
        <h1>Applications ☰</h1>
        <p>Track your applications across all stages. Drag cards to move them between stages.</p>
      </div>

      {apps.length === 0 ? (
        <div className="empty-state glass-static animate-fade-in" style={{ marginTop: 'var(--space-xl)' }}>
          <div className="empty-state-icon">📋</div>
          <h3>No applications yet</h3>
          <p>Apply to jobs from the Job Feed and they'll appear here for tracking.</p>
        </div>
      ) : (
        <div className="kanban animate-fade-in">
          {STAGES.map(stage => {
            const stageApps = apps.filter(a => a.status === stage.id);
            return (
              <div
                key={stage.id}
                className={`kanban-col ${dragItem ? 'kanban-col-droppable' : ''}`}
                onDragOver={e => e.preventDefault()}
                onDrop={() => handleDrop(stage.id)}
              >
                <div className="kanban-col-header">
                  <span className="kanban-col-icon">{stage.icon}</span>
                  <span className="kanban-col-title">{stage.label}</span>
                  <span className="kanban-col-count" style={{ background: `${stage.color}20`, color: stage.color }}>
                    {stageApps.length}
                  </span>
                </div>
                
                <div className="kanban-col-body">
                  {stageApps.map(app => (
                    <div
                      key={app.id}
                      className="kanban-card glass"
                      draggable
                      onDragStart={() => handleDragStart(app)}
                      style={{ borderTop: `2px solid ${stage.color}` }}
                    >
                      <div className="kanban-card-header">
                        <div className="company-logo avatar-sm" style={{ background: `${app.job.companyColor}20`, color: app.job.companyColor }}>
                          {app.job.company.charAt(0)}
                        </div>
                        <div className="kanban-card-info">
                          <div className="kanban-card-title">{app.job.title}</div>
                          <div className="kanban-card-company">{app.job.company}</div>
                        </div>
                      </div>
                      <div className="kanban-card-meta">
                        <span className="badge badge-neutral badge-platform" style={{ fontSize: '0.6rem' }}>{app.job.platform}</span>
                        <span className="text-dim" style={{ fontSize: '0.6875rem' }}>{formatRelativeTime(app.appliedAt)}</span>
                      </div>
                      {app.notes && (
                        <div className="kanban-card-note">📝 {app.notes.substring(0, 50)}{app.notes.length > 50 ? '...' : ''}</div>
                      )}
                      <div className="kanban-card-actions">
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.6875rem', padding: '3px 8px' }} onClick={() => { setEditingApp(app); setNoteText(app.notes || ''); }}>
                          📝 Note
                        </button>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.6875rem', padding: '3px 8px', color: 'var(--accent-danger)' }} onClick={() => handleRemove(app.id)}>
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  {stageApps.length === 0 && (
                    <div className="kanban-empty">
                      Drop here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Note Editor Modal */}
      {editingApp && (
        <div className="modal-overlay" onClick={() => setEditingApp(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Notes — {editingApp.job.title}</h3>
              <button className="modal-close" onClick={() => setEditingApp(null)}>×</button>
            </div>
            <textarea
              className="input"
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="Add notes about this application..."
              rows={5}
              style={{ width: '100%' }}
            />
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingApp(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => handleSaveNote(editingApp)}>Save Note</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .kanban {
          display: flex;
          gap: var(--space-md);
          overflow-x: auto;
          padding-bottom: var(--space-md);
          -webkit-overflow-scrolling: touch;
        }

        .kanban-col {
          min-width: 220px;
          max-width: 280px;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
        }

        .kanban-col-droppable .kanban-col-body {
          border: 1px dashed var(--border-glass-hover);
          border-radius: var(--radius-md);
        }

        .kanban-col-header {
          display: flex;
          align-items: center;
          gap: var(--space-sm);
          padding: var(--space-sm) var(--space-sm);
        }

        .kanban-col-icon { font-size: 1rem; }

        .kanban-col-title {
          font-family: var(--font-heading);
          font-size: 0.8125rem;
          font-weight: 600;
          color: var(--text-primary);
          flex: 1;
        }

        .kanban-col-count {
          font-size: 0.6875rem;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: var(--radius-full);
        }

        .kanban-col-body {
          display: flex;
          flex-direction: column;
          gap: var(--space-sm);
          min-height: 100px;
          padding: var(--space-xs);
          border-radius: var(--radius-md);
          transition: border-color var(--duration-fast);
        }

        .kanban-card {
          padding: var(--space-sm) var(--space-md);
          cursor: grab;
          display: flex;
          flex-direction: column;
          gap: var(--space-xs);
          border-radius: var(--radius-md) !important;
        }

        .kanban-card:active { cursor: grabbing; }

        .kanban-card-header {
          display: flex;
          align-items: center;
          gap: var(--space-sm);
        }

        .kanban-card-info {
          min-width: 0;
          flex: 1;
        }

        .kanban-card-title {
          font-size: 0.8125rem;
          font-weight: 500;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .kanban-card-company {
          font-size: 0.6875rem;
          color: var(--text-dim);
        }

        .kanban-card-meta {
          display: flex;
          align-items: center;
          gap: var(--space-xs);
        }

        .kanban-card-note {
          font-size: 0.6875rem;
          color: var(--text-dim);
          font-style: italic;
          padding: 4px 8px;
          background: var(--bg-glass);
          border-radius: var(--radius-sm);
        }

        .kanban-card-actions {
          display: flex;
          justify-content: flex-end;
          gap: 4px;
          opacity: 0;
          transition: opacity var(--duration-fast);
        }

        .kanban-card:hover .kanban-card-actions { opacity: 1; }

        .kanban-empty {
          padding: var(--space-xl);
          text-align: center;
          color: var(--text-dim);
          font-size: 0.75rem;
          border: 1px dashed var(--border-glass);
          border-radius: var(--radius-md);
        }

        @media (max-width: 768px) {
          .kanban-col {
            min-width: 200px;
          }
        }
      `}</style>
    </div>
  );
}
