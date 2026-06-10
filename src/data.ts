/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EnemyType, SpawnPatternGroup, Stage, PowerUpType } from './types';

// Baseline Upgrades available in the Hangar (Garage)
export interface BaseUpgrade {
  name: string;
  description: string;
  maxLevel: number;
  costs: number[]; // Index maps to cost for (level + 1)
  multiplierPerLevel: number;
}

export const BASELINE_UPGRADES: Record<string, BaseUpgrade> = {
  maxHealth: {
    name: 'シップ耐久度 (HEALTH)',
    description: '最大HPレベルを増加させ、より多くの被弾に耐えられるようにします。',
    maxLevel: 5,
    costs: [250, 500, 800, 1200, 2000],
    multiplierPerLevel: 1 // Add 1 HP per level (default is 3)
  },
  engineSpeed: {
    name: '推進ブースター (ENGINE SPEED)',
    description: '基本移動速度を上昇させて、敵の猛攻を回避しやすくします。',
    maxLevel: 5,
    costs: [150, 300, 550, 900, 1400],
    multiplierPerLevel: 0.5 // Add 0.5 speed units per level (default is 4.5)
  },
  shieldCapacity: {
    name: '初期バリア展開 (INITIAL SHIELD)',
    description: '出撃時に最初から展開されているシールドバリアの枚数を増やします。',
    maxLevel: 3,
    costs: [400, 800, 1500],
    multiplierPerLevel: 1 // Add 1 starting shield per level (default is 0)
  }
};

// All Enemy Stats
export interface EnemyPreset {
  type: EnemyType;
  width: number;
  height: number;
  health: number;
  points: number;
  color: string;
  fireCooldown: number; // in game frames (60fps)
}

export const ENEMY_PRESETS: Record<EnemyType, EnemyPreset> = {
  [EnemyType.METEOR_SMALL]: {
    type: EnemyType.METEOR_SMALL,
    width: 24,
    height: 24,
    health: 3.0,
    points: 10,
    color: '#8A7A70',
    fireCooldown: 999999 // doesn't fire
  },
  [EnemyType.METEOR_LARGE]: {
    type: EnemyType.METEOR_LARGE,
    width: 48,
    height: 48,
    health: 12.0,
    points: 40,
    color: '#655A52',
    fireCooldown: 999999 // doesn't fire (splits on death!)
  },
  [EnemyType.SCOUT]: {
    type: EnemyType.SCOUT,
    width: 24,
    height: 18,
    health: 1.5,
    points: 20,
    color: '#4ADE80', // Vibrant Neon Green
    fireCooldown: 80 // fires slow straight shot (50% faster, every ~1.33s)
  },
  [EnemyType.FIGHTER]: {
    type: EnemyType.FIGHTER,
    width: 32,
    height: 26,
    health: 4.5,
    points: 50,
    color: '#F43F5E', // Vivid Soft Red
    fireCooldown: 60 // fires aimed shot (50% faster, every 1.0s)
  },
  [EnemyType.KAMIKAZE]: {
    type: EnemyType.KAMIKAZE,
    width: 22,
    height: 22,
    health: 1.5,
    points: 30,
    color: '#FB923C', // Neon Amber Orange
    fireCooldown: 999999 // Rams only!
  },
  [EnemyType.DREADNOUGHT_TURRET]: {
    type: EnemyType.DREADNOUGHT_TURRET,
    width: 36,
    height: 36,
    health: 18.0,
    points: 120,
    color: '#A855F7', // Cyber Purple
    fireCooldown: 90 // fires circular fan shot much more frequently
  },
  [EnemyType.ZIGZAGGER]: {
    type: EnemyType.ZIGZAGGER,
    width: 26,
    height: 22,
    health: 3.0,
    points: 40,
    color: '#06B6D4', // Cyan Wave
    fireCooldown: 70
  },
  [EnemyType.ORGANIC_SWARMER]: {
    type: EnemyType.ORGANIC_SWARMER,
    width: 20,
    height: 20,
    health: 2.5,
    points: 25,
    color: '#F59E0B',
    fireCooldown: 90
  },
  [EnemyType.BOSS_S1]: {
    type: EnemyType.BOSS_S1,
    width: 90,
    height: 90,
    health: 180.0, // increased from 120
    points: 1000,
    color: '#3B82F6', // Luminous Electric Blue
    fireCooldown: 50
  },
  [EnemyType.BOSS_S2]: {
    type: EnemyType.BOSS_S2,
    width: 100,
    height: 120,
    health: 360.0, // increased from 240
    points: 2000,
    color: '#10B981', // Bio Toxic Green
    fireCooldown: 55
  },
  [EnemyType.BOSS_S3]: {
    type: EnemyType.BOSS_S3,
    width: 160,
    height: 180,
    health: 800.0, // increased from 500
    points: 5000,
    color: '#E11D48', // Ultimate Crimson Dread
    fireCooldown: 40
  }
};

