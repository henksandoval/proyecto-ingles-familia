import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Volume2,
  Turtle,
  Sparkles,
  Lightbulb,
  Users,
  Gamepad2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowRight,
  Trophy,
  Zap,
  Blocks,
  AlertTriangle,
} from 'lucide-react';
import { getModuleById, getNextModuleId } from '../data/curriculum';
import { MODULE_COACHING } from '../data/moduleCoaching';
import { speakEnglish } from '../utils/speech';
import { api } from '../utils/api';

const TABS = [
  { id: 'bridge', label: '1. El Puente', icon: Lightbulb },
  { id: 'phrases', label: '2. Frases y Audio', icon: Volume2 },
  { id: 'family', label: '3. En Familia', icon: Users },
  { id: 'quiz', label: '4. Reto del Módulo', icon: Gamepad2 },
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function LessonView({
  moduleId,
  profile,
  onBack,
  onOpenModule,
  onProgressUpdated,
}) {
  const mod = getModuleById(moduleId);
  const coaching = MODULE_COACHING[moduleId] || null;
  const nextId = getNextModuleId(moduleId);

  const [tab, setTab] = useState('bridge');
  const [exIndex, setExIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [builtWords, setBuiltWords] = useState([]);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saveResult, setSaveResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const currentExercise = mod?.exercises?.[exIndex];

  const shuffledBuilderWords = useMemo(() => {
    if (!currentExercise || currentExercise.type !== 'builder') return [];
    return shuffleArray(
      currentExercise.words.map((word, idx) => ({ id: `${exIndex}-${idx}-${word}`, word }))
    );
  }, [currentExercise, exIndex]);

  if (!mod) return null;

  function resetQuiz() {
    setExIndex(0);
    setSelectedOption(null);
    setBuiltWords([]);
    setChecked(false);
    setIsCorrect(false);
    setScore(0);
    setFinished(false);
    setSaveResult(null);
  }

  function handleCheck() {
    if (!currentExercise || checked) return;

    let userAnswer = '';
    if (currentExercise.type === 'builder') {
      userAnswer = builtWords.map((w) => w.word).join(' ').trim();
    } else {
      userAnswer = selectedOption || '';
    }

    const ok =
      userAnswer.toLowerCase().trim() ===
      currentExercise.answer.toLowerCase().trim();
    setIsCorrect(ok);
    setChecked(true);
    if (ok) {
      setScore((prev) => prev + 1);
    }
  }

  async function handleNextExercise() {
    const isLast = exIndex + 1 >= mod.exercises.length;
    if (!isLast) {
      setExIndex((prev) => prev + 1);
      setSelectedOption(null);
      setBuiltWords([]);
      setChecked(false);
      setIsCorrect(false);
      return;
    }

    setFinished(true);
    setSaving(true);
    try {
      const res = await api.saveProgress(profile.id, {
        moduleId: mod.id,
        score,
        total: mod.exercises.length,
      });
      setSaveResult(res);
      await onProgressUpdated();
    } finally {
      setSaving(false);
    }
  }

  function toggleBuilderWord(item) {
    if (checked) return;
    const exists = builtWords.some((w) => w.id === item.id);
    if (exists) {
      setBuiltWords((prev) => prev.filter((w) => w.id !== item.id));
    } else {
      setBuiltWords((prev) => [...prev, item]);
    }
  }

  const canCheck =
    currentExercise?.type === 'builder'
      ? builtWords.length > 0
      : Boolean(selectedOption);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver al temario
          </button>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 bg-indigo-500/15 px-3 py-1 rounded-full">
            Módulo {mod.id}
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {mod.phaseTitle}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            {mod.title}
          </h1>
          <p className="text-slate-400 text-sm mt-1">{mod.subtitle}</p>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${active
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: EL PUENTE */}
        {tab === 'bridge' && (
          <div className="space-y-6">
            {/* Atajo Mental (estilo práctico Mario Montes) */}
            {coaching?.mentalHack && (
              <div className="rounded-3xl bg-gradient-to-br from-indigo-600/20 via-violet-950/30 to-slate-900 border border-indigo-400/40 p-6 sm:p-7 space-y-2.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-300 bg-indigo-500/20 px-3 py-1 rounded-full">
                  <Zap className="w-3.5 h-3.5" />
                  Atajo Mental (La idea en 30 segundos)
                </div>
                <h2 className="text-xl font-extrabold text-white">
                  {coaching.mentalHack.title}
                </h2>
                <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                  {coaching.mentalHack.explanation}
                </p>
              </div>
            )}

            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-7 space-y-5">
              <div className="flex items-center gap-2 text-indigo-400">
                <Sparkles className="w-5 h-5" />
                <h2 className="text-lg font-extrabold text-white">
                  El Puente desde el Español
                </h2>
              </div>
              <p className="text-slate-300 leading-relaxed">{mod.bridge.intro}</p>

              <div className="space-y-3 pt-2">
                {mod.bridge.comparisons.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-slate-950 border border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center"
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        En español ya sabes decir
                      </span>
                      <p className="text-sm font-semibold text-slate-200 mt-0.5">
                        {row.es}
                      </p>
                    </div>
                      <div className="sm:border-l sm:border-slate-800 sm:pl-4 flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">
                            En inglés es simplemente
                          </span>
                          <p className="text-sm font-bold text-white mt-0.5">{row.en}</p>
                          <p className="text-xs text-emerald-400 mt-1">{row.note}</p>
                        </div>
                        <button
                          onClick={() => speakEnglish(row.en.split('/')[0].trim(), 0.95)}
                          title="Escuchar ejemplo"
                          className="p-2 rounded-xl bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500 hover:text-white transition cursor-pointer shrink-0 mt-1"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                ))}
                  </div>
            </div>

              {/* Fórmula tipo LEGO + Transformador en vivo (+ / - / ?) */}
              {coaching?.legoFormula && (
                <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-7 space-y-5">
                  <div className="flex items-center gap-2 text-sky-400">
                    <Blocks className="w-5 h-5" />
                    <h3 className="text-lg font-extrabold text-white">
                      La Fórmula LEGO (Cómo armar cualquier frase)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="rounded-2xl bg-emerald-500/5 border border-emerald-500/25 p-4 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
                        Afirmativo (+)
                      </span>
                      <p className="text-xs sm:text-sm font-mono text-white leading-relaxed">
                        {coaching.legoFormula.affirmative}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-rose-500/5 border border-rose-500/25 p-4 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-400">
                        Negativo (−)
                      </span>
                      <p className="text-xs sm:text-sm font-mono text-white leading-relaxed">
                        {coaching.legoFormula.negative}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-sky-500/5 border border-sky-500/25 p-4 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
                        Pregunta (?)
                      </span>
                      <p className="text-xs sm:text-sm font-mono text-white leading-relaxed">
                        {coaching.legoFormula.question}
                      </p>
                    </div>
                  </div>

                  {coaching.liveTransform && (
                    <div className="space-y-2.5 pt-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Mira cómo se transforma la misma idea (pulsa para escuchar):
                      </p>
                      <div className="grid grid-cols-1 gap-2.5">
                        {coaching.liveTransform.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="space-y-0.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">
                                {item.label}
                              </span>
                              <p className="text-sm sm:text-base font-bold text-white">{item.en}</p>
                              <p className="text-xs text-slate-400">{item.es}</p>
                            </div>
                            <button
                              onClick={() => speakEnglish(item.en, 0.95)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-200 hover:text-white text-xs font-bold transition cursor-pointer shrink-0"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              Oír
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Key Differences */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300">
                  La Diferencia Clave (lo único a vigilar)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {mod.keyDifferences.map((diff, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-amber-500/5 border border-amber-500/25 p-5 space-y-2.5"
                    >
                      <h4 className="font-bold text-white">{diff.title}</h4>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {diff.detail}
                      </p>
                        <div className="pt-2 border-t border-amber-500/20 text-xs space-y-1 flex items-end justify-between gap-2">
                          <div className="space-y-1">
                            <p className="text-slate-400">🇪🇸 {diff.exampleEs}</p>
                            <p className="text-amber-200 font-semibold">🇬🇧 {diff.exampleEn}</p>
                          </div>
                          <button
                            onClick={() => speakEnglish(diff.exampleEn.split('(')[0].trim(), 0.95)}
                            title="Escuchar ejemplo"
                            className="p-1.5 rounded-lg bg-amber-500/15 text-amber-200 hover:bg-amber-500 hover:text-slate-950 transition cursor-pointer shrink-0"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                ))}
                    </div>
            </div>

                {/* Trampas típicas de hispanohablantes */}
                {coaching?.commonTraps && (
                  <div className="rounded-3xl bg-rose-500/5 border border-rose-500/25 p-6 space-y-4">
                    <div className="flex items-center gap-2 text-rose-300">
                      <AlertTriangle className="w-5 h-5" />
                      <h3 className="text-base font-extrabold text-white">
                        Trampas típicas al traducir desde el español (evítalas así)
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {coaching.commonTraps.map((trap, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 space-y-2 text-xs"
                        >
                          <p className="text-rose-300 font-semibold line-through decoration-rose-400/70">
                            ❌ {trap.wrong}
                          </p>
                          <p className="text-emerald-300 font-bold text-sm">
                            ✅ {trap.right}
                          </p>
                          <p className="text-slate-400 leading-relaxed">{trap.why}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={() => setTab('phrases')}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-3 cursor-pointer"
                  >
                    Ir a Frases y Audio
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
        )}

              {/* TAB 2: FRASES Y AUDIO */}
              {tab === 'phrases' && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-400">
                    Pulsa el altavoz para escuchar la pronunciación en inglés a velocidad normal o lenta, y repítela en voz alta.
                  </p>
                  <div className="grid grid-cols-1 gap-3">
                    {mod.phrases.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <p className="text-lg font-bold text-white">{item.en}</p>
                          <p className="text-sm text-slate-300">{item.es}</p>
                          <p className="text-xs text-indigo-300">💡 {item.tip}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => speakEnglish(item.en, 1.0)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                            1.0x
                          </button>
                          <button
                            onClick={() => speakEnglish(item.en, 0.72)}
                            title="Escuchar más lento"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
                          >
                            <Turtle className="w-4 h-4" />
                            Lento
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between pt-2">
                    <button
                      onClick={() => setTab('bridge')}
                      className="text-sm text-slate-400 hover:text-white cursor-pointer"
                    >
                      ← Volver al Puente
                    </button>
                    <button
                      onClick={() => setTab('family')}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-5 py-3 cursor-pointer"
                    >
                      Práctica en Familia
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: EN FAMILIA */}
              {tab === 'family' && (
                <div className="space-y-6">
                  <div className="rounded-3xl bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30 p-6 sm:p-8 space-y-5">
                    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full">
                      <Users className="w-4 h-4" />
                      Dinámica para hacer juntos en casa
                    </div>
                    <h2 className="text-2xl font-extrabold text-white">
                      {mod.familyPractice.title}
                    </h2>
                    <p className="text-slate-300 leading-relaxed">
                      {mod.familyPractice.instructions}
                    </p>

                    <div className="space-y-2 pt-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Ejemplos para romper el hielo (puedes escucharlos):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {mod.familyPractice.prompts.map((p, idx) => (
                          <button
                            key={idx}
                            onClick={() => speakEnglish(p, 0.95)}
                            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-emerald-400 px-3.5 py-2 text-sm text-emerald-200 transition cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between">
                    <button
                      onClick={() => setTab('phrases')}
                      className="text-sm text-slate-400 hover:text-white cursor-pointer"
                    >
                      ← Frases y Audio
                    </button>
                    <button
                      onClick={() => {
                        resetQuiz();
                        setTab('quiz');
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-3 cursor-pointer"
                    >
                      <Gamepad2 className="w-4 h-4" />
                      Hacer el Reto del Módulo
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 4: RETO INTERACTIVO */}
              {tab === 'quiz' && (
                <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8">
                  {finished ? (
                    <div className="text-center py-6 space-y-5">
                      <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                        <Trophy className="w-8 h-8" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-extrabold text-white">
                          {score / mod.exercises.length >= 0.6
                            ? '¡Módulo superado!'
                            : '¡Buen intento! Puedes repetirlo'}
                        </h2>
                        <p className="text-slate-300 mt-1">
                          Acertaste{' '}
                          <span className="font-extrabold text-white">
                            {score} de {mod.exercises.length}
                          </span>{' '}
                          preguntas.
                        </p>
                        {saveResult && (
                          <p className="text-sm font-bold text-amber-300 mt-2">
                            +{saveResult.xpEarned} XP guardados en tu perfil
                          </p>
                        )}
                        {saving && (
                          <p className="text-xs text-slate-400 mt-2">Guardando progreso...</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <button
                          onClick={resetQuiz}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Repetir reto
                        </button>
                        {nextId && (
                          <button
                            onClick={() => {
                              resetQuiz();
                              setTab('bridge');
                              onOpenModule(nextId);
                            }}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold cursor-pointer"
                          >
                            Siguiente módulo ({nextId})
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={onBack}
                          className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-sm font-semibold cursor-pointer"
                        >
                          Volver al temario
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-bold uppercase tracking-wider text-indigo-400">
                          Pregunta {exIndex + 1} de {mod.exercises.length}
                        </span>
                        <span>Aciertos: {score}</span>
                      </div>

                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 transition-all duration-300"
                          style={{
                            width: `${((exIndex + (checked ? 1 : 0)) / mod.exercises.length) * 100}%`,
                          }}
                        />
                      </div>

                      <h3 className="text-lg sm:text-xl font-bold text-white">
                        {currentExercise.prompt}
                      </h3>

                      {/* Listen audio button */}
                      {currentExercise.type === 'listen' && (
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => speakEnglish(currentExercise.audioText, 0.95)}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
                          >
                            <Volume2 className="w-5 h-5" />
                            Escuchar frase
                          </button>
                          <button
                            onClick={() => speakEnglish(currentExercise.audioText, 0.7)}
                            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold cursor-pointer"
                          >
                            <Turtle className="w-4 h-4" />
                            Más lento
                          </button>
                        </div>
                      )}

                      {/* Multiple choice / Listen options */}
                      {(currentExercise.type === 'choice' ||
                        currentExercise.type === 'listen') && (
                          <div className="grid grid-cols-1 gap-3">
                            {currentExercise.options.map((opt) => {
                              const isSelected = selectedOption === opt;
                              const isRightOpt = opt === currentExercise.answer;
                              let style =
                                'bg-slate-950 border-slate-800 hover:border-indigo-500/60 text-slate-200';
                              if (checked) {
                                if (isRightOpt) {
                                  style = 'bg-emerald-500/15 border-emerald-500 text-emerald-200';
                                } else if (isSelected && !isRightOpt) {
                                  style = 'bg-rose-500/15 border-rose-500 text-rose-200';
                                }
                              } else if (isSelected) {
                                style = 'bg-indigo-600/20 border-indigo-400 text-white';
                              }

                              return (
                                <button
                                  key={opt}
                                  disabled={checked}
                                  onClick={() => setSelectedOption(opt)}
                                  className={`w-full text-left px-4 py-3.5 rounded-2xl border font-semibold transition cursor-pointer ${style}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        )}

                      {/* Sentence Builder */}
                      {currentExercise.type === 'builder' && (
                        <div className="space-y-4">
                          <div className="min-h-16 rounded-2xl bg-slate-950 border-2 border-dashed border-slate-700 p-3.5 flex flex-wrap gap-2 items-center">
                            {builtWords.length === 0 ? (
                              <span className="text-sm text-slate-500">
                                Toca las palabras de abajo en orden para formar la frase...
                              </span>
                            ) : (
                              builtWords.map((item) => (
                                <button
                                  key={item.id}
                                  disabled={checked}
                                  onClick={() => toggleBuilderWord(item)}
                                  className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer hover:bg-indigo-500"
                                >
                                  {item.word}
                                </button>
                              ))
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {shuffledBuilderWords.map((item) => {
                              const used = builtWords.some((w) => w.id === item.id);
                              return (
                                <button
                                  key={item.id}
                                  disabled={checked || used}
                                  onClick={() => toggleBuilderWord(item)}
                                  className={`px-3.5 py-2 rounded-xl border text-sm font-bold transition cursor-pointer ${used
                                      ? 'opacity-25 bg-slate-900 border-slate-800 text-slate-500'
                                      : 'bg-slate-800 border-slate-700 hover:border-indigo-400 text-white'
                                    }`}
                                >
                                  {item.word}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Feedback banner */}
                      {checked && (
                        <div
                          className={`rounded-2xl p-4 border flex items-start gap-3 ${isCorrect
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                              : 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                            }`}
                        >
                          {isCorrect ? (
                            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
                          ) : (
                            <XCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
                          )}
                          <div className="text-sm space-y-1">
                            <p className="font-bold">
                              {isCorrect
                                ? '¡Correcto!'
                                : `Respuesta correcta: ${currentExercise.answer}`}
                            </p>
                            <p className="text-slate-300">{currentExercise.explanation}</p>
                          </div>
                        </div>
                      )}

                      <div className="flex justify-end pt-2">
                        {!checked ? (
                          <button
                            disabled={!canCheck}
                            onClick={handleCheck}
                            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold transition cursor-pointer"
                          >
                            Comprobar
                          </button>
                        ) : (
                          <button
                            onClick={handleNextExercise}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition cursor-pointer"
                          >
                            {exIndex + 1 >= mod.exercises.length
                              ? 'Ver resultado final'
                              : 'Siguiente pregunta'}
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </main>
          </div>
        );
}
