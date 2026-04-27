const STORAGE_KEY = 'presentpal_sessions_v1';

const recordBtn = document.getElementById('record-btn');
const statusText = document.getElementById('status');
const resultsScreen = document.getElementById('results-screen');
const transcriptEl = document.getElementById('transcript');
const scoreGrid = document.getElementById('score-grid');
const suggestionsEl = document.getElementById('suggestions');

const fillerWords = ['um', 'uh', 'like', 'you know', 'basically', 'actually', 'literally'];

let recognition;
let isRecording = false;
let startTime = 0;
let finalTranscript = '';

function getRecognizer() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    statusText.textContent = 'Speech recognition is not supported. Try Chrome or Edge on desktop.';
    recordBtn.disabled = true;
    return null;
  }

  const engine = new SpeechRecognition();
  engine.lang = 'en-US';
  engine.continuous = true;
  engine.interimResults = true;

  engine.onresult = (event) => {
    let interim = '';

    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += `${text} `;
      } else {
        interim += text;
      }
    }

    statusText.textContent = `Listening… ${interim}`.trim();
  };

  engine.onerror = () => {
    statusText.textContent = 'Microphone error detected. Confirm mic permission and try again.';
  };

  engine.onend = () => {
    if (isRecording) {
      engine.start();
      return;
    }

    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    showResults(finalTranscript.trim(), elapsedSeconds);
  };

  return engine;
}

function getSavedSessions() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSession(session) {
  const sessions = getSavedSessions();
  sessions.unshift(session);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 40)));
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightFillers(text) {
  let html = text;
  fillerWords
    .sort((a, b) => b.length - a.length)
    .forEach((word) => {
      const pattern = new RegExp(`\\b(${escapeRegExp(word)})\\b`, 'gi');
      html = html.replace(pattern, '<span class="filler">$1</span>');
    });

  return html;
}

function countFillers(text) {
  return fillerWords.reduce((count, word) => {
    const pattern = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'gi');
    const matches = text.match(pattern);
    return count + (matches ? matches.length : 0);
  }, 0);
}

function clamp(min, max, value) {
  return Math.min(max, Math.max(min, value));
}

function scorePresentation(text, seconds) {
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const wpm = Math.round((wordCount / seconds) * 60);
  const fillerCount = countFillers(text);
  const sentenceCount = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length || 1;
  const avgSentenceLength = wordCount / sentenceCount;

  const pacing = clamp(20, 100, 100 - Math.abs(138 - wpm));
  const clarity = clamp(25, 100, 100 - fillerCount * 7 - Math.max(0, avgSentenceLength - 24));
  const confidence = clamp(25, 100, 100 - fillerCount * 6 - Math.max(0, 120 - wpm) / 5);
  const structure = clamp(30, 100, 52 + (sentenceCount > 3 ? 22 : 0) + (avgSentenceLength > 8 ? 16 : 0));

  const suggestions = [];

  if (wpm < 105) {
    suggestions.push('Increase pace slightly. Aim for ~120–150 words/min to keep energy high.');
  } else if (wpm > 170) {
    suggestions.push('Slow down and add short pauses to improve comprehension.');
  }

  if (fillerCount > 4) {
    suggestions.push('Reduce filler words by pausing silently instead of saying “um/uh/like”.');
  }

  if (sentenceCount < 3) {
    suggestions.push('Use clearer structure: opening point, 2–3 supporting ideas, and a concise close.');
  }

  if (avgSentenceLength > 22) {
    suggestions.push('Try shorter sentences to make each idea easier to follow.');
  }

  if (suggestions.length === 0) {
    suggestions.push('Strong overall delivery. Next iteration: add a concrete story or data point for impact.');
  }

  return {
    scores: {
      Clarity: Math.round(clarity),
      Confidence: Math.round(confidence),
      Structure: Math.round(structure),
      Pacing: Math.round(pacing),
    },
    metrics: {
      wpm,
      fillerCount,
      durationSec: seconds,
      wordCount,
    },
    suggestions,
  };
}

function renderScores(scores, wpm, fillerCount) {
  const ordered = {
    ...scores,
    'Words / Min': wpm,
    Fillers: fillerCount,
  };

  scoreGrid.innerHTML = Object.entries(ordered)
    .map(
      ([label, value]) => `
      <article class="score-card">
        <h4>${label}</h4>
        <p class="score">${value}</p>
      </article>
    `,
    )
    .join('');
}

function showResults(text, seconds) {
  if (!text) {
    statusText.textContent = 'No speech captured. Please try again and speak clearly into your mic.';
    return;
  }

  const analysis = scorePresentation(text, seconds);

  transcriptEl.innerHTML = highlightFillers(text);
  renderScores(analysis.scores, analysis.metrics.wpm, analysis.metrics.fillerCount);
  suggestionsEl.innerHTML = analysis.suggestions.map((item) => `<li>${item}</li>`).join('');

  saveSession({
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    transcript: text,
    ...analysis,
  });

  resultsScreen.classList.remove('hidden');
  statusText.textContent = `Done. Session saved to dashboard. Duration: ${seconds}s.`;
}

recordBtn.addEventListener('click', () => {
  if (!recognition) {
    recognition = getRecognizer();
    if (!recognition) return;
  }

  if (!isRecording) {
    finalTranscript = '';
    isRecording = true;
    startTime = Date.now();

    recordBtn.textContent = 'Stop Recording';
    recordBtn.classList.add('recording');
    statusText.textContent = 'Listening…';
    resultsScreen.classList.add('hidden');

    recognition.start();
  } else {
    isRecording = false;
    recordBtn.textContent = 'Start Recording';
    recordBtn.classList.remove('recording');
    statusText.textContent = 'Processing transcript and feedback…';
    recognition.stop();
  }
});
