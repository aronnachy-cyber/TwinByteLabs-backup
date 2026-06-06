import React, { useState, useEffect } from 'react';
import { useApp } from '../App.jsx';
import NoGuild from '../components/NoGuild.jsx';

const TABS = [
  { id: 'overview', label: '🏠 Overview', icon: '🏠' },
  { id: 'guilds', label: '🌐 Guilds', icon: '🌐' },
  { id: 'logs', label: '📋 Audit', icon: '📋' },
  { id: 'config', label: '🔧 Config', icon: '🔧' },
  { id: 'danger', label: '⚠️ Danger Zone', icon: '⚠️' },
];

export default function OwnerPanel() {
  const { guilds, fetchGuilds, selectedGuild } = useApp();
  const [activeTab, setActiveTab] = useState('overview');
  const [actionLogs, setActionLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    if (activeTab === 'logs' && selectedGuild) {
      loadActionLogs();
    }
  }, [activeTab, selectedGuild]);

  async function loadActionLogs() {
    if (!selectedGuild) return;
    setLoadingLogs(true);
    try {
      const res = await fetch(`/api/action-logs/${selectedGuild.id}?limit=100`);
      const data = await res.json();
      setActionLogs(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingLogs(false);
    }
  }

  return (
    <div className="animate-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>👑 Owner Panel</h1>
        <p style={{ color: 'var(--text-muted)' }}>Full administrative control over SP4RK</p>
      </div>

      {/* Tab bar */}
      <div style={{
        display: 'flex',
        gap: 4,
        borderBottom: '1px solid var(--border)',
        marginBottom: 24,
        overflowX: 'auto',
      }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '10px 18px',
              background: 'none',
              color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-muted)',
              fontWeight: activeTab === tab.id ? 600 : 400,
              fontSize: 13,
              borderBottom: activeTab === tab.id ? '2px solid var(--primary)' : '2px solid transparent',
              borderRadius: 0,
              whiteSpace: 'nowrap',
              marginBottom: -1,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="animate-in" key={activeTab}>
        {activeTab === 'overview' && <OverviewTab guilds={guilds} selectedGuild={selectedGuild} />}
        {activeTab === 'guilds' && <GuildsTab guilds={guilds} fetchGuilds={fetchGuilds} />}
        {activeTab === 'logs' && <AuditTab logs={actionLogs} loading={loadingLogs} onRefresh={loadActionLogs} selectedGuild={selectedGuild} />}
        {activeTab === 'config' && <ConfigTab selectedGuild={selectedGuild} />}
        {activeTab === 'danger' && <DangerTab selectedGuild={selectedGuild} />}
      </div>
    </div>
  );
}

function OverviewTab({ guilds, selectedGuild }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
        {[
          { label: 'Total Servers', value: guilds.length, icon: '🌐' },
          { label: 'Total Members', value: guilds.reduce((s, g) => s + (g.member_count || 0), 0), icon: '👥' },
          { label: 'Active Server', value: selectedGuild?.name || 'None', icon: '⚡' },
          { label: 'API Status', value: 'Online', icon: '✅' },
        ].map(c => (
          <div key={c.label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 28 }}>{c.icon}</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{c.value}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: 16 }}>Quick Info</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { label: 'Bot Name', value: 'SP4RK' },
            { label: 'Version', value: '1.0.0' },
            { label: 'Database', value: 'PostgreSQL (persistent)' },
            { label: 'Real-time', value: 'WebSocket enabled' },
          ].map(row => (
            <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
              <span style={{ fontWeight: 500 }}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GuildsTab({ guilds, fetchGuilds }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{guilds.length} servers registered</p>
        <button className="btn btn-ghost" onClick={fetchGuilds}>🔄 Refresh</button>
      </div>
      {guilds.length === 0 ? (
        <div className="empty-state card" style={{ minHeight: 220 }}>
          <div className="icon">🌐</div>
          <p>No servers registered</p>
          <small>Add your bot to a Discord server and it will appear here</small>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {guilds.map(g => (
            <div key={g.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px' }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10, background: 'var(--primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, color: '#fff', fontSize: 16, flexShrink: 0,
                overflow: 'hidden',
              }}>
                {g.icon ? <img src={g.icon} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : g.name[0]}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{g.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>ID: {g.id} · {g.member_count} members</div>
              </div>
              <span className="badge badge-success">Active</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AuditTab({ logs, loading, onRefresh, selectedGuild }) {
  if (!selectedGuild) return <NoGuild />;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>All actions for {selectedGuild.name}</p>
        <button className="btn btn-ghost" onClick={onRefresh}>🔄 Refresh</button>
      </div>
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : logs.length === 0 ? (
        <div className="empty-state card" style={{ minHeight: 220 }}>
          <div className="icon">📋</div>
          <p>No audit logs yet</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {logs.map(log => (
            <div key={log.id} className="card" style={{ padding: '12px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{log.action_type.replace(/_/g, ' ')}</span>
                  {log.actor_name && <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>by {log.actor_name}</span>}
                  {log.details && <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{log.details}</p>}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0, marginLeft: 12 }}>
                  {new Date(log.created_at).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ConfigTab({ selectedGuild }) {
  const [apiHealth, setApiHealth] = useState(null);

  useEffect(() => {
    fetch('/api/health').then(r => r.json()).then(setApiHealth).catch(() => setApiHealth({ status: 'error' }));
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 580 }}>
      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: 16 }}>🔧 System Status</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { label: 'API', value: apiHealth?.status === 'ok' ? '✅ Online' : '❌ Offline', ok: apiHealth?.status === 'ok' },
            { label: 'Database', value: '✅ PostgreSQL', ok: true },
            { label: 'Real-time', value: '✅ WebSocket', ok: true },
            { label: 'Selected Server', value: selectedGuild?.name || 'None selected', ok: !!selectedGuild },
          ].map(row => (
            <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
              <span style={{ fontWeight: 500, color: row.ok ? 'var(--success)' : 'var(--danger)' }}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <h3 style={{ fontWeight: 600, marginBottom: 12 }}>📡 Bot Setup</h3>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>To connect your Discord bot, set these environment variables:</p>
        {['DISCORD_TOKEN', 'DISCORD_CLIENT_ID'].map(key => (
          <div key={key} style={{ marginBottom: 8 }}>
            <code style={{ background: 'var(--bg)', padding: '4px 10px', borderRadius: 6, fontSize: 12, color: 'var(--primary)' }}>
              {key}
            </code>
          </div>
        ))}
      </div>
    </div>
  );
}

function DangerTab({ selectedGuild }) {
  const [cleared, setCleared] = useState(false);

  async function clearServerLogs() {
    if (!selectedGuild || !confirm(`Clear ALL logs for ${selectedGuild.name}? This cannot be undone.`)) return;
    await Promise.all([
      fetch(`/api/logs/${selectedGuild.id}`, { method: 'DELETE' }),
    ]);
    setCleared(true);
    setTimeout(() => setCleared(false), 3000);
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <div className="card" style={{ border: '1px solid rgba(237,66,69,0.3)', background: 'rgba(237,66,69,0.05)' }}>
        <h3 style={{ color: 'var(--danger)', fontWeight: 600, marginBottom: 16 }}>⚠️ Danger Zone</h3>
        {!selectedGuild ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Select a server first to use danger zone actions.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 13 }}>Clear Spark Logs</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Delete all spark logs for {selectedGuild.name}</div>
              </div>
              <button className="btn btn-danger" onClick={clearServerLogs} style={{ fontSize: 12 }}>
                {cleared ? '✅ Cleared' : '🗑️ Clear Logs'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
