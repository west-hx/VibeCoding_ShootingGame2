/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  GameState, Player, Bullet, Enemy, EnemyType, PowerUpType, 
  PowerUpItem, Particle, Explosion, FloatingText, Star, OptionPod 
} from '../types';
import { ENEMY_PRESETS, STAGE_LIST, selectPowerUpDrop, BASELINE_UPGRADES } from '../data';
import { audio } from '../audio';

interface ShootingGameProps {
  gameState: GameState;
  onGameStateChange: (state: GameState) => void;
  onScoreChange: (score: number) => void;
  onCreditsChange: (credits: number) => void;
  playerStats: any;
  setPlayerStats: any;
  currentStageIdx: number;
  setCurrentStageIdx: (idx: number) => void;
  onPlayerUpdate?: (player: Player | null) => void;
}

export const ShootingGame: React.FC<ShootingGameProps> = ({
  gameState,
  onGameStateChange,
  onScoreChange,
  onCreditsChange,
  playerStats,
  setPlayerStats,
  currentStageIdx,
  setCurrentStageIdx,
  onPlayerUpdate
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Keyboard state
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  
  // Game state references (to avoid re-creating loop on React render cycle)
  const gameLoopRef = useRef<number | null>(null);
  const stageTickRef = useRef<number>(0);
  const localScoreRef = useRef<number>(0);
  const localCreditsRef = useRef<number>(0);
  const screenShakeRef = useRef<number>(0); // shake intensity

  // Entity lists
  const playerRef = useRef<Player | null>(null);
  const optionPodsRef = useRef<OptionPod[]>([]);
  const playerPositionHistory = useRef<{ x: number; y: number }[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const powerUpsRef = useRef<PowerUpItem[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const explosionsRef = useRef<Explosion[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const starsRef = useRef<Star[]>([]);

  // Canvas bounds state
  const canvasWidth = 960;
  const canvasHeight = 540;

  // Active inputs & control settings
  const bossAlertFrames = useRef<number>(0);
  const bombFlashRef = useRef<number>(0);

  // Initialize background starfield
  const initStars = useCallback(() => {
    const list: Star[] = [];
    for (let i = 0; i < 110; i++) {
      list.push({
        x: Math.random() * canvasWidth,
        y: Math.random() * canvasHeight,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 2 + 0.5,
        color: i % 10 === 0 ? '#67E8F9' : i % 15 === 0 ? '#F3A4B5' : '#FFFFFF'
      });
    }
    starsRef.current = list;
  }, [canvasWidth, canvasHeight]);

  // Handle baseline calculations based on hangar purchases
  const getUpgradedStat = (field: string, defaultValue: number) => {
    let lvl = 0;
    if (field === 'maxHealth') lvl = playerStats.maxHealthUpgrade || 0;
    if (field === 'engineSpeed') lvl = playerStats.speedUpgrade || 0;
    if (field === 'shieldCapacity') lvl = playerStats.shieldCapacityUpgrade || 0;
    
    const upgrade = BASELINE_UPGRADES[field];
    if (!upgrade) return defaultValue;
    return defaultValue + (lvl * upgrade.multiplierPerLevel);
  };

  // Setup player
  const syncPlayerToHUD = useCallback(() => {
    if (onPlayerUpdate) {
      if (playerRef.current) {
        onPlayerUpdate({ ...playerRef.current });
      } else {
        onPlayerUpdate(null);
      }
    }
  }, [onPlayerUpdate]);

  const initPlayer = useCallback(() => {
    const maxHP = getUpgradedStat('maxHealth', 3);
    const startShield = getUpgradedStat('shieldCapacity', 0);
    const initialSpeed = getUpgradedStat('engineSpeed', 4.5);

    playerRef.current = {
      x: 100,
      y: canvasHeight / 2 - 15,
      width: 44,
      height: 28,
      vx: 0,
      vy: 0,
      speed: initialSpeed,
      health: maxHP,
      maxHealth: maxHP,
      shield: Math.min(startShield, 3),
      invulnerableTime: 120, // 2 seconds at 60fps
      shootCooldownRemaining: 0,
      speedLevel: 1,
      shotLevel: 1,
      laserLevel: 0,
      optionCount: 0,
      bombCount: 1
    };

    syncPlayerToHUD();

    optionPodsRef.current = [];
    playerPositionHistory.current = Array(60).fill({ x: 100, y: canvasHeight / 2 - 15 });
  }, [canvasHeight, playerStats, syncPlayerToHUD]);

  // Push floating text notification
  const addFloatingText = (x: number, y: number, text: string, color: string = '#FFFFFF') => {
    floatingTextsRef.current.push({
      id: Math.random().toString(),
      x,
      y,
      text,
      color,
      life: 50,
      maxLife: 50
    });
  };

  // Spawn explosion effect
  const spawnExplosion = (x: number, y: number, type: 'small' | 'large' | 'boss') => {
    let radius = 18;
    let color = '#FFBB44';

    if (type === 'large') {
      radius = 42;
      color = '#FF4422';
      screenShakeRef.current = Math.max(screenShakeRef.current, 6);
    } else if (type === 'boss') {
      radius = 110;
      color = '#FF0055';
      screenShakeRef.current = Math.max(screenShakeRef.current, 18);
    } else {
      screenShakeRef.current = Math.max(screenShakeRef.current, 2);
    }

    explosionsRef.current.push({
      id: Math.random().toString(),
      x,
      y,
      radius,
      maxRadius: radius,
      life: type === 'boss' ? 70 : 30,
      maxLife: type === 'boss' ? 70 : 30,
      color
    });

    // Spawn burst particles
    const particleCount = type === 'small' ? 12 : type === 'large' ? 30 : 100;
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * (type === 'boss' ? 6 : type === 'large' ? 4.5 : 3) + 1;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * (type === 'boss' ? 5 : 3) + 1,
        color: Math.random() > 0.4 ? color : '#FFAA00',
        life: Math.random() * 25 + 15,
        maxLife: 40,
        opacity: 1
      });
    }
  };

  // Stage setup triggers
  const startStage = useCallback((stageNum: number) => {
    audio.playPowerup();
    setCurrentStageIdx(stageNum - 1);
    stageTickRef.current = 0;
    enemiesRef.current = [];
    bulletsRef.current = [];
    powerUpsRef.current = [];
    explosionsRef.current = [];
    floatingTextsRef.current = [];
    
    initPlayer();
    
    // Clear stage flags
    STAGE_LIST[stageNum - 1].bossSpawned = false;
    STAGE_LIST[stageNum - 1].bossDefeated = false;
    
    bossAlertFrames.current = 0;
    audio.stopBGM();
    audio.startBGM();
    onGameStateChange(GameState.PLAYING);
  }, [initPlayer, onGameStateChange, setCurrentStageIdx]);

  // Initial mount configurations
  useEffect(() => {
    initStars();
    localScoreRef.current = 0;
    localCreditsRef.current = playerStats.credits || 0;
  }, [initStars, playerStats.credits]);

  // Input listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default browser scrolling
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && gameState === GameState.PLAYING) {
        e.preventDefault();
      }

      keysPressed.current[e.code] = true;
      keysPressed.current[e.key.toLowerCase()] = true;



      // Handle custom controls triggers
      if (gameState === GameState.PLAYING) {
        if (e.code === 'Escape' || e.code === 'KeyP' || e.key.toLowerCase() === 'p') {
          audio.playShieldHit();
          onGameStateChange(GameState.PAUSED);
        }
        // Bomb trigger
        if (e.code === 'KeyK' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          triggerPlayerBomb();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false;
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState, onGameStateChange]);

  // Bomb clearing implementation
  const triggerPlayerBomb = () => {
    const p = playerRef.current;
    if (!p || p.health <= 0 || p.bombCount <= 0) return;

    p.bombCount--;
    screenShakeRef.current = 35;
    bombFlashRef.current = 25;
    audio.playBombBlast();

    addFloatingText(p.x, p.y - 12, '★★★ MEGA BOMB! ★★★', '#EF4444');
    addFloatingText(canvasWidth / 2, canvasHeight / 2, '全画面一掃破壊ボム起動', '#F43F5E');

    // Wipe all enemy bullets
    bulletsRef.current = bulletsRef.current.filter((b) => {
      if (!b.isPlayer) {
        // Sparkle particles where bullet died
        for (let i = 0; i < 8; i++) {
          particlesRef.current.push({
            x: b.x,
            y: b.y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            size: Math.random() * 3 + 1,
            color: '#F43F5E',
            life: 20,
            maxLife: 20,
            opacity: 1
          });
        }
        return false;
      }
      return true;
    });

    // Deal moderate heavy damage to all active enemies on screen (Adjusted to 80 for balanced gameplay)
    const bombDmg = 80;
    enemiesRef.current.forEach((enemy) => {
      // Only damage enemies/bosses that are actually present on screen.
      // This prevents damage to off-screen/unspawned enemies or bosses that have not yet physically entered the visible area.
      if (enemy.x > -150 && enemy.x < canvasWidth) {
        enemy.health -= bombDmg;
        spawnExplosion(enemy.x, enemy.y, 'boss');
        
        // Float damage (larger, bolded effect)
        addFloatingText(enemy.x, enemy.y - 30, `-${bombDmg} BOMB`, '#F43F5E');

        // Check if enemy died, correctly triggering score rewards and stage clear sequences
        if (enemy.health <= 0 && !enemy.scoreAwarded) {
          enemy.scoreAwarded = true;
          enemyDied(enemy);
        }
      }
    });

    // Central circular blast shockwave particles
    for (let i = 0; i < 40; i++) {
      particlesRef.current.push({
        x: p.x + (Math.random() - 0.5) * 200,
        y: p.y + (Math.random() - 0.5) * 200,
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        size: Math.random() * 5 + 2,
        color: i % 2 === 0 ? '#FF5577' : '#FFDD44',
        life: 40,
        maxLife: 40,
        opacity: 1
      });
    }

    syncPlayerToHUD();
  };



  // Spawn Enemy helpers
  const spawnEnemy = (type: EnemyType, yPercent: number) => {
    const preset = ENEMY_PRESETS[type];
    if (!preset) return;

    const id = Math.random().toString();
    const spawnY = (yPercent / 100) * (canvasHeight - 60) + 30;

    let vx = -2.5;
    let vy = 0;

    // Custom steering setups for specific flight paths
    if (type === EnemyType.SCOUT) {
      vx = -4.5;
    } else if (type === EnemyType.KAMIKAZE) {
      vx = -6.5;
    } else if (type === EnemyType.ZIGZAGGER) {
      vx = -3.0;
      vy = 2.0; // zigzag initial rate
    } else if (type === EnemyType.ORGANIC_SWARMER) {
      vx = -2.8;
    } else if (type === enemyBossTypeForStage()) {
      // Boss initial approach coordinates slide
      vx = -1.5;
    }

    enemiesRef.current.push({
      id,
      type,
      x: canvasWidth + 50,
      y: spawnY,
      width: preset.width,
      height: preset.height,
      vx,
      vy,
      health: preset.health,
      maxHealth: preset.health,
      points: preset.points,
      color: preset.color,
      fireTimer: Math.random() * preset.fireCooldown,
      fireCooldown: preset.fireCooldown,
      patternTimer: 0,
      phase: 1
    });
  };

  const enemyBossTypeForStage = () => {
    if (currentStageIdx === 0) return EnemyType.BOSS_S1;
    if (currentStageIdx === 1) return EnemyType.BOSS_S2;
    return EnemyType.BOSS_S3;
  };

  // Core update cycle
  const updateGame = () => {
    if (gameState !== GameState.PLAYING) return;

    const player = playerRef.current;
    if (!player) return;

    stageTickRef.current++;
    const currentStage = STAGE_LIST[currentStageIdx];

    // Screen shake decay
    if (screenShakeRef.current > 0) {
      screenShakeRef.current *= 0.92;
      if (screenShakeRef.current < 0.2) screenShakeRef.current = 0;
    }

    // 1. UPDATE STARS (Parallax scroll)
    starsRef.current.forEach((star) => {
      star.x -= star.speed;
      if (star.x < 0) {
        star.x = canvasWidth;
        star.y = Math.random() * canvasHeight;
      }
    });

    // 2. UPDATE PLAYER POSITION
    if (player.health > 0) {
      const dy = (keysPressed.current['ArrowUp'] || keysPressed.current['w']) ? -1 : 
                 (keysPressed.current['ArrowDown'] || keysPressed.current['s']) ? 1 : 0;
      const dx = (keysPressed.current['ArrowLeft'] || keysPressed.current['a']) ? -1 : 
                 (keysPressed.current['ArrowRight'] || keysPressed.current['d']) ? 1 : 0;

      player.vx = dx * player.speed;
      player.vy = dy * player.speed;

      player.x += player.vx;
      player.y += player.vy;

      // Constrain player to screen boundaries
      player.x = Math.max(10, Math.min(canvasWidth - player.width - 10, player.x));
      player.y = Math.max(10, Math.min(canvasHeight - player.height - 10, player.y));

      // Decrease invulnerability
      if (player.invulnerableTime > 0) {
        player.invulnerableTime--;
      }

      // Record coordinates for follow option pods
      playerPositionHistory.current.push({ x: player.x, y: player.y });
      if (playerPositionHistory.current.length > 120) {
        playerPositionHistory.current.shift();
      }

      // Sync Option Pod coords matching historical lag offsets
      optionPodsRef.current.forEach((pod, idx) => {
        const delayOffset = (idx + 1) * 22; // 22 frames drag trailing per pod
        const targetHistIdx = playerPositionHistory.current.length - 1 - delayOffset;
        if (targetHistIdx >= 0) {
          const histPos = playerPositionHistory.current[targetHistIdx];
          pod.x += (histPos.x - pod.x) * 0.22;
          pod.y += (histPos.y - pod.y) * 0.22;
        }
      });

      // 3. AUTO SHOOT / KEY SHOOT
      if (player.shootCooldownRemaining > 0) {
        player.shootCooldownRemaining--;
      }

      const wantsToShoot = keysPressed.current['Space'] || keysPressed.current['f'] || keysPressed.current['j'];
      if (wantsToShoot && player.shootCooldownRemaining <= 0) {
        firePlayerWeapons();
      }
    } else {
      // Player is dead! Let's trigger game over sequence
      audio.stopBGM();
      audio.playExplosion('large');
      
      const sessionCredits = Math.floor(localScoreRef.current * 0.05); // 5% arcade cash bonus!
      localCreditsRef.current += sessionCredits;
      onCreditsChange(localCreditsRef.current);

      // Save baseline storage data
      setPlayerStats((prev: any) => {
        const finalCredits = prev.credits + sessionCredits;
        localStorage.setItem('sh_highScore', Math.max(prev.highScore, localScoreRef.current).toString());
        localStorage.setItem('sh_credits', finalCredits.toString());
        return {
          ...prev,
          highScore: Math.max(prev.highScore, localScoreRef.current),
          credits: finalCredits
        };
      });

      onGameStateChange(GameState.GAME_OVER);
      return;
    }

    // 4. EMIT ENGINE DUST
    if (player.health > 0 && stageTickRef.current % 4 === 0) {
      particlesRef.current.push({
        x: player.x,
        y: player.y + player.height / 2,
        vx: -Math.random() * 3 - 2,
        vy: (Math.random() - 0.5) * 1.5,
        size: Math.random() * 3 + 1,
        color: player.shield > 0 ? '#38BDF8' : '#F59E0B',
        life: 20,
        maxLife: 20,
        opacity: 0.8
      });
      
      // Option pod auxiliary thrust particles
      optionPodsRef.current.forEach((pod) => {
        particlesRef.current.push({
          x: pod.x + 8,
          y: pod.y + 8,
          vx: -Math.random() * 2 - 1,
          vy: (Math.random() - 0.5) * 1,
          size: Math.random() * 2 + 0.5,
          color: '#818CF8',
          life: 15,
          maxLife: 15,
          opacity: 0.6
        });
      });
    }

    // 5. UPDATE PLAYER BULLETS
    bulletsRef.current.forEach((b) => {
      b.x += b.vx;
      b.y += b.vy;
    });

    // Remove off-screen bullets
    bulletsRef.current = bulletsRef.current.filter(
      (b) => b.x > -20 && b.x < canvasWidth + 25 && b.y > -20 && b.y < canvasHeight + 20
    );

    // 6. ENEMY SPAWNER LOGIC (Stage Progression)
    if (!currentStage.bossSpawned) {
      // regular timeline spawners
      currentStage.spawnPatterns.forEach((group) => {
        if (stageTickRef.current === group.timeOffset) {
          group.enemies.forEach((en) => {
            const count = en.count || 1;
            const delay = en.delay || 0;
            if (count === 1) {
              spawnEnemy(en.type, en.yPercent);
            } else {
              // Delayed staggering spawn scheduler
              for (let c = 0; c < count; c++) {
                setTimeout(() => {
                  if (gameState === GameState.PLAYING && playerRef.current?.health && playerRef.current.health > 0) {
                    spawnEnemy(en.type, en.yPercent + (Math.sin(c) * 6));
                  }
                }, c * delay * 16.6); // transform tick lag to milliseconds
              }
            }
          });
        }
      });

      // Spawn random lone meteor debris once in an interval to make the screen feel alive
      if (stageTickRef.current % 180 === 0 && Math.random() > 0.4) {
        spawnEnemy(Math.random() > 0.5 ? EnemyType.METEOR_SMALL : EnemyType.METEOR_LARGE, Math.random() * 85 + 5);
      }

      // Check if timeline duration met to spawn boss
      if (stageTickRef.current >= currentStage.duration) {
        currentStage.bossSpawned = true;
        bossAlertFrames.current = 180; // 3 seconds alarm
        audio.playBossWarning();
        
        // Spawn boss in scheduler delayed
        setTimeout(() => {
          if (gameState === GameState.PLAYING && playerRef.current?.health && playerRef.current.health > 0) {
            spawnEnemy(enemyBossTypeForStage(), 40); // Spawn massive boss centered
          }
        }, 3000);
      }
    }

    // Decay boss alert HUD banner
    if (bossAlertFrames.current > 0) {
      bossAlertFrames.current--;
    }

    // 7. UPDATE ENEMIES (Movement pattern AI and shoots)
    enemiesRef.current.forEach((en) => {
      en.patternTimer++;

      const preset = ENEMY_PRESETS[en.type];
      
      // Implement customized motion models per enemy species
      if (en.type === EnemyType.ZIGZAGGER) {
        // Change vertical sway frequency on grid boundaries
        if (en.y < 35) {
          en.vy = Math.abs(en.vy);
        } else if (en.y > canvasHeight - 55) {
          en.vy = -Math.abs(en.vy);
        }
        // Occasional sinus wave skewing
        en.y += en.vy;
        en.x += en.vx;
      } else if (en.type === EnemyType.ORGANIC_SWARMER) {
        // Wave-like floating flight
        en.vy = Math.sin(en.patternTimer * 0.07) * 3;
        en.y += en.vy;
        en.x += en.vx;
      } else if (en.type === EnemyType.KAMIKAZE) {
        // Extreme linear acceleration tracking the player's last elevation
        if (en.x > player.x && Math.random() > 0.95) {
          en.vy = player.y > en.y ? 1.5 : -1.5;
        }
        en.y += en.vy;
        en.x += en.vx;
      } else if (en.type === EnemyType.METEOR_LARGE || en.type === EnemyType.METEOR_SMALL) {
        // Rotational vectors
        en.x += en.vx;
      } else if (
        en.type === EnemyType.BOSS_S1 || 
        en.type === EnemyType.BOSS_S2 || 
        en.type === EnemyType.BOSS_S3
      ) {
        // BOSS MOVEMENT AND ATTACK PATTERNS
        updateBossSpecifics(en, player);
      } else {
        // Standard scout and shooter
        en.x += en.vx;
        en.y += en.vy;
      }

      // Shooting AI
      if (preset.fireCooldown < 900000 && en.health > 0) {
        en.fireTimer++;
        if (en.fireTimer >= en.fireCooldown) {
          en.fireTimer = 0;
          fireEnemyWeapon(en, player);
        }
      }
    });

    // Handle off-screen standard enemy garbage collection 
    // Bosses do not despawn if they fly left; they are constrained
    enemiesRef.current = enemiesRef.current.filter((en) => {
      const isBoss = [EnemyType.BOSS_S1, EnemyType.BOSS_S2, EnemyType.BOSS_S3].includes(en.type);
      if (!isBoss && en.x < -80) {
        return false;
      }
      return true;
    });

    // 8. UPDATE ENEMY BULLETS (and trigger particles)
    // We treat enemy shots parallel to normal bullets but filtered by `isPlayer === false`
    // Let's sweep bullet movements

    // 9. COLLISION CALCULATIONS
    checkAllCollisions();

    // 10. UPDATE POWERUPS
    powerUpsRef.current.forEach((p) => {
      p.pulseTimer++;
      p.x += p.vx;
      p.y += p.vy;

      // Gentle floating back and forth Sinus wave vertical translation
      p.y += Math.sin(p.pulseTimer * 0.05) * 0.4;
    });

    // Collect power-ups
    powerUpsRef.current = powerUpsRef.current.filter((p) => {
      const pRect = { x: p.x, y: p.y, width: p.width, height: p.height };
      const playerRect = { x: player.x, y: player.y, width: player.width, height: player.height };
      
      if (intersectRect(playerRect, pRect)) {
        // Handle positive power collection mechanics!
        applyPowerUpToPlayer(p.type);
        audio.playPowerup();
        return false;
      }
      // cleanup offscreen left
      return p.x > -20;
    });

    // 11. UPDATE EXPLOSIONS
    explosionsRef.current.forEach((ex) => {
      ex.life--;
    });
    explosionsRef.current = explosionsRef.current.filter((ex) => ex.life > 0);

    // 12. UPDATE FLOATING TEXTS
    floatingTextsRef.current.forEach((t) => {
      t.life--;
      t.y -= 0.6; // float up
    });
    floatingTextsRef.current = floatingTextsRef.current.filter((t) => t.life > 0);

    // 13. UPDATE PARTICLES
    particlesRef.current.forEach((pt) => {
      pt.life--;
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.opacity = pt.life / pt.maxLife;
    });
    particlesRef.current = particlesRef.current.filter((pt) => pt.life > 0);
  };

  // Boss state engines
  const updateBossSpecifics = (boss: Enemy, player: Player) => {
    // Stage 1 Boss: NEBULA CORE (S1)
    if (boss.type === EnemyType.BOSS_S1) {
      // slide in to position (x ~ 720) and hover vertically
      if (boss.x > 700) {
        boss.x -= 2;
      } else {
        boss.vx = 0;
        boss.vy = Math.sin(boss.patternTimer * 0.03) * 1.5;
        boss.y += boss.vy;
      }

      // Stage 1 attacks: Rings of plasma bullets & directional bullet sprays
      if (boss.patternTimer % 75 === 0 && boss.x <= 720) {
        // Ring of 8 fireballs
        audio.playEnemyLaser();
        const steps = 10;
        for (let i = 0; i < steps; i++) {
          const angle = (i / steps) * Math.PI * 2 + (boss.patternTimer * 0.05);
          bulletsRef.current.push({
            id: Math.random().toString(),
            x: boss.x + boss.width / 2,
            y: boss.y + boss.height / 2,
            vx: Math.cos(angle) * 3,
            vy: Math.sin(angle) * 3,
            width: 10,
            height: 10,
            isPlayer: false,
            isLaser: false,
            damage: 1,
            color: '#EC4899' // Pink plasma spheres
          });
        }
      }

      // Direct sweeps
      if (boss.patternTimer % 60 === 20 && boss.x <= 720) {
        // Aimed shot directly tracking ship coordinates
        audio.playEnemyLaser();
        const angleToPlayer = Math.atan2(
          (player.y + player.height / 2) - (boss.y + boss.height / 2),
          (player.x + player.width / 2) - (boss.x + boss.width / 2)
        );
        bulletsRef.current.push({
          id: Math.random().toString(),
          x: boss.x,
          y: boss.y + boss.height / 2,
          vx: Math.cos(angleToPlayer) * 5.5,
          vy: Math.sin(angleToPlayer) * 5.5,
          width: 14,
          height: 8,
          isPlayer: false,
          isLaser: false,
          damage: 1,
          color: '#F43F5E'
        });
      }
    }

    // Stage 2 Boss: GIGA CHRYSALIS (S2)
    if (boss.type === EnemyType.BOSS_S2) {
      if (boss.x > 680) {
        boss.x -= 1.8;
      } else {
        boss.vx = 0;
        // Fast vertical swooping
        boss.vy = Math.sin(boss.patternTimer * 0.05) * 3;
        boss.y += boss.vy;
      }

      // Spawning bio spores
      if (boss.patternTimer % 55 === 0 && boss.x <= 690) {
        audio.playEnemyLaser();
        // Spray forward spiral
        const spreadCount = 5;
        for (let i = 0; i < spreadCount; i++) {
          const angle = Math.PI - 0.4 + (i * 0.2) + Math.sin(boss.patternTimer * 0.1) * 0.3;
          bulletsRef.current.push({
            id: Math.random().toString(),
            x: boss.x,
            y: boss.y + 40 + (i * 10),
            vx: Math.cos(angle) * 4,
            vy: Math.sin(angle) * 4,
            width: 8,
            height: 8,
            isPlayer: false,
            isLaser: false,
            damage: 1,
            color: '#10B981' // Acid Green Spores
          });
        }
      }

      // Special charge dash strike
      if (boss.patternTimer % 320 === 180 && boss.x <= 690) {
        // Sudden high-velocity ram warning sound
        audio.playBossWarning();
        addFloatingText(boss.x - 30, boss.y, 'CHARGE SWOOP!', '#F43F5E');
        boss.vx = -11; // Lunge forward!
      }

      if (boss.vx < 0 && boss.x < 150) {
        boss.vx = 6; // snap back right
      } else if (boss.vx > 0 && boss.x >= 680) {
        boss.vx = 0; // return to hover
      }
      
      // Update location based on snap adjustments
      boss.x += boss.vx;
    }

    // Stage 3 Boss: HYPER DREADNOUGHT (S3)
    if (boss.type === EnemyType.BOSS_S3) {
      if (boss.x > 600) {
        boss.x -= 1.2;
      } else {
        boss.vx = 0;
        boss.vy = Math.sin(boss.patternTimer * 0.02) * 1.1;
        boss.y += boss.vy;
      }

      // Stage 3 Ultimate Dreadnought: Massive attacks!
      // Attack A: Giant screensweep red lasers
      if (boss.patternTimer % 180 === 0 && boss.x <= 610) {
        audio.playHeavyLaser();
        // Red laser sweep lines
        for (let yOffset = 20; yOffset < boss.height; yOffset += 50) {
          bulletsRef.current.push({
            id: Math.random().toString(),
            x: boss.x,
            y: boss.y + yOffset,
            vx: -9,
            vy: 0,
            width: 44,
            height: 6,
            isPlayer: false,
            isLaser: true, // pierces bullets!
            damage: 1,
            color: '#EF4444'
          });
        }
      }

      // Attack B: Heatseeking lock-on missile cascades
      if (boss.patternTimer % 90 === 45 && boss.x <= 610) {
        audio.playEnemyLaser();
        const angle1 = Math.atan2((player.y - boss.y - 10), (player.x - boss.x));
        const angle2 = Math.atan2((player.y - boss.y - 120), (player.x - boss.x));

        bulletsRef.current.push({
          id: Math.random().toString(),
          x: boss.x,
          y: boss.y + 30,
          vx: Math.cos(angle1) * 5,
          vy: Math.sin(angle1) * 5,
          width: 18,
          height: 10,
          isPlayer: false,
          isLaser: false,
          damage: 1,
          color: '#F59E0B'
        });

        bulletsRef.current.push({
          id: Math.random().toString(),
          x: boss.x,
          y: boss.y + 140,
          vx: Math.cos(angle2) * 5,
          vy: Math.sin(angle2) * 5,
          width: 18,
          height: 10,
          isPlayer: false,
          isLaser: false,
          damage: 1,
          color: '#F59E0B'
        });
      }

      // Attack C: Crazy radial circular fire ring on low HP
      if (boss.health < 200 && boss.patternTimer % 40 === 0 && boss.x <= 610) {
        const step = 12;
        audio.playEnemyLaser();
        for (let i = 0; i < step; i++) {
          const angle = (i / step) * Math.PI * 2 + (boss.patternTimer * 0.1);
          bulletsRef.current.push({
            id: Math.random().toString(),
            x: boss.x + 40,
            y: boss.y + boss.height / 2,
            vx: Math.cos(angle) * 4.2,
            vy: Math.sin(angle) * 4.2,
            width: 10,
            height: 10,
            isPlayer: false,
            isLaser: false,
            damage: 1,
            color: '#EC4899'
          });
        }
      }
    }
  };

  // Fire Standard enemy guns
  const fireEnemyWeapon = (enemy: Enemy, player: Player) => {
    if (enemy.x > canvasWidth || enemy.x < 0) return; // don't shoot from off-screen

    audio.playEnemyLaser();
    
    // Determine target vector
    const angleToPlayer = Math.atan2(
      (player.y + player.height / 2) - (enemy.y + enemy.height / 2),
      (player.x + player.width / 2) - (enemy.x + enemy.width / 2)
    );

    if (enemy.type === EnemyType.FIGHTER) {
      // Fires aimed purple sphere
      bulletsRef.current.push({
        id: Math.random().toString(),
        x: enemy.x,
        y: enemy.y + enemy.height / 2,
        vx: Math.cos(angleToPlayer) * 4.5,
        vy: Math.sin(angleToPlayer) * 4.5,
        width: 12,
        height: 12,
        isPlayer: false,
        isLaser: false,
        damage: 1,
        color: '#C084FC'
      });
    } else if (enemy.type === EnemyType.DREADNOUGHT_TURRET) {
      // Fires 3-way circular fan towards forward screen
      const centerAngle = Math.PI; // straight left
      const angles = [centerAngle - 0.25, centerAngle, centerAngle + 0.25];
      angles.forEach((angle) => {
        bulletsRef.current.push({
          id: Math.random().toString(),
          x: enemy.x,
          y: enemy.y + enemy.height / 2,
          vx: Math.cos(angle) * 3.8,
          vy: Math.sin(angle) * 3.8,
          width: 10,
          height: 10,
          isPlayer: false,
          isLaser: false,
          damage: 1,
          color: '#FB7185'
        });
      });
    } else if (enemy.type === EnemyType.ORGANIC_SWARMER || enemy.type === EnemyType.SCOUT || enemy.type === EnemyType.ZIGZAGGER) {
      // Small fast needle shot
      bulletsRef.current.push({
        id: Math.random().toString(),
        x: enemy.x,
        y: enemy.y + enemy.height / 2,
        vx: -5.5,
        vy: 0,
        width: 12,
        height: 5,
        isPlayer: false,
        isLaser: false,
        damage: 1,
        color: '#FBBF24'
      });
    }
  };

  // Fire Player main shot
  const firePlayerWeapons = () => {
    const p = playerRef.current;
    if (!p) return;

    p.shootCooldownRemaining = 8; // high-speed trigger Rate of Fire (~7.5 shots per second)

    // Check weapon type: Laser or Spread Wide Shot
    if (p.laserLevel > 0) {
      // Laser fires high velocity pink beams
      audio.playHeavyLaser();
      
      const dmg = 2 + (p.laserLevel * 0.8);
      
      bulletsRef.current.push({
        id: Math.random().toString(),
        x: p.x + p.width - 5,
        y: p.y + p.height / 2 - 3,
        vx: 15,
        vy: 0,
        width: 38,
        height: 6,
        isPlayer: true,
        isLaser: true,
        damage: dmg,
        color: '#F472B6 animate-pulse' // Hot Laser Pink
      });

      // Options mimic attacks in laser mode
      optionPodsRef.current.forEach((pod) => {
        bulletsRef.current.push({
          id: Math.random().toString(),
          x: pod.x + 8,
          y: pod.y + 5,
          vx: 15,
          vy: 0,
          width: 32,
          height: 5,
          isPlayer: true,
          isLaser: true,
          damage: dmg * 0.7,
          color: '#EC4899'
        });
      });

    } else {
      // Standard Wide Shot Spread Mode
      if (p.shotLevel === 1) {
        audio.playLaser();
        // Normal direct double shot
        bulletsRef.current.push({
          id: Math.random().toString(),
          x: p.x + p.width - 5,
          y: p.y + 4,
          vx: 9.5,
          vy: 0,
          width: 14,
          height: 6,
          isPlayer: true,
          isLaser: false,
          damage: 1.2,
          color: '#22D3EE' // Plasma Cyan
        });
        bulletsRef.current.push({
          id: Math.random().toString(),
          x: p.x + p.width - 5,
          y: p.y + p.height - 10,
          vx: 9.5,
          vy: 0,
          width: 14,
          height: 6,
          isPlayer: true,
          isLaser: false,
          damage: 1.2,
          color: '#22D3EE'
        });
      } else if (p.shotLevel === 2) {
        audio.playLaser();
        // Double forward + 1 forward centered
        const bulletAngles = [0, -0.12, 0.12];
        bulletAngles.forEach((ang) => {
          bulletsRef.current.push({
            id: Math.random().toString(),
            x: p.x + p.width - 5,
            y: p.y + p.height / 2 - 3,
            vx: Math.cos(ang) * 9.5,
            vy: Math.sin(ang) * 9.5,
            width: 14,
            height: 6,
            isPlayer: true,
            isLaser: false,
            damage: 1.1,
            color: '#22D3EE'
          });
        });
      } else {
        // High Tier spread (Level 3 or greater)
        audio.playLaser();
        const bulletAngles = [0, -0.22, 0.22, -0.4, 0.4];
        bulletAngles.forEach((ang) => {
          bulletsRef.current.push({
            id: Math.random().toString(),
            x: p.x + p.width - 5,
            y: p.y + p.height / 2 - 3,
            vx: Math.cos(ang) * 10,
            vy: Math.sin(ang) * 10,
            width: 14,
            height: 6,
            isPlayer: true,
            isLaser: false,
            damage: 1.0,
            color: '#22D3EE'
          });
        });
      }

      // Options mimic shots (always forward firing shots so they are highly dependable)
      optionPodsRef.current.forEach((pod) => {
        bulletsRef.current.push({
          id: Math.random().toString(),
          x: pod.x + 8,
          y: pod.y + 4,
          vx: 9,
          vy: 0,
          width: 12,
          height: 5,
          isPlayer: true,
          isLaser: false,
          damage: 0.8,
          color: '#818CF8' // Purple pod bullets
        });
      });
    }
  };

  // Collect powerup application
  const applyPowerUpToPlayer = (type: PowerUpType) => {
    const p = playerRef.current;
    if (!p) return;

    if (type === PowerUpType.SPEED) {
      p.speedLevel++;
      p.speed += 0.55;
      addFloatingText(p.x, p.y - 12, 'SPEED UP! ⚡', '#F59E0B');
    } else if (type === PowerUpType.WIDE_SHOT) {
      p.shotLevel++;
      p.laserLevel = 0; // disable alternate laser type
      addFloatingText(p.x, p.y - 12, 'WIDE SHOT 🔫', '#22D3EE');
    } else if (type === PowerUpType.LASER) {
      p.laserLevel++;
      addFloatingText(p.x, p.y - 12, 'PIERCING LASER 🔮', '#EC4899');
    } else if (type === PowerUpType.OPTION) {
      if (p.optionCount < 2) {
        p.optionCount++;
        optionPodsRef.current.push({
          x: p.x - 30,
          y: p.y - 10,
          historyX: [p.x],
          historyY: [p.y]
        });
        addFloatingText(p.x, p.y - 12, 'OPTION MULTIPLY 🧬', '#818CF8');
      } else {
        // Option max fallback: grants huge score multiplier!
        localScoreRef.current += 1500;
        onScoreChange(localScoreRef.current);
        addFloatingText(p.x, p.y - 12, 'SCORE BONUS +1500', '#FBBF24');
      }
    } else if (type === PowerUpType.SHIELD) {
      if (p.shield < 3) {
        p.shield++;
        addFloatingText(p.x, p.y - 12, 'BARRIER CHARGED 🛡️', '#38BDF8');
      } else {
        localScoreRef.current += 1000;
        onScoreChange(localScoreRef.current);
        addFloatingText(p.x, p.y - 12, 'BARRIER MAX +1000', '#FBBF24');
      }
    } else if (type === PowerUpType.BOMB) {
      p.bombCount++;
      addFloatingText(p.x, p.y - 12, 'BOMB STOCK +1 💣', '#EF4444');
    } else if (type === PowerUpType.REPAIR) {
      p.health = Math.min(p.maxHealth, p.health + 1);
      addFloatingText(p.x, p.y - 12, 'SYSTEM REPAIR ❤️', '#10B981');
    }

    syncPlayerToHUD();
  };

  // Direct bounding box check helpers
  const intersectRect = (r1: any, r2: any) => {
    return !(r2.x > r1.x + r1.width || 
             r2.x + r2.width < r1.x || 
             r2.y > r1.y + r1.height || 
             r2.y + r2.height < r1.y);
  };

  // Comprehensive physics collision sweeper
  const checkAllCollisions = () => {
    const player = playerRef.current;
    if (!player || player.health <= 0) return;

    const playerRect = {
      x: player.x,
      y: player.y,
      width: player.width,
      height: player.height
    };

    // 1. Bullet collision triggers
    bulletsRef.current.forEach((bullet) => {
      const bRect = { x: bullet.x, y: bullet.y, width: bullet.width, height: bullet.height };

      if (bullet.isPlayer) {
        // Check player bullets vs enemies
        enemiesRef.current.forEach((enemy) => {
          if (enemy.health <= 0) return;
          const enRect = { x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height };

          if (intersectRect(bRect, enRect)) {
            // Apply gun damage
            enemy.health -= bullet.damage;
            
            // Spark effect sparks
            particlesRef.current.push({
              x: bullet.x,
              y: bullet.y,
              vx: (Math.random() - 0.2) * 4,
              vy: (Math.random() - 0.5) * 3,
              size: Math.random() * 2 + 1,
              color: '#38BDF8',
              life: 10,
              maxLife: 10,
              opacity: 1
            });

            // Destroy normal bullets on impact (lasers pierce and do not die!)
            if (!bullet.isLaser) {
              bullet.x = -100; // scheduled garbage-dump
            }

            // Check if enemy died
            if (enemy.health <= 0 && !enemy.scoreAwarded) {
              enemy.scoreAwarded = true;
              enemyDied(enemy);
            }
          }
        });
      } else {
        // Check enemy bullets vs player
        if (intersectRect(bRect, playerRect)) {
          bullet.x = -100; // destroy projectile
          damagePlayer();
        }
      }
    });

    // 2. Direct core enemy vs player body collisions (ramming)
    enemiesRef.current.forEach((enemy) => {
      if (enemy.health <= 0) return;
      
      const enRect = { x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height };
      
      if (intersectRect(playerRect, enRect)) {
        // Ram damage to player
        damagePlayer(1.5); // heavy damage for rams!
        
        // Ram damage to enemy
        enemy.health -= 10;
        if (enemy.health <= 0 && !enemy.scoreAwarded) {
          enemy.scoreAwarded = true;
          enemyDied(enemy);
        }
      }
    });
  };

  // Calculate damage to player
  const damagePlayer = (amount: number = 1) => {
    const p = playerRef.current;
    if (!p || p.health <= 0 || p.invulnerableTime > 0) return;

    // Check if barrier shield is active
    if (p.shield > 0) {
      p.shield--;
      p.invulnerableTime = 60; // 1 second safety
      audio.playShieldHit();
      screenShakeRef.current = Math.max(screenShakeRef.current, 6);
      
      // barrier shield break visual flash
      for (let i = 0; i < 15; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = Math.random() * 3 + 2;
        particlesRef.current.push({
          x: p.x + p.width / 2,
          y: p.y + p.height / 2,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: Math.random() * 3 + 1,
          color: '#34D399',
          life: 25,
          maxLife: 25,
          opacity: 1
        });
      }
      addFloatingText(p.x, p.y - 12, 'BARRIER HIT! 🛡️', '#38BDF8');
      syncPlayerToHUD();
      return;
    }

    // Direct health damage
    p.health = Math.max(0, p.health - Math.ceil(amount));
    p.invulnerableTime = 90; // 1.5 seconds invulnerable safety
    audio.playDamage();
    screenShakeRef.current = Math.max(screenShakeRef.current, 12);

    addFloatingText(p.x, p.y - 12, `HP -${Math.ceil(amount)}!`, '#EF4444');

    // Drop current power-up tier if hit as an arcade penalty
    if (p.shotLevel > 1) {
      p.shotLevel--;
    }
    syncPlayerToHUD();
  };

  // Handle enemy death rewards
  const enemyDied = (enemy: Enemy) => {
    const isBoss = [EnemyType.BOSS_S1, EnemyType.BOSS_S2, EnemyType.BOSS_S3].includes(enemy.type);
    
    // Play explosion and shake
    if (isBoss) {
      audio.playExplosion('boss');
      spawnExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 'boss');
    } else if (enemy.type === EnemyType.METEOR_LARGE) {
      audio.playExplosion('large');
      spawnExplosion(enemy.x, enemy.y, 'large');
      
      // Large meteors split into two smaller meteors!
      spawnSplittingMeteors(enemy.x, enemy.y);
    } else {
      audio.playExplosion('small');
      spawnExplosion(enemy.x, enemy.y, 'small');
    }

    // Award score points
    localScoreRef.current += enemy.points;
    onScoreChange(localScoreRef.current);

    // Float score gain text
    addFloatingText(enemy.x, enemy.y - 10, `+${enemy.points}`, '#38BDF8');

    // 45% Chance to drop random Power-Up Orbs (Exclude bosses and minimal meteors)
    if (!isBoss && enemy.type !== EnemyType.METEOR_SMALL) {
      const dropType = selectPowerUpDrop();
      if (dropType) {
        powerUpsRef.current.push({
          id: Math.random().toString(),
          type: dropType,
          x: enemy.x,
          y: enemy.y,
          vx: -1.2,
          vy: 0,
          width: 25,
          height: 25,
          pulseTimer: 0
        });
      }
    }

    // Clean up dead enemy index reference
    enemiesRef.current = enemiesRef.current.filter((en) => en.id !== enemy.id);

    // If Stage Boss was defeated, trigger Stage Clear phase!
    if (isBoss) {
      triggerStageClear();
    }
  };

  // Splitting Large Rocks logic
  const spawnSplittingMeteors = (x: number, y: number) => {
    for (let i = 0; i < 2; i++) {
      const id = Math.random().toString();
      const vy = i === 0 ? -1.5 : 1.5;
      
      enemiesRef.current.push({
        id,
        type: EnemyType.METEOR_SMALL,
        x,
        y: y + (i === 0 ? -15 : 15),
        width: ENEMY_PRESETS[EnemyType.METEOR_SMALL].width,
        height: ENEMY_PRESETS[EnemyType.METEOR_SMALL].height,
        vx: -3.5,
        vy,
        health: ENEMY_PRESETS[EnemyType.METEOR_SMALL].health,
        maxHealth: ENEMY_PRESETS[EnemyType.METEOR_SMALL].health,
        points: ENEMY_PRESETS[EnemyType.METEOR_SMALL].points,
        color: ENEMY_PRESETS[EnemyType.METEOR_SMALL].color,
        fireTimer: 999999,
        fireCooldown: 999999,
        patternTimer: 0
      });
    }
  };

  // Stage clear handler
  const triggerStageClear = () => {
    const currentStage = STAGE_LIST[currentStageIdx];
    currentStage.bossDefeated = true;
    audio.stopBGM();

    // Reward stage credit bonus (300 credits) immediately!
    const clearBonus = 300;
    localCreditsRef.current += clearBonus;
    onCreditsChange(localCreditsRef.current);

    // Update persistent values
    setPlayerStats((prev: any) => {
      const finalCredits = prev.credits + clearBonus + Math.floor(localScoreRef.current * 0.05);
      localStorage.setItem('sh_highScore', Math.max(prev.highScore, localScoreRef.current).toString());
      localStorage.setItem('sh_credits', finalCredits.toString());
      return {
        ...prev,
        highScore: Math.max(prev.highScore, localScoreRef.current),
        credits: finalCredits
      };
    });

    // Determine if it was the ultimate final Stage 3 Boss!
    if (currentStageIdx + 1 >= STAGE_LIST.length) {
      // Game Clear victory over everything!
      // Add extra galactic hero cash (1000 credits)
      setPlayerStats((prev: any) => {
        const finalCredits = prev.credits + 1000;
        localStorage.setItem('sh_credits', finalCredits.toString());
        return { ...prev, credits: finalCredits };
      });
      onGameStateChange(GameState.GAME_CLEAR);
    } else {
      // Stage completed alert
      onGameStateChange(GameState.STAGE_CLEAR);
    }
  };

  // Rendering procedures on canvas tick
  const renderCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Apply screen shake camera scroll
    ctx.save();
    if (screenShakeRef.current > 0.1) {
      const shakeX = (Math.random() - 0.5) * screenShakeRef.current;
      const shakeY = (Math.random() - 0.5) * screenShakeRef.current;
      ctx.translate(shakeX, shakeY);
    }

    // 1. Draw Space Background and nebulae
    ctx.fillStyle = '#020205'; // Slate dark cosmos
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Draw background neon grid or cosmic glow
    const grad = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
    if (currentStageIdx === 0) {
      grad.addColorStop(0, '#1E1B4B'); // Indigo S1
    } else if (currentStageIdx === 1) {
      grad.addColorStop(0, '#022C22'); // Forest S2
    } else {
      grad.addColorStop(0, '#31102A'); // Dread Red S3
    }
    grad.addColorStop(1, '#020205');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 2. Draw Stars
    starsRef.current.forEach((star) => {
      ctx.fillStyle = star.color;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    });

    // 3. Draw Player Bullets
    bulletsRef.current.forEach((b) => {
      ctx.shadowBlur = 10;
      ctx.shadowColor = b.color;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.width, b.height);
    });
    ctx.shadowBlur = 0; // reset effects

    // 4. Draw Powerups
    powerUpsRef.current.forEach((p) => {
      // Pulse ring scaling
      const pulseSize = 13 + Math.sin(p.pulseTimer * 0.15) * 3.5;
      
      // Draw outer glowing ring
      ctx.beginPath();
      ctx.arc(p.x + p.width/2, p.y + p.height/2, pulseSize, 0, Math.PI * 2);
      ctx.shadowBlur = 12;
      
      let col = '#06B6D4';
      let centerText = 'P';
      if (p.type === PowerUpType.SPEED) { col = '#F59E0B'; centerText = 'S'; }
      if (p.type === PowerUpType.WIDE_SHOT) { col = '#10B981'; centerText = 'W'; }
      if (p.type === PowerUpType.LASER) { col = '#EC4899'; centerText = 'L'; }
      if (p.type === PowerUpType.OPTION) { col = '#818CF8'; centerText = 'O'; }
      if (p.type === PowerUpType.SHIELD) { col = '#38BDF8'; centerText = 'B'; }
      if (p.type === PowerUpType.BOMB) { col = '#EF4444'; centerText = 'E'; }
      if (p.type === PowerUpType.REPAIR) { col = '#10B981'; centerText = 'H'; }

      ctx.shadowColor = col;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Filled core circle
      ctx.beginPath();
      ctx.arc(p.x + p.width/2, p.y + p.height/2, 8, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();

      // Center letter
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(centerText, p.x + p.width/2, p.y + p.height/2);
    });

    // 5. Draw Option Pods
    optionPodsRef.current.forEach((pod) => {
      ctx.save();
      ctx.translate(pod.x + 8, pod.y + 8);
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#6366F1';

      // Draw indigo triangle sub-ship
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(8, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fillStyle = '#818CF8';
      ctx.fill();

      ctx.restore();
    });
    ctx.shadowBlur = 0;

    // 6. Draw Player Ship
    const player = playerRef.current;
    if (player && player.health > 0) {
      const isInvuln = player.invulnerableTime > 0;
      const flashShow = Math.floor(player.invulnerableTime / 4) % 2 === 0;

      // Draw ship if not experiencing flash hidden state
      if (!isInvuln || flashShow) {
        ctx.save();
        ctx.translate(player.x, player.y);

        // Neon cyber cyan cockpit model
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#06B6D4';

        // Draw main body (polygon)
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.lineTo(34, 14); // Nose cone
        ctx.lineTo(0, 20);
        ctx.lineTo(-8, 14);
        ctx.closePath();
        ctx.fillStyle = '#22D3EE';
        ctx.fill();

        // Draw wings
        ctx.beginPath();
        ctx.moveTo(-10, 4);
        ctx.lineTo(6, 14);
        ctx.lineTo(-10, 24);
        ctx.lineTo(-6, 14);
        ctx.closePath();
        ctx.fillStyle = '#0891B2';
        ctx.fill();

        // Engine flame thruster flare
        ctx.beginPath();
        ctx.moveTo(-8, 11);
        ctx.lineTo(-18 - Math.random() * 8, 14);
        ctx.lineTo(-8, 17);
        ctx.closePath();
        ctx.fillStyle = '#FBBF24';
        ctx.fill();

        ctx.restore();
        ctx.shadowBlur = 0;

        // Draw active bubble boundary shield
        if (player.shield > 0) {
          ctx.beginPath();
          ctx.arc(
            player.x + player.width / 2,
            player.y + player.height / 2,
            24,
            0,
            Math.PI * 2
          );
          ctx.shadowBlur = 15;
          ctx.shadowColor = '#38BDF8';
          ctx.strokeStyle = `rgba(56, 189, 248, ${0.4 + (player.shield * 0.15)})`;
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
    }

    // 7. Draw Enemies (Meteors and neon fighter crafts)
    enemiesRef.current.forEach((en) => {
      ctx.save();
      ctx.translate(en.x, en.y);

      const isBoss = [EnemyType.BOSS_S1, EnemyType.BOSS_S2, EnemyType.BOSS_S3].includes(en.type);

      if (en.type === EnemyType.METEOR_LARGE || en.type === EnemyType.METEOR_SMALL) {
        // Rocks
        ctx.beginPath();
        const pts = en.type === EnemyType.METEOR_LARGE ? 8 : 6;
        const rad = en.width / 2;
        ctx.translate(rad, rad);
        // Slow rotation relative to tick
        ctx.rotate(en.patternTimer * 0.005);
        
        for (let i = 0; i < pts; i++) {
          const angle = (i / pts) * Math.PI * 2;
          const offsetDist = rad * (0.8 + Math.abs(Math.sin(i * 1.7)) * 0.22);
          const px = Math.cos(angle) * offsetDist;
          const py = Math.sin(angle) * offsetDist;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = en.color;
        ctx.fill();
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 2;
        ctx.stroke();

      } else if (isBoss) {
        // Draw Stage 1 Boss NEBULA CORE (Orb design)
        if (en.type === EnemyType.BOSS_S1) {
          ctx.shadowBlur = 16;
          ctx.shadowColor = '#3B82F6';

          // Outer revolving core segments
          const orbits = 4;
          for (let i = 0; i < orbits; i++) {
            const angle = (i / orbits) * Math.PI * 2 + (en.patternTimer * 0.02);
            ctx.beginPath();
            ctx.arc(
              en.width/2 + Math.cos(angle) * 44,
              en.height/2 + Math.sin(angle) * 44,
              12,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = '#60A5FA';
            ctx.fill();
          }

          // Main Center Orb
          ctx.beginPath();
          ctx.arc(en.width / 2, en.height / 2, 28, 0, Math.PI * 2);
          ctx.fillStyle = en.color;
          ctx.fill();

          // Pulsating inner eye
          ctx.beginPath();
          ctx.arc(en.width / 2, en.height / 2, 12 + Math.sin(en.patternTimer * 0.25) * 3, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();

          // Boss S1 health outline ring
          ctx.beginPath();
          ctx.arc(en.width/2, en.height/2, en.width/2 - 2, 0, (en.health / en.maxHealth) * Math.PI * 2);
          ctx.strokeStyle = '#3B82F6';
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Draw Stage 2 Boss GIGA CHRYSALIS (Bio Cocoon)
        if (en.type === EnemyType.BOSS_S2) {
          ctx.shadowBlur = 18;
          ctx.shadowColor = '#10B981';

          // Bio organic pod shape
          ctx.beginPath();
          ctx.ellipse(en.width / 2, en.height / 2, 38, 55, 0, 0, Math.PI * 2);
          ctx.fillStyle = en.color;
          ctx.fill();

          // Spore tendrils
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(10, 20);
          ctx.quadraticCurveTo(-15 + Math.sin(en.patternTimer * 0.08) * 10, 40, -10, 60);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(10, 100);
          ctx.quadraticCurveTo(-15 - Math.sin(en.patternTimer * 0.08) * 10, 80, -10, 60);
          ctx.stroke();

          // Inner glowing pulsing jelly core
          ctx.beginPath();
          ctx.arc(en.width/2, en.height/2, 18 + Math.abs(Math.sin(en.patternTimer * 0.12)) * 6, 0, Math.PI * 2);
          ctx.fillStyle = '#A7F3D0';
          ctx.fill();

          // S2 health ring
          ctx.beginPath();
          ctx.arc(en.width/2, en.height/2, en.width/2 - 6, 0, (en.health / en.maxHealth) * Math.PI * 2);
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Draw Stage 3 Boss HYPER DREADNOUGHT (Giant Titan Battlefortress)
        if (en.type === EnemyType.BOSS_S3) {
          ctx.shadowBlur = 25;
          ctx.shadowColor = '#F43F5E';

          // Bulkhead armor body
          ctx.fillStyle = '#475569';
          ctx.fillRect(10, 0, en.width - 20, en.height);

          // Front shield slope pointers
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-40, en.height / 2);
          ctx.lineTo(10, en.height);
          ctx.closePath();
          ctx.fillStyle = '#1E293B';
          ctx.fill();

          // Red weapon battery conduits
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(0, 20, 24, 6);
          ctx.fillRect(0, 70, 24, 6);
          ctx.fillRect(0, 110, 24, 6);
          ctx.fillRect(0, 150, 24, 6);

          // Pulsating high-energy reactor cylinder
          ctx.fillStyle = Math.floor(en.patternTimer / 5) % 2 === 0 ? '#FDA4AF' : '#E11D48';
          ctx.fillRect(80, 50, 42, 80);

          // S3 health ring outer
          ctx.beginPath();
          ctx.arc(100, en.height/2, en.width/2 - 5, 0, (en.health / en.maxHealth) * Math.PI * 2);
          ctx.strokeStyle = '#F43F5E';
          ctx.lineWidth = 4;
          ctx.stroke();
        }

      } else {
        // Standard small neon space fighters
        ctx.shadowBlur = 10;
        ctx.shadowColor = en.color;

        if (en.type === EnemyType.FIGHTER) {
          // Sharp fighter with reverse dual wings (Facing left)
          ctx.beginPath();
          ctx.moveTo(0, en.height / 2);
          ctx.lineTo(en.width, 0);
          ctx.lineTo(en.width - 10, en.height / 2);
          ctx.lineTo(en.width, en.height);
          ctx.closePath();
          ctx.fillStyle = en.color;
          ctx.fill();
        } else if (en.type === EnemyType.SCOUT) {
          // Thin fast arrowhead dart (Facing left)
          ctx.beginPath();
          ctx.moveTo(0, en.height / 2);
          ctx.lineTo(en.width, 4);
          ctx.lineTo(en.width - 8, en.height / 2);
          ctx.lineTo(en.width, en.height - 4);
          ctx.closePath();
          ctx.fillStyle = en.color;
          ctx.fill();
        } else if (en.type === EnemyType.KAMIKAZE) {
          // Sharp spear-head rocket with orange exhaust flare (Facing left)
          ctx.beginPath();
          ctx.moveTo(6, en.height / 2);
          ctx.lineTo(en.width, 0);
          ctx.lineTo(0, en.height / 2);
          ctx.lineTo(en.width, en.height);
          ctx.closePath();
          ctx.fillStyle = en.color;
          ctx.fill();
          
          // Exhaust (Blowing to the right, behind the left-facing boat/ship)
          ctx.beginPath();
          ctx.moveTo(en.width, en.height/2 - 3);
          ctx.lineTo(en.width + 6 + Math.random() * 4, en.height/2);
          ctx.lineTo(en.width, en.height/2 + 3);
          ctx.fillStyle = '#FB923C';
          ctx.fill();
        } else if (en.type === EnemyType.DREADNOUGHT_TURRET) {
          // Octagon armored bunker turret
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(en.width - 6, 0);
          ctx.lineTo(en.width, 10);
          ctx.lineTo(en.width, en.height - 10);
          ctx.lineTo(en.width - 6, en.height);
          ctx.lineTo(6, en.height);
          ctx.lineTo(0, en.height - 10);
          ctx.lineTo(0, 10);
          ctx.closePath();
          ctx.fillStyle = '#5B21B6';
          ctx.fill();
          ctx.strokeStyle = '#D8B4FE';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Gun turret eye
          ctx.beginPath();
          ctx.arc(en.width/2, en.height/2, 7, 0, Math.PI * 2);
          ctx.fillStyle = en.color;
          ctx.fill();
        } else {
          // Default fallbacks
          ctx.beginPath();
          ctx.arc(en.width / 2, en.height / 2, en.width / 2, 0, Math.PI * 2);
          ctx.fillStyle = en.color;
          ctx.fill();
        }
      }

      ctx.restore();
      ctx.shadowBlur = 0;
    });

    // 8. Draw Explosions
    explosionsRef.current.forEach((ex) => {
      const prog = ex.life / ex.maxLife; // 1 -> 0
      const currRad = ex.maxRadius * (1 - prog);

      ctx.beginPath();
      ctx.arc(ex.x, ex.y, currRad, 0, Math.PI * 2);
      ctx.fillStyle = ex.color;
      
      // glowing aura mapping expansion
      ctx.shadowBlur = 24 * prog;
      ctx.shadowColor = ex.color;
      ctx.globalAlpha = prog;
      ctx.fill();
      ctx.globalAlpha = 1.0;
      ctx.shadowBlur = 0;
    });

    // 9. Draw Particles (sparkles)
    particlesRef.current.forEach((pt) => {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = pt.opacity;
      ctx.fillRect(pt.x, pt.pt?.y ?? pt.y, pt.size, pt.size);
    });
    ctx.globalAlpha = 1.0;

    // 10. Draw Floating HUD points text
    floatingTextsRef.current.forEach((t) => {
      const prog = t.life / t.maxLife;
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.globalAlpha = prog;
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText(t.text, t.x, t.y);
    });
    ctx.globalAlpha = 1.0;
    ctx.shadowBlur = 0;

    // 11. HUD SCREEN ALERT NOTIFICATIONS
    // Boss warning siren alerts
    if (bossAlertFrames.current > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      ctx.fillStyle = '#EF4444';
      ctx.font = 'black 38px monospace';
      ctx.textAlign = 'center';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#FF0000';
      ctx.fillText('⚠ WARNING: BOSS APPROACHING ⚠', canvasWidth / 2, canvasHeight / 2 - 20);
      
      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = '#FDA4AF';
      ctx.fillText('超巨大戦闘艦の対空レーダーに捕捉されました！身構えろ！', canvasWidth / 2, canvasHeight / 2 + 15);
      ctx.restore();
    }

    // 12. STAGE TITLE OVERLAYS (Show for first 150 frames)
    if (stageTickRef.current < 160) {
      const introProg = stageTickRef.current / 160; // 0 -> 1
      let stageAlpha = 1.0;
      if (introProg > 0.8) {
        stageAlpha = (1.0 - introProg) * 5; // fade out in last 20%
      }

      ctx.save();
      ctx.globalAlpha = stageAlpha * 0.8;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
      ctx.fillRect(0, canvasHeight / 2 - 70, canvasWidth, 140);
      
      ctx.globalAlpha = stageAlpha;
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#06B6D4';
      ctx.fillStyle = '#22D3EE';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`--- STAGE 0${currentStageIdx + 1} ---`, canvasWidth / 2, canvasHeight / 2 - 35);
      
      ctx.font = 'black 30px monospace';
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#FFFFFF';
      ctx.fillText(STAGE_LIST[currentStageIdx].name, canvasWidth / 2, canvasHeight / 2 - 5);
      
      ctx.font = 'normal 14px sans-serif';
      ctx.fillStyle = '#94A3B8';
      ctx.shadowBlur = 0;
      ctx.fillText(STAGE_LIST[currentStageIdx].description, canvasWidth / 2, canvasHeight / 2 + 25);
      ctx.restore();
    }

    // 13. UI STAGE TIMEFRAME PROGRESS BAR (at bottom top boundary)
    const currentStageObj = STAGE_LIST[currentStageIdx];
    if (!currentStageObj.bossSpawned) {
      const scrollPct = Math.min(1.0, stageTickRef.current / currentStageObj.duration);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.fillRect(0, canvasHeight - 2.5, canvasWidth, 2.5);

      ctx.fillStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.fillRect(0, canvasHeight - 2.5, canvasWidth * scrollPct, 2.5);
    }

    // 14. Bomb Screen Flash Overlay (Visual Effect)
    if (bombFlashRef.current > 0) {
      const alpha = Math.min(1.0, bombFlashRef.current / 25);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.9})`;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      
      ctx.strokeStyle = `rgba(251, 146, 60, ${alpha})`;
      ctx.lineWidth = 18 * (1 - alpha);
      ctx.beginPath();
      const pX = playerRef.current ? playerRef.current.x : canvasWidth / 2;
      const pY = playerRef.current ? playerRef.current.y : canvasHeight / 2;
      ctx.arc(pX, pY, (1 - alpha) * 900, 0, Math.PI * 2);
      ctx.stroke();

      bombFlashRef.current--;
    }

    ctx.restore(); // end camera shake
  };

  const prevGameStateRef = useRef<GameState | null>(null);

  // Handle stage auto-start and music resumption dynamically based on game state transitions
  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      const prev = prevGameStateRef.current;
      if (prev === GameState.PAUSED) {
        // Just resume BGM upon return from pauses
        audio.startBGM();
      } else {
        // Trigger a fresh stage setup if coming from titles, stage clears, or game-overs
        startStage(currentStageIdx + 1);
      }
    } else if (gameState === GameState.PAUSED) {
      audio.stopBGM();
    }
    prevGameStateRef.current = gameState;
  }, [gameState, currentStageIdx, startStage]);

  // Main tick scheduler hook loop block
  useEffect(() => {
    let animationFrameId: number;

    const gameTick = () => {
      updateGame();
      renderCanvas();
      animationFrameId = requestAnimationFrame(gameTick);
    };

    if (gameState === GameState.PLAYING) {
      animationFrameId = requestAnimationFrame(gameTick);
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameState, currentStageIdx]);

  // Expose triggers
  const handleStartRequest = (stageNum?: number) => {
    if (stageNum !== undefined) {
      startStage(stageNum);
    } else {
      // Resume or start stage 1 default
      if (gameState === GameState.PAUSED) {
        onGameStateChange(GameState.PLAYING);
      } else {
        startStage(1);
      }
    }
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full max-w-[960px] aspect-[16/9] min-h-[380px] sm:min-h-[480px] md:min-h-0 cursor-crosshair bg-slate-950 overflow-hidden rounded-2xl border-2 border-slate-800 shadow-2xl transition-all duration-300"
    >
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}

        className="w-full h-full block bg-slate-950"
      />
    </div>
  );
};
