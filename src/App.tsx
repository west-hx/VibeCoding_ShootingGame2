/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Trophy, Swords, Zap, Heart, Shield, Cpu, Volume2, 
  VolumeX, HelpCircle, Gamepad, Info
} from 'lucide-react';
import { GameState, PlayerStats, Player } from './types';
import { BASELINE_UPGRADES } from './data';
import { ShootingGame } from './components/ShootingGame';
import { GamerHUD } from './components/GamerHUD';
import { audio } from './audio';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState<number>(0);
  const [currentStageIdx, setCurrentStageIdx] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [player, setPlayer] = useState<Player | null>(null);

  // Persistent Player Stats for baseline hangar upgrades
  const [playerStats, setPlayerStats] = useState<PlayerStats>({
    score: 0,
    highScore: 0,
    credits: 0,
    maxHealthUpgrade: 0,
    speedUpgrade: 0,
    damageUpgrade: 0 // Used interchangeably as shield capacity levels
  });

  // Load persistent stats from localStorage
  useEffect(() => {
    try {
      const storedHighScore = localStorage.getItem('sh_highScore');
      const storedCredits = localStorage.getItem('sh_credits');
      const storedHP = localStorage.getItem('sh_maxHPUp');
      const storedSpeed = localStorage.getItem('sh_speedUp');
      const storedShield = localStorage.getItem('sh_shieldUp');

      setPlayerStats({
        score: 0,
        highScore: storedHighScore ? parseInt(storedHighScore, 10) : 0,
        credits: storedCredits ? parseInt(storedCredits, 10) : 100, // starts with 100 credits for free initial try!
        maxHealthUpgrade: storedHP ? parseInt(storedHP, 10) : 0,
        speedUpgrade: storedSpeed ? parseInt(storedSpeed, 10) : 0,
        damageUpgrade: storedShield ? parseInt(storedShield, 10) : 0 // maps to starting shield count!
      });
    } catch (err) {
      console.warn('LocalStorage error loading stats:', err);
    }
  }, []);

  // Sync mute state on mount
  useEffect(() => {
    setIsMuted(audio.getMuted());
  }, []);

  const handleToggleMute = () => {
    const muted = audio.toggleMute();
    setIsMuted(muted);
  };

  // Safe game starting logic
  const handleStartGame = (stageNumber?: number) => {
    // Reset temporary active score when entering stage 1 fresh
    if (stageNumber === 1 || stageNumber === undefined) {
      setScore(0);
      setCurrentStageIdx(0);
    } else {
      setCurrentStageIdx(stageNumber - 1);
    }
    
    // Implicit action triggers
    setGameState(GameState.PLAYING);
    audio.playPowerup();
  };

  const handleOpenGarage = () => {
    setGameState(GameState.GARAGE);
    audio.playPowerup();
  };

  const handleCloseGarage = () => {
    setGameState(GameState.MENU);
    audio.playPowerup();
  };

  // Buying permanent baseline spaceship upgrades
  const handlePurchaseUpgrade = (key: string) => {
    const upgrade = BASELINE_UPGRADES[key];
    if (!upgrade) return;

    let currentLvl = 0;
    if (key === 'maxHealth') currentLvl = playerStats.maxHealthUpgrade;
    if (key === 'engineSpeed') currentLvl = playerStats.speedUpgrade;
    if (key === 'shieldCapacity') currentLvl = playerStats.damageUpgrade;

    if (currentLvl >= upgrade.maxLevel) return; // already maxed

    const cost = upgrade.costs[currentLvl];
    if (playerStats.credits < cost) return; // cannot afford

    const updatedCredits = playerStats.credits - cost;
    const updatedLvl = currentLvl + 1;

    audio.playPowerup();

    setPlayerStats((prev) => {
      let nextHP = prev.maxHealthUpgrade;
      let nextSpeed = prev.speedUpgrade;
      let nextShield = prev.damageUpgrade;

      if (key === 'maxHealth') {
        nextHP = updatedLvl;
        localStorage.setItem('sh_maxHPUp', updatedLvl.toString());
      }
      if (key === 'engineSpeed') {
        nextSpeed = updatedLvl;
        localStorage.setItem('sh_speedUp', updatedLvl.toString());
      }
      if (key === 'shieldCapacity') {
        nextShield = updatedLvl;
        localStorage.setItem('sh_shieldUp', updatedLvl.toString());
      }

      localStorage.setItem('sh_credits', updatedCredits.toString());

      return {
        ...prev,
        credits: updatedCredits,
        maxHealthUpgrade: nextHP,
        speedUpgrade: nextSpeed,
        damageUpgrade: nextShield
      };
    });
  };

  const handleResetStats = () => {
    if (window.confirm('すべてのアップグレードとハイスコア、クレジットを初期化しますか？')) {
      audio.playDamage();
      localStorage.removeItem('sh_highScore');
      localStorage.removeItem('sh_credits');
      localStorage.removeItem('sh_maxHPUp');
      localStorage.removeItem('sh_speedUp');
      localStorage.removeItem('sh_shieldUp');

      setPlayerStats({
        score: 0,
        highScore: 0,
        credits: 100, // back to default
        maxHealthUpgrade: 0,
        speedUpgrade: 0,
        damageUpgrade: 0
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-x-hidden font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      
      {/* Decorative Outer Cyber Stars Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900/40 via-slate-950 to-slate-950 -z-10 pointer-events-none" />

      {/* Main Console Container */}
      <main className="flex-grow flex flex-col items-center justify-center p-4 md:p-6 lg:p-8 max-w-6xl w-full mx-auto gap-6">

        {/* Header Title Accent */}
        <header className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/40 border border-cyan-800/30 text-cyan-400 text-xs font-mono tracking-widest uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            Arcade Simulation Active
          </div>
          <h1 className="text-4xl md:text-5xl font-mono tracking-tighter uppercase font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-200 to-slate-400">
            STAR HORIZON
          </h1>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            スペースアステロイドベルトから超巨大戦艦の深部へ。自機をカスタム強化し銀河を死守せよ！
          </p>
        </header>

        {/* Central Arcade Screen wrapper */}
        <section className="relative w-full max-w-[960px] aspect-[16/9] min-h-[380px] sm:min-h-[480px] md:min-h-0 bg-slate-900 rounded-3xl border-4 border-slate-800 shadow-[0_0_50px_rgba(0,0,0,0.8),_0_0_20px_rgba(6,182,212,0.1)] overflow-hidden">
          
          {/* Active Canvas Game Window */}
          <ShootingGame
            gameState={gameState}
            onGameStateChange={setGameState}
            onScoreChange={setScore}
            onCreditsChange={(credits) => setPlayerStats(prev => ({ ...prev, credits }))}
            playerStats={playerStats}
            setPlayerStats={setPlayerStats}
            currentStageIdx={currentStageIdx}
            setCurrentStageIdx={setCurrentStageIdx}
            onPlayerUpdate={setPlayer}
          />

          {/* Connected HUD Menu Layer Overlay */}
          <GamerHUD
            gameState={gameState}
            score={score}
            highScore={playerStats.highScore}
            credits={playerStats.credits}
            player={player}
            playerStats={{
              ...playerStats,
              shieldCapacityUpgrade: playerStats.damageUpgrade // internal HUD keys adapter
            }}
            currentStageIdx={currentStageIdx}
            totalStages={3}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onStartGame={handleStartGame}
            onOpenGarage={handleOpenGarage}
            onCloseGarage={handleCloseGarage}
            onPurchaseUpgrade={handlePurchaseUpgrade}
            onResetStats={handleResetStats}
          />
        </section>

        {/* Bottom Details / Side-Cards: Layout under the cabinet */}
        <section className="w-full max-w-[960px] grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Column 1: Power-up Systems documentation */}
          <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800 p-4 rounded-xl space-y-2 text-xs">
            <h3 className="font-mono text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Zap size={14} /> パワーアップアイテム
            </h3>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              敵機を破壊すると確率で出現するオーブ。回収すると即時機能追加されます：
            </p>
            <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
              <div className="flex items-center gap-1"><span className="w-4 h-4 rounded-full bg-amber-500 font-mono text-slate-950 font-bold text-[9px] flex items-center justify-center">S</span> <span>エンジン加速</span></div>
              <div className="flex items-center gap-1"><span className="w-4 h-4 rounded-full bg-emerald-500 font-mono text-slate-950 font-bold text-[9px] flex items-center justify-center">W</span> <span>3方向拡散弾</span></div>
              <div className="flex items-center gap-1"><span className="w-4 h-4 rounded-full bg-pink-500 font-mono text-slate-950 font-bold text-[9px] flex items-center justify-center">L</span> <span>最大貫通光弾</span></div>
              <div className="flex items-center gap-1"><span className="w-4 h-4 rounded-full bg-indigo-500 font-mono text-slate-950 font-bold text-[9px] flex items-center justify-center">O</span> <span>追従子機ポッド</span></div>
              <div className="flex items-center gap-1"><span className="w-4 h-4 rounded-full bg-sky-500 font-mono text-slate-950 font-bold text-[9px] flex items-center justify-center">B</span> <span>バリアシールド</span></div>
              <div className="flex items-center gap-1"><span className="w-4 h-4 rounded-full bg-red-500 font-mono text-slate-950 font-bold text-[9px] flex items-center justify-center">E</span> <span>緊急ボム追加</span></div>
            </div>
          </div>

          {/* Column 2: In-game Controls with icons */}
          <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800 p-4 rounded-xl space-y-2 text-xs">
            <h3 className="font-mono text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Gamepad size={14} /> 操作オプション
            </h3>
            <p className="text-slate-400 leading-relaxed text-[11px]">
              キーボードを使用して自機をコントロールします：
            </p>
            <div className="space-y-1.5 text-[11px] pt-0.5 text-slate-300">
              <div className="flex justify-between">
                <span className="font-semibold text-cyan-300">🎮 移動コントロール:</span>
                <span>WASD キー / 方向キー</span>
              </div>
              <p className="text-slate-500 text-[10px] pl-2 leading-tight">
                上下左右の移動キーで滑らかにナビゲートします。
              </p>
              <div className="flex justify-between">
                <span className="font-semibold text-cyan-300">🔥 攻撃＆アクション:</span>
                <span>Space / J / F (ショット)</span>
              </div>
              <p className="text-slate-500 text-[10px] pl-2 leading-tight">
                ショットキーで連射、Kキー/Shiftで全画面一掃緊急メガボムを放ちます。
              </p>
            </div>
          </div>

          {/* Column 3: Stats Record & Permanent baseline Garage spec */}
          <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800 p-4 rounded-xl space-y-2 text-xs flex flex-col justify-between">
            <div>
              <h3 className="font-mono text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Trophy size={14} /> パイロット・ログ
              </h3>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 mt-1 text-[11px]">
                <span className="text-slate-400">ベストレコード:</span>
                <span className="font-mono text-cyan-300 font-bold text-right">
                  {playerStats.highScore.toLocaleString()} pts
                </span>
                <span className="text-slate-400">Hangar 拡張HP:</span>
                <span className="font-mono text-amber-400 font-bold text-right">
                  +{playerStats.maxHealthUpgrade} (初期: 3)
                </span>
                <span className="text-slate-400">初期シールド数:</span>
                <span className="font-mono text-sky-400 font-bold text-right">
                  {playerStats.damageUpgrade}
                </span>
              </div>
            </div>
            
            <div className="border-t border-slate-800 pt-1 text-[10px] text-slate-500 text-right italic font-mono flex justify-end gap-1 items-center">
              <Info size={10} /> Local Storage Auto Saved
            </div>
          </div>

        </section>

      </main>

      {/* Retro Footer Accent */}
      <footer className="w-full py-4 border-t border-slate-950/20 bg-slate-950 text-center text-[10px] text-slate-600 tracking-wider">
        © 2026 STAR HORIZON ACADEMY FLIGHT COMMAND. ALL SYSTEMS READY CO-10.
      </footer>
    </div>
  );
}
