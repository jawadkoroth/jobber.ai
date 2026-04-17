import React, { useState } from 'react';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: '◉' },
  { id: 'jobs', label: 'Job Feed', icon: '⟐' },
  { id: 'applications', label: 'Applications', icon: '☰' },
  { id: 'automation', label: 'Automation', icon: '⚡' },
  { id: 'resume', label: 'Resume', icon: '◧' },
  { id: 'ai-tools', label: 'AI Tools', icon: '✦' },
  { id: 'analytics', label: 'Analytics', icon: '◫' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function Sidebar({ activePage, onNavigate, collapsed, onToggleCollapse }) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo" onClick={() => onNavigate('dashboard')}>
          <div className="sidebar-logo-icon">JA</div>
          {!collapsed && (
            <div className="sidebar-logo-text">
              <span className="sidebar-logo-name">jobber.ai</span>
              <span className="sidebar-logo-version">v1.0</span>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              className={`sidebar-nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
            >
              <span className="sidebar-nav-icon">{item.icon}</span>
              {!collapsed && <span className="sidebar-nav-label">{item.label}</span>}
              {activePage === item.id && <div className="sidebar-nav-indicator" />}
            </button>
          ))}
        </nav>

        {/* Collapse Toggle */}
        <div className="sidebar-footer">
          <button
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            <span style={{ transform: collapsed ? 'rotate(180deg)' : 'none', display: 'inline-block', transition: 'transform 0.3s' }}>
              ‹
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-nav">
        {navItems.slice(0, 5).map(item => (
          <button
            key={item.id}
            className={`mobile-nav-item ${activePage === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <span className="mobile-nav-icon">{item.icon}</span>
            <span className="mobile-nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <style>{`
        .sidebar {
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          width: var(--sidebar-width);
          background: var(--bg-surface);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-right: 1px solid var(--border-glass);
          display: flex;
          flex-direction: column;
          z-index: 50;
          transition: width var(--duration-slow) var(--ease-out);
          overflow: hidden;
        }

        .sidebar-collapsed {
          width: var(--sidebar-collapsed);
        }

        .sidebar-logo {
          display: flex;
          align-items: center;
          gap: var(--space-md);
          padding: var(--space-lg);
          cursor: pointer;
          border-bottom: 1px solid var(--border-glass);
          flex-shrink: 0;
        }

        .sidebar-logo-icon {
          width: 40px;
          height: 40px;
          border-radius: var(--radius-md);
          background: linear-gradient(135deg, var(--accent-primary), var(--accent-secondary));
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-heading);
          font-weight: 700;
          font-size: 0.9rem;
          color: #fff;
          flex-shrink: 0;
        }

        .sidebar-logo-text {
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .sidebar-logo-name {
          font-family: var(--font-heading);
          font-weight: 700;
          font-size: 1.1rem;
          color: var(--text-primary);
          white-space: nowrap;
        }

        .sidebar-logo-version {
          font-size: 0.6875rem;
          color: var(--text-dim);
        }

        .sidebar-nav {
          flex: 1;
          padding: var(--space-md) var(--space-sm);
          display: flex;
          flex-direction: column;
          gap: 2px;
          overflow-y: auto;
        }

        .sidebar-nav-item {
          position: relative;
          display: flex;
          align-items: center;
          gap: var(--space-md);
          padding: 11px 14px;
          border: none;
          background: transparent;
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: all var(--duration-normal) var(--ease-out);
          color: var(--text-secondary);
          font-family: var(--font-body);
          font-size: 0.875rem;
          font-weight: 450;
          white-space: nowrap;
          overflow: hidden;
        }

        .sidebar-nav-item:hover {
          background: var(--bg-glass);
          color: var(--text-primary);
        }

        .sidebar-nav-item.active {
          background: var(--bg-glass-active);
          color: var(--text-primary);
        }

        .sidebar-nav-icon {
          font-size: 1.1rem;
          width: 24px;
          text-align: center;
          flex-shrink: 0;
          line-height: 1;
        }

        .sidebar-nav-label {
          opacity: 1;
          transition: opacity var(--duration-normal);
        }

        .sidebar-collapsed .sidebar-nav-label {
          opacity: 0;
          width: 0;
        }

        .sidebar-nav-indicator {
          position: absolute;
          right: 0;
          top: 50%;
          transform: translateY(-50%);
          width: 3px;
          height: 20px;
          border-radius: 3px 0 0 3px;
          background: linear-gradient(180deg, var(--accent-primary), var(--accent-secondary));
          animation: fadeIn var(--duration-normal) var(--ease-out);
        }

        .sidebar-footer {
          padding: var(--space-md);
          border-top: 1px solid var(--border-glass);
          flex-shrink: 0;
        }

        .sidebar-collapse-btn {
          width: 100%;
          padding: 8px;
          background: var(--bg-glass);
          border: 1px solid var(--border-glass);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          cursor: pointer;
          font-size: 1rem;
          transition: all var(--duration-fast);
        }

        .sidebar-collapse-btn:hover {
          background: var(--bg-glass-hover);
          color: var(--text-primary);
        }

        /* Mobile Bottom Nav */
        .mobile-nav {
          display: none;
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          background: var(--bg-surface);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-top: 1px solid var(--border-glass);
          z-index: 50;
          padding: var(--space-xs) 0;
          padding-bottom: env(safe-area-inset-bottom, 4px);
        }

        .mobile-nav {
          display: none;
          justify-content: space-around;
          align-items: center;
        }

        .mobile-nav-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          padding: 6px 8px;
          background: none;
          border: none;
          color: var(--text-dim);
          cursor: pointer;
          font-size: 0.625rem;
          transition: color var(--duration-fast);
          font-family: var(--font-body);
        }

        .mobile-nav-item.active {
          color: var(--accent-primary-light);
        }

        .mobile-nav-icon {
          font-size: 1.25rem;
        }

        @media (max-width: 768px) {
          .sidebar { display: none; }
          .mobile-nav { display: flex; }
        }
      `}</style>
    </>
  );
}
