import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import NoGuild from '../components/NoGuild.jsx';

const SOURCE_COLORS = { bot: 'info', dashboard: 'muted' };
const ACTION_ICONS = {
  COMMAND_EXECUTED: '⚡',
  SETTINGS_UPDATED: '⚙️',
  LOG_CHANNEL_SET: '📡',
  PREFIX_CHANGED: '🔤',
};

export default function ActionLogs() {
  const { selectedGuild, addWsListener } = useApp();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sourceFilter, setSourceFilter] = useState('all');

  async function load(guildId) {
    setLoading(true);
    try {
      const res = await fetch(`/api/action-logs/${guildId}?limit=150`);
      const data = await res.json();
      setLogs(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!selectedGuild) return;
    load(selectedGuild.id);
  }, [selectedGuild]);

  useEffect(() => {
    if (!selectedGuild) return;
    return addWsListener((msg) => {
      if (msg.type === 'ACTION_LOG' && msg.guildId === selectedGuild.id) {
        setLogs(prev => [msg.log, ...prev]);
      }
    });
  }, [selectedGuild, addWsListener]);

  if (!selectedGuild) return <NoGuild />;

  const filtered = sourceFilter === 'all' ? logs : logs.filter(l => l.source === sourceFilter);

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>📋 Action Logs</h1>
          <p style={{ color: 'var(--text-muted)' }}>Commands executed, settings changed, user actions</p>
        </div>
        <button className="btn btn-ghost" onClick={() => load(selectedGuild.id)}>🔄 Refresh</button>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['all', 'bot', 'dashboard'].map(s => (
          <button
            key={s}
            onClick={() => setSourceFilter(s)}
            style={{
              padding: '5px 16px',
              borderRadius: 20,
              border: `1px solid ${sourceFilter === s ? 'var(--primary)' : 'var(--border)'}`,
              background: sourceFilter === s ? 'rgba(88,101,242,0.2)' : 'transparent',
              color: sourceFilter === s ? 'var(--primary)' : 'var(--text-muted)',
              fontSize: 13,
              fontWeight: sourceFilter === s ? 600 : 400,
            }}
          >
            {s === 'bot' ? '🤖 Bot' : s === 'dashboard' ? '🖥️ Dashboard' : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state card" style={{ minHeight: 260 }}>
          <div className="icon">📋</div>
          <p>No action logs yet</p>
          <small>Actions from the bot and dashboard will appear here</small>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(log => (
            <div key={log.id} className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: 'var(--surface2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, flexShrink: 0,
              }}>
                {ACTION_ICONS[log.action_type] || '🔧'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>
                    {log.action_type.replace(/_/g, ' ')}
                  </span>
                  <span className={`badge badge-${SOURCE_COLORS[log.source] || 'muted'}`}>
                    {log.source}
                  </span>
                  {log.target && (
                    <code style={{ fontSize: 11, background: 'var(--bg)', padding: '2px 6px', borderRadius: 4, color: 'var(--primary)' }}>
                      {log.target}
                    </code>
                  )}
                </div>
                {log.details && (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{log.details}</p>
                )}
                <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                  {log.actor_name && <span>👤 {log.actor_name}</span>}
                  <span>🕐 {new Date(log.created_at).toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
