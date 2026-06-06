import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../App.jsx';

export default function GuildSelector() {
  const { guilds, selectedGuild, selectGuild, loadingGuilds, fetchGuilds, wsReady } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  function handleSelect(guild) {
    selectGuild(guild);
    setOpen(false);
  }

  return (
    <header style={{
      padding: '12px 24px',
      borderBottom: '1px solid var(--border)',
      background: 'var(--surface)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
      flexShrink: 0,
    }}>
      {/* Server selector */}
      <div ref={ref} style={{ position: 'relative' }}>
        <button
          onClick={() => setOpen(o => !o)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 14px',
            background: 'var(--surface2)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            color: 'var(--text)',
            minWidth: 220,
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {selectedGuild ? (
              <>
                <div style={{
                  width: 28, height: 28, borderRadius: 8, overflow: 'hidden',
                  background: 'var(--primary)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 14, fontWeight: 700, color: '#fff',
                  flexShrink: 0,
                }}>
                  {selectedGuild.icon
                    ? <img src={selectedGuild.icon} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : selectedGuild.name[0]
                  }
                </div>
                <span style={{ fontWeight: 500, fontSize: 13 }}>{selectedGuild.name}</span>
              </>
            ) : (
              <>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>🖥️</div>
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Select a Server</span>
              </>
            )}
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{open ? '▲' : '▼'}</span>
        </button>

        {open && (
          <div style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            width: '100%',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            zIndex: 100,
            overflow: 'hidden',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
            minWidth: 260,
          }}>
            <div style={{ padding: '10px 12px 6px', fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Your Servers
            </div>
            {loadingGuilds ? (
              <div style={{ padding: '20px', textAlign: 'center' }}>
                <div className="spinner" style={{ margin: '0 auto' }} />
              </div>
            ) : guilds.length === 0 ? (
              <div style={{ padding: '16px', color: 'var(--text-muted)', textAlign: 'center', fontSize: 13 }}>
                No servers found.<br />
                <span style={{ fontSize: 12 }}>Add your bot to a server first.</span>
              </div>
            ) : (
              guilds.map(g => (
                <button
                  key={g.id}
                  onClick={() => handleSelect(g)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    padding: '9px 12px',
                    background: selectedGuild?.id === g.id ? 'rgba(88,101,242,0.15)' : 'transparent',
                    color: selectedGuild?.id === g.id ? '#fff' : 'var(--text)',
                    textAlign: 'left',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, overflow: 'hidden',
                    background: 'var(--primary)', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 15, fontWeight: 700, color: '#fff',
                    flexShrink: 0,
                  }}>
                    {g.icon ? <img src={g.icon} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : g.name[0]}
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{g.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{g.member_count} members</div>
                  </div>
                  {selectedGuild?.id === g.id && (
                    <span style={{ marginLeft: 'auto', color: 'var(--primary)', fontSize: 14 }}>✓</span>
                  )}
                </button>
              ))
            )}
            <button
              onClick={() => { fetchGuilds(); }}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                width: '100%', padding: '9px 12px',
                color: 'var(--text-muted)', fontSize: 12,
                background: 'transparent',
              }}
            >
              🔄 Refresh servers
            </button>
          </div>
        )}
      </div>

      {/* Status indicators */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
          <div style={{
            width: 7, height: 7, borderRadius: '50%',
            background: wsReady ? 'var(--success)' : 'var(--warning)',
          }} />
          {wsReady ? 'Live' : 'Connecting…'}
        </div>
        {selectedGuild && (
          <div style={{
            padding: '4px 10px',
            background: 'rgba(88,101,242,0.15)',
            borderRadius: 6,
            fontSize: 12,
            color: 'var(--primary)',
            fontWeight: 500,
          }}>
            ID: {selectedGuild.id}
          </div>
        )}
      </div>
    </header>
  );
}
