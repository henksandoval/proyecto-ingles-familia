import React, { useState } from 'react';
import { Flame, Trophy, BookOpen, Pencil, Check, X, LogOut } from 'lucide-react';
import { TOTAL_MODULES } from '../data/curriculum';
import { api } from '../utils/api';

const AVATARS = ['🦁', '🦉', '🚀', '⚡', '🦊', '🐼', '🎮', '🎸', '🌟', '🐉', '🎧', '🧠'];
const COLORS = [
  { id: 'indigo', ring: 'from-indigo-500/20 to-indigo-900/10 border-indigo-500/40', badge: 'bg-indigo-500/20 text-indigo-300' },
  { id: 'rose', ring: 'from-rose-500/20 to-rose-900/10 border-rose-500/40', badge: 'bg-rose-500/20 text-rose-300' },
  { id: 'emerald', ring: 'from-emerald-500/20 to-emerald-900/10 border-emerald-500/40', badge: 'bg-emerald-500/20 text-emerald-300' },
  { id: 'amber', ring: 'from-amber-500/20 to-amber-900/10 border-amber-500/40', badge: 'bg-amber-500/20 text-amber-300' },
  { id: 'violet', ring: 'from-violet-500/20 to-violet-900/10 border-violet-500/40', badge: 'bg-violet-500/20 text-violet-300' },
  { id: 'cyan', ring: 'from-cyan-500/20 to-cyan-900/10 border-cyan-500/40', badge: 'bg-cyan-500/20 text-cyan-300' },
];

export function getColorTheme(colorId) {
  return COLORS.find((c) => c.id === colorId) || COLORS[0];
}

export default function ProfileSelector({ profiles, onSelect, onProfilesChanged, onLogout }) {
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('🦁');
  const [color, setColor] = useState('indigo');
  const [saving, setSaving] = useState(false);

  function startEdit(e, profile) {
    e.stopPropagation();
    setEditing(profile);
    setName(profile.name);
    setAvatar(profile.avatar);
    setColor(profile.color);
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (!editing || !name.trim()) return;
    setSaving(true);
    try {
      await api.updateProfile(editing.id, { name: name.trim(), avatar, color });
      setEditing(null);
      await onProfilesChanged();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-indigo-950/30 to-slate-950">
      <div className="w-full max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
              Puente Español → Inglés
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
              ¿Quién va a practicar hoy?
            </h1>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Salir
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {profiles.map((profile) => {
            const theme = getColorTheme(profile.color);
            return (
              <div
                key={profile.id}
                onClick={() => onSelect(profile)}
                className={`group relative rounded-3xl bg-gradient-to-b ${theme.ring} border p-6 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-950/50 cursor-pointer bg-slate-900/80`}
              >
                <button
                  onClick={(e) => startEdit(e, profile)}
                  title="Editar nombre o avatar"
                  className="absolute top-4 right-4 p-2 rounded-xl bg-slate-950/60 text-slate-400 hover:text-white opacity-80 group-hover:opacity-100 transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>

                <div className="text-5xl mb-4 select-none">{profile.avatar}</div>
                <h2 className="text-xl font-bold text-white truncate">{profile.name}</h2>
                <span className={`inline-block mt-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${theme.badge}`}>
                  {profile.role}
                </span>

                <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-2 text-xs text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <BookOpen className="w-3.5 h-3.5" /> Módulos
                    </span>
                    <span className="font-bold text-white">
                      {profile.completedModules} / {TOTAL_MODULES}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" /> Puntos XP
                    </span>
                    <span className="font-bold text-amber-300">{profile.totalXp} XP</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <Flame className="w-3.5 h-3.5 text-orange-400" /> Racha
                    </span>
                    <span className="font-bold text-orange-300">{profile.streak} días</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-slate-500 mt-8">
          Consejo: pulsa el icono del lápiz en cualquier tarjeta para poner los nombres reales de tu familia.
        </p>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form
            onSubmit={saveEdit}
            className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Personalizar perfil</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Nombre
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                required
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
                Avatar
              </label>
              <div className="grid grid-cols-6 gap-2">
                {AVATARS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setAvatar(em)}
                    className={`text-2xl py-2 rounded-xl border transition cursor-pointer ${
                      avatar === em
                        ? 'bg-indigo-600/30 border-indigo-400 scale-105'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
                Color
              </label>
              <div className="flex gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                      color === c.id
                        ? 'border-white text-white bg-slate-800'
                        : 'border-slate-800 text-slate-400 bg-slate-950'
                    }`}
                  >
                    {c.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
