import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import NoGuild from '../components/NoGuild.jsx';

export default function Dashboard() {
  const { selectedGuild, addWsListener } = useApp();
  const [settings, setSettings] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  async function load(guildId) {
    setLoading(true);
    try {
      const [s, a, l] = await Promise.all([
        fetch(`/api/settings/${guildId}`).then(r => r.json()),
        fetch(`/api/analytics/${guildId}`).then(r => r.json()),
        fetch(`/api/logs/${guildId}?limit=5`).then(r => r.json()),
      ]);
      setSettings(s);
      setAnalytics(a);
      setRecentLogs(Array.isArray(l) ? l : []);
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
      if (msg.guildId === selectedGuild.id) {
        if (msg.type === 'SETTINGS_UPDATED') load(selectedGuild.id);
        if (msg.type === 'ANALYTICS_EVENT') load(selectedGuild.id);
        if (msg.type === 'SPARK_LOG') load(selectedGuild.id);
      }
    });
  }, [selectedGuild, addWsListener]);

  if (!selectedGuild) return <NoGuild />;
  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

  const sum = analytics?.summary || {};

  return (
    <div className="animate-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
          {selectedGuild.name}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Server overview and quick stats</p>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Members', value: selectedGuild.member_count || '—', icon: '👥', color: 'var(--primary)' },
          { label: 'Commands Run', value: sum.commands ?? 0, icon: '⚡', color: 'var(--accent)' },
          { label: 'Messages', value: sum.messages ?? 0, icon: '💬', color: 'var(--success)' },
          { label: 'Joined', value: sum.members_joined ?? 0, icon: '📥', color: 'var(--warning)' },
        ].map(c => (
          <div key={c.label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: `${c.color}22`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 22, flexShrink: 0,
            }}>{c.icon}</div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{c.value}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Settings Summary */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Current Settings
          </h3>
          {settings ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Log Channel', value: settings.log_channel_id ? `#${settings.log_channel_id}` : 'Not set' },
                { label: 'Prefix', value: settings.prefix || '!' },
                { label: 'Auto Mod', value: settings.auto_mod ? '✅ Enabled' : '❌ Disabled' },
                { label: 'Anti Spam', value: settings.anti_spam ? '✅ Enabled' : '❌ Disabled' },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{row.label}</span>
                  <span style={{ fontWeight: 500, fontSize: 13 }}>{row.value}</span>
                </div>
              ))}
            </div>
          ) : <p style={{ color: 'var(--text-muted)' }}>No settings loaded</p>}
        </div>

        {/* Recent Spark Logs */}
        <div className="card">
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Recent Spark Logs
          </h3>
          {recentLogs.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="icon">🔥</div>
              <small>No spark logs yet</small>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentLogs.map(log => (
                <div key={log.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span className={`badge badge-${log.level === 'error' ? 'danger' : log.level === 'warn' ? 'warning' : 'info'}`}>
                    {log.level}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text)', flex: 1 }}>{log.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
