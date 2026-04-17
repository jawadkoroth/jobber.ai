import React, { useState, useEffect } from 'react';
import { showToast } from '../components/Toast';

const API = 'http://localhost:3001/api';

export default function Settings() {
  const [prefs, setPrefs] = useState({});
  const [loading, setLoading] = useState(true);
  const [resumeFile, setResumeFile] = useState(null);

  // Fetch preferences from backend
  useEffect(() => {
    fetch(`${API}/preferences`)
      .then(res => res.json())
      .then(data => {
        // Parse JSON lists safely
        const parsed = { ...data };
        ['targetRoles', 'locations', 'workType'].forEach(key => {
          if (typeof parsed[key] === 'string') {
            try { parsed[key] = JSON.parse(parsed[key]); }
            catch { parsed[key] = []; }
          }
        });
        setPrefs(parsed);
        setLoading(false);
      })
      .catch(() => {
        showToast('Could not load preferences from server', 'error');
        setLoading(false);
      });
  }, []);

  const handleSavePref = async (key, value) => {
    // Optimistic update
    const updated = { ...prefs, [key]: value };
    setPrefs(updated);
    
    // Save to backend
    try {
      await fetch(`${API}/preferences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: value })
      });
    } catch {
      showToast('Failed to save preference', 'error');
    }
  };

  const handleTestLogin = async (platform) => {
    try {
      showToast(`Opening browser for ${platform}...`, 'info');
      const res = await fetch(`${API}/test-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform })
      });
      const data = await res.json();
      if (res.ok) showToast(data.message, 'success');
      else showToast(data.error, 'error');
    } catch {
      showToast('Error connecting to server', 'error');
    }
  };

  const handleTestTelegram = async () => {
    try {
      showToast('Sending test message...', 'info');
      const res = await fetch(`${API}/test-telegram`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: prefs.telegramToken, chatId: prefs.telegramChatId })
      });
      if (res.ok) showToast('Test message sent! Check Telegram.', 'success');
      else showToast('Failed to send test message', 'error');
    } catch {
      showToast('Error connecting to server', 'error');
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('resume', file);

    try {
      showToast('Uploading resume...', 'info');
      const res = await fetch(`${API}/upload-resume`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        showToast('Resume uploaded successfully', 'success');
        handleSavePref('resumeName', file.name);
      } else {
        showToast('Failed to upload resume', 'error');
      }
    } catch {
      showToast('Error uploading resume', 'error');
    }
  };

  const ArrayInput = ({ label, valueKey, placeholder }) => {
    const [input, setInput] = useState('');
    const items = prefs[valueKey] || [];

    return (
      <div className="input-group">
        <label className="input-label">{label}</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
          {items.map((item, idx) => (
            <span key={idx} className="tag tag-active" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {item}
              <button 
                style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
                onClick={() => handleSavePref(valueKey, items.filter((_, i) => i !== idx))}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
        <input
          type="text"
          className="input"
          placeholder={placeholder}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && input.trim()) {
              handleSavePref(valueKey, [...items, input.trim()]);
              setInput('');
            }
          }}
        />
        <small className="text-dim">Press Enter to add</small>
      </div>
    );
  };

  if (loading) return <div className="page-enter" style={{ padding: 40 }}>Loading configurations...</div>;

  return (
    <div className="page-enter">
      <div className="view-header">
        <h1>Settings ⚙</h1>
        <p>Configure automation preferences, AI, and safety limits.</p>
      </div>

      <div className="st-sections">
        
        {/* A. Job Preferences */}
        <div className="glass-static st-section animate-fade-in">
          <h3 className="st-section-title">🎯 Job Preferences</h3>
          <p className="st-section-desc">What kind of jobs should the automation apply to?</p>

          <ArrayInput label="Target Job Roles" valueKey="targetRoles" placeholder="e.g. Lead DevOps Engineer" />
          <ArrayInput label="Preferred Locations" valueKey="locations" placeholder="e.g. Bangalore, Remote" />

          <div className="st-field-row" style={{ marginTop: 'var(--space-md)' }}>
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Experience Level (Years)</label>
              <input type="number" className="input" value={prefs.experience || 3} onChange={e => handleSavePref('experience', e.target.value)} />
            </div>
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Post Freshness (Days)</label>
              <select className="input" value={prefs.postFreshness || '3'} onChange={e => handleSavePref('postFreshness', e.target.value)}>
                <option value="1">Last 24 Hours</option>
                <option value="3">Last 3 Days</option>
                <option value="7">Last 7 Days</option>
                <option value="14">Last 14 Days</option>
              </select>
            </div>
          </div>
        </div>

        {/* B. Resume Upload */}
        <div className="glass-static st-section animate-fade-in stagger-1">
          <h3 className="st-section-title">📄 Resume</h3>
          <p className="st-section-desc">Upload the PDF resume to be attached to applications.</p>
          <div className="input-group">
            <input type="file" accept="application/pdf" onChange={handleResumeUpload} style={{ marginBottom: 8 }} />
            {prefs.resumeName && <div className="text-success">Current: {prefs.resumeName}</div>}
          </div>
        </div>

        {/* C. Telegram Bot Setup */}
        <div className="glass-static st-section animate-fade-in stagger-2">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 className="st-section-title">📱 Telegram Integration</h3>
              <p className="st-section-desc">Get notified about CAPTCHAs and approve answers via chat.</p>
            </div>
            <div className={`toggle ${prefs.telegramEnabled === 'true' ? 'active' : ''}`} onClick={() => handleSavePref('telegramEnabled', prefs.telegramEnabled === 'true' ? 'false' : 'true')} />
          </div>

          {prefs.telegramEnabled === 'true' && (
            <>
              <div className="st-field-row">
                <div className="input-group" style={{ flex: 1 }}>
                  <label className="input-label">Bot Token (from @BotFather)</label>
                  <input type="text" className="input" value={prefs.telegramToken || ''} onChange={e => handleSavePref('telegramToken', e.target.value)} placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11" />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label className="input-label">Your Chat ID</label>
                  <input type="text" className="input" value={prefs.telegramChatId || ''} onChange={e => handleSavePref('telegramChatId', e.target.value)} placeholder="123456789" />
                </div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={handleTestTelegram} style={{ marginTop: 'var(--space-md)' }}>Test Telegram Connection</button>
            </>
          )}
        </div>

        {/* D. Platform Credentials */}
        <div className="glass-static st-section animate-fade-in stagger-3">
          <h3 className="st-section-title">🔑 Automation Credentials</h3>
          <p className="st-section-desc">Credentials for platforms. Use Test Login to complete OTPs manually once.</p>

          {['Naukri', 'LinkedIn', 'Indeed', 'Default'].map(platform => {
            const isCompany = platform === 'Default';
            const emailKey = `${platform.toLowerCase()}Email`;
            const passKey = `${platform.toLowerCase()}Password`;

            return (
              <div key={platform} style={{ marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-glass)' }}>
                <h4 style={{ marginBottom: 8 }}>{isCompany ? 'Company Sites Auto-Signup' : platform}</h4>
                <div className="st-field-row">
                  <div className="input-group" style={{ flex: 1 }}>
                    <input type="text" className="input" value={prefs[emailKey] || ''} onChange={e => handleSavePref(emailKey, e.target.value)} placeholder="Email" />
                  </div>
                  <div className="input-group" style={{ flex: 1 }}>
                    <input type="password" className="input" value={prefs[passKey] || ''} onChange={e => handleSavePref(passKey, e.target.value)} placeholder="Password (hidden)" />
                  </div>
                  {!isCompany && (
                    <button className="btn btn-ghost" onClick={() => handleTestLogin(platform)} title="Open browser to login manually">
                      Test Login
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* E. Safety Limits */}
        <div className="glass-static st-section animate-fade-in stagger-4">
          <h3 className="st-section-title">🛡️ Safety Limits & Schedule</h3>
          <p className="st-section-desc">Limits to prevent account bans.</p>

          <div className="st-field-row" style={{ marginBottom: 'var(--space-md)' }}>
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Max Applications / Day</label>
              <input type="number" className="input" value={prefs.maxPerDay || 40} onChange={e => handleSavePref('maxPerDay', e.target.value)} />
            </div>
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Max / Run</label>
              <input type="number" className="input" value={prefs.maxPerRun || 15} onChange={e => handleSavePref('maxPerRun', e.target.value)} />
            </div>
          </div>

          <div className="st-field-row">
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Morning Schedule (IST)</label>
              <input type="time" className="input" value={prefs.scheduleMorning || '09:00'} onChange={e => handleSavePref('scheduleMorning', e.target.value)} />
            </div>
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Afternoon Schedule (IST)</label>
              <input type="time" className="input" value={prefs.scheduleAfternoon || '14:30'} onChange={e => handleSavePref('scheduleAfternoon', e.target.value)} />
            </div>
          </div>
        </div>

      </div>

      <style>{`
        .st-sections { display: flex; flex-direction: column; gap: var(--space-md); max-width: 800px; padding-bottom: 40px; }
        .st-section { padding: var(--space-xl); }
        .st-section-title { font-size: 1.1rem; margin-bottom: 4px; }
        .st-section-desc { font-size: 0.8125rem; color: var(--text-secondary); margin-bottom: var(--space-lg); }
        .st-field-row { display: flex; gap: var(--space-md); align-items: flex-end; }
        @media (max-width: 600px) { .st-field-row { flex-direction: column; align-items: stretch; } }
      `}</style>
    </div>
  );
}
