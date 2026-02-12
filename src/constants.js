// Planet visual data
export const PLANET_COLORS = [
  0x4488ff, 0xff6644, 0x44ff88, 0xffaa22, 0xaa44ff,
  0xff4488, 0x44ffff, 0xff8844, 0x88ff44, 0xffff44,
  0x66aaff, 0xff8866, 0xaaff66, 0xffcc44, 0xcc66ff,
];

export const PLANET_NAMES = [
  'TERRA', 'PYROS', 'VERDANT', 'AURUM', 'NEBULA',
  'CORAL', 'GLACIUS', 'EMBER', 'FLORA', 'SOLARA',
  'DRIFT', 'CYGNUS', 'ASTER', 'VOIDUS', 'LUMEN',
  'CRUX', 'ZENITH', 'NOVA', 'DUSK', 'APEX',
];

// Ship trail
export const TRAIL_LENGTH = 80;

// Physics
export const GRAVITY_CONSTANT = 150;
export const GRAVITY_RANGE = 500;
export const ORBIT_CAPTURE_TOLERANCE = 15;
export const SLINGSHOT_BASE_SPEED = 3.5;
export const SLINGSHOT_GRAVITY_FACTOR = 3.0;
export const SLINGSHOT_OUTWARD_FACTOR = 0.3;

// Life support
export const LIFE_SUPPORT_MAX = 100;
export const LIFE_SUPPORT_DRAIN_RATE = 10;       // per second when in flight
export const LIFE_SUPPORT_CHARGE_FACTOR = 25;     // multiplied by gravity
export const LIFE_SUPPORT_REVISIT_PENALTY = 0.5;  // half charge for revisited planets

// Camera
export const CAMERA_SCROLL_SPEED = 400;
export const CAMERA_MAX_SCROLL = 350;
export const CAMERA_LOOK_AHEAD = 120;
export const CAMERA_LERP = 0.1;
export const CAMERA_RETURN_DAMPING = 0.95;

// Planet generation
export const PLANET_SPACING_MIN = 260;
export const PLANET_SPACING_MAX = 380;
export const PLANET_Y_SPREAD = 500;
export const PLANET_MIN_Y_GAP = 150;
export const PLANET_GENERATE_AHEAD = 1200;
export const PLANET_CLEANUP_BEHIND = 600;

// Scoring
export const SCORE_SCALE = 0.005; // pixels to "lightyears"
