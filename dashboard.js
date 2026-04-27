const STORAGE_KEY = 'presentpal_sessions_v1';

const sessionList = document.getElementById('session-list');
const clearBtn = document.getElementById('clear-btn');

function getSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function formatDate(iso) {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function renderEmpty() {
  sessionList.innerHTML = `
    <div class="empty">
      <p>No recordings yet.</p>
      <a class="btn ghost" href="coach.html">Record your first session</a>
    </div>
  `;
}

function renderSessions() {
  const sessions = getSessions();

  if (!sessions.length) {
    renderEmpty();
    return;
  }

  sessionList.innerHTML = sessions
    .map(
      (session) => `
      <article class="session-item">
        <div class="session-meta">
          <strong>${formatDate(session.createdAt)}</strong>
          <button class="btn ghost" data-delete-id="${session.id}">Delete</button>
        </div>

        <div class="metrics">
          <span class="chip">Clarity ${session.scores.Clarity}</span>
          <span class="chip">Confidence ${session.scores.Confidence}</span>
          <span class="chip">Structure ${session.scores.Structure}</span>
          <span class="chip">Pacing ${session.scores.Pacing}</span>
          <span class="chip">WPM ${session.metrics.wpm}</span>
          <span class="chip">Fillers ${session.metrics.fillerCount}</span>
        </div>

        <p><strong>Top Tip:</strong> ${session.suggestions[0]}</p>
        <p>${session.transcript.slice(0, 220)}${session.transcript.length > 220 ? '…' : ''}</p>
      </article>
    `,
    )
    .join('');
}

sessionList.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const id = target.getAttribute('data-delete-id');
  if (!id) return;

  const sessions = getSessions().filter((item) => item.id !== id);
  saveSessions(sessions);
  renderSessions();
});

clearBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  renderSessions();
});

renderSessions();
