import { ArenaMap, Obstacle, Vector2 } from './types';
import { GAME_CONFIG } from './config';

const W = GAME_CONFIG.ARENA_WIDTH; // 1800
const H = GAME_CONFIG.ARENA_HEIGHT; // 1200
const WALL_THICKNESS = 30;

// ==========================================
// MAP 1: DERB HABA (Medina Quarter)
// ==========================================
export const DERB_HABA_MAP: ArenaMap = {
  id: 'derb_haba',
  name: 'Derb HaBa (Medina Quarter)',
  description: 'Traditional winding Medina alleys with a central marble fountain & busy spice stalls.',
  theme: 'medina',
  width: W,
  height: H,
  obstacles: [
    // Outer perimeter walls
    { id: 'wall_top', x: W / 2, y: WALL_THICKNESS / 2, width: W, height: WALL_THICKNESS, type: 'wall' },
    { id: 'wall_bottom', x: W / 2, y: H - WALL_THICKNESS / 2, width: W, height: WALL_THICKNESS, type: 'wall' },
    { id: 'wall_left', x: WALL_THICKNESS / 2, y: H / 2, width: WALL_THICKNESS, height: H, type: 'wall' },
    { id: 'wall_right', x: W - WALL_THICKNESS / 2, y: H / 2, width: WALL_THICKNESS, height: H, type: 'wall' },

    // Central Medina Courtyard - Fountain
    { id: 'fountain_center', x: W / 2, y: H / 2, width: 110, height: 110, type: 'fountain' },

    // Top-Left Riad Partition
    { id: 'wall_tl_1', x: 380, y: 300, width: 260, height: 36, type: 'wall' },
    { id: 'wall_tl_2', x: 260, y: 440, width: 36, height: 260, type: 'wall' },

    // Top-Right Bazaar Stalls & Alley
    { id: 'wall_tr_1', x: W - 380, y: 300, width: 260, height: 36, type: 'wall' },
    { id: 'wall_tr_2', x: W - 260, y: 440, width: 36, height: 260, type: 'wall' },

    // Bottom-Left Archway & Corner Passage
    { id: 'wall_bl_1', x: 380, y: H - 300, width: 260, height: 36, type: 'wall' },
    { id: 'wall_bl_2', x: 260, y: H - 440, width: 36, height: 260, type: 'wall' },

    // Bottom-Right Spice Market Corner
    { id: 'wall_br_1', x: W - 380, y: H - 300, width: 260, height: 36, type: 'wall' },
    { id: 'wall_br_2', x: W - 260, y: H - 440, width: 36, height: 260, type: 'wall' },

    // Inner Alley Partitions
    { id: 'wall_mid_top', x: W / 2, y: 220, width: 36, height: 180, type: 'wall' },
    { id: 'wall_mid_bottom', x: W / 2, y: H - 220, width: 36, height: 180, type: 'wall' },
    { id: 'wall_mid_left', x: 520, y: H / 2, width: 180, height: 36, type: 'wall' },
    { id: 'wall_mid_right', x: W - 520, y: H / 2, width: 180, height: 36, type: 'wall' },

    // Market Stalls (Spices, Pottery, Textiles)
    { id: 'stall_1', x: 580, y: 240, width: 90, height: 60, type: 'stall' },
    { id: 'stall_2', x: W - 580, y: 240, width: 90, height: 60, type: 'stall' },
    { id: 'stall_3', x: 580, y: H - 240, width: 90, height: 60, type: 'stall' },
    { id: 'stall_4', x: W - 580, y: H - 240, width: 90, height: 60, type: 'stall' },

    // Crates & Barrels
    { id: 'crate_1', x: 740, y: 440, width: 50, height: 50, type: 'crate' },
    { id: 'barrel_1', x: 800, y: 440, width: 40, height: 40, type: 'barrel' },
    { id: 'crate_2', x: W - 740, y: 440, width: 50, height: 50, type: 'crate' },
    { id: 'barrel_2', x: W - 800, y: 440, width: 40, height: 40, type: 'barrel' },
    { id: 'crate_3', x: 740, y: H - 440, width: 50, height: 50, type: 'crate' },
    { id: 'barrel_3', x: 800, y: H - 440, width: 40, height: 40, type: 'barrel' },
    { id: 'crate_4', x: W - 740, y: H - 440, width: 50, height: 50, type: 'crate' },
    { id: 'barrel_4', x: W - 800, y: H - 440, width: 40, height: 40, type: 'barrel' },

    // Carpets (walkable)
    { id: 'carpet_center', x: W / 2, y: H / 2, width: 340, height: 340, type: 'carpet', isWalkable: true },
    { id: 'carpet_tl', x: 220, y: 200, width: 140, height: 100, type: 'carpet', isWalkable: true },
    { id: 'carpet_tr', x: W - 220, y: 200, width: 140, height: 100, type: 'carpet', isWalkable: true },
    { id: 'carpet_bl', x: 220, y: H - 200, width: 140, height: 100, type: 'carpet', isWalkable: true },
    { id: 'carpet_br', x: W - 220, y: H - 200, width: 140, height: 100, type: 'carpet', isWalkable: true }
  ],
  spawnPoints: [
    { x: 160, y: 160 },
    { x: W - 160, y: 160 },
    { x: 160, y: H - 160 },
    { x: W - 160, y: H - 160 },
    { x: W / 2, y: 120 },
    { x: W / 2, y: H - 120 },
    { x: 140, y: H / 2 },
    { x: W - 140, y: H / 2 },
    { x: 420, y: 420 },
    { x: W - 420, y: 420 },
    { x: 420, y: H - 420 },
    { x: W - 420, y: H - 420 }
  ],
  powerUpSpawnPoints: [
    { x: W / 2, y: 360 },
    { x: W / 2, y: H - 360 },
    { x: 380, y: H / 2 },
    { x: W - 380, y: H / 2 },
    { x: 220, y: 220 },
    { x: W - 220, y: 220 },
    { x: 220, y: H - 220 },
    { x: W - 220, y: H - 220 }
  ]
};

