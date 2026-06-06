import React, { useEffect, useState, useRef } from 'react';
import { useApp } from '../App.jsx';
import NoGuild from '../components/NoGuild.jsx';

const LEVEL_COLORS = { info: 'info', warn: 'warning', error: 'danger', debug: 'muted' };

export default function Logs() {
  const { selectedGuild, addWsListener } = useApp();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [autoScroll, setAutoScroll] = useState(true);
  const bottomRef = useRef(null);

  async function load(guildId) {
    setLoading(true);
    try {
      const res = await fetch(`/api/logs/${guildId}?limit=200`);
      const data = await res.json();
      setLogs(Array.isArray(data) ? data.reverse() : []);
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

  // Real-time spark log updates via WebSocket
  useEffect(() => {
    if (!selectedGuild) return;
    return addWsListener((msg) => {
      if (msg.type === 'SPARK_LOG' && msg.guildId === selectedGuild.id) {
        setLogs(prev => [...prev, msg.log]);
      }
    });
  }, [selectedGuild, addWsListener]);

  useEffect(() => {
    if (autoScroll && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  async function clearLogs() {
    if (!selectedGuild || !confirm('Clear all spark logs for this server?')) return;
    await fetch(`/api/logs/${selectedGuild.id}`, { method: 'DELETE' });
    setLogs([]);
  }

  if (!selectedGuild) return <NoGuild />;

  const filtered = filter === 'all' ? logs : logs.filter(l => l.level === filter);

  return (
    <div className="animate-in" style={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>🔥 Spark Logs</h1>
          <p style={{ color: 'var(--text-muted)' }}>Real-time bot and server activity logs</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={() => load(selectedGuild.id)}>🔄 Refresh</button>
          <button className="btn btn-danger" onClick={clearLogs} style={{ fontSize: 13 }}>🗑️ Clear</button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['all', 'info', 'warn', 'error', 'debug'].map(lvl => (
          <button
            key={lvl}
            onClick={() => setFilter(lvl)}
            style={{
              padding: '5px 14px',
              borderRadius: 20,
              border: `1px solid ${filter === lvl ? 'var(--primary)' : 'var(--border)'}`,
              background: filter === lvl ? 'rgba(88,101,242,0.2)' : 'transparent',
              color: filter === lvl ? 'var(--primary)' : 'var(--text-muted)',
              fontSize: 13,
              fontWeight: filter === lvl ? 600 : 400,
            }}
          >
            {lvl}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)' }}>
          <label className="toggle" style={{ width: 36, height: 20 }}>
            <input type="checkbox" checked={autoScroll} onChange={e => setAutoScroll(e.target.checked)} />
            <span className="toggle-slider" />
          </label>
          Auto-scroll
        </div>
      </div>

      {/* Log container */}
      <div style={{
        flex: 1,
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        overflow: 'auto',
        fontFamily: 'monospace',
        fontSize: 12,
        padding: 16,
      }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="icon">🔥</div>
            <p>No logs yet</p>
            <small>Spark logs will appear here as the bot runs commands and events</small>
          </div>
        ) : (
          filtered.map(log => (
            <div key={log.id} style={{
              display: 'flex',
              gap: 12,
              padding: '5px 0',
              borderBottom: '1px solid rgba(42,47,61,0.5)',
              alignItems: 'flex-start',
            }}>
              <span style={{ color: 'var(--text-muted)', flexShrink: 0, fontSize: 11 }}>
                {new Date(log.created_at).toLocaleTimeString()}
              </span>
              <span className={`badge badge-${LEVEL_COLORS[log.level] || 'muted'}`} style={{ flexShrink: 0 }}>
                {log.level}
              </span>
              <span style={{ color: 'var(--text)', flex: 1, wordBreak: 'break-word' }}>{log.message}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div style={{ marginTop: 10, fontSize: 11, color: 'var(--text-muted)', textAlign: 'right' }}>
        {filtered.length} log{filtered.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}
