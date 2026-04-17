import React, { useState, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import ToastContainer from './components/Toast';
import Dashboard from './views/Dashboard';
import JobFeed from './views/JobFeed';
import Applications from './views/Applications';
import ResumeManager from './views/ResumeManager';
import AITools from './views/AITools';
import Analytics from './views/Analytics';
import Settings from './views/Settings';
import AutomationLog from './views/AutomationLog';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleNavigate = useCallback((page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectJob = useCallback((job) => {
    setActivePage('jobs');
  }, []);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} onSelectJob={handleSelectJob} />;
      case 'jobs':
        return <JobFeed />;
      case 'applications':
        return <Applications />;
      case 'automation':
        return <AutomationLog />;
      case 'resume':
        return <ResumeManager />;
      case 'ai-tools':
        return <AITools />;
      case 'analytics':
        return <Analytics />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={handleNavigate} onSelectJob={handleSelectJob} />;
    }
  };

  return (
    <>
      {/* Animated Background */}
      <div className="app-bg">
        <div className="app-bg-blob" />
      </div>

      {/* App Layout */}
      <div className="app-layout">
        <Sidebar
          activePage={activePage}
          onNavigate={handleNavigate}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        <main className={`app-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
          {renderPage()}
        </main>
      </div>

      {/* Toast Notifications */}
      <ToastContainer />
    </>
  );
}