// ==========================================
// MAP 2: KASBAH ROYALE (Fortress Citadel)
// ==========================================
export const KASBAH_ROYALE_MAP: ArenaMap = {
  id: 'kasbah_royale',
  name: 'Kasbah Royale (Fortress Citadel)',
  description: 'Ancient red clay stronghold with 4 defensive bastion towers & grand central arena.',
  theme: 'kasbah',
  width: W,
  height: H,
  obstacles: [
    // Outer perimeter walls
    { id: 'k_wall_top', x: W / 2, y: WALL_THICKNESS / 2, width: W, height: WALL_THICKNESS, type: 'wall' },
    { id: 'k_wall_bottom', x: W / 2, y: H - WALL_THICKNESS / 2, width: W, height: WALL_THICKNESS, type: 'wall' },
    { id: 'k_wall_left', x: WALL_THICKNESS / 2, y: H / 2, width: WALL_THICKNESS, height: H, type: 'wall' },
    { id: 'k_wall_right', x: W - WALL_THICKNESS / 2, y: H / 2, width: WALL_THICKNESS, height: H, type: 'wall' },

    // 4 Corner Fortress Bastion Towers (large square obstacles)
    { id: 'tower_tl', x: 220, y: 220, width: 140, height: 140, type: 'wall' },
    { id: 'tower_tr', x: W - 220, y: 220, width: 140, height: 140, type: 'wall' },
    { id: 'tower_bl', x: 220, y: H - 220, width: 140, height: 140, type: 'wall' },
    { id: 'tower_br', x: W - 220, y: H - 220, width: 140, height: 140, type: 'wall' },

    // Rampart Gateways (Left & Right corridors)
    { id: 'rampart_l1', x: 420, y: H / 2 - 120, width: 40, height: 200, type: 'wall' },
    { id: 'rampart_l2', x: 420, y: H / 2 + 120, width: 40, height: 200, type: 'wall' },
    { id: 'rampart_r1', x: W - 420, y: H / 2 - 120, width: 40, height: 200, type: 'wall' },
    { id: 'rampart_r2', x: W - 420, y: H / 2 + 120, width: 40, height: 200, type: 'wall' },

    // Royal Twin Pillars in Center
    { id: 'pillar_c1', x: W / 2 - 150, y: H / 2, width: 80, height: 80, type: 'fountain' },
    { id: 'pillar_c2', x: W / 2 + 150, y: H / 2, width: 80, height: 80, type: 'fountain' },

    // Defense Barricades & Crates
    { id: 'k_crate_1', x: W / 2, y: 260, width: 60, height: 60, type: 'crate' },
    { id: 'k_crate_2', x: W / 2, y: H - 260, width: 60, height: 60, type: 'crate' },
    { id: 'k_barrel_1', x: 620, y: 340, width: 45, height: 45, type: 'barrel' },
    { id: 'k_barrel_2', x: W - 620, y: 340, width: 45, height: 45, type: 'barrel' },
    { id: 'k_barrel_3', x: 620, y: H - 340, width: 45, height: 45, type: 'barrel' },
    { id: 'k_barrel_4', x: W - 620, y: H - 340, width: 45, height: 45, type: 'barrel' },

    // Royal Carpet Runway (walkable)
    { id: 'k_carpet_runway', x: W / 2, y: H / 2, width: 600, height: 180, type: 'carpet', isWalkable: true }
  ],
  spawnPoints: [
    { x: 180, y: H / 2 },
    { x: W - 180, y: H / 2 },
    { x: W / 2, y: 160 },
    { x: W / 2, y: H - 160 },
    { x: 380, y: 200 },
    { x: W - 380, y: 200 },
    { x: 380, y: H - 200 },
    { x: W - 380, y: H - 200 }
  ],
  powerUpSpawnPoints: [
    { x: W / 2, y: H / 2 },
    { x: 220, y: 400 },
    { x: W - 220, y: 400 },
    { x: 220, y: H - 400 },
    { x: W - 220, y: H - 400 }
  ]
};

