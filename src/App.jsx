import React, { useEffect, useState, useCallback } from 'react';
import { api } from './utils/api';
import LoginScreen from './components/LoginScreen';
import ProfileSelector from './components/ProfileSelector';
import Dashboard from './components/Dashboard';
import LessonView from './components/LessonView';

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [activeProfileId, setActiveProfileId] = useState(() => {
    const saved = localStorage.getItem('ingles_familia_profile_id');
    return saved ? Number(saved) : null;
  });
  const [progress, setProgress] = useState(null);
  const [activeModuleId, setActiveModuleId] = useState(null);

  const loadProfiles = useCallback(async () => {
    const data = await api.getProfiles();
    setProfiles(data.profiles || []);
  }, []);

  const loadProgress = useCallback(async (profileId) => {
    if (!profileId) return;
    const data = await api.getProgress(profileId);
    setProgress(data);
  }, []);

  useEffect(() => {
    api
      .authStatus()
      .then((res) => {
        setAuthenticated(Boolean(res.authenticated));
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadProfiles().catch(() => {});
    }
  }, [authenticated, loadProfiles]);

  useEffect(() => {
    if (authenticated && activeProfileId) {
      loadProgress(activeProfileId).catch(() => {});
    }
  }, [authenticated, activeProfileId, loadProgress]);

  async function handleLogout() {
    await api.logout();
    setAuthenticated(false);
    setActiveProfileId(null);
    setActiveModuleId(null);
    localStorage.removeItem('ingles_familia_profile_id');
  }

  function handleSelectProfile(profile) {
    setActiveProfileId(profile.id);
    setActiveModuleId(null);
    localStorage.setItem('ingles_familia_profile_id', String(profile.id));
  }

  function handleSwitchProfile() {
    setActiveProfileId(null);
    setActiveModuleId(null);
    localStorage.removeItem('ingles_familia_profile_id');
    loadProfiles().catch(() => {});
  }

  async function handleProgressUpdated() {
    if (activeProfileId) {
      await Promise.all([loadProgress(activeProfileId), loadProfiles()]);
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400 text-sm">
        Cargando Inglés en Familia...
      </div>
    );
  }

  if (!authenticated) {
    return <LoginScreen onSuccess={() => setAuthenticated(true)} />;
  }

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || null;

  if (!activeProfile) {
    return (
      <ProfileSelector
        profiles={profiles}
        onSelect={handleSelectProfile}
        onProfilesChanged={loadProfiles}
        onLogout={handleLogout}
      />
    );
  }

  if (activeModuleId) {
    return (
      <LessonView
        key={activeModuleId}
        moduleId={activeModuleId}
        profile={activeProfile}
        onBack={() => setActiveModuleId(null)}
        onOpenModule={(id) => setActiveModuleId(id)}
        onProgressUpdated={handleProgressUpdated}
      />
    );
  }

  return (
    <Dashboard
      profile={activeProfile}
      profiles={profiles}
      progress={progress}
      onSelectModule={(id) => setActiveModuleId(id)}
      onSwitchProfile={handleSwitchProfile}
      onProgressUpdated={handleProgressUpdated}
    />
  );
}
