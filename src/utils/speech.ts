import { AccentType, SpeechSpeed } from '../types/learning';

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakEnglish(
  text: string,
  options: {
    accent?: AccentType;
    rate?: SpeechSpeed;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  } = {}
): void {
  const { accent = 'en-US', rate = 1, onStart, onEnd, onError } = options;

  if (!isSpeechSupported()) {
    onError?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = rate;
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const exactMatch = voices.find((v) =>
        v.lang.toLowerCase().startsWith(accent.toLowerCase())
      );
      const fallbackEn = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (exactMatch) {
        utterance.voice = exactMatch;
      } else if (fallbackEn) {
        utterance.voice = fallbackEn;
      }
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();

    onStart?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onError?.();
  }
}
