import React, { useEffect, useRef } from 'react';
import { MAX_EQUIPPED_RELICS, NIGHTFARERS, NIGHTLORD_EXPEDITIONS, RARITY_COLORS } from '../game/constants';
import { HudSnapshot, StatusKind } from '../game/types';
import { NightreignAbilityHud } from './NightreignAbilityHud';
import { QuickItemCluster } from './QuickItemCluster';
import { WeaponIcon } from './WeaponIcon';

function formatGroundStatus(status: StatusKind): string {
  switch (status) {
    case 'bleed':
      return 'Bleed';
    case 'frost':
      return 'Frostbite';
    case 'rot':
      return 'Scarlet Rot';
    case 'lightning':
      return 'Lightning';
    case 'holy':
      return 'Holy';
    default:
      return 'Physical';
  }
}

interface GameHudProps {
  hud: HudSnapshot;
  onBindMinimap: (el: HTMLCanvasElement | null) => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleMap: () => void;
  onRestart: () => void;
  onSkill: () => void;
  onUltimate: () => void;
  onFlask: () => void;
  onInteract: () => void;
  onCycleLeft: () => void;
  onCycleRight: () => void;
  onCycleQuickItem: (delta: number) => void;
  onUseQuickItem: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onBindMinimap,
  onTogglePause,
  onToggleMute,
  onToggleMap,
  onRestart,
  onSkill,
  onUltimate,
  onFlask,
  onInteract,
  onCycleLeft,
  onCycleRight,
  onCycleQuickItem,
  onUseQuickItem,
}) => {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    onBindMinimap(minimapRef.current);
    return () => onBindMinimap(null);
  }, [onBindMinimap]);

  const cfg = NIGHTFARERS[hud.classId];
  const isHold = hud.sceneMode === 'roundtable_hold';
  const targetExpedition =
    NIGHTLORD_EXPEDITIONS.find((e) => e.id === hud.selectedNightlordId) ?? NIGHTLORD_EXPEDITIONS[0];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ghostPct = Math.max(0, Math.min(100, (hud.ghostHp / Math.max(1, hud.maxHp)) * 100));
  const fpPct = Math.max(0, Math.min(100, (hud.fp / Math.max(1, hud.maxFp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));

  // Elden Ring signature: Bar physical width scales visually with Max HP / FP / Stamina!
  const hpBarWidth = Math.min(340, Math.max(118, Math.round(78 + hud.maxHp * 0.95)));
  const fpBarWidth = Math.min(280, Math.max(84, Math.round(52 + hud.maxFp * 1.45)));
  const stamBarWidth = Math.min(300, Math.max(120, Math.round(68 + hud.maxStamina * 1.1)));

  // Compute compass direction pip toward active ring / dark window portal
  const targetX = hud.nightPortalActive ? hud.nightPortalX : hud.ringCenterX;
  const targetY = hud.nightPortalActive ? hud.nightPortalY : hud.ringCenterY;
  const bearingAngle = Math.atan2(targetY - hud.playerY, targetX - hud.playerX);
  // Map angle [-PI, PI] relative to North (-PI/2) across [-100%, +100%]
  let relBearing = bearingAngle + Math.PI / 2;
  while (relBearing > Math.PI) relBearing -= Math.PI * 2;
  while (relBearing < -Math.PI) relBearing += Math.PI * 2;
  const compassPct = Math.max(8, Math.min(92, 50 + (relBearing / Math.PI) * 44));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3.5 md:p-5">
      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* TOP-LEFT: Pixel-Art Level Box, Flush Thin Vitals & Tiny Crimson Flask Strip */}
        <div className="flex items-start gap-2.5">
          {/* Pixel-Art Level-Only Box */}
          <div
            data-testid="hud-level-box"
            className="relative min-w-[46px] h-[24px] px-2 bg-[#0c0f16] border-2 border-[#a88948] border-t-[#e2c26b] border-b-[#5d4a22] pixel-hud-frame flex items-center justify-center shrink-0"
          >
            {/* Corner pixel ticks */}
            <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
            <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 left-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 right-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />
            <span className="font-pixel text-[12px] leading-none font-bold text-[#fde047] pixel-text-shadow">
              Lv{hud.level}
            </span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2.5">
              {/* Pixel-Art Thin Zero-Gap Stacked Vitals */}
              <div className="flex flex-col -space-y-[2px] shrink-0">
                {/* HP Bar (scales with maxHp) */}
                <div
                  className="relative h-[10px] bg-[#14090b] border-2 border-[#8c703b] border-t-[#bfa05a] border-b-[#4a3a1d] shadow-[0_0_0_1px_#05060a] overflow-hidden"
                  style={{ width: `${hpBarWidth}px` }}
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-[#ca8a04] border-t border-[#fef08a]"
                    style={{ width: `${ghostPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-[#b91c1c] border-t border-[#f87171] border-b border-[#7f1d1d]"
                    style={{ width: `${hpPct}%` }}
                  />
                  <div className="pointer-events-none absolute inset-0 opacity-25 pixel-bar-ticks" />
                </div>

                {/* FP Bar (scales with maxFp) */}
                <div
                  className="relative h-[8px] bg-[#09101d] border-2 border-[#6e5932] border-b-[#3c3019] shadow-[0_0_0_1px_#05060a] overflow-hidden"
                  style={{ width: `${fpBarWidth}px` }}
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-[#2563eb] border-t border-[#93c5fd] border-b border-[#1e3a8a]"
                    style={{ width: `${fpPct}%` }}
                  />
                  <div className="pointer-events-none absolute inset-0 opacity-25 pixel-bar-ticks" />
                </div>

                {/* Stamina Bar */}
                <div
                  className="relative h-[8px] bg-[#08130d] border-2 border-[#6e5932] border-b-[#3c3019] shadow-[0_0_0_1px_#05060a] overflow-hidden"
                  style={{ width: `${stamBarWidth}px` }}
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-[#16a34a] border-t border-[#86efac] border-b border-[#14532d]"
                    style={{ width: `${stamPct}%` }}
                  />
                  <div className="pointer-events-none absolute inset-0 opacity-25 pixel-bar-ticks" />
                </div>
              </div>

              {/* Crisp Unclipped HP & FP Readouts */}
              <div className="flex flex-col justify-center gap-0.5 shrink-0">
                <span className="font-pixel text-[11px] leading-none font-bold text-[#f3ead3] pixel-text-shadow">
                  {hud.hp}/{hud.maxHp}
                </span>
                <span className="font-pixel text-[11px] leading-none font-bold text-[#93c5fd] pixel-text-shadow">
                  {hud.fp}/{hud.maxFp}
                </span>
              </div>
            </div>

            {/* Pixel-Art Tiny Crimson Flask Strip (directly under Stamina bar) + Active Buffs */}
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-flask-btn"
                aria-label={`Use Crimson Flask [1] (${hud.flasks}/${hud.maxFlasks})`}
                title={`Crimson Flask [1] · ${hud.flasks}/${hud.maxFlasks}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onFlask();
                }}
                className={`group h-[20px] px-1.5 flex items-center gap-1 bg-[#0b0e15] border-2 pixel-hud-frame transition-colors cursor-pointer ${
                  hud.flasks > 0
                    ? 'border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] hover:border-[#ef4444]'
                    : 'border-[#2d3342] opacity-65'
                }`}
              >
                <svg
                  viewBox="0 0 16 16"
                  shapeRendering="crispEdges"
                  className={`w-3 h-3 shrink-0 pixelated ${hud.flasks <= 0 ? 'grayscale opacity-45' : ''}`}
                  aria-hidden="true"
                >
                  <rect x="6" y="1" width="4" height="2" fill="#d4af37" />
                  <rect x="5" y="3" width="6" height="2" fill="#fde047" />
                  <rect x="6" y="5" width="4" height="1" fill="#d4af37" />
                  <rect x="4" y="6" width="8" height="2" fill="#d4af37" />
                  <rect x="3" y="8" width="10" height="5" fill="#b91c1c" />
                  <rect x="4" y="9" width="8" height="3" fill="#dc2626" />
                  <rect x="5" y="9" width="2" height="2" fill="#fca5a5" />
                  <rect x="3" y="8" width="1" height="5" fill="#d4af37" />
                  <rect x="12" y="8" width="1" height="5" fill="#d4af37" />
                  <rect x="4" y="13" width="8" height="2" fill="#9f8652" />
                </svg>
                <span
                  data-testid="hud-flask-count"
                  className={`font-pixel text-[12px] font-bold leading-none pixel-text-shadow ${
                    hud.flasks > 0 ? 'text-[#f3ead3]' : 'text-[#71717a]'
                  }`}
                >
                  {hud.flasks}
                </span>
                <span className="font-pixel text-[9px] text-[#9ca3af] leading-none pixel-text-shadow">
                  [1]
                </span>
              </button>

              {hud.activeBuffs.map((buff) => (
                <div
                  key={buff.id}
                  data-testid={`hud-buff-${buff.id}`}
                  title={`${buff.label} (${buff.secondsLeft}s remaining)`}
                  className="h-[20px] px-1.5 bg-[#0b0e15] border-2 shadow-[0_0_0_1px_#05060a] flex items-center gap-1 text-[9px] font-pixel text-[#f3ead3] leading-none pixel-text-shadow"
                  style={{ borderColor: buff.accentColor }}
                >
                  <span
                    className="w-1.5 h-1.5 shrink-0"
                    style={{ backgroundColor: buff.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{buff.label}</span>
                  <span className="text-[#9ca3af]">{buff.secondsLeft}s</span>
                </div>
              ))}
            </div>

            {/* Region, Movement Pace, Grace, Guard & Powerstance Status */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 pointer-events-none">
              <span className="font-pixel text-[10px] text-[#d4af37] pixel-text-shadow">
                {hud.regionName}
              </span>
              <span
                className={`px-1.5 py-0.5 text-[9px] font-pixel border-2 pixel-hud-frame pixel-text-shadow ${
                  hud.isRunning
                    ? 'bg-[#171c26] border-[#a88948] border-t-[#fde047] text-[#fde047]'
                    : 'bg-[#0b0e15] border-[#475569] border-t-[#64748b] text-[#cbd5e1]'
                }`}
              >
                {hud.isRunning ? 'Run [Alt]' : 'Walk [Alt]'}
              </span>
              {hud.totalGuardReductionPct > 0 && (
                <span className="bg-[#0e141f] border-2 border-[#3b82f6] px-1.5 py-0.5 text-[9px] font-pixel text-[#93c5fd] pixel-hud-frame pixel-text-shadow">
                  Guard {hud.totalGuardReductionPct}%
                </span>
              )}
              {hud.isSameClassPowerstance ? (
                <span className="bg-[#241118] border-2 border-[#facc15] px-1.5 py-0.5 text-[9px] font-pixel text-[#fde047] pixel-hud-frame pixel-text-shadow">
                  Powerstance
                </span>
              ) : (
                hud.isPowerstancing && (
                  <span className="bg-[#1b1116] border-2 border-[#a88948] px-1.5 py-0.5 text-[9px] font-pixel text-[#fde047] pixel-hud-frame pixel-text-shadow">
                    Dual-Wield
                  </span>
                )
              )}
              {hud.passiveStatusText && (
                <span
                  data-testid="hud-passive-status"
                  className="bg-[#0e141f] border-2 px-1.5 py-0.5 text-[9px] font-pixel text-[#e2e8f0] pixel-hud-frame pixel-text-shadow"
                  style={{ borderColor: cfg.accentHex }}
                >
                  {hud.passiveStatusText}
                </span>
              )}
              {hud.nearGraceRestored && (
                <span className="bg-[#18150c] border-2 border-[#fde047] px-1.5 py-0.5 text-[9px] font-pixel text-[#fde047] pixel-hud-frame pixel-text-shadow">
                  Grace Restored
                </span>
              )}
              {hud.isFlyingHawk && hud.flightDestName && (
                <span className="bg-[#0c1926] border-2 border-[#38bdf8] px-1.5 py-0.5 text-[9px] font-pixel text-[#7dd3fc] pixel-hud-frame pixel-text-shadow">
                  Hawk &gt; {hud.flightDestName}
                </span>
              )}
            </div>

            {hud.ownedBoons.length > 0 && (
              <div className="flex flex-wrap gap-1 max-w-xs">
                {hud.ownedBoons.map((b) => (
                  <div
                    key={b.id}
                    title={`${b.name}: ${b.effectText}`}
                    className="bg-[#0b0d13] border-2 border-[#6e5d3b] px-1.5 py-0.5 text-[9px] font-pixel text-[#e7e2d5] pixel-hud-frame pixel-text-shadow"
                  >
                    {b.name}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* TOP-CENTER: Pixel-Art Roundtable Hold Header OR Limveld Compass & Phase Timer */}
        <div className="absolute top-3.5 md:top-4 left-1/2 -translate-x-1/2 flex flex-col items-center text-center">
          {isHold ? (
            <div className="relative bg-[#0a0c12] border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] px-4 py-1.5 pixel-hud-frame">
              <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
              <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
              <div className="font-pixel text-[11px] text-[#fde047] uppercase pixel-text-shadow">
                ROUNDTABLE HOLD
              </div>
              <div className="font-pixel text-[9px] text-[#cbd5e1] mt-0.5 whitespace-nowrap pixel-text-shadow">
                Target: <span className="text-[#f3ead3]">{targetExpedition.bossName}</span>
              </div>
            </div>
          ) : (
            <>
              {/* Pixel Compass Strip */}
              <div className="relative w-64 md:w-80 h-6 bg-[#0a0c12] border-2 border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] pixel-hud-frame flex items-center justify-between px-4 text-[9px] font-pixel text-[#b9b2a1] mb-1.5 pixel-text-shadow">
                <span>W</span>
                <span>NW</span>
                <span className="text-[#fde047] font-bold">N</span>
                <span>NE</span>
                <span>E</span>
                {/* Pixel Ring / Portal Target Beacon */}
                <div
                  className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 border-2 ${
                    hud.nightPortalActive
                      ? 'bg-[#a855f7] border-[#f8fafc]'
                      : 'bg-[#facc15] border-[#05060a]'
                  }`}
                  style={{ left: `${compassPct}%` }}
                />
              </div>

              {/* Phase Timer */}
              <div className="bg-[#0a0c12] border-2 border-[#6e5d3b] border-t-[#b59449] border-b-[#3f331b] px-3 py-1 pixel-hud-frame">
                <div className="flex items-center gap-2 text-[10px] font-pixel whitespace-nowrap pixel-text-shadow">
                  <span className="text-[#f3ead3]">{hud.phaseLabel}</span>
                  {hud.phaseTimeLeft > 0 && (
                    <>
                      <span className="text-[#6b7280]" aria-hidden="true">|</span>
                      <span className="text-[#93c5fd] font-bold">
                        {formatTimer(hud.phaseTimeLeft)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {hud.isOutsideRing && (
                <div className="mt-1.5 bg-[#1e1b4b] border-2 border-[#818cf8] px-3 py-1 text-[9px] font-pixel text-[#e0e7ff] pixel-hud-frame pixel-text-shadow whitespace-nowrap">
                  NIGHT&apos;S TIDE CORRUPTION - RETURN TO CIRCLE
                </div>
              )}
            </>
          )}
        </div>

        {/* TOP-RIGHT: Pixel Utilities + Pixel Minimap */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {!isHold && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Open World Map & Spirit Hawk Fast Travel (Tab)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMap();
                }}
                className="h-8 px-2.5 flex items-center justify-center bg-[#0b0e15] border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] hover:border-[#fde047] text-[9px] font-pixel text-[#f3ead3] pixel-hud-frame pixel-text-shadow cursor-pointer whitespace-nowrap"
              >
                Map [Tab]
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 flex items-center justify-center bg-[#0b0e15] border-2 border-[#6e5d3b] border-t-[#b59449] border-b-[#3f331b] hover:border-[#fde047] text-[#e7e2d5] pixel-hud-frame cursor-pointer"
            >
              <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-4 h-4 pixelated" aria-hidden="true">
                <rect x="2" y="6" width="3" height="4" fill="#e7e2d5" />
                <rect x="5" y="4" width="2" height="8" fill="#e7e2d5" />
                <rect x="7" y="3" width="2" height="10" fill="#f3ead3" />
                {hud.muted ? (
                  <>
                    <rect x="10" y="5" width="2" height="2" fill="#ef4444" />
                    <rect x="13" y="5" width="2" height="2" fill="#ef4444" />
                    <rect x="11" y="7" width="3" height="2" fill="#ef4444" />
                    <rect x="10" y="9" width="2" height="2" fill="#ef4444" />
                    <rect x="13" y="9" width="2" height="2" fill="#ef4444" />
                  </>
                ) : (
                  <>
                    <rect x="11" y="6" width="1" height="4" fill="#fde047" />
                    <rect x="13" y="4" width="1" height="8" fill="#d4af37" />
                  </>
                )}
              </svg>
            </button>

            {!isHold && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Restart Expedition"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="w-8 h-8 flex items-center justify-center bg-[#0b0e15] border-2 border-[#6e5d3b] border-t-[#b59449] border-b-[#3f331b] hover:border-[#fde047] text-[#e7e2d5] pixel-hud-frame cursor-pointer"
              >
                <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-4 h-4 pixelated" aria-hidden="true">
                  <rect x="5" y="3" width="6" height="2" fill="#e7e2d5" />
                  <rect x="3" y="5" width="2" height="6" fill="#e7e2d5" />
                  <rect x="5" y="11" width="6" height="2" fill="#e7e2d5" />
                  <rect x="11" y="8" width="2" height="3" fill="#e7e2d5" />
                  <rect x="10" y="2" width="2" height="4" fill="#fde047" />
                  <rect x="12" y="4" width="2" height="2" fill="#fde047" />
                </svg>
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label="Equipment & Pause (P)"
              title="Equipment & Pause [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="h-8 px-2.5 flex items-center justify-center gap-1.5 bg-[#0b0e15] border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] hover:border-[#fde047] text-[#e7e2d5] text-[9px] font-pixel pixel-hud-frame pixel-text-shadow cursor-pointer whitespace-nowrap"
            >
              <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-3 h-3 pixelated" aria-hidden="true">
                <rect x="3" y="3" width="3" height="10" fill="#fde047" />
                <rect x="10" y="3" width="3" height="10" fill="#fde047" />
              </svg>
              <span>Gear [P]</span>
            </button>
          </div>

          <button
            type="button"
            tabIndex={-1}
            aria-label={isHold ? 'Roundtable Hold Minimap' : 'Toggle Full World Map'}
            onClick={(e) => {
              e.currentTarget.blur();
              if (!isHold) onToggleMap();
            }}
            className={`relative pointer-events-auto bg-[#0b0d13] border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] p-1 pixel-hud-frame ${
              isHold ? 'cursor-default' : 'hover:border-[#fde047] cursor-pointer'
            }`}
          >
            <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
            <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 left-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 right-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />
            <canvas
              ref={minimapRef}
              width={132}
              height={132}
              className="pixelated block w-[132px] h-[132px]"
              aria-label={isHold ? 'Roundtable Hold Minimap' : 'Limveld Minimap'}
            />
          </button>
        </div>
      </div>

      {/* CENTER-TOP FLOATING AREA / BOSS BANNER */}
      {hud.bannerText && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 text-center pointer-events-none px-8 py-2.5 bg-[#090b10]/95 border-y-2 border-[#d4af37] pixel-hud-frame">
          <div className="font-pixel text-sm md:text-lg font-bold tracking-[0.12em] text-[#f3ead3] pixel-text-shadow">
            {hud.bannerText}
          </div>
          {hud.bannerSubtext && (
            <div className="font-pixel text-[10px] text-[#c7b384] mt-1 pixel-text-shadow">{hud.bannerSubtext}</div>
          )}
        </div>
      )}

      {/* BOTTOM SECTION */}
      <div className="space-y-2.5">
        {/* Centered Ground Weapon Inspection, Interact Prompt & Authentic Elden Ring Boss Bar */}
        <div className="flex flex-col items-center gap-2">
          {hud.nearbyGroundWeapon && (() => {
            const gw = hud.nearbyGroundWeapon;
            const rarity = RARITY_COLORS[gw.rarity];
              return (
              <div
                data-testid="ground-weapon-preview"
                style={{ borderColor: rarity.border, background: '#0a0c12' }}
                className="pointer-events-none border-2 px-3.5 py-2 pixel-hud-frame max-w-sm w-full sm:w-auto min-w-[270px]"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 bg-[#080a0f] border-2 flex items-center justify-center shrink-0 pixel-hud-frame"
                    style={{ borderColor: rarity.border }}
                  >
                    <WeaponIcon weaponType={gw.weaponType} accentColor={gw.accentColor} className="w-7 h-7" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[9px] font-pixel uppercase pixel-text-shadow">
                      <span style={{ color: rarity.text }}>
                        {rarity.label} · {gw.weaponType.replace('_', ' ')}
                      </span>
                      <span className="text-[#fde047] font-bold">
                        {gw.isShield ? `Guard -${gw.guardBonusPct}%` : `ATK ${gw.effectiveAttack}`}
                      </span>
                    </div>
                    <div className="font-pixel text-xs font-bold text-[#f3ead3] truncate pixel-text-shadow">
                      {gw.name}
                      {gw.upgradeLevel > 0 ? ` +${gw.upgradeLevel}` : ''}
                    </div>
                    <div className="font-pixel text-[8px] text-[#cbd5e1] truncate pixel-text-shadow">
                      {gw.statusKind !== 'none' ? `${formatGroundStatus(gw.statusKind)} (${gw.statusBuildup}) · ` : ''}
                      {gw.passiveBonus}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {hud.nearbyInteractPrompt && (
            <button
              type="button"
              data-testid="hud-interact-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onInteract();
              }}
              className="pointer-events-auto bg-[#0a0c12] border-2 border-[#a88948] border-t-[#fde047] border-b-[#5d4a22] px-4 py-1.5 text-[10px] font-pixel text-[#fde047] hover:border-[#fde047] cursor-pointer pixel-hud-frame pixel-text-shadow"
            >
              {hud.nearbyInteractPrompt}
            </button>
          )}

          {hud.activeBosses.length > 0 && (
            <div className="w-full max-w-2xl px-2 space-y-1.5">
              {hud.activeBosses.map((boss) => (
                <div key={boss.id} data-testid={`boss-hud-${boss.id}`}>
                  <div className="flex items-baseline justify-between mb-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-pixel text-xs font-bold text-[#f3ead3] pixel-text-shadow">
                        {boss.name}
                      </span>
                      <span className="font-pixel text-[9px] text-[#c7b384] hidden sm:inline pixel-text-shadow">
                        {boss.subtitle}
                      </span>
                      {boss.phase2 && (
                        <span className="font-pixel text-[9px] uppercase text-[#fde047] pixel-text-shadow">
                          · Phase II
                        </span>
                      )}
                    </div>
                    <span className="font-pixel text-[10px] text-[#fca5a5] pixel-text-shadow">
                      {boss.hp}/{boss.maxHp}
                    </span>
                  </div>
                  <div
                    className={`relative ${
                      hud.activeBosses.length > 1 ? 'h-3' : 'h-4'
                    } bg-[#14090b] border-2 border-[#9f8652] border-t-[#e2c26b] border-b-[#4a3a1d] overflow-hidden pixel-hud-frame`}
                  >
                    <div
                      className="h-full bg-[#b91c1c] border-t border-[#f87171] border-b border-[#7f1d1d]"
                      style={{
                        width: `${Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100))}%`,
                      }}
                    />
                    <div className="pointer-events-none absolute inset-0 opacity-30 pixel-bar-ticks" />
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-[#fde047]/80" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* BOTTOM ROW: Left 4-Slot Quick-Item Cross · Center Nightreign Skill & Ultimate Orbs · Right Runes */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 sm:gap-4">
          {/* BOTTOM-LEFT: 4-Slot Quick-Item Cross Cluster */}
          <div className="justify-self-start flex items-end pointer-events-auto">
            <QuickItemCluster
              leftHandSlots={hud.leftHandSlots}
              rightHandSlots={hud.rightHandSlots}
              activeLeftIndex={hud.activeLeftIndex}
              activeRightIndex={hud.activeRightIndex}
              slots={hud.quickItemSlots}
              activeIndex={hud.activeQuickItemIndex}
              useSeq={hud.quickItemUseSeq}
              onCycleLeft={onCycleLeft}
              onCycleRight={onCycleRight}
              onCycleQuickItem={onCycleQuickItem}
              onUseActive={onUseQuickItem}
            />
          </div>

          {/* BOTTOM-CENTER: Nightreign Circular Skill [E] & Ultimate [R] Medallions */}
          <div className="justify-self-center pb-0.5">
            <NightreignAbilityHud
              classId={hud.classId}
              skillName={cfg.skillName}
              skillCooldown={hud.skillCooldown}
              skillMaxCooldown={hud.skillMaxCooldown}
              skillFpCost={hud.skillFpCost}
              fp={hud.fp}
              ultimateName={cfg.ultimateName}
              ultimateCharge={hud.ultimateCharge}
              onSkill={onSkill}
              onUltimate={onUltimate}
            />
          </div>

          {/* BOTTOM-RIGHT: Pixel-Art Held Runes & Boss Progress Box (or Hold Loadout Summary) */}
          <div className="relative justify-self-end bg-[#0a0c12] border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] px-3 py-2 text-right pixel-hud-frame min-w-[148px] sm:min-w-[196px]">
            <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
            <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 left-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 right-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />
            {isHold ? (
              <>
                <div className="text-[10px] font-pixel text-[#fde047] pixel-text-shadow">
                  Target: {targetExpedition.codename}
                </div>
                <div className="text-[9px] font-pixel text-[#c7b384] mt-1 pixel-text-shadow">
                  Relics {hud.equippedRelicIds.length}/{MAX_EQUIPPED_RELICS}
                </div>
                <div className="text-[8px] font-pixel text-[#9ca3af] mt-0.5 pixel-text-shadow">
                  Table · Mirror · Altar · Rack
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-end gap-1.5">
                  <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-4 h-4 pixelated shrink-0" aria-hidden="true">
                    <rect x="6" y="2" width="4" height="2" fill="#fde047" />
                    <rect x="4" y="4" width="2" height="2" fill="#d4af37" />
                    <rect x="10" y="4" width="2" height="2" fill="#d4af37" />
                    <rect x="3" y="6" width="2" height="4" fill="#d4af37" />
                    <rect x="11" y="6" width="2" height="4" fill="#d4af37" />
                    <rect x="7" y="4" width="2" height="8" fill="#fde047" />
                    <rect x="5" y="9" width="6" height="2" fill="#facc15" />
                    <rect x="6" y="12" width="4" height="2" fill="#b45309" />
                  </svg>
                  <span className="font-pixel text-sm sm:text-base font-bold text-[#fde047] leading-none pixel-text-shadow">
                    {hud.runes}
                  </span>
                </div>
                <div className="text-[9px] font-pixel text-[#c7b384] mt-1 pixel-text-shadow">
                  Bosses {hud.bossesSlain}/{hud.totalBosses} · Foes {hud.kills}
                </div>
                {hud.lostRunes && (
                  <div className="text-[9px] font-pixel text-[#fde047] mt-0.5 pixel-text-shadow">
                    Lost Runes: {hud.lostRunes.amount}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
