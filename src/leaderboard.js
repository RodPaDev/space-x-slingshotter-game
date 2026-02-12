const STORAGE_KEY = 'slingshotter_leaderboard';
const MAX_ENTRIES = 50;

export function getLeaderboard() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function addEntry(name, score) {
  const lb = getLeaderboard();
  lb.push({ name: name.toUpperCase(), score });
  lb.sort((a, b) => b.score - a.score);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lb.slice(0, MAX_ENTRIES)));
}

export function renderLeaderboardHTML(containerId) {
  const lb = getLeaderboard();
  const el = document.getElementById(containerId);
  if (!el) return;

  if (lb.length === 0) {
    el.innerHTML = '<p style="color:#446; font-size:13px; padding:20px;">No entries yet. Be the first pilot!</p>';
    return;
  }

  const top10 = lb.sort((a, b) => b.score - a.score).slice(0, 10);
  let html = '<table><tr><th>#</th><th>PILOT</th><th>LIGHTYEARS</th></tr>';
  for (let i = 0; i < top10.length; i++) {
    html += `<tr><td>${i + 1}</td><td>${escapeHTML(top10[i].name)}</td><td>${top10[i].score.toFixed(2)}</td></tr>`;
  }
  html += '</table>';
  el.innerHTML = html;
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
