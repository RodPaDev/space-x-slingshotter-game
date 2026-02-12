import * as THREE from 'https://unpkg.com/three@0.161.0/build/three.module.js';

const canvas = document.querySelector('#game');
const menu = document.querySelector('#menu');
const gameOverPanel = document.querySelector('#gameOver');
const hud = document.querySelector('#hud');
const startBtn = document.querySelector('#startBtn');
const restartBtn = document.querySelector('#restartBtn');
const saveScoreBtn = document.querySelector('#saveScoreBtn');
const leaderboardEl = document.querySelector('#leaderboard');
const finalScoreEl = document.querySelector('#finalScore');
const scoreValueEl = document.querySelector('#scoreValue');
const lifeValueEl = document.querySelector('#lifeValue');
const statusValueEl = document.querySelector('#statusValue');
const nameInput = document.querySelector('#nameInput');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02050d);

const camera = new THREE.OrthographicCamera();

const starGeo = new THREE.BufferGeometry();
const starCount = 1200;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPositions[i * 3] = (Math.random() - 0.5) * 18000;
  starPositions[i * 3 + 1] = (Math.random() - 0.5) * 9000;
  starPositions[i * 3 + 2] = -50 - Math.random() * 500;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({ color: 0xa4bfff, size: 3, sizeAttenuation: false, opacity: 0.9, transparent: true })
);
scene.add(stars);

const planets = [];
const planetGroup = new THREE.Group();
scene.add(planetGroup);

const ship = {
  mesh: new THREE.Mesh(
    new THREE.ConeGeometry(12, 28, 3),
    new THREE.MeshBasicMaterial({ color: 0xd8eeff })
  ),
  velocity: new THREE.Vector2(),
  inOrbit: true,
  orbitPlanetId: null,
  orbitAngle: 0,
  orbitRadius: 0,
  lifeSupport: 100,
  maxX: 0,
};
ship.mesh.rotation.z = Math.PI / 2;
scene.add(ship.mesh);

const state = {
  started: false,
  ended: false,
  nextPlanetX: 0,
  cameraLook: new THREE.Vector2(0, 0),
  keys: new Set(),
  score: 0,
  visitedPlanets: new Set(),
  runStartPlanet: null,
};

const LEADERBOARD_KEY = 'orbital-slingshotter-leaderboard';

function makePlanet(id, x, y, gravity) {
  const radius = 20 + gravity * 4;
  const color = new THREE.Color().setHSL(0.5 + Math.random() * 0.4, 0.6, 0.45 + Math.random() * 0.15);
  const body = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 40),
    new THREE.MeshBasicMaterial({ color })
  );
  body.position.set(x, y, 0);

  const orbitRing = new THREE.Mesh(
    new THREE.RingGeometry(radius + 40, radius + 44, 64),
    new THREE.MeshBasicMaterial({ color: 0xb8d9ff, opacity: 0.15, transparent: true, side: THREE.DoubleSide })
  );
  orbitRing.position.copy(body.position);

  planetGroup.add(body, orbitRing);

  return {
    id,
    x,
    y,
    gravity,
    radius,
    orbitRadius: radius + 42,
    captureRadius: radius + 52,
    body,
    orbitRing,
  };
}

function seedPlanets() {
  planets.length = 0;
  planetGroup.clear();
  state.nextPlanetX = -300;
  let y = 0;
  for (let i = 0; i < 18; i++) {
    const gap = 240 + Math.random() * 260 + (i % 7 === 0 ? 120 : 0);
    state.nextPlanetX += gap;
    y += (Math.random() - 0.5) * 380;
    y = THREE.MathUtils.clamp(y, -700, 700);
    const gravity = 3 + Math.random() * 8;
    planets.push(makePlanet(i, state.nextPlanetX, y, gravity));
  }
}

