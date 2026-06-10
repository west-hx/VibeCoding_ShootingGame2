/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  STAGE_CLEAR = 'STAGE_CLEAR',
  GAME_CLEAR = 'GAME_CLEAR',
  GARAGE = 'GARAGE'
}

export enum PowerUpType {
  SPEED = 'SPEED',       // Increases ship movement speed
  WIDE_SHOT = 'WIDE_SHOT', // Widens main weapon spread
  LASER = 'LASER',       // Piercing powerful pink laser
  OPTION = 'OPTION',     // Floating pod that mimics shooting
  SHIELD = 'SHIELD',     // Temporary damage barrier
  BOMB = 'BOMB',         // Screen wiper energy blast
  REPAIR = 'REPAIR'      // Restores some hitpoints
}

export interface PlayerStats {
  score: number;
  highScore: number;
  credits: number; // For baseline garage upgrades
  maxHealthUpgrade: number; // Level of health upgrade
  speedUpgrade: number;  // Level of speed upgrade
  damageUpgrade: number; // Level of damage upgrade
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  speed: number;
  health: number;
  maxHealth: number;
  shield: number; // Shield hit points (0-3)
  invulnerableTime: number; // frames or ms remaining
  shootCooldownRemaining: number;
  
  // Power-up counts
  speedLevel: number;
  shotLevel: number;
  laserLevel: number;
  optionCount: number;
  bombCount: number;
}

export interface OptionPod {
  x: number;
  y: number;
  historyX: number[];
  historyY: number[];
}

export enum EnemyType {
  METEOR_SMALL = 'METEOR_SMALL',
  METEOR_LARGE = 'METEOR_LARGE',
  SCOUT = 'SCOUT', // Fast flybys
  FIGHTER = 'FIGHTER', // Shoots standard shots
  KAMIKAZE = 'KAMIKAZE', // Charges straight at player
  DREADNOUGHT_TURRET = 'DREADNOUGHT_TURRET', // Static/slow turret shooting rings
  ZIGZAGGER = 'ZIGZAGGER', // Zigzag movement patterns
  ORGANIC_SWARMER = 'ORGANIC_SWARMER', // Wave flyer
  BOSS_S1 = 'BOSS_S1', // Nebula Core
  BOSS_S2 = 'BOSS_S2', // Giga Chrysalis
  BOSS_S3 = 'BOSS_S3'  // Hyper Dreadnought
}

export interface Enemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  health: number;
  maxHealth: number;
  points: number;
  color: string;
  fireTimer: number;
  fireCooldown: number;
  patternTimer: number;
  scoreAwarded?: boolean;
  spawnTimer?: number;
  angle?: number;
  phase?: number;
}

export interface Bullet {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  isPlayer: boolean;
  isLaser: boolean;
  damage: number;
  color: string;
  angle?: number;
}

export interface PowerUpItem {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  pulseTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  opacity: number;
  sparkle?: boolean;
}

export interface Explosion {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  speed: number;
  color: string;
}

export interface Stage {
  number: number;
  name: string;
  themeColor: string;
  description: string;
  duration: number; // in game ticks or ms
  spawnPatterns: SpawnPatternGroup[];
  bossSpawned: boolean;
  bossDefeated: boolean;
}

export interface SpawnPatternGroup {
  timeOffset: number; // ticks/ms from stage start
  enemies: Array<{
    type: EnemyType;
    yPercent: number; // 0 to 100 for screen height spawn
    delay?: number; // small delay between each spawned enemy in the group
    count?: number;
  }>;
}
