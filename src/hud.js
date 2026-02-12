let statusTimeout = null;

const el = {
  get lifeBar()      { return document.getElementById('lifeBar'); },
  get statusLabel()  { return document.getElementById('statusLabel'); },
  get planetLabel()  { return document.getElementById('planetLabel'); },
  get scoreDisplay() { return document.getElementById('scoreDisplay'); },
  get statusText()   { return document.getElementById('statusText'); },
  get hud()          { return document.getElementById('hud'); },
};

export function showHUD() {
  el.hud.classList.add('active');
}

export function hideHUD() {
  el.hud.classList.remove('active');
}

export function updateLifeBar(pct) {
  const bar = el.lifeBar;
  bar.style.width = pct + '%';
  if (pct < 25) {
    bar.style.background = 'linear-gradient(90deg, #f44, #f84)';
  } else {
    bar.style.background = `linear-gradient(90deg, #f44 0%, #4f4 ${pct}%)`;
  }
}

export function updateScore(ly) {
  el.scoreDisplay.textContent = ly.toFixed(2);
}

export function setStatus(text, color) {
  el.statusLabel.textContent = text;
  el.statusLabel.style.color = color;
}

export function setPlanetName(name) {
  el.planetLabel.textContent = name;
}

export function showStatusText(text) {
  const s = el.statusText;
  s.textContent = text;
  s.classList.add('active');
  if (statusTimeout) clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => s.classList.remove('active'), 2000);
}

export function setWarning(active) {
  let w = document.querySelector('.warning-overlay');
  if (!w) {
    w = document.createElement('div');
    w.className = 'warning-overlay';
    document.body.appendChild(w);
  }
  if (active) w.classList.add('active');
  else w.classList.remove('active');
}
