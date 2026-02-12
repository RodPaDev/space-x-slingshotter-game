import * as THREE from 'three';
import { TRAIL_LENGTH } from './constants.js';

let shipGroup;
let trailLine;
let trailGeometry;
let trailPoints = [];

export function createShip(scene) {
  // Remove existing ship if any (game restart)
  if (shipGroup) scene.remove(shipGroup);
  if (trailLine) scene.remove(trailLine);

  shipGroup = new THREE.Group();

  // Ship body - angular shape
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(12, 0);
  bodyShape.lineTo(-8, 7);
  bodyShape.lineTo(-5, 0);
  bodyShape.lineTo(-8, -7);
  bodyShape.closePath();

  const bodyGeo = new THREE.ShapeGeometry(bodyShape);
  const bodyMat = new THREE.MeshBasicMaterial({ color: 0xccddff });
  shipGroup.add(new THREE.Mesh(bodyGeo, bodyMat));

  // Engine glow
  const engineGeo = new THREE.CircleGeometry(3, 8);
  const engineMat = new THREE.MeshBasicMaterial({
    color: 0x4488ff, transparent: true, opacity: 0.6
  });
  const engine = new THREE.Mesh(engineGeo, engineMat);
  engine.position.set(-7, 0, 0);
  engine.name = 'engine';
  shipGroup.add(engine);

  shipGroup.position.z = 5;
  scene.add(shipGroup);

  // Trail line
  const trailPositions = new Float32Array(TRAIL_LENGTH * 3);
  trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));

  const trailMat = new THREE.LineBasicMaterial({
    color: 0x4488ff, transparent: true, opacity: 0.3
  });
  trailLine = new THREE.Line(trailGeometry, trailMat);
  trailLine.position.z = 2;
  scene.add(trailLine);

  trailPoints = [];
}

export function updateShipVisual(x, y, rotation, inOrbit) {
  if (!shipGroup) return;

  shipGroup.position.set(x, y, 5);
  shipGroup.rotation.z = rotation;

  // Engine glow
  const engine = shipGroup.getObjectByName('engine');
  if (engine) {
    engine.material.opacity = inOrbit ? 0.3 : 0.5 + Math.sin(Date.now() * 0.01) * 0.3;
    engine.material.color.setHex(inOrbit ? 0x4488ff : 0xff8844);
  }

  // Trail
  trailPoints.push(new THREE.Vector3(x, y, 2));
  if (trailPoints.length > TRAIL_LENGTH) trailPoints.shift();

  const posArr = trailGeometry.attributes.position.array;
  for (let i = 0; i < TRAIL_LENGTH; i++) {
    if (i < trailPoints.length) {
      posArr[i * 3] = trailPoints[i].x;
      posArr[i * 3 + 1] = trailPoints[i].y;
      posArr[i * 3 + 2] = 2;
    } else {
      posArr[i * 3] = x;
      posArr[i * 3 + 1] = y;
      posArr[i * 3 + 2] = 2;
    }
  }
  trailGeometry.attributes.position.needsUpdate = true;
  trailGeometry.setDrawRange(0, trailPoints.length);
}

export function resetTrail() {
  trailPoints = [];
  if (trailGeometry) {
    const posArr = trailGeometry.attributes.position.array;
    for (let i = 0; i < posArr.length; i++) posArr[i] = 0;
    trailGeometry.attributes.position.needsUpdate = true;
  }
}
