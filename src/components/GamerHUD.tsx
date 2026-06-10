/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Volume2, VolumeX, Shield, Heart, Swords, Play, Zap, 
  RotateCcw, Sparkles, Cpu, Award, Trophy, Key, ArrowRightLeft
} from 'lucide-react';
import { GameState, Player, PlayerStats, PowerUpType } from '../types';
import { BASELINE_UPGRADES, BaseUpgrade } from '../data';
import { audio } from '../audio';

interface GamerHUDProps {
  gameState: GameState;
  score: number;
  highScore: number;
  credits: number;
  player: Player | null;
  playerStats: PlayerStats;
  currentStageIdx: number;
  totalStages: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onStartGame: (stageNumber?: number) => void;
  onOpenGarage: () => void;
  onCloseGarage: () => void;
  onPurchaseUpgrade: (key: string) => void;
  onResetStats: () => void;
}

export const GamerHUD: React.FC<GamerHUDProps> = ({
  gameState,
  score,
  highScore,
  credits,
  player,
  playerStats,
  currentStageIdx,
  totalStages,
  isMuted,
  onToggleMute,
  onStartGame,
  onOpenGarage,
  onCloseGarage,
  onPurchaseUpgrade,
  onResetStats
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-10 text-white font-sans select-none">
      
      {/* HEADER HUD: Always visible while playing, paused, or clean menu */}
      <header className="w-full flex justify-between items-center pointer-events-auto bg-slate-900/80 backdrop-blur-md px-4 py-2 border border-slate-800 rounded-lg shadow-lg">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="text-cyan-400 font-mono tracking-widest text-lg font-bold">STAR</span>
            <span className="text-amber-400 font-mono tracking-widest text-lg font-bold">HORIZON</span>
          </div>
          
          {gameState === GameState.PLAYING && player && (
            <div className="hidden md:flex items-center gap-4 ml-6 border-l border-slate-800 pl-6">
              {/* HP Meter */}
              <div className="flex items-center gap-1">
                <span className="text-xs text-rose-400 font-mono uppercase mr-1">LIFE:</span>
                {Array.from({ length: player.maxHealth }).map((_, i) => (
                  <Heart 
                    key={i} 
                    size={16} 
                    className={`${i < player.health ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_4px_rgba(244,63,94,0.6)]' : 'text-slate-800'}`} 
                  />
                ))}
              </div>
              
              {/* Shield Indicators */}
              <div className="flex items-center gap-1">
                <span className="text-xs text-cyan-400 font-mono uppercase mr-1">BARRIER:</span>
                {Array.from({ length: 3 }).map((_, i) => (
                  <Shield 
                    key={i} 
                    size={16} 
                    className={`${i < player.shield ? 'text-cyan-400 fill-cyan-400/40 drop-shadow-[0_0_4px_rgba(34,211,238,0.6)]' : 'text-slate-800'}`} 
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Score & Audio Controls */}
        <div className="flex items-center gap-4">
          {/* Score Counter */}
          <div className="text-right font-mono">
            <div className="text-[10px] text-slate-500 tracking-wider">SCORE</div>
            <div className="text-lg font-bold text-cyan-300 drop-shadow-[0_0_4px_rgba(34,211,238,0.4)]">
              {score.toLocaleString()}
            </div>
          </div>
          
          {/* Highscore Tracker */}
          <div className="hidden sm:block text-right font-mono border-l border-slate-800 pl-4">
            <div className="text-[10px] text-slate-500 tracking-wider flex items-center gap-1">
              <Trophy size={10} className="text-amber-500" /> HIGH SCORE
            </div>
            <div className="text-md font-bold text-amber-400">
              {Math.max(highScore, score).toLocaleString()}
            </div>
          </div>

          {/* Credits */}
          <div className="text-right font-mono border-l border-slate-800 pl-4">
            <div className="text-[10px] text-slate-500 tracking-wider">CREDITS</div>
            <div className="text-md font-bold text-emerald-400">
              🪙 {credits}
            </div>
          </div>

          {/* Audio Button */}
          <button 
            onClick={onToggleMute}
            className="p-1 px-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 active:scale-95 transition-all text-slate-300"
            title="Toggle Mute"
          >
            {isMuted ? <VolumeX size={18} className="text-rose-400" /> : <Volume2 size={18} className="text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* ACTIVE SCREEN OVERLAYS */}
      <div className={`flex-grow flex items-center justify-center relative w-full ${gameState !== GameState.PLAYING ? 'pointer-events-auto overflow-y-auto max-h-full py-2 px-1' : 'pointer-events-none'}`}>
        <AnimatePresence>
          
          {/* 1. Main Menu Mode */}
          {gameState === GameState.MENU && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto bg-slate-950/95 border-2 border-cyan-500/30 p-4 md:p-6 rounded-2xl max-w-lg w-full max-h-full overflow-y-auto flex flex-col items-center text-center shadow-2xl shadow-cyan-950/20 scrollbar-thin"
            >
              <h1 className="text-3xl md:text-4xl font-mono font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-amber-300">
                STAR HORIZON
              </h1>
              <p className="text-xs text-cyan-400/80 tracking-widest uppercase font-mono mt-1 mb-5">
                RETRO SHOOTING EVOLUTION
              </p>
              
              <div className="w-full bg-slate-900/60 backdrop-blur-sm rounded-xl p-3 border border-slate-900 text-left font-mono text-xs text-slate-300 mb-6">
                <div className="flex justify-between border-b border-slate-800/85 pb-1 max-w-full font-bold uppercase tracking-wider text-amber-400">
                  <span>パイロット操縦マニュアル</span>
                  <span>FLIGHT PROTOCOL</span>
                </div>
                <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 pt-2 text-[11px] text-slate-400">
                  <div><span className="text-cyan-400 font-bold">W,A,S,D / 方向キー</span>: 自機移動</div>
                  <div><span className="text-cyan-400 font-bold">SPACE / Jキー</span>: メイン射撃</div>
                  <div><span className="text-rose-400 font-bold">SHIFT / Kキー</span>: 破壊ボム</div>
                  <div className="text-emerald-400/90 font-sans">※ フルキーボードでの操縦推奨</div>
                </div>
              </div>

              <div className="flex w-full gap-4">
                <button
                  onClick={() => onStartGame(1)}
                  className="flex-1 pointer-events-auto bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold py-3.5 px-6 rounded-xl shadow-lg hover:shadow-cyan-500/20 active:scale-95 transition-all text-sm flex items-center justify-center gap-2"
                >
                  <Play size={16} fill="black" /> スタート
                </button>
                
                <button
                  onClick={onOpenGarage}
                  className="pointer-events-auto bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold py-3.5 px-6 rounded-xl active:scale-95 transition-all text-sm flex items-center justify-center gap-2"
                >
                  <Cpu size={16} className="text-amber-400" /> 強化
                </button>
              </div>

              {highScore > 0 && (
                <div className="mt-4 flex gap-2 items-center text-xs text-amber-500 font-mono">
                  <Award size={14} /> ハイスコア記録中: {highScore.toLocaleString()} pts
                </div>
              )}
            </motion.div>
          )}

          {/* 2. Hangar Upgrades Screen */}
          {gameState === GameState.GARAGE && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto bg-slate-950/98 border border-amber-500/30 p-4 md:p-6 rounded-2xl max-w-2xl w-full max-h-full overflow-y-auto flex flex-col shadow-2xl scrollbar-thin"
            >
              <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Cpu size={20} className="text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
                  <h2 className="text-xl font-mono font-bold uppercase tracking-wider text-amber-400">
                    機体強化 (BASE UPGRADES)
                  </h2>
                </div>
                <div className="text-sm font-mono text-emerald-400 font-bold">
                  所持クレジット: 🪙 {credits}
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                ミッションで回収したクレジットを使用し、出撃時の自機の初期能力を永続的にカスタムアップグレードします。
              </p>

              <div className="space-y-4 flex-grow mb-6">
                {Object.keys(BASELINE_UPGRADES).map((field) => {
                  const upgrade: BaseUpgrade = BASELINE_UPGRADES[field];
                  // Determine level from overall player stats
                  let currentLvl = 0;
                  if (field === 'maxHealth') currentLvl = playerStats.maxHealthUpgrade;
                  if (field === 'engineSpeed') currentLvl = playerStats.speedUpgrade;
                  if (field === 'shieldCapacity') currentLvl = playerStats.shieldCapacityUpgrade ?? playerStats.damageUpgrade; // mappings

                  const isMaxIdx = currentLvl >= upgrade.maxLevel;
                  const nextCost = isMaxIdx ? 0 : upgrade.costs[currentLvl];
                  const canAfford = credits >= nextCost && !isMaxIdx;

                  return (
                    <div key={field} className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-200">{upgrade.name}</span>
                          <span className="text-amber-400 font-mono text-xs font-bold">Lv.{currentLvl}/{upgrade.maxLevel}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{upgrade.description}</p>
                        
                        {/* Progress Indicators */}
                        <div className="flex gap-1.5 mt-2">
                          {Array.from({ length: upgrade.maxLevel }).map((_, idx) => (
                            <div 
                              key={idx} 
                              className={`h-1.5 flex-1 rounded-sm ${
                                idx < currentLvl 
                                  ? 'bg-amber-400 shadow-[0_0_4px_rgba(251,191,36,0.5)]' 
                                  : 'bg-slate-800'
                              }`} 
                            />
                          ))}
                        </div>
                      </div>

                      <div className="w-full md:w-auto flex items-center justify-between md:justify-end gap-3 border-t border-slate-800/50 md:border-none pt-2 md:pt-0">
                        {!isMaxIdx ? (
                          <div className="text-left md:text-right font-mono text-xs">
                            <span className="text-slate-500">必要費用:</span>
                            <div className="text-[13px] font-bold text-emerald-400">🪙 {nextCost}</div>
                          </div>
                        ) : (
                          <div className="text-[11px] uppercase font-mono text-amber-400 font-bold border border-amber-600/30 px-2 py-0.5 rounded bg-amber-950/20">
                            ★ MAXED
                          </div>
                        )}

                        {!isMaxIdx && (
                          <button
                            onClick={() => onPurchaseUpgrade(field)}
                            disabled={!canAfford}
                            className={`px-4 py-2 rounded-lg font-bold text-xs uppercase transition-all ${
                              canAfford 
                                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 active:scale-95 cursor-pointer shadow-lg shadow-emerald-950/10' 
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            強化する
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={onResetStats}
                  className="px-3.5 py-2 text-xs text-rose-400 border border-rose-500/20 hover:bg-rose-500/10 hover:border-rose-500/30 rounded-lg transition-all font-semibold uppercase"
                >
                  初期化する (Reset)
                </button>
                <button
                  onClick={onCloseGarage}
                  className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg active:scale-95 transition-all text-center uppercase"
                >
                  閉じる (Back to Menu)
                </button>
              </div>
            </motion.div>
          )}

          {/* 3. Paused Screen */}
          {gameState === GameState.PAUSED && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto bg-slate-950/90 border border-slate-700 p-4 md:p-6 rounded-2xl max-w-sm w-full max-h-full overflow-y-auto flex flex-col items-center shadow-2xl text-center scrollbar-thin"
            >
              <h2 className="text-2xl font-mono font-bold text-amber-400 uppercase tracking-widest mb-1.5 animate-pulse">
                PAUSED PROGRESS
              </h2>
              <p className="text-xs text-slate-400 mb-6">ゲームが一時停止されています</p>
              
              <div className="flex flex-col gap-3 w-full">
                <button
                  onClick={() => onStartGame(0)} // resumes loop implicitly style change
                  className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 rounded-lg active:scale-95 transition-all text-sm uppercase"
                >
                  戦闘再開 (Resume Flight)
                </button>
                <button
                  onClick={onCloseGarage} // custom reset/return
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2.5 rounded-lg active:scale-95 transition-all text-xs uppercase"
                >
                  タイトルへ戻る (Abandon Mission)
                </button>
              </div>
            </motion.div>
          )}

          {/* 4. Game Over Screen */}
          {gameState === GameState.GAME_OVER && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto bg-slate-950/95 border-2 border-rose-500/30 p-4 md:p-6 rounded-2xl max-w-md w-full max-h-full overflow-y-auto flex flex-col items-center shadow-2xl shadow-rose-950/20 text-center scrollbar-thin"
            >
              <div className="w-14 h-14 bg-rose-500/10 border border-rose-500 rounded-full flex items-center justify-center mb-4">
                <RotateCcw size={26} className="text-rose-500 animate-spin" style={{ animationDuration: '6s' }} />
              </div>
              <h2 className="text-3xl font-mono font-black text-rose-500 uppercase tracking-widest mb-1">
                MISSION FAILED
              </h2>
              <div className="text-xs text-rose-400 font-mono tracking-widest uppercase mb-4">撃破されました</div>
              
              {/* Score Display */}
              <div className="w-full bg-slate-900/60 rounded-xl p-4 border border-slate-800 mb-6 font-mono space-y-2 text-left">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">獲得スコア:</span>
                  <span className="text-lg font-bold text-cyan-300">{score.toLocaleString()} pts</span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-slate-800/80 pt-2 text-emerald-400">
                  <span className="text-slate-400">回収クレジット:</span>
                  <span className="font-bold">🪙 +{Math.floor(score * 0.05)} (+5%)</span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-slate-800/80 pt-2 text-slate-300">
                  <span className="text-slate-400">累計クレジット:</span>
                  <span className="font-bold">🪙 {credits + Math.floor(score * 0.05)}</span>
                </div>
              </div>

              <div className="flex w-full gap-3">
                <button
                  onClick={() => onStartGame(currentStageIdx + 1)} // Retry this level
                  className="flex-1 bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-rose-500/20 active:scale-95 transition-all text-xs uppercase"
                >
                  再挑戦する (Retry Stage)
                </button>
                <button
                  onClick={onOpenGarage}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-400 font-bold py-3 px-4 rounded-xl active:scale-95 transition-all text-xs uppercase flex items-center justify-center gap-1.5"
                >
                  <Cpu size={14} /> 強化へ
                </button>
              </div>
            </motion.div>
          )}

          {/* 5. Stage Clear Overlay */}
          {gameState === GameState.STAGE_CLEAR && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto bg-slate-950/95 border-2 border-emerald-500/30 p-4 md:p-6 rounded-2xl max-w-md w-full max-h-full overflow-y-auto flex flex-col items-center shadow-2xl shadow-emerald-950/20 text-center scrollbar-thin"
            >
              <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500 rounded-full flex items-center justify-center mb-4 text-emerald-400 animate-bounce">
                <Sparkles size={26} />
              </div>
              <h2 className="text-3xl font-mono font-black text-emerald-400 uppercase tracking-widest mb-1 animate-pulse">
                STAGE CLEAR
              </h2>
              <p className="text-xs text-emerald-400 tracking-wider uppercase font-mono mb-4">作戦フェーズ完了！</p>
              
              <div className="w-full bg-slate-900/60 rounded-xl p-4 border border-slate-800 mb-6 font-mono space-y-2 text-left">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-sans">獲得スコア:</span>
                  <span className="text-lg font-bold text-cyan-300">{score.toLocaleString()} pts</span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-slate-800/85 pt-2 text-emerald-400">
                  <span className="text-slate-400 font-sans">ステージ撃破ボーナス:</span>
                  <span className="font-bold">🪙 +300 クレジット</span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-slate-800/85 pt-2 text-slate-300">
                  <span className="text-slate-400 font-sans font-medium">累計クレジット:</span>
                  <span className="font-bold">🪙 {credits}</span>
                </div>
              </div>

              <div className="flex w-full gap-3">
                {currentStageIdx + 1 < totalStages ? (
                  <button
                    onClick={() => onStartGame(currentStageIdx + 2)} // Start Next Stage (1-indexed input starts at currentStageIdx + 2)
                    className="flex-grow bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold py-3.5 px-6 rounded-xl shadow-lg active:scale-95 transition-all text-xs uppercase flex items-center justify-center gap-1"
                  >
                    次のステージへ進む <Award size={14} />
                  </button>
                ) : (
                  <button
                    onClick={() => onStartGame(1)} // loop fallback / done handled in main-clear
                    className="flex-grow bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3.5 rounded-xl text-xs uppercase"
                  >
                    エンディングへ
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {/* 6. Game Clear / Ending Screen */}
          {gameState === GameState.GAME_CLEAR && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto bg-slate-950/98 border-2 border-amber-400/40 p-4 md:p-6 rounded-2xl max-w-lg w-full max-h-full overflow-y-auto flex flex-col items-center shadow-2xl shadow-amber-950/20 text-center scrollbar-thin"
            >
              <div className="w-16 h-16 bg-gradient-to-tr from-amber-400 to-yellow-300 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20 mb-4 animate-bounce">
                <Trophy size={32} className="text-slate-950" />
              </div>
              <h2 className="text-3xl font-mono font-black text-amber-400 uppercase tracking-widest mb-1">
                VICTORY OVER INFINITY
              </h2>
              <div className="text-xs text-amber-300 font-mono tracking-widest uppercase mb-4">全ステージ完全クリア！</div>
              
              <div className="w-full bg-slate-900/60 rounded-xl p-4 border border-slate-800 text-left text-xs text-slate-300 space-y-2.5 mb-6">
                <p className="leading-relaxed text-center font-sans text-slate-200">
                  「全ての防衛司令戦艦のコアを完全消滅させた。銀河系の平和は君の果敢なる迎撃によって保たれたのだ。帰投せよ、伝説のフライトマスターよ！」
                </p>
                <div className="border-t border-slate-800 pt-2 flex justify-between items-center font-mono text-xs">
                  <span className="text-slate-400">最終獲得スコア:</span>
                  <span className="text-base font-bold text-cyan-300">{score.toLocaleString()} pts</span>
                </div>
                <div className="flex justify-between items-center font-mono text-xs border-t border-slate-800/80 pt-2 text-emerald-400">
                  <span className="text-slate-400">銀河救世特別ボーナス:</span>
                  <span className="font-bold">🪙 +1000 クレジット</span>
                </div>
              </div>

              <div className="flex w-full gap-3">
                <button
                  onClick={onOpenGarage}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-400 font-bold py-3 px-4 rounded-xl active:scale-95 transition-all text-xs uppercase"
                >
                  さらに宇宙船を強化する
                </button>
                <button
                  onClick={() => onStartGame(1)} // Restart Stage 1
                  className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold py-3 px-4 rounded-xl active:scale-95 transition-all text-xs uppercase"
                >
                  もう一度戦う
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* FOOTER HUD: Only visible while playing for temporary Option status and Powerups in-game */}
      <footer className="w-full flex justify-between items-end">
        {gameState === GameState.PLAYING && player ? (
          <div className="bg-slate-950/80 backdrop-blur-sm border border-slate-800/60 p-3 rounded-lg flex flex-wrap gap-4 text-xs font-mono select-none pointer-events-auto h-auto max-w-[95%]">
            <div className="flex items-center gap-1.5 border-r border-slate-800 pr-3">
              <Zap size={14} className="text-amber-400" />
              <span className="text-slate-400">ENGINE LV:</span>
              <span className="font-bold text-amber-400">{player.speedLevel}</span>
            </div>

            <div className="flex items-center gap-1.5 border-r border-slate-800 pr-3">
              <Swords size={14} className="text-emerald-400" />
              <span className="text-slate-400">MAIN SHOT:</span>
              <span className="font-bold text-emerald-400">
                {player.shotLevel === 1 ? 'SINGLE' : player.shotLevel === 2 ? 'DOUBLE' : player.shotLevel === 3 ? 'SPREAD' : 'HYPER SPREAD'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 border-r border-slate-800 pr-3">
              <span className="text-pink-400 font-black">⚡</span>
              <span className="text-slate-400">LASER:</span>
              <span className="font-bold text-pink-400">
                {player.laserLevel === 0 ? 'OFF' : `LV.${player.laserLevel}`}
              </span>
            </div>

            <div className="flex items-center gap-1.5 border-r border-slate-800 pr-3">
              <Cpu size={14} className="text-indigo-400" />
              <span className="text-slate-400">OPTIONS:</span>
              <span className="font-bold text-indigo-400">{player.optionCount} / 2</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-rose-500 font-black">💣</span>
              <span className="text-slate-400">BOMBS:</span>
              <span className="font-bold text-rose-500">{player.bombCount}</span>
            </div>
          </div>
        ) : (
          <div /> /* spacer */
        )}

        {/* Floating Pause/Play Hint when in-game */}
        {gameState === GameState.PLAYING && (
          <div className="bg-slate-900/60 backdrop-blur-sm px-3 py-1.5 border border-slate-800 rounded text-[10px] text-slate-400 font-mono tracking-wider">
            ESC / P : PAUSE
          </div>
        )}
      </footer>
    </div>
  );
};
