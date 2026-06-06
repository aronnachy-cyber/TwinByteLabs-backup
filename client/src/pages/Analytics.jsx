import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import NoGuild from '../components/NoGuild.jsx';

function Bar({ value, max, color = 'var(--primary)' }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 3, transition: 'width 0.4s ease' }} />
    </div>
  );
}

export default function Analytics() {
  const { selectedGuild, addWsListener } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(30);

  async function load(guildId) {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics/${guildId}?days=${days}`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!selectedGuild) return;
    load(selectedGuild.id);
  }, [selectedGuild, days]);

  useEffect(() => {
    if (!selectedGuild) return;
    return addWsListener((msg) => {
      if (msg.type === 'ANALYTICS_EVENT' && msg.guildId === selectedGuild.id) {
        load(selectedGuild.id);
      }
    });
  }, [selectedGuild, addWsListener]);

  if (!selectedGuild) return <NoGuild />;
  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

  const sum = data?.summary || {};
  const topCmds = data?.top_commands || [];
  const daily = data?.daily || [];

  const maxCmd = topCmds.reduce((m, c) => Math.max(m, parseInt(c.count || 0)), 0);

  // Build daily chart data (last N days)
  const dateMap = {};
  daily.forEach(row => {
    const d = new Date(row.day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (!dateMap[d]) dateMap[d] = 0;
    dateMap[d] += parseInt(row.total || 0);
  });
  const chartDays = Object.entries(dateMap).slice(-14);
  const maxVal = chartDays.reduce((m, [, v]) => Math.max(m, v), 0);

  return (
    <div className="animate-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>📊 Analytics</h1>
          <p style={{ color: 'var(--text-muted)' }}>Server activity and usage statistics</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {[7, 30, 90].map(d => (
            <button
              key={d}
              onClick={() => setDays(d)}
              style={{
                padding: '5px 14px',
                borderRadius: 20,
                border: `1px solid ${days === d ? 'var(--primary)' : 'var(--border)'}`,
                background: days === d ? 'rgba(88,101,242,0.2)' : 'transparent',
                color: days === d ? 'var(--primary)' : 'var(--text-muted)',
                fontSize: 13,
              }}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Commands Run', value: sum.commands ?? 0, icon: '⚡', color: '#5865f2' },
          { label: 'Messages', value: sum.messages ?? 0, icon: '💬', color: '#57f287' },
          { label: 'Members Joined', value: sum.members_joined ?? 0, icon: '📥', color: '#fee75c' },
          { label: 'Members Left', value: sum.members_left ?? 0, icon: '📤', color: '#ed4245' },
        ].map(c => (
          <div key={c.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{c.icon}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: c.color }}>{c.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{c.label}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>last {days} days</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Activity chart */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: 18, fontSize: 14 }}>Daily Activity</h3>
          {chartDays.length === 0 ? (
            <div className="empty-state" style={{ padding: 32 }}>
              <div className="icon">📈</div>
              <small>No activity data yet</small>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {chartDays.map(([date, val]) => (
                <div key={date} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', width: 70, flexShrink: 0 }}>{date}</span>
                  <div style={{ flex: 1 }}>
                    <Bar value={val} max={maxVal} color="var(--primary)" />
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', width: 30, textAlign: 'right' }}>{val}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top commands */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: 18, fontSize: 14 }}>Top Commands</h3>
          {topCmds.length === 0 ? (
            <div className="empty-state" style={{ padding: 32 }}>
              <div className="icon">⚡</div>
              <small>No commands tracked yet</small>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {topCmds.map((cmd, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span>
                      <span style={{ color: 'var(--text-muted)', marginRight: 6 }}>#{i + 1}</span>
                      <code style={{ color: 'var(--primary)' }}>/{cmd.command || 'unknown'}</code>
                    </span>
                    <span style={{ fontWeight: 600 }}>{cmd.count}</span>
                  </div>
                  <Bar value={parseInt(cmd.count)} max={maxCmd} color="var(--accent)" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
