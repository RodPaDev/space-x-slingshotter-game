import * as THREE from 'three';
import {
  PLANET_COLORS, PLANET_NAMES,
  PLANET_SPACING_MIN, PLANET_SPACING_MAX,
  PLANET_Y_SPREAD, PLANET_MIN_Y_GAP,
} from './constants.js';

let planets = [];
let nextPlanetX = 0;
let idCounter = 0;

export function resetPlanets(scene) {
  for (const p of planets) {
    if (p.mesh) scene.remove(p.mesh);
  }
  planets = [];
  nextPlanetX = 0;
  idCounter = 0;
}

export function getPlanets() {
  return planets;
}

export function createStartPlanet(scene) {
  const p = makePlanet(0, 0, 0.7, scene);
  planets.push(p);
  return p;
}

function makePlanet(x, y, gravityOverride, scene) {
  const id = idCounter++;
  const gravity = gravityOverride ?? (0.3 + Math.random() * 0.9);
  const radius = 20 + gravity * 35;
  const orbitRadius = radius + 20 + gravity * 15;
  const color = PLANET_COLORS[id % PLANET_COLORS.length];
  const nameBase = PLANET_NAMES[id % PLANET_NAMES.length];
  const name = id >= PLANET_NAMES.length
    ? nameBase + '-' + Math.floor(id / PLANET_NAMES.length)
    : nameBase;

  const planet = { id, x, y, radius, gravity, orbitRadius, color, name, mesh: null };
  buildPlanetMesh(planet, scene);
  return planet;
}

function buildPlanetMesh(planet, scene) {
  const group = new THREE.Group();

  // Atmosphere glow
  const glowGeo = new THREE.CircleGeometry(planet.radius * 1.8, 32);
  const glowMat = new THREE.MeshBasicMaterial({
    color: planet.color, transparent: true, opacity: 0.06
  });
  group.add(new THREE.Mesh(glowGeo, glowMat));

  // Orbit ring
  const ringGeo = new THREE.RingGeometry(planet.orbitRadius - 1, planet.orbitRadius + 1, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: planet.color, transparent: true, opacity: 0.08, side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.name = 'orbitRing';
  group.add(ring);

  // Planet surface
  const planetGeo = new THREE.CircleGeometry(planet.radius, 32);
  const planetMat = new THREE.MeshBasicMaterial({ color: planet.color });
  group.add(new THREE.Mesh(planetGeo, planetMat));

  // Surface detail
  const detailCount = Math.floor(planet.radius / 8) + 2;
  for (let i = 0; i < detailCount; i++) {
    const dRadius = planet.radius * (0.1 + Math.random() * 0.2);
    const dAngle = Math.random() * Math.PI * 2;
    const dDist = Math.random() * planet.radius * 0.6;
    const dGeo = new THREE.CircleGeometry(dRadius, 16);
    const dMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(planet.color).multiplyScalar(0.7),
      transparent: true, opacity: 0.3
    });
    const d = new THREE.Mesh(dGeo, dMat);
    d.position.set(Math.cos(dAngle) * dDist, Math.sin(dAngle) * dDist, 0.1);
    group.add(d);
  }

  // Name label
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = '24px Courier New';
  ctx.fillStyle = '#' + planet.color.toString(16).padStart(6, '0');
  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.5;
  ctx.fillText(planet.name, 128, 40);
  const texture = new THREE.CanvasTexture(canvas);
  const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(120, 30, 1);
  sprite.position.set(0, -planet.radius - 20, 1);
  group.add(sprite);

  // Gravity indicator - faint ring showing strength
  const indicatorGeo = new THREE.RingGeometry(
    planet.radius + 4, planet.radius + 5, 32
  );
  const indicatorMat = new THREE.MeshBasicMaterial({
    color: planet.color, transparent: true,
    opacity: 0.04 + planet.gravity * 0.08,
    side: THREE.DoubleSide
  });
  group.add(new THREE.Mesh(indicatorGeo, indicatorMat));

  group.position.set(planet.x, planet.y, 0);
  scene.add(group);
  planet.mesh = group;
}

export function generateCluster(scene) {
  const spacing = PLANET_SPACING_MIN + Math.random() * (PLANET_SPACING_MAX - PLANET_SPACING_MIN);
  const newX = nextPlanetX + spacing;

  // 1-3 planets at varying Y positions
  const count = Math.random() < 0.35 ? 3 : (Math.random() < 0.5 ? 2 : 1);
  const usedY = [];

  for (let i = 0; i < count; i++) {
    let y;
    let attempts = 0;
    do {
      y = (Math.random() - 0.5) * PLANET_Y_SPREAD;
      attempts++;
    } while (usedY.some(uy => Math.abs(uy - y) < PLANET_MIN_Y_GAP) && attempts < 20);

    usedY.push(y);
    const p = makePlanet(newX, y, null, scene);
    planets.push(p);
  }

  nextPlanetX = newX;
}

export function ensurePlanetsAhead(cameraRight, buffer, scene) {
  while (nextPlanetX < cameraRight + buffer) {
    generateCluster(scene);
  }
}

export function cleanupBehind(cameraLeft, currentPlanetId, scene) {
  planets = planets.filter(p => {
    if (p.x < cameraLeft && p.id !== currentPlanetId) {
      if (p.mesh) scene.remove(p.mesh);
      return false;
    }
    return true;
  });
}

export function setOrbitRingOpacity(planet, opacity) {
  if (!planet.mesh) return;
  const ring = planet.mesh.getObjectByName('orbitRing');
  if (ring) ring.material.opacity = opacity;
}