// ==========================================
// MAP 3: SAHARA OASIS (Desert Outpost)
// ==========================================
export const SAHARA_OASIS_MAP: ArenaMap = {
  id: 'sahara_oasis',
  name: 'Sahara Oasis (Desert Outpost)',
  description: 'Wide sandy dunes with palm shade, nomad Bedouin tents & dual crystal oasis ponds.',
  theme: 'desert',
  width: W,
  height: H,
  obstacles: [
    // Outer perimeter walls (sand borders)
    { id: 's_wall_top', x: W / 2, y: WALL_THICKNESS / 2, width: W, height: WALL_THICKNESS, type: 'wall' },
    { id: 's_wall_bottom', x: W / 2, y: H - WALL_THICKNESS / 2, width: W, height: WALL_THICKNESS, type: 'wall' },
    { id: 's_wall_left', x: WALL_THICKNESS / 2, y: H / 2, width: WALL_THICKNESS, height: H, type: 'wall' },
    { id: 's_wall_right', x: W - WALL_THICKNESS / 2, y: H / 2, width: WALL_THICKNESS, height: H, type: 'wall' },

    // Dual Oasis Pools (Fountains)
    { id: 'oasis_pool_1', x: W / 2 - 240, y: H / 2, width: 140, height: 140, type: 'fountain' },
    { id: 'oasis_pool_2', x: W / 2 + 240, y: H / 2, width: 140, height: 140, type: 'fountain' },

    // Bedouin Tents (Stalls)
    { id: 'tent_top', x: W / 2, y: 240, width: 180, height: 100, type: 'stall' },
    { id: 'tent_bottom', x: W / 2, y: H - 240, width: 180, height: 100, type: 'stall' },
    { id: 'tent_left', x: 280, y: H / 2, width: 100, height: 160, type: 'stall' },
    { id: 'tent_right', x: W - 280, y: H / 2, width: 100, height: 160, type: 'stall' },

    // Clay Pots & Water Barrels
    { id: 's_barrel_1', x: W / 2 - 80, y: H / 2 - 160, width: 45, height: 45, type: 'barrel' },
    { id: 's_barrel_2', x: W / 2 + 80, y: H / 2 - 160, width: 45, height: 45, type: 'barrel' },
    { id: 's_barrel_3', x: W / 2 - 80, y: H / 2 + 160, width: 45, height: 45, type: 'barrel' },
    { id: 's_barrel_4', x: W / 2 + 80, y: H / 2 + 160, width: 45, height: 45, type: 'barrel' },

    // Nomad Carpets
    { id: 's_carpet_1', x: W / 2, y: H / 2, width: 220, height: 220, type: 'carpet', isWalkable: true },
    { id: 's_carpet_2', x: 280, y: 240, width: 120, height: 90, type: 'carpet', isWalkable: true },
    { id: 's_carpet_3', x: W - 280, y: 240, width: 120, height: 90, type: 'carpet', isWalkable: true }
  ],
  spawnPoints: [
    { x: 180, y: 180 },
    { x: W - 180, y: 180 },
    { x: 180, y: H - 180 },
    { x: W - 180, y: H - 180 },
    { x: W / 2, y: 140 },
    { x: W / 2, y: H - 140 }
  ],
  powerUpSpawnPoints: [
    { x: W / 2, y: H / 2 },
    { x: 440, y: 240 },
    { x: W - 440, y: 240 },
    { x: 440, y: H - 240 },
    { x: W - 440, y: H - 240 }
  ]
};