function ensurePlanetsAhead(shipX) {
  while (state.nextPlanetX < shipX + 5000) {
    const id = planets.length;
    const gap = 250 + Math.random() * 300 + (Math.random() < 0.12 ? 280 : 0);
    state.nextPlanetX += gap;
    const prevY = planets.length ? planets[planets.length - 1].y : 0;
    const y = THREE.MathUtils.clamp(prevY + (Math.random() - 0.5) * 420, -800, 800);
    const gravity = 2.5 + Math.random() * 10;
    planets.push(makePlanet(id, state.nextPlanetX, y, gravity));
  }
}

function orbitShipAround(planet, forceReposition = false) {
  ship.inOrbit = true;
  ship.orbitPlanetId = planet.id;
  ship.orbitRadius = planet.orbitRadius;
  if (forceReposition) {
    ship.orbitAngle = Math.random() * Math.PI * 2;
  }
  ship.velocity.set(0, 0);

  const refillMultiplier = state.visitedPlanets.has(planet.id) ? 0.5 : 1;
  state.visitedPlanets.add(planet.id);
  state.statusText = refillMultiplier < 1 ? 'Orbiting (revisit penalty)' : 'Orbiting';

  const x = planet.x + Math.cos(ship.orbitAngle) * ship.orbitRadius;
  const y = planet.y + Math.sin(ship.orbitAngle) * ship.orbitRadius;
  ship.mesh.position.set(x, y, 2);
}

function launchFromOrbit() {
  if (!ship.inOrbit || state.ended) return;
  const planet = planets.find((p) => p.id === ship.orbitPlanetId);
  if (!planet) return;

  const tangent = new THREE.Vector2(-Math.sin(ship.orbitAngle), Math.cos(ship.orbitAngle));
  const launchSpeed = 230 + planet.gravity * 18;
  ship.velocity.copy(tangent.multiplyScalar(launchSpeed));
  ship.inOrbit = false;
  state.statusText = 'Slingshot flight';
}

function resetRun() {
  state.started = true;
  state.ended = false;
  state.score = 0;
  state.visitedPlanets.clear();
  state.cameraLook.set(0, 0);

  seedPlanets();
  const startPlanet = planets[0];
  state.runStartPlanet = startPlanet.id;

  ship.lifeSupport = 100;
  ship.maxX = startPlanet.x;
  ship.orbitAngle = Math.PI * 1.2;

  orbitShipAround(startPlanet, true);

  menu.classList.add('hidden');
  gameOverPanel.classList.add('hidden');
  hud.classList.remove('hidden');
}

function updateCamera(dt) {
  const panSpeed = 500;
  if (state.keys.has('ArrowUp')) state.cameraLook.y += panSpeed * dt;
  if (state.keys.has('ArrowDown')) state.cameraLook.y -= panSpeed * dt;
  if (state.keys.has('ArrowLeft')) state.cameraLook.x -= panSpeed * dt;
  if (state.keys.has('ArrowRight')) state.cameraLook.x += panSpeed * dt;

  state.cameraLook.x = THREE.MathUtils.clamp(state.cameraLook.x, -800, 800);
  state.cameraLook.y = THREE.MathUtils.clamp(state.cameraLook.y, -500, 500);

  camera.position.x = ship.mesh.position.x + state.cameraLook.x;
  camera.position.y = ship.mesh.position.y + state.cameraLook.y;
}

