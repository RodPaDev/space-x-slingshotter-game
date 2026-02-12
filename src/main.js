import { initRenderer } from './renderer.js';
import { initInput } from './input.js';
import { renderLeaderboardHTML } from './leaderboard.js';
import {
  startGame, onSpaceKey, onEscKey, backToMenu,
  submitScore, update,
} from './game.js';

// ── Init ──
initRenderer();
initInput(onSpaceKey, onEscKey);

// ── Wire up UI buttons ──
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('playAgainBtn').addEventListener('click', startGame);
document.getElementById('menuBtn').addEventListener('click', backToMenu);
document.getElementById('submitScoreBtn').addEventListener('click', submitScore);
document.getElementById('nameInput').addEventListener('keydown', (e) => {
  if (e.code === 'Enter') submitScore();
});

document.getElementById('leaderboardBtn').addEventListener('click', () => {
  renderLeaderboardHTML('menuLeaderboardTable');
  document.getElementById('menuScreen').classList.remove('active');
  document.getElementById('leaderboardScreen').classList.add('active');
});

document.getElementById('leaderboardBackBtn').addEventListener('click', () => {
  document.getElementById('leaderboardScreen').classList.remove('active');
  document.getElementById('menuScreen').classList.add('active');
});

// ── Game loop ──
function loop() {
  requestAnimationFrame(loop);
  update();
}
loop();
