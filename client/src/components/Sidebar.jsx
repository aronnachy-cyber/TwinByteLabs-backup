import React from 'react';
import { NavLink } from 'react-router-dom';

const navItems = [
  { path: '/dashboard', icon: '⚡', label: 'Dashboard' },
  { path: '/settings', icon: '⚙️', label: 'Settings' },
  { path: '/logs', icon: '🔥', label: 'Spark Logs' },
  { path: '/action-logs', icon: '📋', label: 'Action Logs' },
  { path: '/analytics', icon: '📊', label: 'Analytics' },
  { path: '/owner', icon: '👑', label: 'Owner Panel' },
];

export default function Sidebar() {
  return (
    <aside style={{
      width: 220,
      background: 'var(--surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{
        padding: '20px 20px 16px',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'linear-gradient(135deg, var(--primary), var(--accent))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 18,
            fontWeight: 700,
            color: '#fff',
            flexShrink: 0,
          }}>⚡</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>SP4RK</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Bot Dashboard</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px', overflow: 'auto' }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', padding: '4px 10px 8px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Navigation
        </div>
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 10px',
              borderRadius: 8,
              color: isActive ? '#fff' : 'var(--text-muted)',
              background: isActive ? 'rgba(88,101,242,0.2)' : 'transparent',
              fontWeight: isActive ? 600 : 400,
              textDecoration: 'none',
              marginBottom: 2,
              borderLeft: isActive ? '2px solid var(--primary)' : '2px solid transparent',
              transition: 'all 0.15s ease',
            })}
          >
            <span style={{ fontSize: 16, flexShrink: 0 }}>{item.icon}</span>
            <span style={{ fontSize: 13 }}>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border)',
        fontSize: 11,
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <div style={{
          width: 6, height: 6, borderRadius: '50%',
          background: 'var(--success)',
          flexShrink: 0,
        }} />
        SP4RK Online
      </div>
    </aside>
  );
}
