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
    statusText.textContent = 'Speech recognition is not supported in this browser. Try Chrome or Edge.';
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

    statusText.textContent = `Listening... ${interim}`.trim();
  };

  engine.onerror = () => {
    statusText.textContent = 'There was a microphone/speech recognition error. Please try again.';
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

function scorePresentation(text, seconds) {
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const wpm = Math.round((wordCount / seconds) * 60);
  const fillerCount = countFillers(text);
  const sentenceCount = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length || 1;
  const avgSentenceLength = wordCount / sentenceCount;

  const pacing = Math.max(30, 100 - Math.abs(135 - wpm));
  const clarity = Math.max(35, 100 - fillerCount * 7);
  const confidence = Math.max(30, 100 - fillerCount * 8 - Math.max(0, 110 - wpm) / 4);
  const structure = Math.min(100, Math.max(40, 60 + (sentenceCount > 4 ? 20 : 0) + (avgSentenceLength > 8 ? 15 : 0)));

  const suggestions = [];

  if (wpm < 105) {
    suggestions.push('Increase your pace slightly. Aim for around 120–150 words per minute to sound engaged.');
  } else if (wpm > 165) {
    suggestions.push('Slow down your delivery and pause at key points so your audience can absorb your message.');
  }

  if (fillerCount > 4) {
    suggestions.push('You used several filler words. Practice replacing “um/uh/like” with a short pause.');
  }

  if (sentenceCount < 3) {
    suggestions.push('Add more structure: open with your key point, provide two supporting ideas, then close with a takeaway.');
  }

  if (avgSentenceLength > 22) {
    suggestions.push('Use shorter sentences to improve clarity and make ideas easier to follow.');
  }

  if (suggestions.length === 0) {
    suggestions.push('Great balance overall. Next step: add one memorable example or story to boost audience retention.');
  }

  return {
    scores: {
      Clarity: Math.round(clarity),
      Confidence: Math.round(confidence),
      Structure: Math.round(structure),
      Pacing: Math.round(pacing),
    },
    metrics: { wpm, fillerCount },
    suggestions,
  };
}

function renderScores(scores, wpm, fillerCount) {
  const ordered = {
    ...scores,
    'Words / Min': wpm,
    'Filler Count': fillerCount,
  };

  scoreGrid.innerHTML = Object.entries(ordered)
    .map(
      ([label, value]) => `
      <article class="score-card">
        <h3>${label}</h3>
        <p class="score">${value}</p>
      </article>
    `,
    )
    .join('');
}

function showResults(text, seconds) {
  if (!text) {
    statusText.textContent = 'No speech captured. Please try again and speak clearly into your microphone.';
    return;
  }

  const analysis = scorePresentation(text, seconds);

  transcriptEl.innerHTML = highlightFillers(text);
  renderScores(analysis.scores, analysis.metrics.wpm, analysis.metrics.fillerCount);
  suggestionsEl.innerHTML = analysis.suggestions.map((item) => `<li>${item}</li>`).join('');

  resultsScreen.classList.remove('hidden');
  statusText.textContent = `Recording complete. Duration: ${seconds}s.`;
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
    statusText.textContent = 'Listening...';
    resultsScreen.classList.add('hidden');

    recognition.start();
  } else {
    isRecording = false;
    recordBtn.textContent = 'Start Recording';
    recordBtn.classList.remove('recording');
    statusText.textContent = 'Processing your speech...';

    recognition.stop();
  }
});
