import React from 'react';

export default function NoGuild() {
  return (
    <div className="empty-state" style={{ height: '60vh' }}>
      <div className="icon">🖥️</div>
      <p style={{ fontSize: 17, fontWeight: 600 }}>No Server Selected</p>
      <small>Use the server selector above to choose a Discord server to manage.</small>
    </div>
  );
}
