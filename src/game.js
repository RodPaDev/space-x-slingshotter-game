import * as THREE from 'three';
import {
  GRAVITY_CONSTANT, GRAVITY_RANGE, ORBIT_CAPTURE_TOLERANCE,
  SLINGSHOT_BASE_SPEED, SLINGSHOT_GRAVITY_FACTOR, SLINGSHOT_OUTWARD_FACTOR,
  LIFE_SUPPORT_MAX, LIFE_SUPPORT_DRAIN_RATE,
  LIFE_SUPPORT_CHARGE_FACTOR, LIFE_SUPPORT_REVISIT_PENALTY,
  CAMERA_SCROLL_SPEED, CAMERA_MAX_SCROLL, CAMERA_LOOK_AHEAD,
  CAMERA_LERP, CAMERA_RETURN_DAMPING,
  PLANET_GENERATE_AHEAD, PLANET_CLEANUP_BEHIND,
  SCORE_SCALE,
} from './constants.js';
import { getScrollInput } from './input.js';
import { createShip, updateShipVisual, resetTrail } from './ship.js';
import {
  resetPlanets, getPlanets, createStartPlanet,
  ensurePlanetsAhead, cleanupBehind, setOrbitRingOpacity,
} from './planets.js';
import {
  showHUD, hideHUD, updateLifeBar, updateScore,
  setStatus, setPlanetName, showStatusText, setWarning,
} from './hud.js';
import { renderLeaderboardHTML, addEntry } from './leaderboard.js';
import { getScene, getCamera, updateStarParallax, render } from './renderer.js';

// ── State ──
let gameState = 'menu'; // menu | playing | gameover
let shipPos = new THREE.Vector2(0, 0);
let velocity = new THREE.Vector2(0, 0);
let isInOrbit = true;
let currentPlanetId = -1;
let orbitAngle = 0;
let orbitSpeed = 0;
let lifeSupport = LIFE_SUPPORT_MAX;
let score = 0;
let furthestX = 0;
let visitedPlanets = new Set();
let visitedOnEntry = new Map(); // planet.id -> was it already visited when we entered?

let lastLeftPlanetId = -1;     // planet we just slingshot from (skip recapture)
let lastLeftDistance = 0;       // track how far we've gone from it

let cameraOffset = new THREE.Vector2(0, 0);
let cameraTarget = new THREE.Vector2(0, 0);

const clock = new THREE.Clock();

// ── Public ──
export function getState() { return gameState; }

export function startGame() {
  const scene = getScene();

  resetPlanets(scene);
  resetTrail();
  visitedPlanets.clear();
  visitedOnEntry.clear();

  score = 0;
  lifeSupport = LIFE_SUPPORT_MAX;
  furthestX = 0;
  lastLeftPlanetId = -1;
  lastLeftDistance = 0;
  cameraOffset.set(0, 0);
  cameraTarget.set(0, 0);

  // Create ship if first time
  createShip(scene);

  // Start planet
  const start = createStartPlanet(scene);

  // Pre-generate planets ahead
  ensurePlanetsAhead(start.x + 3000, PLANET_GENERATE_AHEAD, scene);

  // Place ship in orbit
  shipPos.set(start.x + start.orbitRadius, start.y);
  enterOrbit(start);

  // UI
  hideAllOverlays();
  showHUD();
  document.getElementById('submitScoreBtn').style.display = '';
  document.getElementById('nameInput').style.display = '';
  document.getElementById('nameInput').value = '';

  gameState = 'playing';
  clock.getDelta(); // reset
}

export function pauseToMenu() {
  if (gameState !== 'playing') return;
  gameState = 'menu';
  hideHUD();
  setWarning(false);
  document.getElementById('menuScreen').classList.add('active');
}

export function onSpaceKey() {
  if (gameState === 'menu') {
    startGame();
  } else if (gameState === 'playing') {
    slingshot();
  }
}

export function onEscKey() {
  if (gameState === 'playing') pauseToMenu();
}

export function backToMenu() {
  hideAllOverlays();
  document.getElementById('menuScreen').classList.add('active');
  gameState = 'menu';
}

