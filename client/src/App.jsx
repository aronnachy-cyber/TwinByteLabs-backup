import React, { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar.jsx';
import GuildSelector from './components/GuildSelector.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Settings from './pages/Settings.jsx';
import Logs from './pages/Logs.jsx';
import ActionLogs from './pages/ActionLogs.jsx';
import Analytics from './pages/Analytics.jsx';
import OwnerPanel from './pages/OwnerPanel.jsx';

export const AppContext = createContext(null);

export function useApp() {
  return useContext(AppContext);
}

let ws = null;

export default function App() {
  const [guilds, setGuilds] = useState([]);
  const [selectedGuild, setSelectedGuild] = useState(null);
  const [loadingGuilds, setLoadingGuilds] = useState(true);
  const [wsReady, setWsReady] = useState(false);
  const [wsListeners, setWsListeners] = useState([]);

  const fetchGuilds = useCallback(async () => {
    try {
      const res = await fetch('/api/guilds');
      const data = await res.json();
      setGuilds(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to fetch guilds:', e);
    } finally {
      setLoadingGuilds(false);
    }
  }, []);

  useEffect(() => {
    fetchGuilds();
  }, [fetchGuilds]);

  // WebSocket for real-time updates
  useEffect(() => {
    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

      ws.onopen = () => {
        setWsReady(true);
        console.log('[WS] Connected');
      };

      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          setWsListeners(prev => {
            prev.forEach(fn => fn(msg));
            return prev;
          });
        } catch {}
      };

      ws.onclose = () => {
        setWsReady(false);
        setTimeout(connect, 3000);
      };

      ws.onerror = () => ws.close();
    }

    connect();
    return () => ws && ws.close();
  }, []);

  const addWsListener = useCallback((fn) => {
    setWsListeners(prev => [...prev, fn]);
    return () => setWsListeners(prev => prev.filter(f => f !== fn));
  }, []);

  const selectGuild = useCallback((guild) => {
    setSelectedGuild(guild);
  }, []);

  return (
    <AppContext.Provider value={{
      guilds,
      selectedGuild,
      selectGuild,
      loadingGuilds,
      fetchGuilds,
      addWsListener,
      wsReady,
    }}>
      <BrowserRouter>
        <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
          <Sidebar />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <GuildSelector />
            <main style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/logs" element={<Logs />} />
                <Route path="/action-logs" element={<ActionLogs />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/owner" element={<OwnerPanel />} />
              </Routes>
            </main>
          </div>
        </div>
      </BrowserRouter>
    </AppContext.Provider>
  );
}
