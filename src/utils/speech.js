export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

let cachedVoices = [];
let speakTimer = null;

function loadVoices() {
  if (!isSpeechSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (isSpeechSupported()) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

  function pickEnglishVoice(preferLocalForSlow = false) {
    const voices = loadVoices();
    if (!voices.length) return null;

    // Las voces locales del sistema operativo obedecen siempre el parámetro `rate` (0.5x - 0.6x),
    // mientras que algunas voces remotas de Chrome ("Google US English") suelen ignorar `rate`.
    if (preferLocalForSlow) {
      const localMatchers = [
        (v) => v.localService && v.lang === 'en-US' && /natural|aria|guy|samantha|zira|david/i.test(v.name),
        (v) => v.localService && v.lang === 'en-US',
        (v) => v.localService && v.lang.startsWith('en'),
      ];
      for (const matcher of localMatchers) {
        const found = voices.find(matcher);
        if (found) return found;
      }
    }

    const preferred = [
      (v) => v.lang === 'en-US' && /natural|aria|guy|samantha|google/i.test(v.name),
      (v) => v.lang === 'en-US',
      (v) => v.lang.startsWith('en-GB'),
      (v) => v.lang.startsWith('en'),
    ];

    for (const matcher of preferred) {
      const found = voices.find(matcher);
      if (found) return found;
    }
    return null;
  }

  export function speakEnglish(text, rate = 1.0) {
    if (!isSpeechSupported() || !text) return;
    try {
      if (speakTimer) {
        clearTimeout(speakTimer);
        speakTimer = null;
      }
      window.speechSynthesis.cancel();

      const isSlow = rate < 0.85;
      const clampedRate = isSlow ? 0.55 : Math.max(0.9, Math.min(1.15, rate));

      // Pequeña pausa tras cancel() para evitar bug de Chrome/Brave donde ignora rate
      speakTimer = setTimeout(() => {
        const voice = pickEnglishVoice(isSlow);
        const chunks = isSlow
          ? text
            .split(/(?<=[.!?])\s+/)
            .map((s) => s.trim())
            .filter(Boolean)
          : [text];

        chunks.forEach((chunk) => {
          const utterance = new SpeechSynthesisUtterance(chunk);
          if (voice) utterance.voice = voice;
          utterance.lang = voice?.lang || 'en-US';
          utterance.rate = clampedRate;
          utterance.pitch = 1.0;
          window.speechSynthesis.speak(utterance);
        });
      }, 40);
    } catch {
      // Ignore browser speech errors silently
    }
  }
