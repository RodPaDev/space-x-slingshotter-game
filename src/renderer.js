import * as THREE from 'three';

let scene, camera, renderer;
let starField;

export function initRenderer() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000510);

  camera = new THREE.OrthographicCamera(
    -window.innerWidth / 2, window.innerWidth / 2,
    window.innerHeight / 2, -window.innerHeight / 2,
    0.1, 1000
  );
  camera.position.z = 100;

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  document.body.insertBefore(renderer.domElement, document.body.firstChild);

  window.addEventListener('resize', () => {
    camera.left = -window.innerWidth / 2;
    camera.right = window.innerWidth / 2;
    camera.top = window.innerHeight / 2;
    camera.bottom = -window.innerHeight / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  createStarfield();
  return { scene, camera, renderer };
}

function createStarfield() {
  const count = 600;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 4000;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 3000;
    positions[i * 3 + 2] = -10;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xffffff, size: 1.5, sizeAttenuation: false,
    transparent: true, opacity: 0.7
  });
  starField = new THREE.Points(geo, mat);
  scene.add(starField);
}

export function updateStarParallax(camX, camY) {
  if (starField) {
    starField.position.x = camX * 0.8;
    starField.position.y = camY * 0.8;
  }
}

export function render() {
  renderer.render(scene, camera);
}

export function getScene() { return scene; }
export function getCamera() { return camera; }