export function submitScore() {
  const nameInput = document.getElementById('nameInput');
  const name = nameInput.value.trim() || 'ANONYMOUS';
  addEntry(name, score);
  renderLeaderboardHTML('gameOverLeaderboard');
  document.getElementById('submitScoreBtn').style.display = 'none';
  nameInput.style.display = 'none';
}

// ── Orbit ──
function enterOrbit(planet) {
  currentPlanetId = planet.id;
  isInOrbit = true;

  const dx = shipPos.x - planet.x;
  const dy = shipPos.y - planet.y;
  orbitAngle = Math.atan2(dy, dx);
  orbitSpeed = 0.8 + planet.gravity * 1.2;
  velocity.set(0, 0);

  // Track whether planet was already visited BEFORE this entry
  const wasVisited = visitedPlanets.has(planet.id);
  visitedOnEntry.set(planet.id, wasVisited);
  visitedPlanets.add(planet.id);

  setStatus('IN ORBIT', '#4f4');
  setPlanetName(planet.name);
  setOrbitRingOpacity(planet, 0.2);

  if (wasVisited) {
    showStatusText('REVISITING ' + planet.name + ' (HALF CHARGE)');
  } else {
    showStatusText('ORBITING ' + planet.name);
  }
}

function slingshot() {
  if (!isInOrbit) return;
  const planets = getPlanets();
  const planet = planets.find(p => p.id === currentPlanetId);
  if (!planet) return;

  isInOrbit = false;
  lastLeftPlanetId = planet.id;
  lastLeftDistance = 0;

  // Tangential direction
  const tangentAngle = orbitAngle + Math.PI / 2;
  const speed = (SLINGSHOT_BASE_SPEED + planet.gravity * SLINGSHOT_GRAVITY_FACTOR) * orbitSpeed;

  velocity.set(
    Math.cos(tangentAngle) * speed + Math.cos(orbitAngle) * speed * SLINGSHOT_OUTWARD_FACTOR,
    Math.sin(tangentAngle) * speed + Math.sin(orbitAngle) * speed * SLINGSHOT_OUTWARD_FACTOR,
  );

  setStatus('IN FLIGHT', '#fa4');
  showStatusText('SLINGSHOT!');
  setOrbitRingOpacity(planet, 0.08);
}

// ── Game over ──
function gameOver() {
  gameState = 'gameover';
  hideHUD();
  setWarning(false);
  document.getElementById('finalScore').textContent = score.toFixed(2);
  renderLeaderboardHTML('gameOverLeaderboard');
  document.getElementById('gameOverScreen').classList.add('active');
}

