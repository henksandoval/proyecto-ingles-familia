export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

let cachedVoices = [];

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

function pickEnglishVoice() {
  const voices = loadVoices();
  if (!voices.length) return null;

  const preferred = [
    (v) => v.lang === 'en-US' && /google|natural|samantha|aria|guy/i.test(v.name),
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
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickEnglishVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || 'en-US';
    utterance.rate = rate;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser speech errors silently
  }
}
