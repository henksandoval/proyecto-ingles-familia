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
  Headphones,
  FileText,
  TrendingUp,
  Users,
  AlertCircle,
  ArrowRight,
  PenLine,
  SearchCheck,
  Repeat,
  Puzzle,
  Keyboard,
  MessageSquare,
  Eye,
} from 'lucide-react';
import { ALL_MODULES } from '../data/curriculum';
import {
  FILL_BLANK_ITEMS,
  READING_PASSAGES,
  LISTENING_PASSAGES,
  FIX_MISTAKE_ITEMS,
  TRANSFORM_ITEMS,
  MATCHING_SETS,
  DICTATION_ITEMS,
  DIALOGUE_ITEMS,
} from '../data/evaluationBank';
import { api } from '../utils/api';
import { speakEnglish } from '../utils/speech';

const EXAM_PRESETS = [
  {
    id: 25,
    title: 'Diagnóstico Rápido',
    subtitle: '25 preg. · Mezcla los 5 pilares + 1 Reading + 1 Listening',
    minutes: '~8 min',
    grammar: 8,
    verbs: 6,
    vocab: 5,
    readings: 1,
    listenings: 1,
  },
  {
    id: 50,
    title: 'Evaluación Completa',
    subtitle: '50 preg. · Las 8 estrategias + 2 Readings + 2 Listenings',
    minutes: '~18 min',
    grammar: 16,
    verbs: 11,
    vocab: 11,
    readings: 2,
    listenings: 2,
  },
  {
    id: 80,
    title: 'Examen Final Familiar',
    subtitle: '80 preg. · Simulacro completo estilo colegio/Cambridge',
    minutes: '~30 min',
    grammar: 26,
    verbs: 18,
    vocab: 15,
    readings: 4,
    listenings: 3,
  },
];

const STRATEGY_CARDS = [
  { id: 'fill_blank', title: 'Completar espacios', desc: 'Oración con hueco + verbo base como pista e instrucción.', icon: PenLine, accent: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30' },
  { id: 'reading', title: 'Comprensión lectora', desc: 'Textos cortos reales con preguntas de lectura y V/F.', icon: FileText, accent: 'text-sky-300 bg-sky-500/15 border-sky-500/30' },
  { id: 'listening_passage', title: 'Comprensión auditiva', desc: 'Audios de 4–6 frases + preguntas + transcripción al final.', icon: Headphones, accent: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30' },
  { id: 'fix_mistake', title: 'Corregir el error', desc: 'Encuentra y corrige trampas típicas de hispanohablantes.', icon: SearchCheck, accent: 'text-rose-300 bg-rose-500/15 border-rose-500/30' },
  { id: 'transform', title: 'Transformar frases', desc: 'Pasa frases a negativo, pregunta, pasado o futuro.', icon: Repeat, accent: 'text-amber-300 bg-amber-500/15 border-amber-500/30' },
  { id: 'matching', title: 'Emparejar bloques', desc: 'Conecta preguntas, pasados, modales y phrasal verbs.', icon: Puzzle, accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' },
  { id: 'dictation', title: 'Dictado guiado', desc: 'Escucha la frase en inglés y escríbela exactamente.', icon: Keyboard, accent: 'text-violet-300 bg-violet-500/15 border-violet-500/30' },
  { id: 'dialogue', title: 'Mini-diálogo', desc: 'Completa conversaciones cotidianas reales tipo chat.', icon: MessageSquare, accent: 'text-pink-300 bg-pink-500/15 border-pink-500/30' },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeSentence(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?¿¡]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesAccepted(userInput, acceptedList) {
  const norm = normalizeSentence(userInput);
  if (!norm) return false;
  return acceptedList.some((acc) => normalizeSentence(acc) === norm);
}

function getGradeInfo(pct) {
  if (pct >= 90) {
    return {
      label: 'Aprobado con Excelencia',
      badge: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
      emoji: '🏆',
      message: '¡Dominio sobresaliente de las 5 áreas de inglés!',
    };
  }
  if (pct >= 80) {
    return {
      label: 'Aprobado Alto (Notable)',
      badge: 'bg-indigo-500/20 border-indigo-400 text-indigo-300',
      emoji: '🥇',
      message: '¡Excelente nivel! Estás a un paso del sobresaliente.',
    };
  }
  if (pct >= 70) {
    return {
      label: 'Aprobado',
      badge: 'bg-sky-500/20 border-sky-400 text-sky-300',
      emoji: '✅',
      message: '¡Aprobaste! Revisa el pilar más bajo abajo para seguir subiendo.',
    };
  }
  return {
    label: 'En Progreso (< 70%)',
    badge: 'bg-amber-500/20 border-amber-400 text-amber-300',
    emoji: '📈',
    message: 'Buen diagnóstico: practica la estrategia con menor puntaje y repite.',
  };
}

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function filterByLevel(items, level) {
  if (level === 'Todos') return items;
  const matched = items.filter((i) => i.level === level);
  return matched.length > 0 ? matched : items;
}

export default function IntegralExam({ profile, onStatsChanged }) {
  const [attempts, setAttempts] = useState([]);
  const [familyBoard, setFamilyBoard] = useState([]);
  const [verbsPool, setVerbsPool] = useState([]);
  const [vocabPool, setVocabPool] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedPreset, setSelectedPreset] = useState(50);
  const [skillLevel, setSkillLevel] = useState('Todos');

  const [exam, setExam] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [builtWords, setBuiltWords] = useState([]);
  const [matchSelectedLeft, setMatchSelectedLeft] = useState(null);
  const [matchedPairs, setMatchedPairs] = useState({});
  const [showTranscript, setShowTranscript] = useState(false);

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

  useEffect(() => {
    if (!exam || exam.finished) return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [exam]);

  const currentQuestion = exam && !exam.finished ? exam.questions[exam.idx] : null;

  const shuffledBuilderWords = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'builder') return [];
    return shuffle(
      currentQuestion.words.map((word, idx) => ({ id: `${exam.idx}-${idx}-${word}`, word }))
    );
  }, [currentQuestion, exam?.idx]);

  const shuffledMatchingRight = useMemo(() => {
    if (!currentQuestion || currentQuestion.type !== 'matching') return [];
    return shuffle(currentQuestion.pairs.map((p) => p.right));
  }, [currentQuestion, exam?.idx]);

  const bestAttempt = useMemo(() => {
    if (!attempts.length) return null;
    return attempts.reduce((best, curr) => (curr.percentage > best.percentage ? curr : best));
  }, [attempts]);

  const latestAttempt = attempts[0] || null;

  function makeFillBlankQuestions(items) {
    return items.map((item) => ({
      type: 'fill_blank',
      pillar: 'grammar',
      pillarLabel: `Completar espacio · ${item.level}`,
      instruction: item.instruction,
      before: item.before,
      hint: item.hint,
      after: item.after,
      accepted: item.accepted,
      answer: item.accepted[0],
      prompt: `${item.instruction}: ${item.before} ___ (${item.hint}) ${item.after}`,
      explanation: item.explanation,
    }));
  }
  function makeFillBlankQuestions(items) {
    return items.map((item) => ({
      type: 'fill_blank',
      pillar: 'grammar',
      pillarLabel: `Completar espacio · ${item.level}`,
      instruction: item.instruction,
      before: item.before,
      hint: item.hint,
      after: item.after,
      accepted: item.accepted,
      answer: item.accepted[0],
      prompt: `${item.instruction}: ${item.before} ___ (${item.hint}) ${item.after}`,
      explanation: item.explanation,
    }));
  }

  function makeReadingQuestions(passages) {
    return passages.flatMap((p) =>
      p.questions.map((q, idx) => ({
        type: 'reading',
        pillar: 'reading',
        pillarLabel: `Reading (${p.level}) · Preg. ${idx + 1}/${p.questions.length}`,
        passageTitle: p.title,
        passageText: p.text,
        prompt: q.prompt,
        options: shuffle(q.options),
        answer: q.answer,
        explanation: q.explanation,
      }))
    );
    const grammarQs = shuffle(allGrammar).slice(0, preset.grammar);
  }
  return passages.flatMap((p) =>
    p.questions.map((q, idx) => ({
      type: 'reading',
      pillar: 'reading',
      pillarLabel: `Reading (${p.level}) · Preg. ${idx + 1}/${p.questions.length}`,
      passageTitle: p.title,
      passageText: p.text,
      prompt: q.prompt,
      options: shuffle(q.options),
      answer: q.answer,
      explanation: q.explanation,
    }))
  );
}

// 2. Verbs questions (Top 300 most frequent verbs for fair & high-value evaluation)
function makeListeningQuestions(passages) {
  return passages.flatMap((p) =>
    p.questions.map((q, idx) => ({
      type: 'listening_passage',
      pillar: 'listening',
      pillarLabel: `Listening (${p.level}) · Preg. ${idx + 1}/${p.questions.length}`,
      passageTitle: p.title,
      audioText: p.audioText,
      prompt: q.prompt,
      options: shuffle(q.options),
      answer: q.answer,
      explanation: q.explanation,
    }))
  );
}
return passages.flatMap((p) =>
  p.questions.map((q, idx) => ({
    type: 'listening_passage',
    pillar: 'listening',
    pillarLabel: `Listening (${p.level}) · Preg. ${idx + 1}/${p.questions.length}`,
    passageTitle: p.title,
    audioText: p.audioText,
    prompt: q.prompt,
    options: shuffle(q.options),
    answer: q.answer,
    explanation: q.explanation,
  }))
);
  }

function makeFixMistakeQuestions(items) {
  return items.map((item) => ({
    type: 'fix_mistake',
    pillar: 'grammar',
    pillarLabel: `Corregir error · ${item.level}`,
    wrongSentence: item.wrong,
    accepted: item.accepted,
    answer: item.accepted[0],
    prompt: `Corrige el error en: "${item.wrong}"`,
    explanation: item.explanation,
  }));
}
return items.map((item) => ({
  type: 'fix_mistake',
  pillar: 'grammar',
  pillarLabel: `Corregir error · ${item.level}`,
  wrongSentence: item.wrong,
  accepted: item.accepted,
  answer: item.accepted[0],
  prompt: `Corrige el error en: "${item.wrong}"`,
  explanation: item.explanation,
}));
  }

function makeTransformQuestions(items) {
  return items.map((item) => ({
    type: 'transform',
    pillar: 'grammar',
    pillarLabel: `Transformación · ${item.level}`,
    original: item.original,
    instruction: item.instruction,
    accepted: item.accepted,
    answer: item.accepted[0],
    prompt: `${item.instruction}: "${item.original}"`,
    explanation: item.explanation,
  }));
}
return items.map((item) => ({
  type: 'transform',
  pillar: 'grammar',
  pillarLabel: `Transformación · ${item.level}`,
  original: item.original,
  instruction: item.instruction,
  accepted: item.accepted,
  answer: item.accepted[0],
  prompt: `${item.instruction}: "${item.original}"`,
  explanation: item.explanation,
}));
  }

