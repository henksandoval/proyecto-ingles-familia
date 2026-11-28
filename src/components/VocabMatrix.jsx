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
  Layers,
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

const WORD_TYPES = [
  'Sustantivo',
  'Adjetivo',
  'Adverbio',
  'Preposición',
  'Conector',
  'Pronombre',
  'Expresión',
];

const TYPE_BADGE = {
  Sustantivo: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Adjetivo: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Adverbio: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Preposición: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Conector: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  Pronombre: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  Expresión: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
};

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[¿?¡!.,]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isMatch(userInput, expectedValue) {
  const userNorm = normalizeText(userInput);
  if (!userNorm) return false;
  if (userNorm === normalizeText(expectedValue)) return true;
  const parts = expectedValue
    .split('/')
    .map((p) => normalizeText(p))
    .filter(Boolean);
  return parts.some((p) => p === userNorm);
}

export default function VocabMatrix({ profile, onStatsChanged }) {
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showGuide, setShowGuide] = useState(true);

  // Filters & sort
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('freq_asc');
  const [page, setPage] = useState(1);

  // Active recall hiding
  const [hideEnglish, setHideEnglish] = useState(false);
  const [hideSpanish, setHideSpanish] = useState(false);
  const [revealedCells, setRevealedCells] = useState(() => new Set());
  const [answers, setAnswers] = useState({});
  const [checkedCells, setCheckedCells] = useState({});

  // Add / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editingWord, setEditingWord] = useState(null);
  const [formState, setFormState] = useState({
    word: '',
    spanish: '',
    wordType: 'Sustantivo',
    category: 'Personalizado',
    icon: '📦',
    imageUrl: '',
    exampleEn: '',
  });
  const [formError, setFormError] = useState('');
  const [formSaving, setFormSaving] = useState(false);

  // Configurable Practice modal
  const [showPracticeSetup, setShowPracticeSetup] = useState(false);
  const [practiceCount, setPracticeCount] = useState(10);
  const [practiceMode, setPracticeMode] = useState('mixed'); // mixed | es_to_en | en_to_es
  const [practiceSource, setPracticeSource] = useState('top'); // top | random
  const [quizState, setQuizState] = useState(null);

  async function loadVocab() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getVocab(profile.id);
      setWords(data.words || []);
    } catch (err) {
      setError(err.message || 'No se pudo cargar el vocabulario');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVocab();
  }, [profile.id]);

  const categories = useMemo(() => {
    const set = new Set(words.map((w) => w.category));
    return ['all', ...Array.from(set).sort()];
  }, [words]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = words.filter((w) => {
      if (typeFilter !== 'all' && w.wordType !== typeFilter) return false;
      if (categoryFilter !== 'all' && w.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && w.status !== statusFilter) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.spanish.toLowerCase().includes(q) ||
        (w.exampleEn || '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'freq_desc') {
      return [...list].sort((a, b) => (b.rankOrder || 0) - (a.rankOrder || 0));
    }
    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.word.localeCompare(b.word));
    }
    return [...list].sort((a, b) => (a.rankOrder || 99999) - (b.rankOrder || 99999));
  }, [words, search, typeFilter, categoryFilter, statusFilter, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, categoryFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pagedWords = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const masteredCount = useMemo(
    () => words.filter((w) => w.status === 'mastered').length,
    [words]
  );
  const reviewCount = useMemo(
    () => words.filter((w) => w.status === 'review').length,
    [words]
  );

  const evalStats = useMemo(() => {
    const vals = Object.values(checkedCells);
    return {
      total: vals.length,
      correct: vals.filter((v) => v === 'correct').length,
    };
  }, [checkedCells]);

  function toggleReveal(key) {
    setRevealedCells((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleAnswerChange(id, col, value) {
    const key = `${id}-${col}`;
    setAnswers((prev) => ({ ...prev, [key]: value }));
    if (checkedCells[key]) {
      setCheckedCells((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function checkRow(item) {
    const targetCols = [];
    if (hideEnglish) targetCols.push('word');
    if (hideSpanish) targetCols.push('spanish');
    if (targetCols.length === 0) targetCols.push('word');

    const updates = {};
    for (const col of targetCols) {
      const key = `${item.id}-${col}`;
      const typed = answers[key] || '';
      updates[key] = isMatch(typed, item[col]) ? 'correct' : 'wrong';
    }
    setCheckedCells((prev) => ({ ...prev, ...updates }));
  }

  async function handleStatusChange(item, nextStatus) {
    setWords((prev) =>
      prev.map((w) => (w.id === item.id ? { ...w, status: nextStatus } : w))
    );
    try {
      await api.setVocabStatus(profile.id, item.id, nextStatus);
      onStatsChanged?.();
    } catch {
      loadVocab();
    }
  }

  function openAddModal() {
    setEditingWord(null);
    setFormError('');
    setFormState({
      word: '',
      spanish: '',
      wordType: 'Sustantivo',
      category: 'Personalizado',
      icon: '📦',
      imageUrl: '',
      exampleEn: '',
    });
    setShowModal(true);
  }

  function openEditModal(item) {
    setEditingWord(item);
    setFormError('');
    setFormState({
      word: item.word,
      spanish: item.spanish,
      wordType: item.wordType,
      category: item.category,
      icon: item.icon,
      imageUrl: item.imageUrl || '',
      exampleEn: item.exampleEn || '',
    });
    setShowModal(true);
  }

  async function handleSaveForm(e) {
    e.preventDefault();
    setFormError('');
    setFormSaving(true);
    try {
      if (editingWord) {
        const res = await api.updateVocab(editingWord.id, {
          spanish: formState.spanish,
          wordType: formState.wordType,
          category: formState.category,
          icon: formState.icon,
          imageUrl: formState.imageUrl,
          exampleEn: formState.exampleEn,
        });
        setWords((prev) =>
          prev.map((w) => (w.id === editingWord.id ? { ...w, ...res.word } : w))
        );
      } else {
        const res = await api.createVocab(formState);
        setWords((prev) => [res.word, ...prev]);
      }
      setShowModal(false);
    } catch (err) {
      setFormError(err.message || 'Error al guardar');
    } finally {
      setFormSaving(false);
    }
  }

  function startPractice(count = practiceCount, mode = practiceMode, source = practiceSource) {
    const basePool = filtered.length >= 4 ? filtered : words;
    if (basePool.length < 4) return;
    const targetCount = Math.min(count, basePool.length);

    let selected;
    if (source === 'top') {
      selected = [...basePool]
        .sort((a, b) => (a.rankOrder || 99999) - (b.rankOrder || 99999))
        .slice(0, targetCount)
        .sort(() => Math.random() - 0.5);
    } else {
      selected = [...basePool].sort(() => Math.random() - 0.5).slice(0, targetCount);
    }

    const questions = selected.map((item) => {
      const esToEn =
        mode === 'es_to_en' ? true : mode === 'en_to_es' ? false : Math.random() < 0.5;
      const answer = esToEn ? item.word : item.spanish;
      const distractors = [];
      let guard = 0;
      while (distractors.length < 3 && guard < 60) {
        guard += 1;
        const cand = words[Math.floor(Math.random() * words.length)];
        if (!cand || cand.id === item.id) continue;
        const val = esToEn ? cand.word : cand.spanish;
        if (val && val !== answer && !distractors.includes(val)) {
          distractors.push(val);
        }
      }
      const options = [answer, ...distractors].sort(() => Math.random() - 0.5);
      return {
        item,
        esToEn,
        prompt: esToEn
          ? `¿Cómo se dice "${item.spanish}" en inglés? (${item.wordType})`
          : `¿Qué significa "${item.word}" en español?`,
        answer,
        options,
      };
    });

    setShowPracticeSetup(false);
    setQuizState({ questions, idx: 0, score: 0, picked: null, done: false });
  }

  function renderEvalCell(item, col, placeholder) {
    const key = `${item.id}-${col}`;
    const isRevealed = revealedCells.has(key);
    const val = answers[key] || '';
    const status = checkedCells[key];

    if (isRevealed) {
      return (
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-indigo-200">{item[col]}</span>
          <button
            onClick={() => toggleReveal(key)}
            className="text-slate-500 hover:text-white cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    }

    let cls = 'border-slate-700 focus:border-indigo-400';
    if (status === 'correct') cls = 'border-emerald-500 bg-emerald-500/10 text-emerald-200';
    else if (status === 'wrong') cls = 'border-rose-500 bg-rose-500/10 text-rose-200';

    return (
      <div className="space-y-1 min-w-[130px]">
        <div className="flex items-center gap-1">
          <input
            type="text"
            value={val}
            onChange={(e) => handleAnswerChange(item.id, col, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                checkRow(item);
              }
            }}
            placeholder={placeholder}
            className={`w-full rounded-lg bg-slate-950 border px-2 py-1 text-xs text-white placeholder-slate-600 focus:outline-none ${cls}`}
          />
          <button
            type="button"
            onClick={() => toggleReveal(key)}
            title="Ver respuesta"
            className="p-1 rounded-md text-slate-500 hover:text-indigo-300 cursor-pointer shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
        {status === 'wrong' && (
          <p className="text-[11px] font-semibold text-amber-300 leading-tight">
            → {item[col]}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-300 bg-violet-500/15 px-3 py-1 rounded-full">
            <Layers className="w-3.5 h-3.5" />
            Gramática y Palabras · {words.length} palabras
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">
            Vocabulario y Piezas de Gramática
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Dominadas: <strong className="text-emerald-400">{masteredCount}</strong> · Por repasar:{' '}
            <strong className="text-amber-300">{reviewCount}</strong> · Total en SQL Server:{' '}
            <strong className="text-white">{words.length}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowPracticeSetup(true)}
            disabled={words.length < 4}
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
            Añadir palabra
          </button>
        </div>
      </div>

      {/* GRAMMAR BRIDGE GUIDE */}
      <div className="rounded-3xl bg-gradient-to-br from-violet-950/50 via-slate-900 to-slate-900 border border-violet-500/30 overflow-hidden">
        <button
          onClick={() => setShowGuide((p) => !p)}
          className="w-full px-6 py-4 flex items-center justify-between text-left cursor-pointer hover:bg-violet-500/5 transition"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-violet-400 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                ¿Cómo encajan estas palabras con los verbos? (Puente desde el Español)
              </h2>
              <p className="text-xs text-slate-400">
                Con los verbos ya tienes la acción; con estas 6 piezas construyes cualquier frase real.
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
          <div className="px-6 pb-6 pt-3 space-y-4 border-t border-slate-800/80">
            <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 text-sm flex flex-wrap items-center gap-1.5 leading-relaxed">
              <span className="text-xs uppercase font-bold text-slate-500 mr-2">Ejemplo:</span>
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold">My</span>
              <span className="px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 font-bold">big</span>
              <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">dog</span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-bold">runs</span>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">quickly</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">in</span>
              <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">the park</span>
              <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">because</span>
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold">it</span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-bold">is</span>
              <span className="px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 font-bold">happy</span>
              <button
                onClick={() => speakEnglish('My big dog runs quickly in the park because it is happy.')}
                className="ml-2 p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                title="Escuchar frase completa"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                <strong className="text-indigo-300">Pronombres (I, my, this, everyone):</strong> sustituyen o señalan a personas y cosas.
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                <strong className="text-sky-300">Sustantivos (dog, house, time):</strong> nombran personas, objetos, lugares e ideas.
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                <strong className="text-violet-300">Adjetivos (big, happy, easy):</strong> describen cómo es algo (en inglés van <em>antes</em> del sustantivo).
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                <strong className="text-amber-300">Adverbios (always, quickly, here):</strong> dicen cómo, cuándo o dónde ocurre una acción.
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                <strong className="text-emerald-300">Preposiciones (in, on, at, with):</strong> conectan lugar, tiempo y dirección.
              </div>
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
                <strong className="text-rose-300">Conectores (and, but, because, so):</strong> unen frases cortas para hablar con fluidez.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* TOOLBAR */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar palabra en inglés o español..."
              className="w-full rounded-xl bg-slate-950 border border-slate-700 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-700 px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="freq_asc">Orden: Más usadas → Menos</option>
            <option value="freq_desc">Orden: Menos usadas → Más</option>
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
            <option value="mastered">Dominadas</option>
          </select>
        </div>

        {/* Word Type Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
          <button
            onClick={() => setTypeFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              typeFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Todos ({words.length})
          </button>
          {WORD_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                typeFilter === t
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Self-eval controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-400 font-semibold">Tapar para autoevaluar:</span>
            <button
              onClick={() => {
                setHideEnglish((p) => !p);
                setRevealedCells(new Set());
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                hideEnglish
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              {hideEnglish ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              Inglés (ES → EN)
            </button>
            <button
              onClick={() => {
                setHideSpanish((p) => !p);
                setRevealedCells(new Set());
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                hideSpanish
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              {hideSpanish ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              Español (EN → ES)
            </button>
            <button
              onClick={() => {
                setHideEnglish(true);
                setHideSpanish(false);
                setRevealedCells(new Set());
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold bg-amber-500/20 border border-amber-400/60 text-amber-200 hover:bg-amber-500/30 cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Examen ES → EN
            </button>
          </div>

          {evalStats.total > 0 && (
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1.5 rounded-lg font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                Aciertos: {evalStats.correct}/{evalStats.total}
              </span>
              <button
                onClick={() => {
                  setAnswers({});
                  setCheckedCells({});
                  setRevealedCells(new Set());
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                Limpiar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* EXCEL-STYLE VOCAB TABLE */}
      {loading ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-12 text-center text-slate-400 text-sm">
          Cargando vocabulario desde SQL Server...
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
                  <th className="py-3 px-2 w-12 text-center">#</th>
                  <th className="py-3 px-3 w-14 text-center">Visual</th>
                  <th className="py-3 px-3">Inglés</th>
                  <th className="py-3 px-3">Español</th>
                  <th className="py-3 px-3">Tipo</th>
                  <th className="py-3 px-3">Ejemplo</th>
                  <th className="py-3 px-3">Autoevaluación</th>
                  <th className="py-3 px-3 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {pagedWords.map((item) => {
                  const quickKey = `${item.id}-word`;
                  const hasHidden = hideEnglish || hideSpanish;
                  const typeStyle = TYPE_BADGE[item.wordType] || 'bg-slate-800 text-slate-300 border-slate-700';

                  return (
                    <tr
                      key={item.id}
                      className={`transition hover:bg-slate-800/40 ${
                        item.status === 'mastered'
                          ? 'bg-emerald-950/15'
                          : item.status === 'review'
                          ? 'bg-amber-950/15'
                          : ''
                      }`}
                    >
                      <td className="py-2.5 px-2 text-center font-mono text-xs text-slate-500">
                        #{item.rankOrder}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={() => openEditModal(item)}
                          title="Editar imagen o palabra"
                          className="group relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-400 overflow-hidden cursor-pointer"
                        >
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.word} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xl select-none">{item.icon}</span>
                          )}
                          <span className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            <ImageIcon className="w-3.5 h-3.5 text-white" />
                          </span>
                        </button>
                      </td>

                      <td className="py-2.5 px-3">
                        {hideEnglish ? (
                          renderEvalCell(item, 'word', 'En inglés...')
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => speakEnglish(item.word, 0.95)}
                              className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500 hover:text-white transition cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-bold text-white">{item.word}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-slate-200">
                        {hideSpanish
                          ? renderEvalCell(item, 'spanish', 'En español...')
                          : item.spanish}
                      </td>

                      <td className="py-2.5 px-3">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${typeStyle}`}>
                          {item.wordType}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-xs text-slate-400 max-w-xs">
                        {item.exampleEn ? (
                          <button
                            onClick={() => speakEnglish(item.exampleEn, 0.95)}
                            className="inline-flex items-center gap-1.5 text-left hover:text-indigo-200 transition cursor-pointer"
                            title="Escuchar ejemplo"
                          >
                            <Volume2 className="w-3 h-3 shrink-0 text-indigo-400" />
                            <span className={hideEnglish ? 'blur-[3px] hover:blur-none transition' : ''}>
                              {item.exampleEn}
                            </span>
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        {hasHidden ? (
                          <button
                            type="button"
                            onClick={() => checkRow(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Comprobar
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 min-w-[155px]">
                            <input
                              type="text"
                              value={answers[quickKey] || ''}
                              onChange={(e) => handleAnswerChange(item.id, 'word', e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  checkRow(item);
                                }
                              }}
                              placeholder="Escribe en inglés..."
                              className={`w-full rounded-lg bg-slate-950 border px-2 py-1 text-xs text-white placeholder-slate-600 focus:outline-none ${
                                checkedCells[quickKey] === 'correct'
                                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-200'
                                  : checkedCells[quickKey] === 'wrong'
                                  ? 'border-rose-500 bg-rose-500/10 text-rose-200'
                                  : 'border-slate-800 focus:border-indigo-400'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => checkRow(item)}
                              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              OK
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() =>
                              handleStatusChange(
                                item,
                                item.status === 'mastered' ? 'learning' : 'mastered'
                              )
                            }
                            title="Dominada (+3 XP)"
                            className={`p-1.5 rounded-lg border transition cursor-pointer ${
                              item.status === 'mastered'
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-emerald-300'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              handleStatusChange(
                                item,
                                item.status === 'review' ? 'learning' : 'review'
                              )
                            }
                            title="Marcar para repasar"
                            className={`p-1.5 rounded-lg border transition cursor-pointer ${
                              item.status === 'review'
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

          {/* Pagination */}
          <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <span>
              Mostrando{' '}
              <strong className="text-white">
                {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, filtered.length)}
              </strong>{' '}
              de <strong className="text-white">{filtered.length}</strong> palabras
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

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveForm}
            className="w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">
                {editingWord ? `Editar "${editingWord.word}"` : 'Añadir palabra al vocabulario'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!editingWord && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Palabra en inglés*</label>
                <input
                  required
                  value={formState.word}
                  onChange={(e) => setFormState((s) => ({ ...s, word: e.target.value }))}
                  placeholder="ej. backpack"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Significado en español*</label>
              <input
                required
                value={formState.spanish}
                onChange={(e) => setFormState((s) => ({ ...s, spanish: e.target.value }))}
                placeholder="ej. mochila"
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Tipo gramatical</label>
                <select
                  value={formState.wordType}
                  onChange={(e) => setFormState((s) => ({ ...s, wordType: e.target.value }))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-2.5 py-2 text-sm text-white"
                >
                  {WORD_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Categoría</label>
                <input
                  value={formState.category}
                  onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Ícono</label>
                <input
                  value={formState.icon}
                  onChange={(e) => setFormState((s) => ({ ...s, icon: e.target.value }))}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Frase de ejemplo en inglés (opcional)</label>
              <input
                value={formState.exampleEn}
                onChange={(e) => setFormState((s) => ({ ...s, exampleEn: e.target.value }))}
                placeholder="ej. My backpack is heavy."
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">URL de imagen visual (opcional)</label>
              <input
                type="url"
                value={formState.imageUrl}
                onChange={(e) => setFormState((s) => ({ ...s, imageUrl: e.target.value }))}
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
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800 cursor-pointer">
                Cancelar
              </button>
              <button type="submit" disabled={formSaving} className="px-5 py-2 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer">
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
              <button onClick={() => setShowPracticeSetup(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Cantidad de palabras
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
                Disponibles con tu filtro actual: {filtered.length} palabras.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Modo de práctica
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'mixed', label: 'Mixto' },
                  { id: 'es_to_en', label: 'ES → EN' },
                  { id: 'en_to_es', label: 'EN → ES' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPracticeMode(m.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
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
                Selección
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
                  Top {practiceCount} más usadas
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
              <button type="button" onClick={() => setShowPracticeSetup(false)} className="px-4 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-slate-800 cursor-pointer">
                Cancelar
              </button>
              <button type="button" onClick={() => startPractice()} className="px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer">
                Empezar ({Math.min(practiceCount, filtered.length || words.length)} palabras)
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
                Práctica de Vocabulario ({quizState.questions.length})
              </span>
              <button onClick={() => setQuizState(null)} className="text-slate-400 hover:text-white cursor-pointer">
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
                  <button onClick={() => startPractice()} className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer">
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
                  <button onClick={() => setQuizState(null)} className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold cursor-pointer">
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
                      <span>Pregunta {quizState.idx + 1} de {quizState.questions.length}</span>
                      <span>Aciertos: {quizState.score}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${pct}%` }} />
                    </div>
                    <h3 className="text-base font-bold text-white">{q.prompt}</h3>
                    <div className="grid grid-cols-1 gap-2.5">
                      {q.options.map((opt) => {
                        let cls = 'bg-slate-950 border-slate-800 hover:border-indigo-400 text-slate-200';
                        if (quizState.picked) {
                          if (opt === q.answer) cls = 'bg-emerald-500/20 border-emerald-500 text-emerald-200';
                          else if (opt === quizState.picked) cls = 'bg-rose-500/20 border-rose-500 text-rose-200';
                        }
                        return (
                          <button
                            key={opt}
                            disabled={Boolean(quizState.picked)}
                            onClick={() =>
                              setQuizState((prev) => ({
                                ...prev,
                                picked: opt,
                                score: opt === q.answer ? prev.score + 1 : prev.score,
                              }))
                            }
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
                          onClick={() =>
                            setQuizState((prev) =>
                              prev.idx + 1 >= prev.questions.length
                                ? { ...prev, done: true }
                                : { ...prev, idx: prev.idx + 1, picked: null }
                            )
                          }
                          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
                        >
                          {quizState.idx + 1 >= quizState.questions.length ? 'Ver resultado' : 'Siguiente →'}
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