// ==========================================
// MAP 4: CHEFCHAOUEN BLUE MAZE
// ==========================================
export const CHEFCHAOUEN_MAZE_MAP: ArenaMap = {
  id: 'chefchaouen_maze',
  name: 'Chefchaouen Blue Maze',
  description: 'The famous blue city with tight corners & high walls built for intense trick-shot ricochets.',
  theme: 'blue',
  width: W,
  height: H,
  obstacles: [
    // Outer perimeter walls
    { id: 'c_wall_top', x: W / 2, y: WALL_THICKNESS / 2, width: W, height: WALL_THICKNESS, type: 'wall' },
    { id: 'c_wall_bottom', x: W / 2, y: H - WALL_THICKNESS / 2, width: W, height: WALL_THICKNESS, type: 'wall' },
    { id: 'c_wall_left', x: WALL_THICKNESS / 2, y: H / 2, width: WALL_THICKNESS, height: H, type: 'wall' },
    { id: 'c_wall_right', x: W - WALL_THICKNESS / 2, y: H / 2, width: WALL_THICKNESS, height: H, type: 'wall' },

    // Maze Wall Partitions
    { id: 'maze_h1', x: 450, y: 340, width: 340, height: 36, type: 'wall' },
    { id: 'maze_h2', x: W - 450, y: 340, width: 340, height: 36, type: 'wall' },
    { id: 'maze_h3', x: 450, y: H - 340, width: 340, height: 36, type: 'wall' },
    { id: 'maze_h4', x: W - 450, y: H - 340, width: 340, height: 36, type: 'wall' },

    { id: 'maze_v1', x: 620, y: H / 2, width: 36, height: 260, type: 'wall' },
    { id: 'maze_v2', x: W - 620, y: H / 2, width: 36, height: 260, type: 'wall' },
    { id: 'maze_c_top', x: W / 2, y: 220, width: 36, height: 180, type: 'wall' },
    { id: 'maze_c_bottom', x: W / 2, y: H - 220, width: 36, height: 180, type: 'wall' },

    // Blue City Central Well
    { id: 'blue_well', x: W / 2, y: H / 2, width: 90, height: 90, type: 'fountain' },

    // Pots & Crates
    { id: 'c_crate_1', x: 300, y: H / 2, width: 50, height: 50, type: 'crate' },
    { id: 'c_crate_2', x: W - 300, y: H / 2, width: 50, height: 50, type: 'crate' },

    // Blue decorative carpets
    { id: 'c_carpet_1', x: W / 2, y: H / 2, width: 280, height: 280, type: 'carpet', isWalkable: true }
  ],
  spawnPoints: [
    { x: 180, y: 180 },
    { x: W - 180, y: 180 },
    { x: 180, y: H - 180 },
    { x: W - 180, y: H - 180 },
    { x: W / 2, y: 440 },
    { x: W / 2, y: H - 440 }
  ],
  powerUpSpawnPoints: [
    { x: W / 2, y: 340 },
    { x: W / 2, y: H - 340 },
    { x: 300, y: 300 },
    { x: W - 300, y: 300 }
  ]
};

export const MAPS: Record<string, ArenaMap> = {
  derb_haba: DERB_HABA_MAP,
  kasbah_royale: KASBAH_ROYALE_MAP,
  sahara_oasis: SAHARA_OASIS_MAP,
  chefchaouen_maze: CHEFCHAOUEN_MAZE_MAP
};