function makeMatchingQuestions(sets) {
  return sets.map((s) => ({
    type: 'matching',
    pillar: 'grammar',
    pillarLabel: `Emparejar · ${s.level}`,
    prompt: s.title,
    pairs: s.pairs,
    answer: s.pairs.map((p) => `${p.left} → ${p.right}`).join(' | '),
    explanation: '¡Cada bloque conectado correctamente!',
  }));
}
return sets.map((s) => ({
  type: 'matching',
  pillar: 'grammar',
  pillarLabel: `Emparejar · ${s.level}`,
  prompt: s.title,
  pairs: s.pairs,
  answer: s.pairs.map((p) => `${p.left} → ${p.right}`).join(' | '),
  explanation: '¡Cada bloque conectado correctamente!',
}));
  }

function makeDictationQuestions(items) {
  return items.map((item) => ({
    type: 'dictation',
    pillar: 'listening',
    pillarLabel: `Dictado · ${item.level}`,
    audioText: item.audioText,
    accepted: item.accepted,
    answer: item.audioText,
    prompt: 'Escucha el audio y escribe exactamente la frase en inglés:',
    explanation: `"${item.audioText}" = ${item.es}`,
  }));
}
return items.map((item) => ({
  type: 'dictation',
  pillar: 'listening',
  pillarLabel: `Dictado · ${item.level}`,
  audioText: item.audioText,
  accepted: item.accepted,
  answer: item.audioText,
  prompt: 'Escucha el audio y escribe exactamente la frase en inglés:',
  explanation: `"${item.audioText}" = ${item.es}`,
}));
  }

function makeDialogueQuestions(items) {
  return items.map((item) => ({
    type: 'dialogue',
    pillar: 'grammar',
    pillarLabel: `Diálogo · ${item.scenario}`,
    scenario: item.scenario,
    turns: item.turns,
    prompt: item.prompt,
    options: shuffle(item.options),
    answer: item.answer,
    explanation: item.explanation,
  }));
}
return items.map((item) => ({
  type: 'dialogue',
  pillar: 'grammar',
  pillarLabel: `Diálogo · ${item.scenario}`,
  scenario: item.scenario,
  turns: item.turns,
  prompt: item.prompt,
  options: shuffle(item.options),
  answer: item.answer,
  explanation: item.explanation,
}));
  }

function buildIntegralQuestions(preset) {
  // 1. Grammar mix (Cloze + Fix Mistake + Transform + Dialogue + Matching + Module Exercises)
  const clozeQs = makeFillBlankQuestions(shuffle(FILL_BLANK_ITEMS));
  const fixQs = makeFixMistakeQuestions(shuffle(FIX_MISTAKE_ITEMS));
  const transQs = makeTransformQuestions(shuffle(TRANSFORM_ITEMS));
  const dlgQs = makeDialogueQuestions(shuffle(DIALOGUE_ITEMS));
  const matchQs = makeMatchingQuestions(shuffle(MATCHING_SETS).slice(0, 2));
  const modQs = shuffle(
    ALL_MODULES.flatMap((mod) =>
      mod.exercises.map((ex) => ({
        ...ex,
        pillar: 'grammar',
        pillarLabel: `Temario · Mód. ${mod.id}`,
      }))
    )
  );
  const grammarMix = shuffle([
    ...clozeQs.slice(0, Math.ceil(preset.grammar * 0.35)),
    ...fixQs.slice(0, Math.ceil(preset.grammar * 0.2)),
    ...transQs.slice(0, Math.ceil(preset.grammar * 0.2)),
    ...dlgQs.slice(0, 2),
    ...matchQs.slice(0, 1),
    ...modQs.slice(0, preset.grammar),
  ]).slice(0, preset.grammar);
  const clozeQs = makeFillBlankQuestions(shuffle(FILL_BLANK_ITEMS));
  const fixQs = makeFixMistakeQuestions(shuffle(FIX_MISTAKE_ITEMS));
  const transQs = makeTransformQuestions(shuffle(TRANSFORM_ITEMS));
  const dlgQs = makeDialogueQuestions(shuffle(DIALOGUE_ITEMS));
  const matchQs = makeMatchingQuestions(shuffle(MATCHING_SETS).slice(0, 2));
  const modQs = shuffle(
    ALL_MODULES.flatMap((mod) =>
      mod.exercises.map((ex) => ({
        ...ex,
        pillar: 'grammar',
        pillarLabel: `Temario · Mód. ${mod.id}`,
      }))
    )
  );
  const grammarMix = shuffle([
    ...clozeQs.slice(0, Math.ceil(preset.grammar * 0.35)),
    ...fixQs.slice(0, Math.ceil(preset.grammar * 0.2)),
    ...transQs.slice(0, Math.ceil(preset.grammar * 0.2)),
    ...dlgQs.slice(0, 2),
    ...matchQs.slice(0, 1),
    ...modQs.slice(0, preset.grammar),
  ]).slice(0, preset.grammar);

  // 2. Verbs (Top 350 most frequent)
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
    const verbQs = shuffle(topVerbs)
      .slice(0, preset.verbs)
      .map((verb, i) => {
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
        return {
          type: 'choice',
          pillar: 'verbs',
          pillarLabel: 'Verbos y Conjugaciones',
          prompt:
            mode === 'es_to_en'
              ? `¿Cómo se dice "${verb.spanish}" en inglés (verbo base)?`
              : mode === 'past'
                ? `¿Cuál es el PASADO de "${verb.base}" (${verb.spanish})?`
                : `¿Cuál es el PARTICIPIO de "${verb.base}" (${verb.spanish})?`,
          options: shuffle([answer, ...distractors]),
          answer,
          explanation: `${verb.base} (${verb.spanish}) → Pasado: ${verb.past} · Participio: ${verb.participle}.`,
          audioText: mode === 'es_to_en' ? null : verb.base,
        };
      });
    const topVerbs = [...verbsPool]
      .sort((a, b) => (a.rankOrder || 99999) - (b.rankOrder || 99999))
      .slice(0, Math.min(350, verbsPool.length));
    const verbModes = ['es_to_en', 'past', 'participle'];
    const verbQs = shuffle(topVerbs)
      .slice(0, preset.verbs)
      .map((verb, i) => {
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
        return {
          type: 'choice',
          pillar: 'verbs',
          pillarLabel: 'Verbos y Conjugaciones',
          prompt:
            mode === 'es_to_en'
              ? `¿Cómo se dice "${verb.spanish}" en inglés (verbo base)?`
              : mode === 'past'
                ? `¿Cuál es el PASADO de "${verb.base}" (${verb.spanish})?`
                : `¿Cuál es el PARTICIPIO de "${verb.base}" (${verb.spanish})?`,
          options: shuffle([answer, ...distractors]),
          answer,
          explanation: `${verb.base} (${verb.spanish}) → Pasado: ${verb.past} · Participio: ${verb.participle}.`,
          audioText: mode === 'es_to_en' ? null : verb.base,
        };
      });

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
  // 3. Vocabulary
  const vocabQs = shuffle(vocabPool)
    .slice(0, preset.vocab)
    .map((item, i) => {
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
        explanation: `"${item.word}" = "${item.spanish}" (${item.wordType}).`,
        audioText: esToEn ? null : item.word,
      };
    });
  const vocabQs = shuffle(vocabPool)
    .slice(0, preset.vocab)
    .map((item, i) => {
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
        explanation: `"${item.word}" = "${item.spanish}" (${item.wordType}).`,
        audioText: esToEn ? null : item.word,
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
  // 4. Reading passages (kept grouped per passage so reading flows naturally!)
  const readingQs = makeReadingQuestions(shuffle(READING_PASSAGES).slice(0, preset.readings));
  const readingQs = makeReadingQuestions(shuffle(READING_PASSAGES).slice(0, preset.readings));
  const listeningQs = [
    ...makeListeningQuestions(shuffle(LISTENING_PASSAGES).slice(0, preset.listenings)),
    ...makeDictationQuestions(shuffle(DICTATION_ITEMS).slice(0, preset.id >= 50 ? 2 : 1)),
  ];

  return shuffle([...grammarQs, ...verbQs, ...vocabQs]);
  // 5. Listening passages + 1–2 dictations
  const listeningQs = [
    ...makeListeningQuestions(shuffle(LISTENING_PASSAGES).slice(0, preset.listenings)),
    ...makeDictationQuestions(shuffle(DICTATION_ITEMS).slice(0, preset.id >= 50 ? 2 : 1)),
  ];
  const coreMixed = shuffle([...grammarMix, ...verbQs, ...vocabQs]);
  return [...coreMixed, ...readingQs, ...listeningQs];
}

// Mezclamos preguntas cortas y dejamos los bloques de Reading y Listening agrupados para buena experiencia
const coreMixed = shuffle([...grammarMix, ...verbQs, ...vocabQs]);
return [...coreMixed, ...readingQs, ...listeningQs];
        }
function resetQuestionInputs() {
  setSelectedOption(null);
  setTextAnswer('');
  setBuiltWords([]);
  setMatchSelectedLeft(null);
  setMatchedPairs({});
  setShowTranscript(false);
  setChecked(false);
  setIsCorrect(false);
}

