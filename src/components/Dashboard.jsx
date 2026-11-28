import React, { useState } from 'react';
import {
  Flame,
  Trophy,
  CheckCircle2,
  PlayCircle,
  Clock,
  Users,
  ArrowRight,
  Repeat,
  BookOpen,
  Table2,
  Layers,
  Award,
} from 'lucide-react';
import { CURRICULUM, ALL_MODULES, TOTAL_MODULES } from '../data/curriculum';
import VerbMatrix from './VerbMatrix';
import VocabMatrix from './VocabMatrix';
import IntegralExam from './IntegralExam';

const ACCENT_MAP = {
  violet: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
  indigo: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  rose: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

export default function Dashboard({
  profile,
  profiles,
  progress,
  onSelectModule,
  onSwitchProfile,
  onProgressUpdated,
}) {
  const [section, setSection] = useState('temario'); // 'temario' | 'verbos'
  const progressByModule = new Map(
    (progress?.modules || []).map((m) => [m.module_id, m])
  );

  const completedCount = progress?.completedModules || 0;
  const percent = Math.round((completedCount / TOTAL_MODULES) * 100);

  const nextModule =
    ALL_MODULES.find((m) => !progressByModule.get(m.id)?.completed) ||
    ALL_MODULES[0];

  const sortedFamily = [...profiles].sort((a, b) => b.totalXp - a.totalXp);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{profile.avatar}</span>
            <div>
              <p className="text-sm font-bold text-white leading-tight">{profile.name}</p>
              <p className="text-xs text-slate-400">Inglés en Familia</p>
            </div>
          </div>

          {/* Section Switcher: Temario vs Matriz de Verbos */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setSection('temario')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                section === 'temario'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Temario (18)
            </button>
            <button
              onClick={() => setSection('verbos')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                section === 'verbos'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Verbos (2.500+)
            </button>
            <button
              onClick={() => setSection('vocabulario')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                section === 'vocabulario'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Vocabulario
            </button>
            <button
              onClick={() => setSection('evaluacion')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                section === 'evaluacion'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-amber-300/90 hover:text-amber-200'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Evaluación
            </button>
          </nav>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-xl">
              <Trophy className="w-4 h-4" />
              <span>{progress?.totalXp || 0} XP</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-sm font-bold text-orange-300 bg-orange-500/10 border border-orange-500/20 px-3 py-1.5 rounded-xl">
              <Flame className="w-4 h-4" />
              <span>{progress?.streak || 0} días</span>
            </div>
            <button
              onClick={onSwitchProfile}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl transition cursor-pointer"
            >
              <Repeat className="w-3.5 h-3.5" />
              Cambiar perfil
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Mobile switcher */}
        <div className="grid grid-cols-4 gap-1 md:hidden bg-slate-900 border border-slate-800 p-1 rounded-2xl">
          <button
            onClick={() => setSection('temario')}
            className={`inline-flex items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
              section === 'temario' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Temario
          </button>
          <button
            onClick={() => setSection('verbos')}
            className={`inline-flex items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
              section === 'verbos' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            Verbos
          </button>
          <button
            onClick={() => setSection('vocabulario')}
            className={`inline-flex items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
              section === 'vocabulario' ? 'bg-indigo-600 text-white' : 'text-slate-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Vocab.
          </button>
          <button
            onClick={() => setSection('evaluacion')}
            className={`inline-flex items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
              section === 'evaluacion' ? 'bg-amber-500 text-slate-950' : 'text-amber-300'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Eval.
          </button>
        </div>

        {section === 'verbos' ? (
          <VerbMatrix profile={profile} onStatsChanged={onProgressUpdated} />
        ) : section === 'vocabulario' ? (
          <VocabMatrix profile={profile} onStatsChanged={onProgressUpdated} />
        ) : section === 'evaluacion' ? (
          <IntegralExam profile={profile} onStatsChanged={onProgressUpdated} />
        ) : (
          <>
        {/* Hero + Next Lesson */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-3xl bg-gradient-to-br from-indigo-600/25 via-slate-900 to-slate-900 border border-indigo-500/30 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300 bg-indigo-500/15 px-3 py-1 rounded-full">
                Siguiente paso recomendado
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
                Módulo {nextModule.id}: {nextModule.title}
              </h1>
              <p className="text-slate-300 text-sm mt-2 max-w-xl">
                {nextModule.subtitle}
              </p>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1 max-w-xs">
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Progreso total</span>
                  <span className="font-bold">
                    {completedCount}/{TOTAL_MODULES} ({percent}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>

              <button
                onClick={() => onSelectModule(nextModule.id)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-3 transition shadow-lg shadow-indigo-950/50 cursor-pointer"
              >
                <PlayCircle className="w-5 h-5" />
                {completedCount === 0 ? 'Empezar ahora' : 'Continuar'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Family Board */}
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                Tablero Familiar
              </h2>
            </div>
            <div className="space-y-3">
              {sortedFamily.map((member, index) => (
                <div
                  key={member.id}
                  className={`flex items-center justify-between p-3 rounded-2xl border ${
                    member.id === profile.id
                      ? 'bg-indigo-500/10 border-indigo-500/40'
                      : 'bg-slate-950/60 border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-extrabold text-slate-500 w-4">
                      #{index + 1}
                    </span>
                    <span className="text-xl">{member.avatar}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {member.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {member.completedModules}/{TOTAL_MODULES} módulos · {member.streak}d racha
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-amber-300 shrink-0 ml-2">
                    {member.totalXp} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Phases & Modules Roadmap */}
        <section className="space-y-8">
          {CURRICULUM.map((phase) => {
            const phaseDone = phase.modules.filter(
              (m) => progressByModule.get(m.id)?.completed
            ).length;
            const badgeClass = ACCENT_MAP[phase.accent] || ACCENT_MAP.indigo;

            return (
              <div key={phase.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border mb-2 ${badgeClass}`}
                    >
                      Fase {phase.number} · {phaseDone}/{phase.modules.length} completados
                    </span>
                    <h2 className="text-xl font-extrabold text-white">{phase.title}</h2>
                    <p className="text-sm text-slate-400 mt-0.5">{phase.subtitle}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {phase.modules.map((mod) => {
                    const modProg = progressByModule.get(mod.id);
                    const isDone = Boolean(modProg?.completed);
                    return (
                      <button
                        key={mod.id}
                        onClick={() => onSelectModule(mod.id)}
                        className={`group text-left rounded-2xl p-5 border transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between ${
                          isDone
                            ? 'bg-emerald-950/20 border-emerald-500/30 hover:border-emerald-400/60'
                            : 'bg-slate-900/80 border-slate-800 hover:border-indigo-500/50 hover:bg-slate-900'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="text-xs font-bold text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                              Módulo {mod.id}
                            </span>
                            {isDone ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                                <CheckCircle2 className="w-4 h-4" />
                                Completado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                                <Clock className="w-3.5 h-3.5" />
                                ~{mod.estimatedMinutes} min
                              </span>
                            )}
                          </div>

                          <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition">
                            {mod.title}
                          </h3>
                          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                            {mod.subtitle}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                          <span className="text-slate-400">
                            {modProg
                              ? `Mejor reto: ${modProg.best_score}/${modProg.total_questions}`
                              : `${mod.phrases.length} frases · ${mod.exercises.length} retos`}
                          </span>
                          <span className="font-semibold text-indigo-400 group-hover:translate-x-0.5 transition">
                            Abrir →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
          </>
        )}
      </main>
    </div>
  );
}
