import React, { useEffect, useState, useMemo } from 'react';
import {
  Search,
  Volume2,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Plus,
  Image as ImageIcon,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Gamepad2,
  X,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eraser,
} from 'lucide-react';
import { api } from '../utils/api';
import { speakEnglish } from '../utils/speech';

const PAGE_SIZE = 50;
const PRACTICE_COUNTS = [10, 25, 50, 100, 200];

const HIDEABLE_COLUMNS = [
  { key: 'base', label: 'Verbo Base' },
  { key: 'spanish', label: 'Español' },
  { key: 'thirdPerson', label: '3ª Pers.' },
  { key: 'past', label: 'Pasado' },
  { key: 'participle', label: 'Participio' },
  { key: 'gerund', label: '-ing' },
];

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isAnswerMatch(userInput, expectedValue) {
  const userNorm = normalizeText(userInput);
  if (!userNorm) return false;
  const fullNorm = normalizeText(expectedValue);
  if (userNorm === fullNorm) return true;
  // Aceptar cualquiera de las opciones separadas por "/" (ej. "was / were" o "ser / estar")
  const parts = expectedValue
    .split('/')
    .map((p) => normalizeText(p))
    .filter(Boolean);
  return parts.some((p) => p === userNorm);
}

export default function VerbMatrix({ profile, onStatsChanged }) {
  const [verbs, setVerbs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Guide toggle
  const [showGuide, setShowGuide] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | irregular | regular
  const [statusFilter, setStatusFilter] = useState('all'); // all | mastered | review | learning
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('freq_asc'); // freq_asc | freq_desc | alpha
  const [page, setPage] = useState(1);

  // Active recall: which columns are hidden
  const [hiddenCols, setHiddenCols] = useState({
    base: false,
    spanish: false,
    thirdPerson: false,
    past: false,
    participle: false,
    gerund: false,
  });
  const [revealedCells, setRevealedCells] = useState(() => new Set());

  // Inline self-evaluation answers & results: { [`${verbId}-${colKey}`]: string }
  const [answers, setAnswers] = useState({});
  // Checked state per cell: { [`${verbId}-${colKey}`]: 'correct' | 'wrong' }
  const [checkedCells, setCheckedCells] = useState({});

  // Add / Edit modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVerb, setEditingVerb] = useState(null);
  const [formState, setFormState] = useState({
    base: '',
    spanish: '',
    thirdPerson: '',
    past: '',
    participle: '',
    gerund: '',
    isIrregular: false,
    category: 'Personalizado',
    icon: '📘',
    imageUrl: '',
  });
  const [formError, setFormError] = useState('');
  const [formSaving, setFormSaving] = useState(false);

  // Configurable Practice modal
  const [showPracticeSetup, setShowPracticeSetup] = useState(false);
  const [practiceCount, setPracticeCount] = useState(10);
  const [practiceMode, setPracticeMode] = useState('mixed'); // mixed | es_to_en | past | participle | en_to_es
  const [practiceSource, setPracticeSource] = useState('top'); // top | random
  const [quizState, setQuizState] = useState(null);

  async function loadVerbs() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getVerbs(profile.id);
      setVerbs(data.verbs || []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los verbos');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVerbs();
  }, [profile.id]);

  const activeHiddenKeys = useMemo(
    () => HIDEABLE_COLUMNS.filter((c) => hiddenCols[c.key]).map((c) => c.key),
    [hiddenCols]
  );
  const hasHiddenCols = activeHiddenKeys.length > 0;

  const categories = useMemo(() => {
    const set = new Set(verbs.map((v) => v.category));
    return ['all', ...Array.from(set).sort()];
  }, [verbs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = verbs.filter((v) => {
      if (typeFilter === 'irregular' && !v.isIrregular) return false;
      if (typeFilter === 'regular' && v.isIrregular) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        v.base.toLowerCase().includes(q) ||
        v.spanish.toLowerCase().includes(q) ||
        v.past.toLowerCase().includes(q) ||
        v.participle.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'freq_desc') {
      return [...list].sort((a, b) => (b.rankOrder || 0) - (a.rankOrder || 0));
    }
    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.base.localeCompare(b.base));
    }
    return [...list].sort((a, b) => (a.rankOrder || 99999) - (b.rankOrder || 99999));
  }, [verbs, search, typeFilter, statusFilter, categoryFilter, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, statusFilter, categoryFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pagedVerbs = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const masteredCount = useMemo(
    () => verbs.filter((v) => v.status === 'mastered').length,
    [verbs]
  );
  const reviewCount = useMemo(
    () => verbs.filter((v) => v.status === 'review').length,
    [verbs]
  );

  // Live self-eval stats
  const evalStats = useMemo(() => {
    const vals = Object.values(checkedCells);
    const total = vals.length;
    const correct = vals.filter((v) => v === 'correct').length;
    return { correct, total };
  }, [checkedCells]);

  function toggleColumnHide(colKey) {
    setHiddenCols((prev) => ({ ...prev, [colKey]: !prev[colKey] }));
    setRevealedCells(new Set());
  }

  function applyPresetEsToEn() {
    setHiddenCols({
      base: true,
      spanish: false,
      thirdPerson: false,
      past: true,
      participle: true,
      gerund: false,
    });
    setRevealedCells(new Set());
  }

  function showAllColumns() {
    setHiddenCols({
      base: false,
      spanish: false,
      thirdPerson: false,
      past: false,
      participle: false,
      gerund: false,
    });
    setRevealedCells(new Set());
  }

  function clearAllAnswers() {
    setAnswers({});
    setCheckedCells({});
    setRevealedCells(new Set());
  }

  function toggleReveal(key) {
    setRevealedCells((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleAnswerChange(verbId, colKey, value) {
    const cellKey = `${verbId}-${colKey}`;
    setAnswers((prev) => ({ ...prev, [cellKey]: value }));
    if (checkedCells[cellKey]) {
      setCheckedCells((prev) => {
        const next = { ...prev };
        delete next[cellKey];
        return next;
      });
    }
  }

  function checkRow(verb) {
    const targetCols = hasHiddenCols ? activeHiddenKeys : ['base'];
    const updates = {};
    for (const colKey of targetCols) {
      const cellKey = `${verb.id}-${colKey}`;
      const typed = answers[cellKey] || '';
      const expected = verb[colKey];
      updates[cellKey] = isAnswerMatch(typed, expected) ? 'correct' : 'wrong';
    }
    setCheckedCells((prev) => ({ ...prev, ...updates }));
  }

  function getRowEvalSummary(verb) {
    const targetCols = hasHiddenCols ? activeHiddenKeys : [];
    if (targetCols.length === 0) return null;
    let checkedCount = 0;
    let correctCount = 0;
    for (const colKey of targetCols) {
      const status = checkedCells[`${verb.id}-${colKey}`];
      if (status) {
        checkedCount += 1;
        if (status === 'correct') correctCount += 1;
      }
    }
    if (checkedCount === 0) return null;
    return { correctCount, total: targetCols.length, allCorrect: correctCount === targetCols.length };
  }

  function renderEvalInputCell(verb, colKey, placeholder) {
    const cellKey = `${verb.id}-${colKey}`;
    const isRevealed = revealedCells.has(cellKey);
    const val = answers[cellKey] || '';
    const checkStatus = checkedCells[cellKey];

    if (isRevealed) {
      return (
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-indigo-200">{verb[colKey]}</span>
          <button
            onClick={() => toggleReveal(cellKey)}
            title="Volver a ocultar"
            className="text-slate-500 hover:text-slate-200 cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    }

    let borderCls = 'border-slate-700 focus:border-indigo-400';
    if (checkStatus === 'correct') {
      borderCls = 'border-emerald-500 bg-emerald-500/10 text-emerald-200';
    } else if (checkStatus === 'wrong') {
      borderCls = 'border-rose-500 bg-rose-500/10 text-rose-200';
    }

    return (
      <div className="space-y-1 min-w-[115px]">
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={val}
            onChange={(e) => handleAnswerChange(verb.id, colKey, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                checkRow(verb);
              }
            }}
            placeholder={placeholder}
            className={`w-full rounded-lg bg-slate-950 border px-2 py-1 text-xs text-white placeholder-slate-600 focus:outline-none ${borderCls}`}
          />
          <button
            type="button"
            onClick={() => toggleReveal(cellKey)}
            title="Ver respuesta"
            className="p-1 rounded-md text-slate-500 hover:text-indigo-300 hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
        {checkStatus === 'wrong' && (
          <p className="text-[11px] font-semibold text-amber-300 leading-tight">
            → {verb[colKey]}
          </p>
        )}
      </div>
    );
  }

  async function handleStatusChange(verb, nextStatus) {
    setVerbs((prev) =>
      prev.map((v) => (v.id === verb.id ? { ...v, status: nextStatus } : v))
    );
    try {
      await api.setVerbStatus(profile.id, verb.id, nextStatus);
      onStatsChanged?.();
    } catch {
      loadVerbs();
    }
  }

  function openAddModal() {
    setEditingVerb(null);
    setFormError('');
    setFormState({
      base: '',
      spanish: '',
      thirdPerson: '',
      past: '',
      participle: '',
      gerund: '',
      isIrregular: false,
      category: 'Personalizado',
      icon: '📘',
      imageUrl: '',
    });
    setShowAddModal(true);
  }

  function openEditImageModal(verb) {
    setEditingVerb(verb);
    setFormError('');
    setFormState({
      base: verb.base,
      spanish: verb.spanish,
      thirdPerson: verb.thirdPerson,
      past: verb.past,
      participle: verb.participle,
      gerund: verb.gerund,
      isIrregular: verb.isIrregular,
      category: verb.category,
      icon: verb.icon,
      imageUrl: verb.imageUrl || '',
    });
    setShowAddModal(true);
  }

  async function handleSaveForm(e) {
    e.preventDefault();
    setFormError('');
    setFormSaving(true);
    try {
      if (editingVerb) {
        const res = await api.updateVerb(editingVerb.id, {
          spanish: formState.spanish,
          icon: formState.icon,
          imageUrl: formState.imageUrl,
          category: formState.category,
        });
        setVerbs((prev) =>
          prev.map((v) => (v.id === editingVerb.id ? { ...v, ...res.verb } : v))
        );
      } else {
        const res = await api.createVerb(formState);
        setVerbs((prev) => [res.verb, ...prev]);
      }
      setShowAddModal(false);
    } catch (err) {
      setFormError(err.message || 'Error al guardar');
    } finally {
      setFormSaving(false);
    }
  }

  function startPractice(count = practiceCount, mode = practiceMode, source = practiceSource) {
    const basePool = filtered.length >= 4 ? filtered : verbs;
    if (basePool.length < 4) return;

    const targetCount = Math.min(count, basePool.length);
    let selected;
    if (source === 'top') {
      const topPool = [...basePool]
        .sort((a, b) => (a.rankOrder || 99999) - (b.rankOrder || 99999))
        .slice(0, targetCount);
      selected = topPool.sort(() => Math.random() - 0.5);
    } else {
      selected = [...basePool].sort(() => Math.random() - 0.5).slice(0, targetCount);
    }

    const modesPool = ['es_to_en', 'past', 'participle', 'en_to_es'];
    const questions = selected.map((verb) => {
      const qMode =
        mode === 'mixed'
          ? modesPool[Math.floor(Math.random() * modesPool.length)]
          : mode;

      const pickValue = (v) => {
        if (qMode === 'es_to_en') return v.base;
        if (qMode === 'past') return v.past;
        if (qMode === 'participle') return v.participle;
        return v.spanish;
      };

      const answer = pickValue(verb);
      const distractors = [];
      let guard = 0;
      while (distractors.length < 3 && guard < 60) {
        guard += 1;
        const cand = verbs[Math.floor(Math.random() * verbs.length)];
        if (!cand || cand.id === verb.id) continue;
        const val = pickValue(cand);
        if (val && val !== answer && !distractors.includes(val)) {
          distractors.push(val);
        }
      }

      const options = [answer, ...distractors].sort(() => Math.random() - 0.5);
      let prompt = '';
      if (qMode === 'es_to_en') {
        prompt = `¿Cómo se dice "${verb.spanish}" en inglés (verbo base)?`;
      } else if (qMode === 'past') {
        prompt = `¿Cuál es el PASADO de "${verb.base}" (${verb.spanish})?`;
      } else if (qMode === 'participle') {
        prompt = `¿Cuál es el PARTICIPIO de "${verb.base}" (${verb.spanish})?`;
      } else {
        prompt = `¿Qué significa en español el verbo "${verb.base}"?`;
      }

      return { verb, qMode, prompt, answer, options };
    });

    setShowPracticeSetup(false);
    setQuizState({ questions, idx: 0, score: 0, picked: null, done: false });
  }

  function pickQuizOption(opt) {
    if (!quizState || quizState.picked) return;
    const q = quizState.questions[quizState.idx];
    const ok = opt === q.answer;
    setQuizState((prev) => ({
      ...prev,
      picked: opt,
      score: ok ? prev.score + 1 : prev.score,
    }));
  }

  function nextQuizQuestion() {
    if (!quizState) return;
    if (quizState.idx + 1 >= quizState.questions.length) {
      setQuizState((prev) => ({ ...prev, done: true }));
    } else {
      setQuizState((prev) => ({ ...prev, idx: prev.idx + 1, picked: null }));
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300 bg-indigo-500/15 px-3 py-1 rounded-full">
            <BookOpen className="w-3.5 h-3.5" />
            Matriz de Vocabulario · {verbs.length} verbos
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">
            Hoja Interactiva de Verbos
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Dominados: <strong className="text-emerald-400">{masteredCount}</strong> · Por repasar:{' '}
            <strong className="text-amber-300">{reviewCount}</strong> · Total en SQL Server:{' '}
            <strong className="text-white">{verbs.length}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowPracticeSetup(true)}
            disabled={verbs.length < 4}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" />
            Práctica
          </button>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Añadir verbo
          </button>
        </div>
      </div>

      {/* SPANISH-BRIDGE INTRO GUIDE */}
      <div className="rounded-3xl bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/30 overflow-hidden">
        <button
          onClick={() => setShowGuide((prev) => !prev)}
          className="w-full px-6 py-4 flex items-center justify-between text-left cursor-pointer hover:bg-indigo-500/5 transition"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                ¿Qué significa cada columna? (Puente desde el Español)
              </h2>
              <p className="text-xs text-slate-400">
                En español un verbo tiene más de 50 formas (como, comí, comeré, comiera...). En inglés solo necesitas conocer estas 5 columnas.
              </p>
            </div>
          </div>
          {showGuide ? (
            <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
          )}
        </button>

        {showGuide && (
          <div className="px-6 pb-6 pt-1 space-y-4 border-t border-slate-800/80">
            <p className="text-sm text-slate-300 leading-relaxed pt-3">
              Usa el verbo <strong className="text-white">comer (eat)</strong> como referencia mental para leer toda la tabla:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">
                  1. Verbo Base
                </span>
                <p className="text-lg font-extrabold text-white">eat</p>
                <p className="text-xs text-slate-300">
                  <strong>comer</strong> · Sirve para presente (<em>como, comes, comemos</em>) y <strong>futuro</strong> con <code className="text-indigo-300">will eat</code> (<em>comeré</em>).
                </p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  2. 3ª Persona
                </span>
                <p className="text-lg font-extrabold text-white">eats</p>
                <p className="text-xs text-slate-300">
                  <strong>él / ella come</strong> · El único cambio en presente (solo con <code className="text-sky-300">he / she / it</code>).
                </p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  3. Pasado
                </span>
                <p className="text-lg font-extrabold text-white">ate</p>
                <p className="text-xs text-slate-300">
                  <strong>comí / comía / comiste / comieron</strong> · ¡Una sola palabra vale para todas las personas!
                </p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  4. Participio
                </span>
                <p className="text-lg font-extrabold text-white">eaten</p>
                <p className="text-xs text-slate-300">
                  <strong>comido</strong> · Se junta con <code className="text-emerald-300">have / has</code>: <em>he comido</em> = <code className="text-emerald-300">I have eaten</code>.
                </p>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                  5. Gerundio (-ing)
                </span>
                <p className="text-lg font-extrabold text-white">eating</p>
                <p className="text-xs text-slate-300">
                  <strong>comiendo</strong> · Se junta con <code className="text-rose-300">am / is / are</code>: <em>estoy comiendo</em> = <code className="text-rose-300">I am eating</code>.
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              💡 <strong>Tip de autoevaluación:</strong> Pulsa <strong className="text-amber-200">Examen ES → EN</strong> abajo para tapar las columnas en inglés, escribe tus respuestas directo en cada fila y pulsa <strong>Enter</strong> o <strong>Comprobar</strong>.
            </p>
          </div>
        )}
      </div>

      {/* TOOLBAR: Search, Filters & Active Recall */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar en inglés o español (ej. eat, comer, went...)"
              className="w-full rounded-xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="freq_asc">Orden: Más usados → Menos</option>
            <option value="freq_desc">Orden: Menos usados → Más</option>
            <option value="alpha">Orden: Alfabético (A → Z)</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'Todas las categorías' : cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Todos los estados</option>
            <option value="learning">Pendientes</option>
            <option value="review">Por repasar</option>
            <option value="mastered">Dominados</option>
          </select>
        </div>

        {/* Type pills + Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: `Todos (${verbs.length})` },
              { id: 'irregular', label: 'Irregulares' },
              { id: 'regular', label: 'Regulares (-ed)' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTypeFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  typeFilter === item.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={applyPresetEsToEn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-amber-500/20 border border-amber-400/60 text-amber-200 hover:bg-amber-500/30 transition cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Examen ES → EN
            </button>
            {hasHiddenCols && (
              <button
                onClick={showAllColumns}
                className="px-2.5 py-1.5 rounded-lg font-semibold bg-slate-950 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                Mostrar todo
              </button>
            )}
            {evalStats.total > 0 && (
              <>
                <span className="px-2.5 py-1.5 rounded-lg font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                  Aciertos: {evalStats.correct}/{evalStats.total}
                </span>
                <button
                  onClick={clearAllAnswers}
                  title="Limpiar respuestas escritas"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Limpiar
                </button>
              </>
            )}
          </div>
        </div>

        {/* Column hide toggles */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80 text-xs">
          <span className="text-slate-400 font-semibold">Tapar para autoevaluar:</span>
          {HIDEABLE_COLUMNS.map((col) => {
            const isHidden = hiddenCols[col.key];
            return (
              <button
                key={col.key}
                onClick={() => toggleColumnHide(col.key)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold border transition cursor-pointer ${
                  isHidden
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {col.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* EXCEL-STYLE VERB TABLE */}
      {loading ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-12 text-center text-slate-400 text-sm">
          Cargando catálogo de verbos desde SQL Server...
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-6 text-rose-300 text-sm">
          {error}
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-2 w-12 text-center" title="Posición por frecuencia de uso">#</th>
                  <th className="py-3 px-3 w-14 text-center">Visual</th>
                  <th className="py-3 px-3">Verbo Base</th>
                  <th className="py-3 px-3">Español</th>
                  <th className="py-3 px-3">3ª Pers.</th>
                  <th className="py-3 px-3">Pasado</th>
                  <th className="py-3 px-3">Participio</th>
                  <th className="py-3 px-3">-ing</th>
                  <th className="py-3 px-3">Autoevaluación</th>
                  <th className="py-3 px-3 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {pagedVerbs.map((v) => {
                  const rowSummary = getRowEvalSummary(v);
                  const quickAnswerKey = `${v.id}-base`;

                  return (
                    <tr
                      key={v.id}
                      className={`transition hover:bg-slate-800/40 ${
                        v.status === 'mastered'
                          ? 'bg-emerald-950/15'
                          : v.status === 'review'
                          ? 'bg-amber-950/15'
                          : ''
                      }`}
                    >
                      {/* Frequency Rank */}
                      <td className="py-2.5 px-2 text-center font-mono text-xs text-slate-500">
                        #{v.rankOrder}
                      </td>

                      {/* Visual Icon / Image */}
                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={() => openEditImageModal(v)}
                          title="Clic para cambiar imagen o editar"
                          className="group relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-400 overflow-hidden cursor-pointer"
                        >
                          {v.imageUrl ? (
                            <img
                              src={v.imageUrl}
                              alt={v.base}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xl select-none">{v.icon}</span>
                          )}
                          <span className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            <ImageIcon className="w-3.5 h-3.5 text-white" />
                          </span>
                        </button>
                      </td>

                      {/* Base + Audio OR Input when hidden */}
                      <td className="py-2.5 px-3">
                        {hiddenCols.base ? (
                          renderEvalInputCell(v, 'base', 'Verbo base...')
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => speakEnglish(v.base, 0.95)}
                              className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500 hover:text-white transition cursor-pointer"
                              title={`Escuchar "${v.base}"`}
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <div>
                              <span className="font-bold text-white">{v.base}</span>
                              {v.isIrregular && (
                                <span className="ml-1.5 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                                  Irr
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Spanish */}
                      <td className="py-2.5 px-3 text-slate-200">
                        {hiddenCols.spanish
                          ? renderEvalInputCell(v, 'spanish', 'En español...')
                          : v.spanish}
                      </td>

                      {/* 3rd person */}
                      <td className="py-2.5 px-3 text-slate-400 font-mono text-xs">
                        {hiddenCols.thirdPerson
                          ? renderEvalInputCell(v, 'thirdPerson', 'he/she...')
                          : v.thirdPerson}
                      </td>

                      {/* Past */}
                      <td className="py-2.5 px-3">
                        {hiddenCols.past ? (
                          renderEvalInputCell(v, 'past', 'Pasado...')
                        ) : (
                          <button
                            onClick={() => speakEnglish(v.past.split('/')[0].trim(), 0.95)}
                            className="inline-flex items-center gap-1.5 font-semibold text-amber-200 hover:text-white cursor-pointer"
                            title="Escuchar pasado"
                          >
                            {v.past}
                            <Volume2 className="w-3 h-3 opacity-50" />
                          </button>
                        )}
                      </td>

                      {/* Participle */}
                      <td className="py-2.5 px-3">
                        {hiddenCols.participle ? (
                          renderEvalInputCell(v, 'participle', 'Participio...')
                        ) : (
                          <button
                            onClick={() => speakEnglish(v.participle, 0.95)}
                            className="inline-flex items-center gap-1.5 font-semibold text-emerald-200 hover:text-white cursor-pointer"
                            title="Escuchar participio"
                          >
                            {v.participle}
                            <Volume2 className="w-3 h-3 opacity-50" />
                          </button>
                        )}
                      </td>

                      {/* Gerund */}
                      <td className="py-2.5 px-3 text-rose-200/90 font-mono text-xs">
                        {hiddenCols.gerund
                          ? renderEvalInputCell(v, 'gerund', '-ing...')
                          : v.gerund}
                      </td>

                      {/* Self-Evaluation Column */}
                      <td className="py-2.5 px-3">
                        {hasHiddenCols ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => checkRow(v)}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer shrink-0"
                            >
                              Comprobar
                            </button>
                            {rowSummary && (
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-bold ${
                                  rowSummary.allCorrect
                                    ? 'text-emerald-400'
                                    : 'text-rose-300'
                                }`}
                              >
                                {rowSummary.allCorrect ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  <XCircle className="w-4 h-4" />
                                )}
                                {rowSummary.correctCount}/{rowSummary.total}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 min-w-[165px]">
                            <input
                              type="text"
                              value={answers[quickAnswerKey] || ''}
                              onChange={(e) =>
                                handleAnswerChange(v.id, 'base', e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  checkRow(v);
                                }
                              }}
                              placeholder="Escribe en inglés..."
                              className={`w-full rounded-lg bg-slate-950 border px-2 py-1 text-xs text-white placeholder-slate-600 focus:outline-none ${
                                checkedCells[quickAnswerKey] === 'correct'
                                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-200'
                                  : checkedCells[quickAnswerKey] === 'wrong'
                                  ? 'border-rose-500 bg-rose-500/10 text-rose-200'
                                  : 'border-slate-800 focus:border-indigo-400'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => checkRow(v)}
                              title="Comprobar respuesta"
                              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              OK
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Status actions */}
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() =>
                              handleStatusChange(
                                v,
                                v.status === 'mastered' ? 'learning' : 'mastered'
                              )
                            }
                            title="Marcar como dominado (+5 XP)"
                            className={`p-1.5 rounded-lg border transition cursor-pointer ${
                              v.status === 'mastered'
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-emerald-300'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              handleStatusChange(
                                v,
                                v.status === 'review' ? 'learning' : 'review'
                              )
                            }
                            title="Marcar para repasar"
                            className={`p-1.5 rounded-lg border transition cursor-pointer ${
                              v.status === 'review'
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-amber-300'
                            }`}
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination footer */}
          <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <span>
              Mostrando{' '}
              <strong className="text-white">
                {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, filtered.length)}
              </strong>{' '}
              de <strong className="text-white">{filtered.length}</strong> verbos
            </span>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>
              <span className="font-semibold text-white">
                Página {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Siguiente
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT VERB MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveForm}
            className="w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">
                {editingVerb
                  ? `Personalizar "${editingVerb.base}"`
                  : 'Añadir nuevo verbo'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!editingVerb && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Verbo Base (inglés)*
                  </label>
                  <input
                    required
                    value={formState.base}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, base: e.target.value }))
                    }
                    placeholder="ej. explore"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    3ª persona (he/she)
                  </label>
                  <input
                    value={formState.thirdPerson}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, thirdPerson: e.target.value }))
                    }
                    placeholder="ej. explores"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Pasado Simple
                  </label>
                  <input
                    value={formState.past}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, past: e.target.value }))
                    }
                    placeholder="ej. explored"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Participio
                  </label>
                  <input
                    value={formState.participle}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, participle: e.target.value }))
                    }
                    placeholder="ej. explored"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Gerundio (-ing)
                  </label>
                  <input
                    value={formState.gerund}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, gerund: e.target.value }))
                    }
                    placeholder="ej. exploring"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.isIrregular}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, isIrregular: e.target.checked }))
                      }
                      className="rounded"
                    />
                    Es verbo irregular
                  </label>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Significado en Español*
              </label>
              <input
                required
                value={formState.spanish}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, spanish: e.target.value }))
                }
                placeholder="ej. explorar / recorrer"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Ícono / Emoji
                </label>
                <input
                  value={formState.icon}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, icon: e.target.value }))
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Categoría
                </label>
                <input
                  value={formState.category}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, category: e.target.value }))
                  }
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                URL de imagen visual (opcional — asocia una foto/dibujo al verbo)
              </label>
              <input
                type="url"
                value={formState.imageUrl}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, imageUrl: e.target.value }))
                }
                placeholder="https://..."
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            {formError && (
              <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={formSaving}
                className="px-5 py-2 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
              >
                {formSaving ? 'Guardando...' : 'Guardar en SQL Server'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PRACTICE SETUP MODAL */}
      {showPracticeSetup && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-extrabold text-white">Configurar Práctica</h3>
              </div>
              <button
                onClick={() => setShowPracticeSetup(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Cantidad de verbos
              </label>
              <div className="grid grid-cols-5 gap-2">
                {PRACTICE_COUNTS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPracticeCount(num)}
                    className={`py-2.5 rounded-xl text-sm font-extrabold border transition cursor-pointer ${
                      practiceCount === num
                        ? 'bg-emerald-600 border-emerald-400 text-white shadow'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Disponibles con tu filtro actual: {filtered.length} verbos.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                ¿Qué quieres practicar?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'mixed', label: 'Mixto (Todo)' },
                  { id: 'es_to_en', label: 'Español → Inglés' },
                  { id: 'past', label: 'Pasado Simple' },
                  { id: 'participle', label: 'Participio' },
                  { id: 'en_to_es', label: 'Inglés → Español' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPracticeMode(m.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                      practiceMode === m.id
                        ? 'bg-indigo-600/25 border-indigo-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Selección de verbos
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPracticeSource('top')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    practiceSource === 'top'
                      ? 'bg-indigo-600/25 border-indigo-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Top {practiceCount} más usados
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeSource('random')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    practiceSource === 'random'
                      ? 'bg-indigo-600/25 border-indigo-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Aleatorio (del filtro)
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPracticeSetup(false)}
                className="px-4 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => startPractice()}
                className="px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                Empezar ({Math.min(practiceCount, filtered.length || verbs.length)} verbos)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRACTICE QUIZ MODAL */}
      {quizState && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Práctica de Verbos ({quizState.questions.length})
              </span>
              <button
                onClick={() => setQuizState(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {quizState.done ? (
              <div className="text-center py-4 space-y-4">
                <div className="text-5xl">🏆</div>
                <h3 className="text-2xl font-extrabold text-white">
                  {quizState.score} / {quizState.questions.length} aciertos
                </h3>
                <p className="text-sm text-slate-400">
                  Precisión:{' '}
                  <strong className="text-emerald-300">
                    {Math.round((quizState.score / Math.max(1, quizState.questions.length)) * 100)}%
                  </strong>
                </p>
                <div className="flex justify-center gap-2 pt-2">
                  <button
                    onClick={() => startPractice()}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer"
                  >
                    Repetir ({practiceCount})
                  </button>
                  <button
                    onClick={() => {
                      setQuizState(null);
                      setShowPracticeSetup(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
                  >
                    Cambiar opciones
                  </button>
                  <button
                    onClick={() => setQuizState(null)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              (() => {
                const q = quizState.questions[quizState.idx];
                const pct = Math.round(((quizState.idx + (quizState.picked ? 1 : 0)) / quizState.questions.length) * 100);
                return (
                  <div className="space-y-4">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>
                        Pregunta {quizState.idx + 1} de {quizState.questions.length}
                      </span>
                      <span>Aciertos: {quizState.score}</span>
                    </div>

                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{q.verb.icon}</span>
                      <h3 className="text-base font-bold text-white">{q.prompt}</h3>
                    </div>

                    {q.qMode !== 'es_to_en' && (
                      <button
                        onClick={() => speakEnglish(q.verb.base, 0.95)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-white cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" /> Escuchar "{q.verb.base}"
                      </button>
                    )}

                    <div className="grid grid-cols-1 gap-2.5">
                      {q.options.map((opt) => {
                        let cls =
                          'bg-slate-950 border-slate-800 hover:border-indigo-400 text-slate-200';
                        if (quizState.picked) {
                          if (opt === q.answer) {
                            cls = 'bg-emerald-500/20 border-emerald-500 text-emerald-200';
                          } else if (opt === quizState.picked) {
                            cls = 'bg-rose-500/20 border-rose-500 text-rose-200';
                          }
                        }
                        return (
                          <button
                            key={opt}
                            disabled={Boolean(quizState.picked)}
                            onClick={() => pickQuizOption(opt)}
                            className={`text-left px-4 py-3 rounded-xl border font-semibold text-sm transition cursor-pointer ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        onClick={() => setQuizState((prev) => ({ ...prev, done: true }))}
                        className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
                      >
                        Terminar ahora
                      </button>
                      {quizState.picked && (
                        <button
                          onClick={nextQuizQuestion}
                          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
                        >
                          {quizState.idx + 1 >= quizState.questions.length
                            ? 'Ver resultado'
                            : 'Siguiente →'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}
    </div>
  );
}
