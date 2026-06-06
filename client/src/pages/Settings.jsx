import React, { useEffect, useState } from 'react';
import { useApp } from '../App.jsx';
import NoGuild from '../components/NoGuild.jsx';

export default function Settings() {
  const { selectedGuild, addWsListener } = useApp();
  const [form, setForm] = useState({
    log_channel_id: '',
    prefix: '!',
    welcome_channel_id: '',
    mute_role_id: '',
    auto_mod: false,
    anti_spam: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function load(guildId) {
    setLoading(true);
    try {
      const res = await fetch(`/api/settings/${guildId}`);
      const data = await res.json();
      setForm({
        log_channel_id: data.log_channel_id || '',
        prefix: data.prefix || '!',
        welcome_channel_id: data.welcome_channel_id || '',
        mute_role_id: data.mute_role_id || '',
        auto_mod: !!data.auto_mod,
        anti_spam: !!data.anti_spam,
      });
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

  // Real-time sync: if bot changes a setting, reflect instantly
  useEffect(() => {
    if (!selectedGuild) return;
    return addWsListener((msg) => {
      if (msg.type === 'SETTINGS_UPDATED' && msg.guildId === selectedGuild.id) {
        load(selectedGuild.id);
      }
    });
  }, [selectedGuild, addWsListener]);

  async function handleSave(e) {
    e.preventDefault();
    if (!selectedGuild) return;
    setSaving(true);
    try {
      const body = {
        log_channel_id: form.log_channel_id || null,
        prefix: form.prefix,
        welcome_channel_id: form.welcome_channel_id || null,
        mute_role_id: form.mute_role_id || null,
        auto_mod: form.auto_mod,
        anti_spam: form.anti_spam,
      };
      const res = await fetch(`/api/settings/${selectedGuild.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }));
  }

  if (!selectedGuild) return <NoGuild />;
  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

  return (
    <div className="animate-in" style={{ maxWidth: 680 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Settings</h1>
        <p style={{ color: 'var(--text-muted)' }}>Configure SP4RK for <strong>{selectedGuild.name}</strong>. Changes sync instantly to the bot.</p>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Channels section */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: 18, fontSize: 15 }}>📡 Channels</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-muted)' }}>
                Log Channel ID
              </label>
              <input
                className="input-field"
                value={form.log_channel_id}
                onChange={e => set('log_channel_id', e.target.value)}
                placeholder="e.g. 1234567890123456789"
              />
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                Also set via <code style={{ background: 'var(--bg)', padding: '1px 5px', borderRadius: 4 }}>/set-log-channel</code> — syncs automatically
              </p>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-muted)' }}>
                Welcome Channel ID
              </label>
              <input
                className="input-field"
                value={form.welcome_channel_id}
                onChange={e => set('welcome_channel_id', e.target.value)}
                placeholder="e.g. 1234567890123456789"
              />
            </div>
          </div>
        </div>

        {/* General section */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: 18, fontSize: 15 }}>⚙️ General</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-muted)' }}>
                Command Prefix
              </label>
              <input
                className="input-field"
                value={form.prefix}
                onChange={e => set('prefix', e.target.value)}
                placeholder="!"
                style={{ maxWidth: 120 }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-muted)' }}>
                Mute Role ID
              </label>
              <input
                className="input-field"
                value={form.mute_role_id}
                onChange={e => set('mute_role_id', e.target.value)}
                placeholder="e.g. 1234567890123456789"
              />
            </div>
          </div>
        </div>

        {/* Moderation section */}
        <div className="card">
          <h3 style={{ fontWeight: 600, marginBottom: 18, fontSize: 15 }}>🛡️ Moderation</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              { key: 'auto_mod', label: 'Auto Moderation', desc: 'Automatically moderate harmful content' },
              { key: 'anti_spam', label: 'Anti Spam', desc: 'Detect and remove spam messages' },
            ].map(item => (
              <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{item.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.desc}</div>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={form[item.key]}
                    onChange={e => set(item.key, e.target.checked)}
                  />
                  <span className="toggle-slider" />
                </label>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <><div className="spinner" style={{ width: 14, height: 14 }} /> Saving…</> : '💾 Save Settings'}
          </button>
          {saved && <span style={{ color: 'var(--success)', fontSize: 13, fontWeight: 500 }}>✅ Saved!</span>}
        </div>
      </form>
    </div>
  );
}
