import React, { useEffect, useState, useMemo } from 'react';
import {
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  Volume2,
  Turtle,
  Play,
  RotateCcw,
  BookOpen,
  Table2,
  Layers,
  TrendingUp,
  Users,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { ALL_MODULES } from '../data/curriculum';
import { api } from '../utils/api';
import { speakEnglish } from '../utils/speech';

const EXAM_PRESETS = [
  {
    id: 30,
    title: 'Diagnóstico Rápido',
    subtitle: '30 preguntas (10 Temario · 10 Verbos · 10 Vocabulario)',
    minutes: '~8 min',
    grammar: 10,
    verbs: 10,
    vocab: 10,
  },
  {
    id: 60,
    title: 'Evaluación Completa',
    subtitle: '60 preguntas (20 Temario · 20 Verbos · 20 Vocabulario)',
    minutes: '~15 min',
    grammar: 20,
    verbs: 20,
    vocab: 20,
  },
  {
    id: 100,
    title: 'Examen Final Familiar',
    subtitle: '100 preguntas (30 Temario · 35 Verbos · 35 Vocabulario)',
    minutes: '~25 min',
    grammar: 30,
    verbs: 35,
    vocab: 35,
  },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getGradeInfo(pct) {
  if (pct >= 90) {
    return {
      label: 'Aprobado con Excelencia',
      badge: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
      emoji: '🏆',
      message: '¡Dominio sobresaliente de toda la base de conocimientos!',
    };
  }
  if (pct >= 80) {
    return {
      label: 'Aprobado Alto (Notable)',
      badge: 'bg-indigo-500/20 border-indigo-400 text-indigo-300',
      emoji: '🥇',
      message: '¡Muy buen nivel! Estás muy cerca de la excelencia.',
    };
  }
  if (pct >= 70) {
    return {
      label: 'Aprobado',
      badge: 'bg-sky-500/20 border-sky-400 text-sky-300',
      emoji: '✅',
      message: '¡Aprobaste! Sigue puliendo tus puntos débiles para superar el 90%.',
    };
  }
  return {
    label: 'En Progreso (< 70%)',
    badge: 'bg-amber-500/20 border-amber-400 text-amber-300',
    emoji: '📈',
    message: 'Buen diagnóstico: revisa el pilar más bajo abajo y vuelve a intentarlo.',
  };
}

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function IntegralExam({ profile, onStatsChanged }) {
  const [attempts, setAttempts] = useState([]);
  const [familyBoard, setFamilyBoard] = useState([]);
  const [verbsPool, setVerbsPool] = useState([]);
  const [vocabPool, setVocabPool] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPreset, setSelectedPreset] = useState(60);

  // Active exam state
  const [exam, setExam] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [builtWords, setBuiltWords] = useState([]);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSavedAttempt, setLastSavedAttempt] = useState(null);
  const [showWrongReview, setShowWrongReview] = useState(false);

  async function loadAllData() {
    setLoading(true);
    try {
      const [examsRes, verbsRes, vocabRes] = await Promise.all([
        api.getExams(profile.id),
        api.getVerbs(profile.id),
        api.getVocab(profile.id),
      ]);
      setAttempts(examsRes.attempts || []);
      setFamilyBoard(examsRes.familyBoard || []);
      setVerbsPool(verbsRes.verbs || []);
      setVocabPool(vocabRes.words || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData();
  }, [profile.id]);

  // Live timer while exam is running
  useEffect(() => {
    if (!exam || exam.finished) return;
    const id = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [exam]);

  const currentQuestion = exam && !exam.finished ? exam.questions[exam.idx] : null;

  const shuffledBuilderWords = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'builder') return [];
    return shuffle(
      currentQuestion.words.map((word, idx) => ({
        id: `${exam.idx}-${idx}-${word}`,
        word,
      }))
    );
  }, [currentQuestion, exam?.idx]);

  const bestAttempt = useMemo(() => {
    if (!attempts.length) return null;
    return attempts.reduce((best, curr) =>
      curr.percentage > best.percentage ? curr : best
    );
  }, [attempts]);

  const latestAttempt = attempts[0] || null;

  function buildIntegralQuestions(preset) {
    // 1. Grammar / Temario questions from all 18 modules
    const allGrammar = ALL_MODULES.flatMap((mod) =>
      mod.exercises.map((ex) => ({
        ...ex,
        pillar: 'grammar',
        pillarLabel: `Temario · Mód. ${mod.id}`,
      }))
    );
    const grammarQs = shuffle(allGrammar).slice(0, preset.grammar);

    // 2. Verbs questions (Top 300 most frequent verbs for fair & high-value evaluation)
    const topVerbs = [...verbsPool]
      .sort((a, b) => (a.rankOrder || 99999) - (b.rankOrder || 99999))
      .slice(0, Math.min(350, verbsPool.length));
    const chosenVerbs = shuffle(topVerbs).slice(0, preset.verbs);
    const verbModes = ['es_to_en', 'past', 'participle'];
    const verbQs = chosenVerbs.map((verb, i) => {
      const mode = verbModes[i % verbModes.length];
      const pickVal = (v) =>
        mode === 'es_to_en' ? v.base : mode === 'past' ? v.past : v.participle;
      const answer = pickVal(verb);
      const distractors = [];
      let guard = 0;
      while (distractors.length < 3 && guard < 60) {
        guard += 1;
        const c = topVerbs[Math.floor(Math.random() * topVerbs.length)];
        if (!c || c.id === verb.id) continue;
        const val = pickVal(c);
        if (val && val !== answer && !distractors.includes(val)) distractors.push(val);
      }
      const prompt =
        mode === 'es_to_en'
          ? `¿Cómo se dice "${verb.spanish}" en inglés (verbo base)?`
          : mode === 'past'
          ? `¿Cuál es el PASADO de "${verb.base}" (${verb.spanish})?`
          : `¿Cuál es el PARTICIPIO de "${verb.base}" (${verb.spanish})?`;

      return {
        type: 'choice',
        pillar: 'verbs',
        pillarLabel: 'Verbos y Conjugaciones',
        prompt,
        options: shuffle([answer, ...distractors]),
        answer,
        explanation: `${verb.base} (${verb.spanish}) → Pasado: ${verb.past} · Participio: ${verb.participle}.`,
        audioText: mode === 'es_to_en' ? null : verb.base,
      };
    });

    // 3. Vocabulary questions (all high-frequency words)
    const chosenVocab = shuffle(vocabPool).slice(0, preset.vocab);
    const vocabQs = chosenVocab.map((item, i) => {
      const esToEn = i % 2 === 0;
      const answer = esToEn ? item.word : item.spanish;
      const distractors = [];
      let guard = 0;
      while (distractors.length < 3 && guard < 60) {
        guard += 1;
        const c = vocabPool[Math.floor(Math.random() * vocabPool.length)];
        if (!c || c.id === item.id) continue;
        const val = esToEn ? c.word : c.spanish;
        if (val && val !== answer && !distractors.includes(val)) distractors.push(val);
      }
      return {
        type: 'choice',
        pillar: 'vocab',
        pillarLabel: `Vocabulario · ${item.wordType}`,
        prompt: esToEn
          ? `¿Cómo se dice "${item.spanish}" en inglés? (${item.wordType})`
          : `¿Qué significa "${item.word}" en español?`,
        options: shuffle([answer, ...distractors]),
        answer,
        explanation: `"${item.word}" significa "${item.spanish}" (${item.wordType}).${item.exampleEn ? ` Ej: ${item.exampleEn}` : ''}`,
        audioText: esToEn ? null : item.word,
      };
    });

    return shuffle([...grammarQs, ...verbQs, ...vocabQs]);
  }

  function startExam() {
    const preset = EXAM_PRESETS.find((p) => p.id === selectedPreset) || EXAM_PRESETS[1];
    const questions = buildIntegralQuestions(preset);
    setElapsedSeconds(0);
    setSelectedOption(null);
    setBuiltWords([]);
    setChecked(false);
    setIsCorrect(false);
    setLastSavedAttempt(null);
    setShowWrongReview(false);
    setExam({
      preset,
      questions,
      idx: 0,
      results: [], // { question, userAnswer, ok }
      finished: false,
    });
  }

  function toggleBuilderWord(item) {
    if (checked) return;
    setBuiltWords((prev) =>
      prev.some((w) => w.id === item.id)
        ? prev.filter((w) => w.id !== item.id)
        : [...prev, item]
    );
  }

  function handleCheckAnswer() {
    if (!currentQuestion || checked) return;
    const userAnswer =
      currentQuestion.type === 'builder'
        ? builtWords.map((w) => w.word).join(' ').trim()
        : selectedOption || '';
    const ok =
      userAnswer.toLowerCase().trim() ===
      currentQuestion.answer.toLowerCase().trim();
    setIsCorrect(ok);
    setChecked(true);
    setExam((prev) => ({
      ...prev,
      results: [...prev.results, { question: currentQuestion, userAnswer, ok }],
    }));
  }

  async function finishAndSave(finalResults) {
    const counts = {
      grammarScore: 0,
      grammarTotal: 0,
      verbsScore: 0,
      verbsTotal: 0,
      vocabScore: 0,
      vocabTotal: 0,
    };

    for (const r of finalResults) {
      if (r.question.pillar === 'grammar') {
        counts.grammarTotal += 1;
        if (r.ok) counts.grammarScore += 1;
      } else if (r.question.pillar === 'verbs') {
        counts.verbsTotal += 1;
        if (r.ok) counts.verbsScore += 1;
      } else {
        counts.vocabTotal += 1;
        if (r.ok) counts.vocabScore += 1;
      }
    }

    const totalScore = counts.grammarScore + counts.verbsScore + counts.vocabScore;
    const totalQuestions = Math.max(1, finalResults.length);

    setExam((prev) => ({ ...prev, finished: true }));
    setSaving(true);
    try {
      const res = await api.saveExam(profile.id, {
        examSize: exam.preset.id,
        totalScore,
        totalQuestions,
        ...counts,
        durationSeconds: elapsedSeconds,
      });
      setLastSavedAttempt(res.attempt);
      await loadAllData();
      onStatsChanged?.();
    } finally {
      setSaving(false);
    }
  }

  async function handleNextQuestion() {
    if (!exam) return;
    if (exam.idx + 1 >= exam.questions.length) {
      await finishAndSave(exam.results);
    } else {
      setExam((prev) => ({ ...prev, idx: prev.idx + 1 }));
      setSelectedOption(null);
      setBuiltWords([]);
      setChecked(false);
      setIsCorrect(false);
    }
  }

  // ==================== ACTIVE EXAM VIEW ====================
  if (exam && !exam.finished && currentQuestion) {
    const pct = Math.round(((exam.idx + (checked ? 1 : 0)) / exam.questions.length) * 100);
    const canCheck =
      currentQuestion.type === 'builder'
        ? builtWords.length > 0
        : Boolean(selectedOption);

    const pillarColor =
      currentQuestion.pillar === 'grammar'
        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
        : currentQuestion.pillar === 'verbs'
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
        : 'bg-violet-500/20 text-violet-300 border-violet-500/30';

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`text-xs font-bold px-3 py-1 rounded-full border ${pillarColor}`}>
            {currentQuestion.pillarLabel}
          </span>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 font-mono">
              <Clock className="w-3.5 h-3.5" />
              {formatDuration(elapsedSeconds)}
            </span>
            <span className="font-bold text-white">
              {exam.idx + 1} / {exam.questions.length}
            </span>
          </div>
        </div>

        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">
            {currentQuestion.prompt}
          </h2>

          {(currentQuestion.type === 'listen' || currentQuestion.audioText) && (
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => speakEnglish(currentQuestion.audioText, 0.95)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                Escuchar audio
              </button>
              <button
                onClick={() => speakEnglish(currentQuestion.audioText, 0.72)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                <Turtle className="w-4 h-4" />
                Lento
              </button>
            </div>
          )}

          {(currentQuestion.type === 'choice' || currentQuestion.type === 'listen') && (
            <div className="grid grid-cols-1 gap-3">
              {currentQuestion.options.map((opt) => {
                const isSelected = selectedOption === opt;
                const isRight = opt === currentQuestion.answer;
                let style =
                  'bg-slate-950 border-slate-800 hover:border-indigo-400 text-slate-200';
                if (checked) {
                  if (isRight) style = 'bg-emerald-500/15 border-emerald-500 text-emerald-200';
                  else if (isSelected) style = 'bg-rose-500/15 border-rose-500 text-rose-200';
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

          {currentQuestion.type === 'builder' && (
            <div className="space-y-4">
              <div className="min-h-16 rounded-2xl bg-slate-950 border-2 border-dashed border-slate-700 p-3.5 flex flex-wrap gap-2 items-center">
                {builtWords.length === 0 ? (
                  <span className="text-sm text-slate-500">
                    Toca las palabras en orden para formar la frase...
                  </span>
                ) : (
                  builtWords.map((item) => (
                    <button
                      key={item.id}
                      disabled={checked}
                      onClick={() => toggleBuilderWord(item)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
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
                      className={`px-3.5 py-2 rounded-xl border text-sm font-bold transition cursor-pointer ${
                        used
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

          {checked && (
            <div
              className={`rounded-2xl p-4 border flex items-start gap-3 ${
                isCorrect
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
                  {isCorrect ? '¡Correcto!' : `Respuesta correcta: ${currentQuestion.answer}`}
                </p>
                {currentQuestion.explanation && (
                  <p className="text-slate-300">{currentQuestion.explanation}</p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => {
                if (exam.results.length > 0) finishAndSave(exam.results);
                else setExam(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Finalizar y calificar ahora
            </button>

            {!checked ? (
              <button
                disabled={!canCheck}
                onClick={handleCheckAnswer}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold cursor-pointer"
              >
                Comprobar
              </button>
            ) : (
              <button
                onClick={handleNextQuestion}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
              >
                {exam.idx + 1 >= exam.questions.length ? 'Ver nota final' : 'Siguiente'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== RESULTS REPORT VIEW ====================
  if (exam && exam.finished) {
    const total = Math.max(1, exam.results.length);
    const correct = exam.results.filter((r) => r.ok).length;
    const pct = Math.round((correct / total) * 100);
    const grade = getGradeInfo(pct);
    const wrongItems = exam.results.filter((r) => !r.ok);

    const calcPillar = (pillar) => {
      const list = exam.results.filter((r) => r.question.pillar === pillar);
      const ok = list.filter((r) => r.ok).length;
      return {
        ok,
        total: list.length,
        pct: list.length ? Math.round((ok / list.length) * 100) : 0,
      };
    };

    const gStats = calcPillar('grammar');
    const vStats = calcPillar('verbs');
    const wStats = calcPillar('vocab');

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center space-y-5">
          <div className="text-6xl">{grade.emoji}</div>
          <div>
            <span className={`inline-block text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border ${grade.badge}`}>
              {grade.label}
            </span>
            <h2 className="text-4xl sm:text-5xl font-extrabold text-white mt-3">
              {pct} <span className="text-2xl text-slate-400">/ 100</span>
            </h2>
            <p className="text-sm text-slate-300 mt-2">
              Acertaste <strong>{correct} de {total}</strong> preguntas en{' '}
              <strong>{formatDuration(elapsedSeconds)}</strong>.
            </p>
            <p className="text-xs text-slate-400 mt-1">{grade.message}</p>
            {lastSavedAttempt && (
              <p className="text-xs font-bold text-amber-300 mt-2">
                +{lastSavedAttempt.xpEarned} XP guardados en SQL Server
              </p>
            )}
            {saving && <p className="text-xs text-slate-500 mt-2">Guardando resultado...</p>}
          </div>

          {/* 3-Pillar Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left pt-2">
            {[
              { label: 'Temario', stats: gStats, color: 'bg-indigo-500', icon: BookOpen },
              { label: 'Verbos', stats: vStats, color: 'bg-emerald-500', icon: Table2 },
              { label: 'Vocabulario', stats: wStats, color: 'bg-violet-500', icon: Layers },
            ].map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.label} className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-300">
                      <Icon className="w-3.5 h-3.5" /> {p.label}
                    </span>
                    <span className="font-extrabold text-white">{p.stats.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className={`h-full ${p.color}`} style={{ width: `${p.stats.pct}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {p.stats.ok} de {p.stats.total} aciertos
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            {wrongItems.length > 0 && (
              <button
                onClick={() => setShowWrongReview((p) => !p)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm font-bold cursor-pointer"
              >
                <AlertCircle className="w-4 h-4" />
                {showWrongReview ? 'Ocultar fallos' : `Revisar fallos (${wrongItems.length})`}
              </button>
            )}
            <button
              onClick={startExam}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Intentar de nuevo
            </button>
            <button
              onClick={() => setExam(null)}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold cursor-pointer"
            >
              Volver al panel de evaluación
            </button>
          </div>
        </div>

        {showWrongReview && wrongItems.length > 0 && (
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-rose-300">
              Preguntas a reforzar ({wrongItems.length})
            </h3>
            {wrongItems.map((item, i) => (
              <div key={i} className="rounded-2xl bg-slate-950 border border-slate-800 p-4 text-sm space-y-1">
                <p className="text-[11px] font-bold text-slate-500">{item.question.pillarLabel}</p>
                <p className="font-bold text-white">{item.question.prompt}</p>
                <p className="text-xs text-rose-300">Tu respuesta: {item.userAnswer || '(sin respuesta)'}</p>
                <p className="text-xs text-emerald-300 font-semibold">Correcta: {item.question.answer}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ==================== LOBBY / EVOLUTION DASHBOARD ====================
  const bestGrade = bestAttempt ? getGradeInfo(bestAttempt.percentage) : null;

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-3xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-indigo-950/40 border border-amber-500/30 p-6 sm:p-8 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 px-3 py-1 rounded-full">
              <Award className="w-3.5 h-3.5" />
              Evaluación Integral · Toda la base de conocimientos
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
              Mide tu nivel real de inglés
            </h1>
            <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
              Combina preguntas del <strong>Temario (Fases 0–4)</strong>, <strong>Verbos y Conjugaciones</strong> y <strong>Vocabulario</strong> en una sola prueba con nota sobre 100. Se aprueba con <strong>70%</strong> y se obtiene Excelencia con <strong>90%+</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {EXAM_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => setSelectedPreset(preset.id)}
                className={`text-left rounded-2xl p-4 border transition cursor-pointer ${
                  selectedPreset === preset.id
                    ? 'bg-indigo-600/20 border-indigo-400 shadow-lg'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg font-extrabold text-white">{preset.id} preg.</span>
                  <span className="text-[11px] text-slate-400">{preset.minutes}</span>
                </div>
                <p className="text-xs font-bold text-indigo-300 mt-1">{preset.title}</p>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{preset.subtitle}</p>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="text-xs text-slate-400">
              {bestAttempt ? (
                <span>
                  Tu mejor nota:{' '}
                  <strong className="text-white text-sm">{bestAttempt.percentage}/100</strong>{' '}
                  <span className={`ml-1 px-2 py-0.5 rounded-full border ${bestGrade.badge}`}>
                    {bestGrade.label}
                  </span>
                </span>
              ) : (
                <span>Aún no has presentado tu primera evaluación. ¡Haz un diagnóstico hoy!</span>
              )}
            </div>
            <button
              onClick={startExam}
              disabled={loading || verbsPool.length < 10 || vocabPool.length < 10}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-extrabold transition shadow-lg cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Iniciar Evaluación ({selectedPreset} preguntas)
            </button>
          </div>
        </div>

        {/* Family Best Scores */}
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
              Mejores Notas Familiares
            </h2>
          </div>
          <div className="space-y-3">
            {familyBoard.map((member) => (
              <div
                key={member.id}
                className={`flex items-center justify-between p-3 rounded-2xl border ${
                  member.id === profile.id
                    ? 'bg-indigo-500/10 border-indigo-500/40'
                    : 'bg-slate-950/60 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl">{member.avatar}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{member.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {member.attempts} {member.attempts === 1 ? 'intento' : 'intentos'}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-extrabold ${
                    member.bestPercentage >= 90
                      ? 'text-emerald-400'
                      : member.bestPercentage >= 70
                      ? 'text-sky-300'
                      : 'text-slate-400'
                  }`}
                >
                  {member.attempts > 0 ? `${member.bestPercentage}/100` : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Attempt Breakdown */}
      {latestAttempt && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                Desglose de tu última evaluación ({latestAttempt.percentage}/100)
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              {new Date(latestAttempt.createdAt).toLocaleDateString('es-ES', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Temario (Fases 0–4)', s: latestAttempt.grammarScore, t: latestAttempt.grammarTotal, color: 'bg-indigo-500' },
              { label: 'Verbos y Conjugaciones', s: latestAttempt.verbsScore, t: latestAttempt.verbsTotal, color: 'bg-emerald-500' },
              { label: 'Vocabulario y Gramática', s: latestAttempt.vocabScore, t: latestAttempt.vocabTotal, color: 'bg-violet-500' },
            ].map((p) => {
              const pct = p.t ? Math.round((p.s / p.t) * 100) : 0;
              return (
                <div key={p.label} className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-300">{p.label}</span>
                    <span className="font-extrabold text-white">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className={`h-full ${p.color}`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {p.s} de {p.t} aciertos
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* History Table */}
      <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Tu Historial de Evaluaciones ({attempts.length})
          </h2>
          <span className="text-xs text-slate-500">Guardado en SQL Server</span>
        </div>

        {attempts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Todavía no hay intentos registrados. Cuando completes una evaluación, verás aquí tu evolución.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Examen</th>
                  <th className="py-3 px-4">Nota</th>
                  <th className="py-3 px-4">Temario</th>
                  <th className="py-3 px-4">Verbos</th>
                  <th className="py-3 px-4">Vocabulario</th>
                  <th className="py-3 px-4">Tiempo</th>
                  <th className="py-3 px-4 text-right">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {attempts.map((a) => {
                  const g = getGradeInfo(a.percentage);
                  return (
                    <tr key={a.id} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4 text-xs text-slate-400">
                        {new Date(a.createdAt).toLocaleString('es-ES', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-200">
                        {a.examSize} preg.
                      </td>
                      <td className="py-3 px-4 font-extrabold text-white">
                        {a.percentage}/100{' '}
                        <span className="text-xs font-normal text-slate-400">
                          ({a.totalScore}/{a.totalQuestions})
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-indigo-300">
                        {a.grammarScore}/{a.grammarTotal}
                      </td>
                      <td className="py-3 px-4 text-xs text-emerald-300">
                        {a.verbsScore}/{a.verbsTotal}
                      </td>
                      <td className="py-3 px-4 text-xs text-violet-300">
                        {a.vocabScore}/{a.vocabTotal}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-400">
                        {formatDuration(a.durationSeconds)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${g.badge}`}>
                          {a.percentage >= 90 ? 'Excelencia' : a.passed ? 'Aprobado' : 'En progreso'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