// Stages Config
// Stage durations in ticks (1 tick = 16.6ms at 60fps). 
// 1200 ticks = ~20 seconds of regular flyby before boss warning trigger!
export const STAGE_LIST: Stage[] = [
  {
    number: 1,
    name: "隕石帯を突破せよ (METEOR DISC)",
    themeColor: "from-blue-900/35 to-slate-950",
    description: "宇宙のアステロイドベルトに突入。流星群の岩石を粉砕し、偵察小隊を殲滅せよ！",
    duration: 1000,
    bossSpawned: false,
    bossDefeated: false,
    spawnPatterns: [
      {
        timeOffset: 60,
        enemies: [
          { type: EnemyType.METEOR_LARGE, yPercent: 20 },
          { type: EnemyType.METEOR_SMALL, yPercent: 40 },
          { type: EnemyType.METEOR_SMALL, yPercent: 70 }
        ]
      },
      {
        timeOffset: 180,
        enemies: [
          { type: EnemyType.SCOUT, yPercent: 30, count: 3, delay: 25 },
          { type: EnemyType.SCOUT, yPercent: 60, count: 2, delay: 35 }
        ]
      },
      {
        timeOffset: 320,
        enemies: [
          { type: EnemyType.METEOR_LARGE, yPercent: 50 },
          { type: EnemyType.KAMIKAZE, yPercent: 15 },
          { type: EnemyType.KAMIKAZE, yPercent: 85 }
        ]
      },
      {
        timeOffset: 460,
        enemies: [
          { type: EnemyType.FIGHTER, yPercent: 25 },
          { type: EnemyType.FIGHTER, yPercent: 75 }
        ]
      },
      {
        timeOffset: 600,
        enemies: [
          { type: EnemyType.METEOR_LARGE, yPercent: 30 },
          { type: EnemyType.METEOR_LARGE, yPercent: 70 },
          { type: EnemyType.SCOUT, yPercent: 50, count: 4, delay: 15 }
        ]
      },
      {
        timeOffset: 750,
        enemies: [
          { type: EnemyType.KAMIKAZE, yPercent: 30, count: 3, delay: 20 },
          { type: EnemyType.FIGHTER, yPercent: 50 }
        ]
      },
      {
        timeOffset: 880,
        enemies: [
          { type: EnemyType.METEOR_LARGE, yPercent: 40 },
          { type: EnemyType.FIGHTER, yPercent: 20 },
          { type: EnemyType.FIGHTER, yPercent: 80 }
        ]
      }
    ]
  },
  {
    number: 2,
    name: "深部バイオ汚染区 (ORGANIC NEST)",
    themeColor: "from-emerald-950/40 to-slate-950",
    description: "エイリアン生命体の巣窟。軌道を細かく変え狂暴に襲い掛かる有機的な生物種を駆逐せよ！",
    duration: 1100,
    bossSpawned: false,
    bossDefeated: false,
    spawnPatterns: [
      {
        timeOffset: 60,
        enemies: [
          { type: EnemyType.ORGANIC_SWARMER, yPercent: 20, count: 4, delay: 18 },
          { type: EnemyType.ORGANIC_SWARMER, yPercent: 80, count: 4, delay: 18 }
        ]
      },
      {
        timeOffset: 220,
        enemies: [
          { type: EnemyType.ZIGZAGGER, yPercent: 40 },
          { type: EnemyType.ZIGZAGGER, yPercent: 60 },
          { type: EnemyType.KAMIKAZE, yPercent: 10 },
          { type: EnemyType.KAMIKAZE, yPercent: 90 }
        ]
      },
      {
        timeOffset: 380,
        enemies: [
          { type: EnemyType.FIGHTER, yPercent: 15 },
          { type: EnemyType.FIGHTER, yPercent: 50 },
          { type: EnemyType.FIGHTER, yPercent: 85 }
        ]
      },
      {
        timeOffset: 520,
        enemies: [
          { type: EnemyType.ZIGZAGGER, yPercent: 25, count: 3, delay: 30 },
          { type: EnemyType.ORGANIC_SWARMER, yPercent: 75, count: 3, delay: 20 }
        ]
      },
      {
        timeOffset: 700,
        enemies: [
          { type: EnemyType.METEOR_LARGE, yPercent: 55 },
          { type: EnemyType.KAMIKAZE, yPercent: 30 },
          { type: EnemyType.KAMIKAZE, yPercent: 70 }
        ]
      },
      {
        timeOffset: 840,
        enemies: [
          { type: EnemyType.FIGHTER, yPercent: 30, count: 2, delay: 20 },
          { type: EnemyType.ZIGZAGGER, yPercent: 70 }
        ]
      }
    ]
  },
  {
    number: 3,
    name: "決戦・空中要塞 (FINAL DREADNOUGHT)",
    themeColor: "from-rose-950/30 to-slate-950",
    description: "敵軍の本拠地である要塞外部。対空防衛砲塔の弾幕を突破し、超巨大戦艦のコアを討て！",
    duration: 1200,
    bossSpawned: false,
    bossDefeated: false,
    spawnPatterns: [
      {
        timeOffset: 60,
        enemies: [
          { type: EnemyType.DREADNOUGHT_TURRET, yPercent: 15 },
          { type: EnemyType.DREADNOUGHT_TURRET, yPercent: 85 }
        ]
      },
      {
        timeOffset: 200,
        enemies: [
          { type: EnemyType.SCOUT, yPercent: 50, count: 6, delay: 12 },
          { type: EnemyType.KAMIKAZE, yPercent: 30 },
          { type: EnemyType.KAMIKAZE, yPercent: 70 }
        ]
      },
      {
        timeOffset: 360,
        enemies: [
          { type: EnemyType.FIGHTER, yPercent: 20 },
          { type: EnemyType.ZIGZAGGER, yPercent: 50 },
          { type: EnemyType.FIGHTER, yPercent: 80 }
        ]
      },
      {
        timeOffset: 500,
        enemies: [
          { type: EnemyType.DREADNOUGHT_TURRET, yPercent: 45 },
          { type: EnemyType.ORGANIC_SWARMER, yPercent: 15, count: 4, delay: 15 }
        ]
      },
      {
        timeOffset: 680,
        enemies: [
          { type: EnemyType.KAMIKAZE, yPercent: 20, count: 4, delay: 15 },
          { type: EnemyType.KAMIKAZE, yPercent: 80, count: 4, delay: 15 }
        ]
      },
      {
        timeOffset: 820,
        enemies: [
          { type: EnemyType.DREADNOUGHT_TURRET, yPercent: 20 },
          { type: EnemyType.DREADNOUGHT_TURRET, yPercent: 80 },
          { type: EnemyType.FIGHTER, yPercent: 50 }
        ]
      },
      {
        timeOffset: 960,
        enemies: [
          { type: EnemyType.ZIGZAGGER, yPercent: 30, count: 3, delay: 25 },
          { type: EnemyType.ZIGZAGGER, yPercent: 70, count: 3, delay: 25 }
        ]
      }
    ]
  }
];

// Helper to determine what power-up gets spawned on enemy kill
// Drops speed, wide, laser, option, shield, bomb, core
export function selectPowerUpDrop(): PowerUpType | null {
  const rand = Math.random();
  if (rand > 0.22) return null; // Drop chance significantly reduced from 45% down to 22%!

  const typeRand = Math.random();
  if (typeRand < 0.18) return PowerUpType.SPEED;       // 18% of drops
  if (typeRand < 0.38) return PowerUpType.WIDE_SHOT;   // 20% of drops
  if (typeRand < 0.55) return PowerUpType.LASER;       // 17% of drops
  if (typeRand < 0.70) return PowerUpType.SHIELD;      // 15% of drops
  if (typeRand < 0.82) return PowerUpType.OPTION;      // 12% of drops
  if (typeRand < 0.92) return PowerUpType.BOMB;        // 10% of drops
  return PowerUpType.REPAIR;                           // 8% of drops (hp recover)
}