// ── Frame update ──
export function update() {
  // Slow drift for menu background
  if (gameState !== 'playing') {
    const cam = getCamera();
    cam.position.x += 0.3;
    updateStarParallax(cam.position.x, cam.position.y);
    render();
    return;
  }

  const dt = Math.min(clock.getDelta(), 0.05);
  const scene = getScene();
  const cam = getCamera();
  const planets = getPlanets();

  // ── Camera scroll ──
  const scroll = getScrollInput();
  if (scroll.left)  cameraTarget.x -= CAMERA_SCROLL_SPEED * dt;
  if (scroll.right) cameraTarget.x += CAMERA_SCROLL_SPEED * dt;
  if (scroll.up)    cameraTarget.y += CAMERA_SCROLL_SPEED * dt;
  if (scroll.down)  cameraTarget.y -= CAMERA_SCROLL_SPEED * dt;

  cameraTarget.x = Math.max(-CAMERA_MAX_SCROLL, Math.min(CAMERA_MAX_SCROLL, cameraTarget.x));
  cameraTarget.y = Math.max(-CAMERA_MAX_SCROLL, Math.min(CAMERA_MAX_SCROLL, cameraTarget.y));

  if (!scroll.left && !scroll.right) cameraTarget.x *= CAMERA_RETURN_DAMPING;
  if (!scroll.up && !scroll.down)    cameraTarget.y *= CAMERA_RETURN_DAMPING;

  cameraOffset.lerp(cameraTarget, CAMERA_LERP);

  // ── Ship logic ──
  if (isInOrbit) {
    const planet = planets.find(p => p.id === currentPlanetId);
    if (planet) {
      orbitAngle += orbitSpeed * dt;
      shipPos.x = planet.x + Math.cos(orbitAngle) * planet.orbitRadius;
      shipPos.y = planet.y + Math.sin(orbitAngle) * planet.orbitRadius;

      // Recharge life support
      const wasVisitedOnEntry = visitedOnEntry.get(planet.id) || false;
      const chargeRate = planet.gravity * LIFE_SUPPORT_CHARGE_FACTOR;
      const multiplier = wasVisitedOnEntry ? LIFE_SUPPORT_REVISIT_PENALTY : 1.0;
      lifeSupport = Math.min(LIFE_SUPPORT_MAX, lifeSupport + chargeRate * multiplier * dt);
    }
  } else {
    // Gravity from all planets
    for (const p of planets) {
      const dx = p.x - shipPos.x;
      const dy = p.y - shipPos.y;
      const distSq = dx * dx + dy * dy;
      const dist = Math.sqrt(distSq);

      if (dist > p.radius && dist < GRAVITY_RANGE) {
        const force = (p.gravity * GRAVITY_CONSTANT) / distSq;
        velocity.x += (dx / dist) * force * dt * 60;
        velocity.y += (dy / dist) * force * dt * 60;
      }

      // Clear the "just left" flag once we're far enough away
      if (p.id === lastLeftPlanetId) {
        lastLeftDistance = Math.max(lastLeftDistance, dist);
        if (lastLeftDistance > p.orbitRadius * 2) {
          lastLeftPlanetId = -1;
        }
      }

      // Orbit capture (skip the planet we just slingshot from)
      if (p.id !== lastLeftPlanetId && dist < p.orbitRadius + ORBIT_CAPTURE_TOLERANCE && dist > p.radius) {
        enterOrbit(p);
        break;
      }

      // Crash
      if (dist < p.radius) {
        showStatusText('CRASHED INTO ' + p.name);
        gameOver();
        return;
      }
    }

    // Move
    shipPos.x += velocity.x * dt * 60;
    shipPos.y += velocity.y * dt * 60;

    // Drain life support
    lifeSupport -= LIFE_SUPPORT_DRAIN_RATE * dt;
    if (lifeSupport <= 0) {
      lifeSupport = 0;
      showStatusText('LIFE SUPPORT FAILED');
      gameOver();
      return;
    }
  }

  // ── Scoring (forward progress) ──
  if (shipPos.x > furthestX) {
    score += (shipPos.x - furthestX) * SCORE_SCALE;
    furthestX = shipPos.x;
  }

  // ── Ship visual ──
  let rotation;
  if (isInOrbit) {
    rotation = orbitAngle + Math.PI / 2;
  } else {
    rotation = Math.atan2(velocity.y, velocity.x);
  }
  updateShipVisual(shipPos.x, shipPos.y, rotation, isInOrbit);

  // ── HUD ──
  updateScore(score);
  updateLifeBar(lifeSupport);
  setWarning(lifeSupport < 25 && !isInOrbit);

  if (!isInOrbit && lifeSupport < 25) {
    setStatus('CRITICAL', '#f44');
  } else if (!isInOrbit) {
    setStatus('IN FLIGHT', '#fa4');
  }

  // ── Camera ──
  cam.position.x = shipPos.x + cameraOffset.x + CAMERA_LOOK_AHEAD;
  cam.position.y = shipPos.y + cameraOffset.y;
  updateStarParallax(cam.position.x, cam.position.y);

  // ── Planet management ──
  const cameraRight = cam.position.x + window.innerWidth / 2;
  const cameraLeft = cam.position.x - window.innerWidth / 2;
  ensurePlanetsAhead(cameraRight, PLANET_GENERATE_AHEAD, scene);
  cleanupBehind(cameraLeft - PLANET_CLEANUP_BEHIND, currentPlanetId, scene);

  render();
}

// ── Helpers ──
function hideAllOverlays() {
  document.getElementById('menuScreen').classList.remove('active');
  document.getElementById('gameOverScreen').classList.remove('active');
  document.getElementById('leaderboardScreen').classList.remove('active');
}