function startExam() {
  const preset = EXAM_PRESETS.find((p) => p.id === selectedPreset) || EXAM_PRESETS[1];
  const questions = buildIntegralQuestions(preset);
  setElapsedSeconds(0);
  function resetQuestionInputs() {
    setSelectedOption(null);
    setTextAnswer('');
    setBuiltWords([]);
    setMatchSelectedLeft(null);
    setMatchedPairs({});
    setShowTranscript(false);
    setChecked(false);
    setIsCorrect(false);
  }
  function startIntegralExam() {
    const preset = EXAM_PRESETS.find((p) => p.id === selectedPreset) || EXAM_PRESETS[1];
    const questions = buildIntegralQuestions(preset);
    setElapsedSeconds(0);
    resetQuestionInputs();
    setLastSavedAttempt(null);
    setShowWrongReview(false);
    setExam({
      examType: 'integral',
      title: `${preset.title} (${questions.length} preg.)`,
      examSize: questions.length,
      questions,
      idx: 0,
      results: [],
      finished: false,
    });
  }

  function startIntegralExam() {
    const preset = EXAM_PRESETS.find((p) => p.id === selectedPreset) || EXAM_PRESETS[1];
    const questions = buildIntegralQuestions(preset);
    setElapsedSeconds(0);
    resetQuestionInputs();
    setLastSavedAttempt(null);
    setShowWrongReview(false);
    setExam({
      preset,
      examType: 'integral',
      title: `${preset.title} (${questions.length} preg.)`,
      examSize: questions.length,
      questions,
      idx: 0,
      results: [], // { question, userAnswer, ok }
      results: [],
      finished: false,
    });
  }
  function startStrategyPractice(strategyId) {
    let questions = [];
    const card = STRATEGY_CARDS.find((c) => c.id === strategyId);
    if (strategyId === 'fill_blank') {
      questions = makeFillBlankQuestions(shuffle(filterByLevel(FILL_BLANK_ITEMS, skillLevel)).slice(0, 10));
    } else if (strategyId === 'reading') {
      questions = makeReadingQuestions(shuffle(filterByLevel(READING_PASSAGES, skillLevel)).slice(0, 2));
    } else if (strategyId === 'listening_passage') {
      questions = makeListeningQuestions(shuffle(filterByLevel(LISTENING_PASSAGES, skillLevel)).slice(0, 2));
    } else if (strategyId === 'fix_mistake') {
      questions = makeFixMistakeQuestions(shuffle(filterByLevel(FIX_MISTAKE_ITEMS, skillLevel)).slice(0, 8));
    } else if (strategyId === 'transform') {
      questions = makeTransformQuestions(shuffle(filterByLevel(TRANSFORM_ITEMS, skillLevel)));
    } else if (strategyId === 'matching') {
      questions = makeMatchingQuestions(shuffle(filterByLevel(MATCHING_SETS, skillLevel)));
    } else if (strategyId === 'dictation') {
      questions = makeDictationQuestions(shuffle(filterByLevel(DICTATION_ITEMS, skillLevel)));
    } else if (strategyId === 'dialogue') {
      questions = makeDialogueQuestions(shuffle(filterByLevel(DIALOGUE_ITEMS, skillLevel)));
    }

    function startStrategyPractice(strategyId) {
      let questions = [];
      const card = STRATEGY_CARDS.find((c) => c.id === strategyId);
      if (strategyId === 'fill_blank') {
        questions = makeFillBlankQuestions(shuffle(filterByLevel(FILL_BLANK_ITEMS, skillLevel)).slice(0, 10));
      } else if (strategyId === 'reading') {
        questions = makeReadingQuestions(shuffle(filterByLevel(READING_PASSAGES, skillLevel)).slice(0, 2));
      } else if (strategyId === 'listening_passage') {
        questions = makeListeningQuestions(shuffle(filterByLevel(LISTENING_PASSAGES, skillLevel)).slice(0, 2));
      } else if (strategyId === 'fix_mistake') {
        questions = makeFixMistakeQuestions(shuffle(filterByLevel(FIX_MISTAKE_ITEMS, skillLevel)).slice(0, 8));
      } else if (strategyId === 'transform') {
        questions = makeTransformQuestions(shuffle(filterByLevel(TRANSFORM_ITEMS, skillLevel)));
      } else if (strategyId === 'matching') {
        questions = makeMatchingQuestions(shuffle(filterByLevel(MATCHING_SETS, skillLevel)));
      } else if (strategyId === 'dictation') {
        questions = makeDictationQuestions(shuffle(filterByLevel(DICTATION_ITEMS, skillLevel)));
      } else if (strategyId === 'dialogue') {
        questions = makeDialogueQuestions(shuffle(filterByLevel(DIALOGUE_ITEMS, skillLevel)));
      }
      if (!questions.length) return;
      setElapsedSeconds(0);
      resetQuestionInputs();
      setLastSavedAttempt(null);
      setShowWrongReview(false);
      setExam({
        examType: strategyId,
        title: `Práctica: ${card?.title || strategyId} (${skillLevel})`,
        examSize: questions.length,
        questions,
        idx: 0,
        results: [],
        finished: false,
      });
    }

    if (!questions.length) return;
    setElapsedSeconds(0);
    resetQuestionInputs();
    setLastSavedAttempt(null);
    setShowWrongReview(false);
    setExam({
      examType: strategyId,
      title: `Práctica: ${card?.title || strategyId} (${skillLevel})`,
      examSize: questions.length,
      questions,
      idx: 0,
      results: [],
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

  function toggleBuilderWord(item) {
    if (checked) return;
    setBuiltWords((prev) =>
      prev.some((w) => w.id === item.id)
        ? prev.filter((w) => w.id !== item.id)
        : [...prev, item]
    );
  }
  function handleMatchRightClick(rightText) {
    if (checked || !matchSelectedLeft) return;
    setMatchedPairs((prev) => {
      const next = { ...prev };
      for (const [k, v] of Object.entries(next)) {
        if (v === rightText) delete next[k];
      }
      next[matchSelectedLeft] = rightText;
      return next;
    });
    setMatchSelectedLeft(null);
  }

  function handleMatchRightClick(rightText) {
    if (checked || !matchSelectedLeft) return;
    setMatchedPairs((prev) => {
      const next = { ...prev };
      // Liberar si ese rightText estaba asignado a otro left
      for (const [k, v] of Object.entries(next)) {
        if (v === rightText) delete next[k];
      }
      next[matchSelectedLeft] = rightText;
      return next;
    });
    setMatchSelectedLeft(null);
  }
  function handleCheckAnswer() {
    if (!currentQuestion || checked) return;

    function handleCheckAnswer() {
      if (!currentQuestion || checked) return;
      const userAnswer =
        currentQuestion.type === 'builder'
          ? builtWords.map((w) => w.word).join(' ').trim()
          : selectedOption || '';
      const ok =
        userAnswer.toLowerCase().trim() ===
        currentQuestion.answer.toLowerCase().trim();
      let ok = false;
      let userAnswer = '';

      let ok = false;
      let userAnswer = '';
      if (
        currentQuestion.type === 'fill_blank' ||
        currentQuestion.type === 'fix_mistake' ||
        currentQuestion.type === 'transform' ||
        currentQuestion.type === 'dictation'
      ) {
        userAnswer = textAnswer.trim();
        ok = matchesAccepted(userAnswer, currentQuestion.accepted);
      } else if (currentQuestion.type === 'builder') {
        userAnswer = builtWords.map((w) => w.word).join(' ').trim();
        ok = normalizeSentence(userAnswer) === normalizeSentence(currentQuestion.answer);
      } else if (currentQuestion.type === 'matching') {
        const allRight = currentQuestion.pairs.every((p) => matchedPairs[p.left] === p.right);
        const rightCount = currentQuestion.pairs.filter((p) => matchedPairs[p.left] === p.right).length;
        ok = allRight;
        userAnswer = `${rightCount}/${currentQuestion.pairs.length} parejas correctas`;
      } else {
        userAnswer = selectedOption || '';
        ok = normalizeSentence(userAnswer) === normalizeSentence(currentQuestion.answer);
      }

      if (
        currentQuestion.type === 'fill_blank' ||
        currentQuestion.type === 'fix_mistake' ||
        currentQuestion.type === 'transform' ||
        currentQuestion.type === 'dictation'
      ) {
        userAnswer = textAnswer.trim();
        ok = matchesAccepted(userAnswer, currentQuestion.accepted);
      } else if (currentQuestion.type === 'builder') {
        userAnswer = builtWords.map((w) => w.word).join(' ').trim();
        ok = normalizeSentence(userAnswer) === normalizeSentence(currentQuestion.answer);
      } else if (currentQuestion.type === 'matching') {
        const allRight = currentQuestion.pairs.every((p) => matchedPairs[p.left] === p.right);
        const rightCount = currentQuestion.pairs.filter((p) => matchedPairs[p.left] === p.right).length;
        ok = allRight;
        userAnswer = `${rightCount}/${currentQuestion.pairs.length} parejas correctas`;
      } else {
        userAnswer = selectedOption || '';
        ok = normalizeSentence(userAnswer) === normalizeSentence(currentQuestion.answer);
      }
      setIsCorrect(ok);
      setChecked(true);
      setExam((prev) => ({
        ...prev,
        results: [...prev.results, { question: currentQuestion, userAnswer, ok }],
      }));
    }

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
      readingScore: 0,
      readingTotal: 0,
      listeningScore: 0,
      listeningTotal: 0,
    };

    async function finishAndSave(finalResults) {
      const counts = {
        grammarScore: 0,
        grammarTotal: 0,
        verbsScore: 0,
        verbsTotal: 0,
        vocabScore: 0,
        vocabTotal: 0,
        readingScore: 0,
        readingTotal: 0,
        listeningScore: 0,
        listeningTotal: 0,
      };
      for (const r of finalResults) {
        const p = r.question.pillar;
        if (p === 'grammar') {
          counts.grammarTotal += 1;
          if (r.ok) counts.grammarScore += 1;
        } else if (p === 'verbs') {
          counts.verbsTotal += 1;
          if (r.ok) counts.verbsScore += 1;
        } else if (p === 'vocab') {
          counts.vocabTotal += 1;
          if (r.ok) counts.vocabScore += 1;
        } else if (p === 'reading') {
          counts.readingTotal += 1;
          if (r.ok) counts.readingScore += 1;
        } else if (p === 'listening') {
          counts.listeningTotal += 1;
          if (r.ok) counts.listeningScore += 1;
        }
      }

      for (const r of finalResults) {
        if (r.question.pillar === 'grammar') {
          const p = r.question.pillar;
          if (p === 'grammar') {
            counts.grammarTotal += 1;
            if (r.ok) counts.grammarScore += 1;
          } else if (r.question.pillar === 'verbs') {
          } else if (p === 'verbs') {
            counts.verbsTotal += 1;
            if (r.ok) counts.verbsScore += 1;
          } else {
          } else if (p === 'vocab') {
            counts.vocabTotal += 1;
            if (r.ok) counts.vocabScore += 1;
          } else if (p === 'reading') {
            counts.readingTotal += 1;
            if (r.ok) counts.readingScore += 1;
          } else if (p === 'listening') {
            counts.listeningTotal += 1;
            if (r.ok) counts.listeningScore += 1;
          }
        }
        const totalScore =
          counts.grammarScore +
          counts.verbsScore +
          counts.vocabScore +
          counts.readingScore +
          counts.listeningScore;
        const totalQuestions = Math.max(1, finalResults.length);

        const totalScore = counts.grammarScore + counts.verbsScore + counts.vocabScore;
        const totalScore =
          counts.grammarScore +
          counts.verbsScore +
          counts.vocabScore +
          counts.readingScore +
          counts.listeningScore;
        const totalQuestions = Math.max(1, finalResults.length);
        setExam((prev) => ({ ...prev, finished: true }));
        setSaving(true);
        try {
          const res = await api.saveExam(profile.id, {
            examSize: exam.examSize,
            examType: exam.examType,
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

      setExam((prev) => ({ ...prev, finished: true }));
      setSaving(true);
      try {
        const res = await api.saveExam(profile.id, {
          examSize: exam.preset.id,
          examSize: exam.examSize,
          examType: exam.examType,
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
        resetQuestionInputs();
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
        resetQuestionInputs();
      }
    }
    // ==================== ACTIVE EXAM VIEW ====================
    if (exam && !exam.finished && currentQuestion) {
      const pct = Math.round(((exam.idx + (checked ? 1 : 0)) / exam.questions.length) * 100);

      // ==================== ACTIVE EXAM VIEW ====================
      if (exam && !exam.finished && currentQuestion) {
        const pct = Math.round(((exam.idx + (checked ? 1 : 0)) / exam.questions.length) * 100);
        const canCheck =
          currentQuestion.type === 'builder'
            ? builtWords.length > 0
            : Boolean(selectedOption);
        let canCheck = false;
        if (
          currentQuestion.type === 'fill_blank' ||
          currentQuestion.type === 'fix_mistake' ||
          currentQuestion.type === 'transform' ||
          currentQuestion.type === 'dictation'
        ) {
          canCheck = textAnswer.trim().length > 0;
        } else if (currentQuestion.type === 'builder') {
          canCheck = builtWords.length > 0;
        } else if (currentQuestion.type === 'matching') {
          canCheck = Object.keys(matchedPairs).length === currentQuestion.pairs.length;
        } else {
          canCheck = Boolean(selectedOption);
        }

        let canCheck = false;
        if (
          currentQuestion.type === 'fill_blank' ||
          currentQuestion.type === 'fix_mistake' ||
          currentQuestion.type === 'transform' ||
          currentQuestion.type === 'dictation'
        ) {
          canCheck = textAnswer.trim().length > 0;
        } else if (currentQuestion.type === 'builder') {
          canCheck = builtWords.length > 0;
        } else if (currentQuestion.type === 'matching') {
          canCheck = Object.keys(matchedPairs).length === currentQuestion.pairs.length;
        } else {
          canCheck = Boolean(selectedOption);
        }

        const pillarColor =
          currentQuestion.pillar === 'grammar'
            ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
    const pillarColor =
          currentQuestion.pillar === 'reading'
            ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
            : currentQuestion.pillar === 'listening'
              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
              : currentQuestion.pillar === 'verbs'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : 'bg-violet-500/20 text-violet-300 border-violet-500/30';
        ?'bg-sky-500/20 text-sky-300 border-sky-500/30'
        : currentQuestion.pillar === 'listening'
          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
          : currentQuestion.pillar === 'verbs'
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
            : currentQuestion.pillar === 'vocab'
              ? 'bg-violet-500/20 text-violet-300 border-violet-500/30'
              : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
        ?'bg-violet-500/20 text-violet-300 border-violet-500/30'
        : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';

        return (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="max-w-3xl mx-auto space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={`text-xs font-bold px-3 py-1 rounded-full border ${pillarColor}`}>
                  {currentQuestion.pillarLabel}
                  <div className="max-w-3xl mx-auto space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className={`text-xs font-bold px-3 py-1 rounded-full border ${pillarColor}`}>
                        {currentQuestion.pillarLabel}
                      </span>
                      <div className="flex items-center gap-4 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDuration(elapsedSeconds)}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold px-3 py-1 rounded-full border ${pillarColor}`}>
                            {currentQuestion.pillarLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Clock className="w-3.5 h-3.5" />
                            {formatDuration(elapsedSeconds)}
                          </span>
                          <span className="font-bold text-white">
                            {exam.idx + 1} / {exam.questions.length}
                          </span>
                        </div>
                        <span className="font-bold text-white">
                          {exam.idx + 1} / {exam.questions.length}
                        </span>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-300"
                        className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                        {currentQuestion.prompt}
                      </h2>
                      {/* 1. READING PASSAGE CARD */}
                      {currentQuestion.type === 'reading' && (
                        <div className="rounded-2xl bg-slate-950 border border-sky-500/30 p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-400">
                              📖 Lectura: {currentQuestion.passageTitle}
                            </span>
                            <button
                              onClick={() => speakEnglish(currentQuestion.passageText, 0.92)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-sky-300 hover:text-white cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" /> Escuchar texto
                            </button>
                          </div>
                          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                            {currentQuestion.passageText}
                          </p>
                          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6">
                            {currentQuestion.type === 'reading' && (
                              <div className="rounded-2xl bg-slate-950 border border-sky-500/30 p-5 space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-extrabold uppercase tracking-wider text-sky-400">
                                    📖 Lectura: {currentQuestion.passageTitle}
                                  </span>
                                  <button
                                    onClick={() => speakEnglish(currentQuestion.passageText, 0.95)}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-sky-300 hover:text-white cursor-pointer"
                                  >
                                    <Volume2 className="w-3.5 h-3.5" /> Escuchar texto
                                  </button>
                                </div>
            )}
                                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                                  {currentQuestion.passageText}
                                </p>
                              </div>
                            )}

                            {(currentQuestion.type === 'listen' || currentQuestion.audioText) && (
                              {/* 2. LISTENING PASSAGE AUDIO PLAYER */ }
          {currentQuestion.type === 'listening_passage' && (
                              <div className="rounded-2xl bg-slate-950 border border-cyan-500/30 p-5 space-y-3">
                                <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-400 block">
                                  🎧 Audio: {currentQuestion.passageTitle}
                                </span>
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <div className="rounded-2xl bg-slate-950 border border-cyan-500/30 p-5 space-y-3">
                                    <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-400 block">
                                      🎧 Audio: {currentQuestion.passageTitle}
                                    </span>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                      <button
                                        onClick={() => speakEnglish(currentQuestion.audioText, 1.0)}
                                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-bold cursor-pointer"
                                      >
                                        <Volume2 className="w-4 h-4" /> Reproducir audio (1.0x)
                                      </button>
                                      <button
                                        onClick={() => speakEnglish(currentQuestion.audioText, 0.55)}
                                        className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                                      >
                                        <Turtle className="w-4 h-4" /> Más lento (0.55x)
                                      </button>
                                      {checked && (
                  <button
                    onClick={() => speakEnglish(currentQuestion.audioText, 0.95)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-bold cursor-pointer"
                    onClick={() => setShowTranscript((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-cyan-300 text-xs font-bold cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" /> Reproducir audio (1.0x)
                    <Eye className="w-3.5 h-3.5" />
                    {showTranscript ? 'Ocultar transcripción' : 'Ver transcripción'}
                  </button>
                  <button
                    onClick={() => speakEnglish(currentQuestion.audioText, 0.72)}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <Turtle className="w-4 h-4" /> Más lento (0.72x)
                  </button>
                  {checked && (
                                        <button
                                          onClick={() => setShowTranscript((p) => !p)}
                                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-cyan-300 text-xs font-bold cursor-pointer"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                          {showTranscript ? 'Ocultar transcripción' : 'Ver transcripción'}
                                        </button>
                                      )}
                                    </div>
                                    {checked && showTranscript && (
                                      <p className="text-xs sm:text-sm text-slate-300 bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 leading-relaxed">
                                        {currentQuestion.audioText}
                                      </p>
                                    )}
                                  </div>
            )}

                                  {/* 3. FILL-IN-THE-BLANK WITH HINT */}
                                  {currentQuestion.type === 'fill_blank' && (
                                    <div className="space-y-4">
                                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                                        ✏️ {currentQuestion.instruction}
                                        {checked && showTranscript && (
                <p className="text-xs sm:text-sm text-slate-300 bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 leading-relaxed">
                  {currentQuestion.audioText}
                </p>
                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-5 text-lg sm:text-xl font-bold text-white leading-relaxed flex flex-wrap items-center gap-2">
                  {currentQuestion.before && <span>{currentQuestion.before}</span>}
                  <input
                    type="text"
                    disabled={checked}
                    autoFocus
                    value={textAnswer}
                    onChange={(e) => setTextAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && canCheck && !checked) {
                        e.preventDefault();
                        handleCheckAnswer();
                      }
                    }}
                    placeholder={`(${currentQuestion.hint})`}
                    className="min-w-[160px] max-w-[230px] rounded-xl bg-slate-900 border-2 border-indigo-500/60 focus:border-indigo-400 px-3 py-1.5 text-base font-bold text-amber-200 placeholder-slate-500 focus:outline-none"
                  />
                  <span className="text-xs font-semibold text-indigo-300 bg-indigo-500/15 px-2.5 py-1 rounded-lg">
                    Pista: {currentQuestion.hint}
                  </span>
                  {currentQuestion.after && <span>{currentQuestion.after}</span>}
                </div>
              </div>
                                  )}
              )}
                                </div>
          )}

                                {/* 4. FIX MISTAKE */}
                                {currentQuestion.type === 'fix_mistake' && (
                                  <div className="space-y-4">
                                    <p className="text-xs font-bold uppercase tracking-wider text-rose-300">
                                      🔍 Encuentra el error y escribe la frase corregida:
                                    </p>
                                    <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 text-lg font-bold text-rose-200">
                                      ❌ {currentQuestion.wrongSentence}
                                    </div>
                                    {currentQuestion.type === 'fill_blank' && (
                                      <div className="space-y-4">
                                        <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                                          ✏️ {currentQuestion.instruction}
                                        </p>
                                        <div className="rounded-2xl bg-slate-950 border border-slate-800 p-5 text-lg sm:text-xl font-bold text-white leading-relaxed flex flex-wrap items-center gap-2">
                                          {currentQuestion.before && <span>{currentQuestion.before}</span>}
                                          <input
                                            type="text"
                                            disabled={checked}
                                            autoFocus
                                            value={textAnswer}
                                            onChange={(e) => setTextAnswer(e.target.value)}
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter' && canCheck && !checked) {
                                                e.preventDefault();
                                                handleCheckAnswer();
                                              }
                                            }}
                                            placeholder="Escribe aquí la frase correcta en inglés..."
                                            className="w-full rounded-2xl bg-slate-950 border border-slate-700 focus:border-indigo-400 px-4 py-3.5 text-base text-white placeholder-slate-500 focus:outline-none"
                                            placeholder={`(${currentQuestion.hint})`}
                                            className="min-w-[160px] max-w-[230px] rounded-xl bg-slate-900 border-2 border-indigo-500/60 focus:border-indigo-400 px-3 py-1.5 text-base font-bold text-amber-200 placeholder-slate-500 focus:outline-none"
                                          />
                                          <span className="text-xs font-semibold text-indigo-300 bg-indigo-500/15 px-2.5 py-1 rounded-lg">
                                            Pista: {currentQuestion.hint}
                                          </span>
                                          {currentQuestion.after && <span>{currentQuestion.after}</span>}
                                        </div>
            )}
                                      </div>
                                    )}

                                    {/* 5. TRANSFORM SENTENCE */}
                                    {currentQuestion.type === 'transform' && (
                                      <div className="space-y-4">
                                        <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                                          🔄 {currentQuestion.instruction}
                                        </p>
                                        <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 text-lg font-bold text-white">
                                          {currentQuestion.original}
                                        </div>
                                        <input
                                          type="text"
                                          disabled={checked}
                                          autoFocus
                                          value={textAnswer}
                                          onChange={(e) => setTextAnswer(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Enter' && canCheck && !checked) {
                                              e.preventDefault();
                                              handleCheckAnswer();
                                            }
                                          }}
                                          placeholder="Escribe la frase transformada..."
                                          className="w-full rounded-2xl bg-slate-950 border border-slate-700 focus:border-indigo-400 px-4 py-3.5 text-base text-white placeholder-slate-500 focus:outline-none"
                                        />
                                        {currentQuestion.type === 'fix_mistake' && (
                                          <div className="space-y-4">
                                            <p className="text-xs font-bold uppercase tracking-wider text-rose-300">
                                              🔍 Encuentra el error y escribe la frase corregida:
                                            </p>
                                            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 text-lg font-bold text-rose-200">
                                              ❌ {currentQuestion.wrongSentence}
                                            </div>
            )}
                                            <input
                                              type="text"
                                              disabled={checked}
                                              autoFocus
                                              value={textAnswer}
                                              onChange={(e) => setTextAnswer(e.target.value)}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter' && canCheck && !checked) {
                                                  e.preventDefault();
                                                  handleCheckAnswer();
                                                }
                                              }}
                                              placeholder="Escribe aquí la frase correcta en inglés..."
                                              className="w-full rounded-2xl bg-slate-950 border border-slate-700 focus:border-indigo-400 px-4 py-3.5 text-base text-white placeholder-slate-500 focus:outline-none"
                                            />
                                          </div>
                                        )}

                                        {/* 6. DICTATION */}
                                        {currentQuestion.type === 'dictation' && (
                                          <div className="space-y-4">
                                            <h2 className="text-lg sm:text-xl font-extrabold text-white">
                                              ⌨️ {currentQuestion.prompt}
                                            </h2>
                                            <div className="flex items-center gap-2.5">
                                              <button
                                                onClick={() => speakEnglish(currentQuestion.audioText, 0.95)}
                                                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold cursor-pointer"
                                              >
                                                <Volume2 className="w-4 h-4" /> Escuchar frase (1.0x)
                                              </button>
                                              <button
                                                onClick={() => speakEnglish(currentQuestion.audioText, 0.7)}
                                                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                                              >
                                                <Turtle className="w-4 h-4" /> Lento (0.7x)
                                              </button>
                                            </div>
                                            <input
                                              type="text"
                                              disabled={checked}
                                              autoFocus
                                              value={textAnswer}
                                              onChange={(e) => setTextAnswer(e.target.value)}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter' && canCheck && !checked) {
                                                  e.preventDefault();
                                                  handleCheckAnswer();
                                                }
                                              }}
                                              placeholder="Escribe lo que escuchaste..."
                                              className="w-full rounded-2xl bg-slate-950 border border-slate-700 focus:border-violet-400 px-4 py-3.5 text-base text-white placeholder-slate-500 focus:outline-none"
                                            />
                                            {currentQuestion.type === 'transform' && (
                                              <div className="space-y-4">
                                                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                                                  🔄 {currentQuestion.instruction}
                                                </p>
                                                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 text-lg font-bold text-white">
                                                  {currentQuestion.original}
                                                </div>
            )}
                                                <input
                                                  type="text"
                                                  disabled={checked}
                                                  autoFocus
                                                  value={textAnswer}
                                                  onChange={(e) => setTextAnswer(e.target.value)}
                                                  onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && canCheck && !checked) {
                                                      e.preventDefault();
                                                      handleCheckAnswer();
                                                    }
                                                  }}
                                                  placeholder="Escribe la frase transformada..."
                                                  className="w-full rounded-2xl bg-slate-950 border border-slate-700 focus:border-indigo-400 px-4 py-3.5 text-base text-white placeholder-slate-500 focus:outline-none"
                                                />
                                              </div>
                                            )}

                                            {/* 7. DIALOGUE CHAT */}
                                            {currentQuestion.type === 'dialogue' && (
                                              <div className="space-y-4">
                                                <span className="text-xs font-extrabold uppercase tracking-wider text-pink-300">
                                                  💬 Escenario: {currentQuestion.scenario}
                                                </span>
                                                <div className="space-y-2.5 rounded-2xl bg-slate-950 border border-slate-800 p-4">
                                                  {currentQuestion.turns.map((turn, idx) => (
                                                    {
                                                      currentQuestion.type === 'dictation' && (
                                                        <div className="space-y-4">
                                                          <h2 className="text-lg sm:text-xl font-extrabold text-white">
                                                            ⌨️ {currentQuestion.prompt}
                                                          </h2>
                                                          <div className="flex items-center gap-2.5">
                                                            <button
                                                              onClick={() => speakEnglish(currentQuestion.audioText, 1.0)}
                                                              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold cursor-pointer"
                                                            >
                                                              <Volume2 className="w-4 h-4" /> Escuchar frase (1.0x)
                                                            </button>
                                                            <button
                                                              onClick={() => speakEnglish(currentQuestion.audioText, 0.55)}
                                                              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                                                            >
                                                              <Turtle className="w-4 h-4" /> Lento (0.55x)
                                                            </button>
                                                          </div>
                                                          <input
                                                            type="text"
                                                            disabled={checked}
                                                            autoFocus
                                                            value={textAnswer}
                                                            onChange={(e) => setTextAnswer(e.target.value)}
                                                            onKeyDown={(e) => {
                                                              if (e.key === 'Enter' && canCheck && !checked) {
                                                                e.preventDefault();
                                                                handleCheckAnswer();
                                                              }
                                                            }}
                                                            placeholder="Escribe lo que escuchaste..."
                                                            className="w-full rounded-2xl bg-slate-950 border border-slate-700 focus:border-violet-400 px-4 py-3.5 text-base text-white placeholder-slate-500 focus:outline-none"
                                                          />
                                                        </div>
                                                      )
                                                    }

          {
                                                      currentQuestion.type === 'dialogue' && (
                                                        <div className="space-y-4">
                                                          <span className="text-xs font-extrabold uppercase tracking-wider text-pink-300">
                                                            💬 Escenario: {currentQuestion.scenario}
                                                          </span>
                                                          <div className="space-y-2.5 rounded-2xl bg-slate-950 border border-slate-800 p-4">
                                                            {currentQuestion.turns.map((turn, idx) => (
                                                              <div
                                                                key={idx}
                                                                className={`flex flex-col ${turn.speaker === 'Tú' ? 'items-end' : 'items-start'}`}
                                                              >
                                                                <span className="text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                                                                  {turn.speaker}
                                                                </span>
                                                                <div
                                                                  key={idx}
                                                                  className={`flex flex-col ${turn.speaker === 'Tú' ? 'items-end' : 'items-start'}`}
                                                                  className={`px-3.5 py-2 rounded-2xl text-sm font-semibold max-w-[85%] ${turn.speaker === 'Tú'
                                                                      ? 'bg-indigo-600/25 border border-indigo-500/40 text-indigo-100'
                                                                      : 'bg-slate-800 text-slate-100'
                                                                    }`}
                                                                >
                                                                  <span className="text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                                                                    {turn.speaker}
                                                                  </span>
                                                                  <div
                                                                    className={`px-3.5 py-2 rounded-2xl text-sm font-semibold max-w-[85%] ${turn.speaker === 'Tú'
                                                                      ? 'bg-indigo-600/25 border border-indigo-500/40 text-indigo-100'
                                                                      : 'bg-slate-800 text-slate-100'
                                                                      }`}
                                                                  >
                                                                    {turn.text === '___' ? '✏️ (Elige tu respuesta abajo)' : turn.text}
                                                                  </div>
                                                                  {turn.text === '___' ? '✏️ (Elige tu respuesta abajo)' : turn.text}
                                                                </div>
                  ))}
                                                              </div>
              </div>
            )}

                                                          {/* 8. MATCHING PAIRS */}
                                                          {currentQuestion.type === 'matching' && (
                                                            <div className="space-y-4">
                                                              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                                                                🧩 {currentQuestion.prompt}
                                                              </h2>
                                                              <p className="text-xs text-slate-400">
                                                                Toca un bloque de la izquierda y luego su pareja correspondiente de la derecha.
                                                              </p>
                                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                                <div className="space-y-2">
                                                                  {currentQuestion.pairs.map((p) => {
                                                                    const isSelected = matchSelectedLeft === p.left;
                                                                    const assigned = matchedPairs[p.left];
                                                                    const isPairOk = checked && assigned === p.right;
                                                                    const isPairBad = checked && assigned !== p.right;
                                                                    return (
                                                                      <button
                                                                        key={p.left}
                                                                        disabled={checked}
                                                                        onClick={() => setMatchSelectedLeft(p.left)}
                                                                        className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${isPairOk
                                                                          ? 'bg-emerald-500/15 border-emerald-500 text-emerald-200'
                                                                          : isPairBad
                                                                            ? 'bg-rose-500/15 border-rose-500 text-rose-200'
                                                                            : isSelected
                                                                              ? 'bg-indigo-600/25 border-indigo-400 text-white'
                                                                              : assigned
                                                                                ? 'bg-slate-800 border-indigo-500/40 text-indigo-200'
                                                                                : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600'
                                                                          }`}
                                                                      >
                                                                        <div>{p.left}</div>
                                                                        {assigned && (
                                                                          <div className="text-[11px] font-normal text-indigo-300 mt-1">
                                                                            → {assigned}
                                                                          </div>
                                                                        )}
                                                                      </button>
                                                                    );
                                                                  })}
                                                                </div>
                                                                <div className="space-y-2">
                                                                  {shuffledMatchingRight.map((rightText) => {
                                                                    const alreadyUsed = Object.values(matchedPairs).includes(rightText);
                                                                    return (
                                                                      <button
                                                                        key={rightText}
                                                                        disabled={checked || !matchSelectedLeft}
                                                                        onClick={() => handleMatchRightClick(rightText)}
                                                                        className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${alreadyUsed
                                                                          ? 'bg-slate-900 border-indigo-500/30 text-slate-400'
                                                                          : matchSelectedLeft
                                                                            ? 'bg-slate-950 border-amber-400/50 text-white hover:bg-indigo-600/20'
                                                                            : 'bg-slate-950 border-slate-800 text-slate-300 opacity-75'
                                                                          }`}
                                                                      >
                                                                        {rightText}
                                                                      </button>
                                                                    );
                                                                  })}
                                                                </div>
                                                              </div>
                ))}
                                                            </div>
                                                          )}
                                                        </div>
                                                      )
                                                    }

            {/* STANDARD PROMPT FOR CHOICE / LISTEN / READING / LISTENING_PASSAGE / DIALOGUE / BUILDER */ }
            {(currentQuestion.type === 'choice' ||
                                                      currentQuestion.type === 'listen' ||
                                                      currentQuestion.type === 'reading' ||
                                                      currentQuestion.type === 'listening_passage' ||
                                                      currentQuestion.type === 'dialogue' ||
                                                      currentQuestion.type === 'builder') && (
                                                      <h2 className="text-lg sm:text-xl font-extrabold text-white">
                                                        {currentQuestion.prompt}
                                                      </h2>
                                                    )}

                                                  {/* Audio helper for choice / listen */}
                                                  {(currentQuestion.type === 'listen' ||
                                                    (currentQuestion.type === 'choice' && currentQuestion.audioText)) && (
                                                      <div className="flex items-center gap-2.5">
                                                        <button
                                                          onClick={() => speakEnglish(currentQuestion.audioText, 0.95)}
                                                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
                                                        >
                                                          <Volume2 className="w-4 h-4" />
                                                          Escuchar audio
                                                          <Volume2 className="w-4 h-4" /> Escuchar audio
                                                        </button>
                                                        <button
                                                          onClick={() => speakEnglish(currentQuestion.audioText, 0.72)}
                                                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                                                        >
                                                          <Turtle className="w-4 h-4" />
                                                          Lento
                                                          <Turtle className="w-4 h-4" /> Lento
                                                        </button>
                                                      </div>
                                                    )}

                                                  {(currentQuestion.type === 'choice' || currentQuestion.type === 'listen') && (
                                                    {/* Options list */ }
          {(currentQuestion.type === 'choice' ||
                                                    currentQuestion.type === 'listen' ||
                                                    currentQuestion.type === 'reading' ||
                                                    currentQuestion.type === 'listening_passage' ||
                                                    currentQuestion.type === 'dialogue') && (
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
                                                          {
                                                            currentQuestion.type === 'matching' && (
                                                              <div className="space-y-4">
                                                                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                                                                  🧩 {currentQuestion.prompt}
                                                                </h2>
                                                                <p className="text-xs text-slate-400">
                                                                  Toca un bloque de la izquierda y luego su pareja correspondiente de la derecha.
                                                                </p>
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                                  <div className="space-y-2">
                                                                    {currentQuestion.pairs.map((p) => {
                                                                      const isSelected = matchSelectedLeft === p.left;
                                                                      const assigned = matchedPairs[p.left];
                                                                      const isPairOk = checked && assigned === p.right;
                                                                      const isPairBad = checked && assigned !== p.right;
                                                                      return (
                                                                        <button
                                                                          key={opt}
                                                                          key={p.left}
                                                                          disabled={checked}
                                                                          onClick={() => setSelectedOption(opt)}
                                                                          className={`w-full text-left px-4 py-3.5 rounded-2xl border font-semibold transition cursor-pointer ${style}`}
                                                                          onClick={() => setMatchSelectedLeft(p.left)}
                                                                          className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${isPairOk
                                                                              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-200'
                                                                              : isPairBad
                                                                                ? 'bg-rose-500/15 border-rose-500 text-rose-200'
                                                                                : isSelected
                                                                                  ? 'bg-indigo-600/25 border-indigo-400 text-white'
                                                                                  : assigned
                                                                                    ? 'bg-slate-800 border-indigo-500/40 text-indigo-200'
                                                                                    : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600'
                                                                            }`}
                                                                        >
                                                                          {opt}
                                                                          <div>{p.left}</div>
                                                                          {assigned && (
                                                                            <div className="text-[11px] font-normal text-indigo-300 mt-1">
                                                                              → {assigned}
                                                                            </div>
                                                                          )}
                                                                        </button>
                                                                      );
                                                                    })}
                                                                  </div>
              )}

                                                                  {/* Sentence Builder */}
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
                                                                          <div className="space-y-2">
                                                                            {shuffledMatchingRight.map((rightText) => {
                                                                              const alreadyUsed = Object.values(matchedPairs).includes(rightText);
                                                                              return (
                                                                                <button
                                                                                  key={item.id}
                                                                                  disabled={checked || used}
                                                                                  onClick={() => toggleBuilderWord(item)}
                                                                                  className={`px-3.5 py-2 rounded-xl border text-sm font-bold transition cursor-pointer ${used
                                                                                    ? 'opacity-25 bg-slate-900 border-slate-800 text-slate-500'
                                                                                    : 'bg-slate-800 border-slate-700 hover:border-indigo-400 text-white'
                                                                                    }`}
                                                                                  key={rightText}
                                                                                  disabled={checked || !matchSelectedLeft}
                                                                                  onClick={() => handleMatchRightClick(rightText)}
                                                                                  className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${alreadyUsed
                                                                                      ? 'bg-slate-900 border-indigo-500/30 text-slate-400'
                                                                                      : matchSelectedLeft
                                                                                        ? 'bg-slate-950 border-amber-400/50 text-white hover:bg-indigo-600/20'
                                                                                        : 'bg-slate-950 border-slate-800 text-slate-300 opacity-75'
                                                                                    }`}
                                                                                >
                                                                                  {item.word}
                                                                                  {rightText}
                                                                                </button>
                                                                              );
                                                                            })}
                                                                          </div>
              </div>
            )}
                                                                    </div>
                                                                  )}

                                                                  {/* Feedback */}
                                                                  {checked && (
              <div
                className={`rounded-2xl p-4 border flex items-start gap-3 ${isCorrect
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                  }`}
          {(currentQuestion.type === 'choice' ||
            currentQuestion.type === 'listen' ||
            currentQuestion.type === 'reading' ||
            currentQuestion.type === 'listening_passage' ||
            currentQuestion.type === 'dialogue' ||
            currentQuestion.type === 'builder') && (
            <h2 className="text-lg sm:text-xl font-extrabold text-white">
              {currentQuestion.prompt}
            </h2>
          )}

          {(currentQuestion.type === 'listen' ||
            (currentQuestion.type === 'choice' && currentQuestion.audioText)) && (
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => speakEnglish(currentQuestion.audioText, 1.0)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
              >
                {isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
                <Volume2 className="w-4 h-4" /> Escuchar audio
              </button>
              <button
                onClick={() => speakEnglish(currentQuestion.audioText, 0.55)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                <Turtle className="w-4 h-4" /> Lento (0.55x)
              </button>
            </div>
          )}

          {(currentQuestion.type === 'choice' ||
            currentQuestion.type === 'listen' ||
            currentQuestion.type === 'reading' ||
            currentQuestion.type === 'listening_passage' ||
            currentQuestion.type === 'dialogue') && (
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
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />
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

            <div className="flex items-center justify-between pt-2">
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
                onClick={() => {
                  if (exam.results.length > 0) finishAndSave(exam.results);
                  else setExam(null);
                }}
                className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
                disabled={!canCheck}
                onClick={handleCheckAnswer}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold cursor-pointer"
              >
                Finalizar y calificar ahora
                Comprobar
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
                                                                );
                                                              </div>
                                                            );
                                                          }

                                                          // ==================== RESULTS REPORT VIEW ====================
                                                          if (exam && exam.finished) {
                                                            // ==================== RESULTS REPORT VIEW ====================
                                                            if (exam && exam.finished) {
                                                              const total = Math.max(1, exam.results.length);
                                                              const correct = exam.results.filter((r) => r.ok).length;
                                                              const pct = Math.round((correct / total) * 100);
                                                              const grade = getGradeInfo(pct);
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
                                                                return { ok, total: list.length, pct: list.length ? Math.round((ok / list.length) * 100) : 0 };
                                                                return { ok, total: list.length, pct: list.length ? Math.round((ok / list.length) * 100) : 0 };
                                                              };

                                                              const gStats = calcPillar('grammar');
                                                              const vStats = calcPillar('verbs');
                                                              const wStats = calcPillar('vocab');
                                                              const pillarCards = [
                                                                { label: 'Gramática', stats: calcPillar('grammar'), color: 'bg-indigo-500', icon: BookOpen },
                                                                { label: 'Verbos', stats: calcPillar('verbs'), color: 'bg-emerald-500', icon: Table2 },
                                                                { label: 'Vocabulario', stats: calcPillar('vocab'), color: 'bg-violet-500', icon: Layers },
                                                                { label: 'Reading', stats: calcPillar('reading'), color: 'bg-sky-500', icon: FileText },
                                                                { label: 'Listening', stats: calcPillar('listening'), color: 'bg-cyan-500', icon: Headphones },
    const pillarCards = [
                                                                { label: 'Gramática', stats: calcPillar('grammar'), color: 'bg-indigo-500', icon: BookOpen },
                                                                { label: 'Verbos', stats: calcPillar('verbs'), color: 'bg-emerald-500', icon: Table2 },
                                                                { label: 'Vocabulario', stats: calcPillar('vocab'), color: 'bg-violet-500', icon: Layers },
                                                                { label: 'Reading', stats: calcPillar('reading'), color: 'bg-sky-500', icon: FileText },
                                                                { label: 'Listening', stats: calcPillar('listening'), color: 'bg-cyan-500', icon: Headphones },
                                                              ].filter((p) => p.stats.total > 0);

                                                              return (
                                                                <div className="max-w-3xl mx-auto space-y-6">
                                                                  <div className="max-w-4xl mx-auto space-y-6">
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
                                                                          {exam.title} · Acertaste <strong>{correct} de {total}</strong> en{' '}
                                                                          <strong>{formatDuration(elapsedSeconds)}</strong>.
                                                                        </p>
                                                                        <p className="text-xs text-slate-400 mt-1">{grade.message}</p>
                                                                        {lastSavedAttempt && (
                                                                          <p className="text-xs font-bold text-amber-300 mt-2">
                                                                            +{lastSavedAttempt.xpEarned} XP guardados en tu perfil
                                                                          </p>
                                                                        )}
                                                                        {saving && <p className="text-xs text-slate-500 mt-2">Guardando resultado...</p>}
                                                                      </div>
                                                                      return (
                                                                      <div className="max-w-4xl mx-auto space-y-6">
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
                                                                              {exam.title} · Acertaste <strong>{correct} de {total}</strong> en{' '}
                                                                              <strong>{formatDuration(elapsedSeconds)}</strong>.
                                                                            </p>
                                                                            <p className="text-xs text-slate-400 mt-1">{grade.message}</p>
                                                                            {lastSavedAttempt && (
                                                                              <p className="text-xs font-bold text-amber-300 mt-2">
                                                                                +{lastSavedAttempt.xpEarned} XP guardados en tu perfil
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-left pt-2">
            {pillarCards.map((p) => {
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
                    {p.stats.ok} / {p.stats.total}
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
              onClick={() =>
                exam.examType === 'integral'
                  ? startIntegralExam()
                  : startStrategyPractice(exam.examType)
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Intentar de nuevo
              <RotateCcw className="w-4 h-4" /> Intentar de nuevo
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
                                                                      // ==================== LOBBY / EVOLUTION DASHBOARD ====================
                                                                      const bestGrade = bestAttempt ? getGradeInfo(bestAttempt.percentage) : null;

                                                                      return (
                                                                      <div className="space-y-8">
                                                                        {/* Hero Banner */}
                                                                        {/* 1. Integral Exam Hero + Family Board */}
                                                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                                                          <div className="lg:col-span-2 rounded-3xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-indigo-950/40 border border-amber-500/30 p-6 sm:p-8 space-y-6">
                                                                            <div>
                                                                              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 px-3 py-1 rounded-full">
                                                                                <Award className="w-3.5 h-3.5" />
                                                                                Evaluación Integral · Toda la base de conocimientos
                                                                                Evaluación Integral · 5 Pilares · 8 Estrategias
                                                                              </span>
                                                                              <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
                                                                                Mide tu nivel real de inglés
                                                                                Prueba Integral de Inglés
                                                                              </h1>
                                                                              <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
                                                                                Combina preguntas del <strong>Temario (Fases 0–4)</strong>, <strong>Verbos y Conjugaciones</strong> y <strong>Vocabulario</strong> en una sola prueba con nota sobre 100. Se aprueba con <strong>70%</strong> y se obtiene Excelencia con <strong>90%+</strong>.
                                                                                Evalúa <strong>Gramática</strong> (espacios en blanco, corregir errores, transformaciones, diálogos), <strong>Verbos</strong>, <strong>Vocabulario</strong>, <strong>Reading</strong> y <strong>Listening</strong> con nota sobre 100.
                                                                              </p>
                                                                            </div>
                                                                            return (
                                                                            <div className="space-y-8">
                                                                              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                                                                <div className="lg:col-span-2 rounded-3xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-indigo-950/40 border border-amber-500/30 p-6 sm:p-8 space-y-6">
                                                                                  <div>
                                                                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 px-3 py-1 rounded-full">
                                                                                      <Award className="w-3.5 h-3.5" />
                                                                                      Evaluación Integral · 5 Pilares · 8 Estrategias
                                                                                    </span>
                                                                                    <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-3">
                                                                                      Prueba Integral de Inglés
                                                                                    </h1>
                                                                                    <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
                                                                                      Evalúa <strong>Gramática</strong> (espacios en blanco, corregir errores, transformaciones, diálogos), <strong>Verbos</strong>, <strong>Vocabulario</strong>, <strong>Reading</strong> y <strong>Listening</strong> con nota sobre 100.
                                                                                    </p>
                                                                                  </div>

                                                                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                                                    {EXAM_PRESETS.map((preset) => (
                                                                                      <button
                                                                                        key={preset.id}
                                                                                        onClick={() => setSelectedPreset(preset.id)}
                                                                                        className={`text-left rounded-2xl p-4 border transition cursor-pointer ${selectedPreset === preset.id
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
                                                                                      onClick={startIntegralExam}
                                                                                      disabled={loading || verbsPool.length < 10 || vocabPool.length < 10}
                                                                                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-extrabold transition shadow-lg cursor-pointer"
                                                                                    >
                                                                                      <Play className="w-4 h-4 fill-current" />
                                                                                      Iniciar Evaluación ({selectedPreset} preguntas)
                                                                                      Iniciar Evaluación Integral
                                                                                    </button>
                                                                                  </div>
                                                                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                                                    {EXAM_PRESETS.map((preset) => (
                                                                                      <button
                                                                                        key={preset.id}
                                                                                        onClick={() => setSelectedPreset(preset.id)}
                                                                                        className={`text-left rounded-2xl p-4 border transition cursor-pointer ${selectedPreset === preset.id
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

                                                                                  {/* Family Best Scores */}
                                                                                  <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4">
                                                                                    <div className="flex items-center gap-2">
                                                                                      <Users className="w-4 h-4 text-amber-400" />
                                                                                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                                                                                        Mejores Notas Familiares
                                                                                      </h2>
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
                                                                                          onClick={startIntegralExam}
                                                                                          disabled={loading || verbsPool.length < 10 || vocabPool.length < 10}
                                                                                          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-extrabold transition shadow-lg cursor-pointer"
                                                                                        >
                                                                                          <Play className="w-4 h-4 fill-current" />
                                                                                          Iniciar Evaluación Integral
                                                                                        </button>
                                                                                      </div>
                                                                                    </div>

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
                                                                                            className={`flex items-center justify-between p-3 rounded-2xl border ${member.id === profile.id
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
                                                                                              <div className="space-y-3">
                                                                                                {familyBoard.map((member) => (
                                                                                                  <div
                                                                                                    key={member.id}
                                                                                                    className={`flex items-center justify-between p-3 rounded-2xl border ${member.id === profile.id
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
                                                                                                      className={`text-sm font-extrabold ${member.bestPercentage >= 90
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
                                                                                            <span
                                                                                              className={`text-sm font-extrabold ${member.bestPercentage >= 90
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
                                                                                  {/* 2. PRÁCTICA POR ESTRATEGIA (LAS 8 MODALIDADES) */}
                                                                                  <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-7 space-y-5">
                                                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                                                      <div>
                                                                                        <h2 className="text-lg font-extrabold text-white">
                                                                                          Entrenar por Estrategia (Simulacros por habilidad)
                                                                                        </h2>
                                                                                        <p className="text-xs text-slate-400 mt-0.5">
                                                                                          Elige exactamente el tipo de ejercicio que quieres practicar hoy, igual que en los exámenes del colegio.
                                                                                        </p>
                                                                                        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-7 space-y-5">
                                                                                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                                                            <div>
                                                                                              <h2 className="text-lg font-extrabold text-white">
                                                                                                Entrenar por Estrategia (Simulacros por habilidad)
                                                                                              </h2>
                                                                                              <p className="text-xs text-slate-400 mt-0.5">
                                                                                                Elige exactamente el tipo de ejercicio que quieres practicar hoy, igual que en los exámenes del colegio.
                                                                                              </p>
                                                                                            </div>
                                                                                            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 p-1 rounded-xl">
                                                                                              {['Todos', 'Básico', 'Intermedio', 'Avanzado'].map((lvl) => (
                                                                                                <button
                                                                                                  key={lvl}
                                                                                                  onClick={() => setSkillLevel(lvl)}
                                                                                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${skillLevel === lvl
                                                                                                      ? 'bg-indigo-600 text-white'
                                                                                                      : 'text-slate-400 hover:text-white'
                                                                                                    }`}
                                                                                                >
                                                                                                  {lvl}
                                                                                                </button>
                                                                                              ))}
                                                                                            </div>
                                                                                          </div>

                                                                                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                                                                            {STRATEGY_CARDS.map((card) => {
                                                                                              const Icon = card.icon;
                                                                                              return (
                                                                                                <button
                                                                                                  key={card.id}
                                                                                                  onClick={() => startStrategyPractice(card.id)}
                                                                                                  className="group text-left rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-indigo-400/60 p-4 transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between space-y-3"
                                                                                                >
                                                                                                  <div className="space-y-2.5">
                                                                                                    <div className={`inline-flex p-2.5 rounded-xl border ${card.accent}`}>
                                                                                                      <Icon className="w-5 h-5" />
                                                                                                    </div>
                                                                                                    <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 p-1 rounded-xl">
                                                                                                      {['Todos', 'Básico', 'Intermedio', 'Avanzado'].map((lvl) => (
                                                                                                        <button
                                                                                                          key={lvl}
                                                                                                          onClick={() => setSkillLevel(lvl)}
                                                                                                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${skillLevel === lvl
                                                                                                            ? 'bg-indigo-600 text-white'
                                                                                                            : 'text-slate-400 hover:text-white'
                                                                                                            }`}
                                                                                                        >
                                                                                                          {lvl}
                                                                                                        </button>
                                                                                                      ))}
                                                                                                    </div>
                                                                                                    <h3 className="text-sm font-extrabold text-white group-hover:text-indigo-300 transition">
                                                                                                      {card.title}
                                                                                                    </h3>
                                                                                                    <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
                                                                                                  </div>
                                                                                                  <span className="text-xs font-bold text-indigo-400 group-hover:translate-x-0.5 transition inline-block">
                                                                                                    Practicar ahora →
                                                                                                  </span>
                                                                                                </button>
                                                                                              );
                                                                                            })}
                                                                                          </div>
                                                                                        </div>

                                                                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                                                                          {STRATEGY_CARDS.map((card) => {
                                                                                            const Icon = card.icon;
                                                                                            return (
                                                                                              <button
                                                                                                key={card.id}
                                                                                                onClick={() => startStrategyPractice(card.id)}
                                                                                                className="group text-left rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-indigo-400/60 p-4 transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between space-y-3"
                                                                                              >
                                                                                                <div className="space-y-2.5">
                                                                                                  <div className={`inline-flex p-2.5 rounded-xl border ${card.accent}`}>
                                                                                                    <Icon className="w-5 h-5" />
                                                                                                  </div>
                                                                                                  <h3 className="text-sm font-extrabold text-white group-hover:text-indigo-300 transition">
                                                                                                    {card.title}
                                                                                                  </h3>
                                                                                                  <p className="text-xs text-slate-400 leading-relaxed">{card.desc}</p>
                                                                                                </div>
                                                                                                <span className="text-xs font-bold text-indigo-400 group-hover:translate-x-0.5 transition inline-block">
                                                                                                  Practicar ahora →
                                                                                                </span>
                                                                                              </button>
                                                                                            );
                                                                                          })}
                                                                                        </div>
                                                                                      </div>
                                                                                      {latestAttempt && (
                                                                                        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4">
                                                                                          <div className="flex items-center justify-between">
                                                                                            <div className="flex items-center gap-2">
                                                                                              <TrendingUp className="w-4 h-4 text-indigo-400" />
                                                                                              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                                                                                                Desglose de tu última prueba ({latestAttempt.percentage}/100)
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

                                                                                          {/* 3. Latest Attempt Breakdown */}
                                                                                          {latestAttempt && (
                                                                                            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4">
                                                                                              <div className="flex items-center justify-between">
                                                                                                <div className="flex items-center gap-2">
                                                                                                  <TrendingUp className="w-4 h-4 text-indigo-400" />
                                                                                                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                                                                                                    Desglose de tu última evaluación ({latestAttempt.percentage}/100)
                                                                                                    Desglose de tu última prueba ({latestAttempt.percentage}/100)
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
                                                                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
                                                                                                          {label: 'Gramática', s: latestAttempt.grammarScore, t: latestAttempt.grammarTotal, color: 'bg-indigo-500' },
                                                                                                          {label: 'Verbos', s: latestAttempt.verbsScore, t: latestAttempt.verbsTotal, color: 'bg-emerald-500' },
                                                                                                          {label: 'Vocabulario', s: latestAttempt.vocabScore, t: latestAttempt.vocabTotal, color: 'bg-violet-500' },
                                                                                                          {label: 'Reading', s: latestAttempt.readingScore, t: latestAttempt.readingTotal, color: 'bg-sky-500' },
                                                                                                          {label: 'Listening', s: latestAttempt.listeningScore, t: latestAttempt.listeningTotal, color: 'bg-cyan-500' },
                                                                                                          ]
                                                                                                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                                                                                                            {[
                                                                                                              { label: 'Gramática', s: latestAttempt.grammarScore, t: latestAttempt.grammarTotal, color: 'bg-indigo-500' },
                                                                                                              { label: 'Verbos', s: latestAttempt.verbsScore, t: latestAttempt.verbsTotal, color: 'bg-emerald-500' },
                                                                                                              { label: 'Vocabulario', s: latestAttempt.vocabScore, t: latestAttempt.vocabTotal, color: 'bg-violet-500' },
                                                                                                              { label: 'Reading', s: latestAttempt.readingScore, t: latestAttempt.readingTotal, color: 'bg-sky-500' },
                                                                                                              { label: 'Listening', s: latestAttempt.listeningScore, t: latestAttempt.listeningTotal, color: 'bg-cyan-500' },
                                                                                                            ]
                                                                                                              .filter((p) => p.t > 0)
                                                                                                              .map((p) => {
                                                                                                                const pct = Math.round((p.s / p.t) * 100);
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
                                  {p.s} / {p.t}
                                </p>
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
                                                                                                          );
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
                                                                                                              {p.s} / {p.t}
                                                                                                            </p>
                                                                                                          </div>
                                                                                                          );
              })}
                                                                                                        </div>
                                                                                                      </div>
        </div>
      )}

                                                                                                {/* History Table */}
                                                                                                {/* 4. History Table */}
                                                                                                <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden">
                                                                                                  <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                                                                                                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                                                                                                      Tu Historial de Evaluaciones ({attempts.length})
                                                                                                    </h2>
                                                                                                    <span className="text-xs text-slate-500">Historial persistente</span>
                                                                                                  </div>
                                                                                                  <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden">
                                                                                                    <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                                                                                                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                                                                                                        Tu Historial de Evaluaciones ({attempts.length})
                                                                                                      </h2>
                                                                                                      <span className="text-xs text-slate-500">Historial persistente</span>
                                                                                                    </div>

                                                                                                    {attempts.length === 0 ? (
                                                                                                      <div className="p-8 text-center text-sm text-slate-500">
                                                                                                        Todavía no hay intentos registrados. Cuando completes una evaluación, verás aquí tu evolución.
                                                                                                        Todavía no hay intentos registrados. Cuando completes una evaluación o simulacro, verás aquí tu evolución.
                                                                                                      </div>
                                                                                                    ) : (
                                                                                                      <div className="overflow-x-auto">
                                                                                                        <table className="w-full text-left border-collapse text-sm">
                                                                                                          <thead>
                                                                                                            <tr className="bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                                                                                                              <th className="py-3 px-4">Fecha</th>
                                                                                                              <th className="py-3 px-4">Examen</th>
                                                                                                              <th className="py-3 px-4">Modalidad</th>
                                                                                                              <th className="py-3 px-4">Nota</th>
                                                                                                              <th className="py-3 px-4">Temario</th>
                                                                                                              <th className="py-3 px-4">Gram.</th>
                                                                                                              <th className="py-3 px-4">Verbos</th>
                                                                                                              <th className="py-3 px-4">Vocabulario</th>
                                                                                                              <th className="py-3 px-4">Tiempo</th>
                                                                                                              <th className="py-3 px-4">Vocab.</th>
                                                                                                              <th className="py-3 px-4">Read.</th>
                                                                                                              <th className="py-3 px-4">List.</th>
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
                                                                                                                    <td className="py-3 px-4 text-xs font-bold text-slate-200 capitalize">
                                                                                                                      {a.examType === 'integral' ? `Integral (${a.examSize})` : a.examType.replace('_', ' ')}
                                                                                                                    </td>
                                                                                                                    <td className="py-3 px-4 font-extrabold text-white">
                                                                                                                      {a.percentage}/100{' '}
                                                                                                                      <span className="text-xs font-normal text-slate-400">
                                                                                                                        ({a.totalScore}/{a.totalQuestions})
                                                                                                                      </span>
                                                                                                                    </td>
                                                                                                                    <td className="py-3 px-4 text-xs text-indigo-300">
                                                                                                                      {a.grammarScore}/{a.grammarTotal}
                                                                                                                      {a.grammarTotal ? `${a.grammarScore}/${a.grammarTotal}` : '—'}
                                                                                                                    </td>
                                                                                                                    <td className="py-3 px-4 text-xs text-emerald-300">
                                                                                                                      {a.verbsScore}/{a.verbsTotal}
                                                                                                                      {a.verbsTotal ? `${a.verbsScore}/${a.verbsTotal}` : '—'}
                                                                                                                    </td>
                                                                                                                    <td className="py-3 px-4 text-xs text-violet-300">
                                                                                                                      {a.vocabScore}/{a.vocabTotal}
                                                                                                                      {a.vocabTotal ? `${a.vocabScore}/${a.vocabTotal}` : '—'}
                                                                                                                    </td>
                                                                                                                    <td className="py-3 px-4 text-xs font-mono text-slate-400">
                                                                                                                      {formatDuration(a.durationSeconds)}
                                                                                                                      <td className="py-3 px-4 text-xs text-sky-300">
                                                                                                                        {a.readingTotal ? `${a.readingScore}/${a.readingTotal}` : '—'}
                                                                                                                      </td>
                                                                                                                      <td className="py-3 px-4 text-xs text-cyan-300">
                                                                                                                        {a.listeningTotal ? `${a.listeningScore}/${a.listeningTotal}` : '—'}
                                                                                                                      </td>
                                                                                                                      <td className="py-3 px-4 text-right">
                                                                                                                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${g.badge}`}>
                                                                                                                          {a.percentage >= 90 ? 'Excelencia' : a.passed ? 'Aprobado' : 'En progreso'}
                                                                                                                        </span>
                                                                                                                      </td>
                                                                                                                    </tr>
                                                                                                                    );
                                                                                                                    {attempts.length === 0 ? (
                                                                                                                      <div className="p-8 text-center text-sm text-slate-500">
                                                                                                                        Todavía no hay intentos registrados. Cuando completes una evaluación o simulacro, verás aquí tu evolución.
                                                                                                                      </div>
                                                                                                                    ) : (
                                                                                                                      <div className="overflow-x-auto">
                                                                                                                        <table className="w-full text-left border-collapse text-sm">
                                                                                                                          <thead>
                                                                                                                            <tr className="bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                                                                                                                              <th className="py-3 px-4">Fecha</th>
                                                                                                                              <th className="py-3 px-4">Modalidad</th>
                                                                                                                              <th className="py-3 px-4">Nota</th>
                                                                                                                              <th className="py-3 px-4">Gram.</th>
                                                                                                                              <th className="py-3 px-4">Verbos</th>
                                                                                                                              <th className="py-3 px-4">Vocab.</th>
                                                                                                                              <th className="py-3 px-4">Read.</th>
                                                                                                                              <th className="py-3 px-4">List.</th>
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
                                                                                                                                  <td className="py-3 px-4 text-xs font-bold text-slate-200 capitalize">
                                                                                                                                    {a.examType === 'integral' ? `Integral (${a.examSize})` : a.examType.replace('_', ' ')}
                                                                                                                                  </td>
                                                                                                                                  <td className="py-3 px-4 font-extrabold text-white">
                                                                                                                                    {a.percentage}/100{' '}
                                                                                                                                    <span className="text-xs font-normal text-slate-400">
                                                                                                                                      ({a.totalScore}/{a.totalQuestions})
                                                                                                                                    </span>
                                                                                                                                  </td>
                                                                                                                                  <td className="py-3 px-4 text-xs text-indigo-300">
                                                                                                                                    {a.grammarTotal ? `${a.grammarScore}/${a.grammarTotal}` : '—'}
                                                                                                                                  </td>
                                                                                                                                  <td className="py-3 px-4 text-xs text-emerald-300">
                                                                                                                                    {a.verbsTotal ? `${a.verbsScore}/${a.verbsTotal}` : '—'}
                                                                                                                                  </td>
                                                                                                                                  <td className="py-3 px-4 text-xs text-violet-300">
                                                                                                                                    {a.vocabTotal ? `${a.vocabScore}/${a.vocabTotal}` : '—'}
                                                                                                                                  </td>
                                                                                                                                  <td className="py-3 px-4 text-xs text-sky-300">
                                                                                                                                    {a.readingTotal ? `${a.readingScore}/${a.readingTotal}` : '—'}
                                                                                                                                  </td>
                                                                                                                                  <td className="py-3 px-4 text-xs text-cyan-300">
                                                                                                                                    {a.listeningTotal ? `${a.listeningScore}/${a.listeningTotal}` : '—'}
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
                                                                                                                      </tbody>
            </table>
                                                                                                                </div>
                                                                                                              )
                                                                                                            }
                        </div>
                                                                                                      </div>
    </div>
                                                                                                  );
                                                                                                  );
}
