export function selectVoice(voices, locale) {
  const language = locale.split('-')[0].toLowerCase();
  const matching = voices.filter(voice => voice.lang.toLowerCase().split('-')[0] === language);
  return matching.find(voice => voice.lang.toLowerCase() === locale.toLowerCase())
    || matching.find(voice => voice.default)
    || matching[0]
    || null;
}

export function speakText(text, locale, onError) {
  if (!('speechSynthesis' in window)) {
    onError();
    return;
  }
  const speech = window.speechSynthesis;
  speech.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = 0.85;
  const voice = selectVoice(speech.getVoices(), locale);
  if (voice) utterance.voice = voice;
  utterance.onerror = event => {
    if (!['canceled', 'interrupted'].includes(event.error)) onError();
  };
  speech.speak(utterance);
}