function updateShip(dt) {
  if (ship.inOrbit) {
    const planet = planets.find((p) => p.id === ship.orbitPlanetId);
    if (!planet) return;

    const orbitSpeed = 0.55 + planet.gravity * 0.055;
    ship.orbitAngle += orbitSpeed * dt;

    ship.mesh.position.x = planet.x + Math.cos(ship.orbitAngle) * ship.orbitRadius;
    ship.mesh.position.y = planet.y + Math.sin(ship.orbitAngle) * ship.orbitRadius;

    const revisitPenalty = state.visitedPlanets.has(planet.id) && planet.id !== state.runStartPlanet ? 0.5 : 1;
    const recharge = (3 + planet.gravity * 0.7) * revisitPenalty;
    ship.lifeSupport = Math.min(100, ship.lifeSupport + recharge * dt);
    state.statusText = revisitPenalty < 1 ? 'Orbiting (slow recharge)' : 'Orbiting';

    const tangentAngle = ship.orbitAngle + Math.PI / 2;
    ship.mesh.rotation.z = tangentAngle;
    return;
  }

  const shipPos = new THREE.Vector2(ship.mesh.position.x, ship.mesh.position.y);
  const accel = new THREE.Vector2();

  for (const planet of planets) {
    const dir = new THREE.Vector2(planet.x - shipPos.x, planet.y - shipPos.y);
    const distSq = Math.max(dir.lengthSq(), 80 * 80);
    const dist = Math.sqrt(distSq);

    const gravityPull = (planet.gravity * 13000) / distSq;
    dir.multiplyScalar(1 / dist);
    accel.addScaledVector(dir, gravityPull);

    if (dist < planet.captureRadius && ship.velocity.length() < 290 + planet.gravity * 8) {
      ship.orbitAngle = Math.atan2(shipPos.y - planet.y, shipPos.x - planet.x);
      orbitShipAround(planet, false);
      return;
    }
  }

  ship.velocity.addScaledVector(accel, dt);
  ship.mesh.position.x += ship.velocity.x * dt;
  ship.mesh.position.y += ship.velocity.y * dt;
  ship.mesh.rotation.z = Math.atan2(ship.velocity.y, ship.velocity.x);

  ship.lifeSupport -= 8 * dt;
  if (ship.lifeSupport <= 0) {
    ship.lifeSupport = 0;
    endRun();
  }
}

function endRun() {
  state.ended = true;
  state.started = false;
  finalScoreEl.textContent = Math.floor(state.score).toString();
  gameOverPanel.classList.remove('hidden');
  hud.classList.add('hidden');
}

function updateScore() {
  ship.maxX = Math.max(ship.maxX, ship.mesh.position.x);
  state.score = Math.max(0, ship.maxX / 100);
  scoreValueEl.textContent = Math.floor(state.score).toString();
  lifeValueEl.textContent = ship.lifeSupport.toFixed(0);
  statusValueEl.textContent = state.statusText ?? (ship.inOrbit ? 'Orbiting' : 'Flight');
}

function loadLeaderboard() {
  const raw = localStorage.getItem(LEADERBOARD_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLeaderboard(entries) {
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries.slice(0, 10)));
}

function renderLeaderboard() {
  const scores = loadLeaderboard();
  leaderboardEl.innerHTML = '';
  if (!scores.length) {
    leaderboardEl.innerHTML = '<li>No runs yet. Be the first pilot.</li>';
    return;
  }

  for (const entry of scores) {
    const li = document.createElement('li');
    li.textContent = `${entry.name} — ${entry.score} ly`;
    leaderboardEl.append(li);
  }
}

function addScoreEntry() {
  const name = (nameInput.value.trim() || 'CAPTAIN').toUpperCase().slice(0, 16);
  const score = Math.floor(state.score);
  const scores = loadLeaderboard();
  scores.push({ name, score });
  scores.sort((a, b) => b.score - a.score);
  saveLeaderboard(scores);
  renderLeaderboard();
  nameInput.value = '';
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);

  const viewSize = 900;
  const aspect = w / h;
  camera.left = (-viewSize * aspect) / 2;
  camera.right = (viewSize * aspect) / 2;
  camera.top = viewSize / 2;
  camera.bottom = -viewSize / 2;
  camera.near = -1000;
  camera.far = 1000;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', resize);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    launchFromOrbit();
  }
  state.keys.add(event.code);
});
window.addEventListener('keyup', (event) => {
  state.keys.delete(event.code);
});

startBtn.addEventListener('click', resetRun);
restartBtn.addEventListener('click', resetRun);
saveScoreBtn.addEventListener('click', addScoreEntry);

renderLeaderboard();
resize();

let prev = performance.now();
function tick(now) {
  const dt = Math.min((now - prev) / 1000, 0.033);
  prev = now;

  if (state.started && !state.ended) {
    ensurePlanetsAhead(ship.mesh.position.x);
    updateShip(dt);
    updateCamera(dt);
    updateScore();
  }

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
