import React, { useEffect, useRef, useState } from 'react';
import {
  MAX_EQUIPPED_RELICS,
  NIGHTFARER_ORDER,
  NIGHTFARERS,
  NIGHTLORD_EXPEDITIONS,
  RARITY_COLORS,
  RELIC_BOONS,
  WEAPONS,
} from '../game/constants';
import { getEnemySprite, getPlayerSprite } from '../game/pixelSprites';
import { EnemyKind, HudSnapshot, NightfarerId, NightlordId, RelicCategory } from '../game/types';
import { WeaponIcon } from './WeaponIcon';

const PixelGem: React.FC<{ color: string; className?: string }> = ({ color, className = 'w-2.5 h-2.5' }) => (
  <svg viewBox="0 0 8 8" shapeRendering="crispEdges" className={`pixelated shrink-0 ${className}`} aria-hidden="true">
    <rect x="3" y="0" width="2" height="1" fill="#05060a" />
    <rect x="2" y="1" width="4" height="1" fill="#05060a" />
    <rect x="1" y="2" width="6" height="4" fill="#05060a" />
    <rect x="2" y="6" width="4" height="1" fill="#05060a" />
    <rect x="3" y="7" width="2" height="1" fill="#05060a" />
    <rect x="3" y="1" width="2" height="6" fill={color} />
    <rect x="2" y="2" width="4" height="4" fill={color} />
    <rect x="1" y="3" width="6" height="2" fill={color} />
    <rect x="3" y="2" width="1" height="1" fill="#ffffff" fillOpacity="0.65" />
  </svg>
);

function PixelClassSprite({ classId, size = 56 }: { classId: NightfarerId; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sprite = getPlayerSprite(classId, false);
    const scale = Math.min((size - 4) / sprite.width, (size - 4) / sprite.height);
    const dw = Math.round(sprite.width * scale);
    const dh = Math.round(sprite.height * scale);
    ctx.drawImage(sprite, Math.round((size - dw) / 2), Math.round((size - dh) / 2), dw, dh);
  }, [classId, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="pixelated shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

function PixelBossSprite({ bossId, size = 48 }: { bossId: NightlordId; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sprite = getEnemySprite(bossId as EnemyKind);
    ctx.drawImage(sprite, 2, 2, size - 4, size - 4);
  }, [bossId, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="pixelated shrink-0"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

/* ============================================================================
 * 1. EXPEDITION TABLE MODAL (Select Nightlord & Embark to Limveld)
 * ========================================================================== */
interface ExpeditionTableModalProps {
  hud: HudSnapshot;
  onSelectNightlord: (id: NightlordId) => void;
  onEmbark: () => void;
  onClose: () => void;
}

export const ExpeditionTableModal: React.FC<ExpeditionTableModalProps> = ({
  hud,
  onSelectNightlord,
  onEmbark,
  onClose,
}) => {
  const selectedExp =
    NIGHTLORD_EXPEDITIONS.find((e) => e.id === hud.selectedNightlordId) ?? NIGHTLORD_EXPEDITIONS[0];
  const cfg = NIGHTFARERS[hud.classId];
  const equippedRelics = hud.equippedRelicIds
    .map((id) => RELIC_BOONS.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Expedition Table"
    >
      <div className="souls-panel relative max-w-5xl w-full p-5 md:p-6 max-h-[92vh] overflow-y-auto">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-5 border-b-2 border-[#4a3a1d]">
          <div>
            <div className="text-[10px] font-pixel tracking-[0.1em] text-[#c7b384] uppercase pixel-text-shadow">
              Roundtable Hold · War Council ({NIGHTLORD_EXPEDITIONS.length} Nightlords)
            </div>
            <h2 className="font-pixel text-lg md:text-xl font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow">
              Expedition Table · Select Nightlord
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#0c1018] border-2 border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] hover:border-[#fde047] font-pixel text-[10px] tracking-wider uppercase text-[#e7e2d5] pixel-hud-frame pixel-text-shadow cursor-pointer whitespace-nowrap"
          >
            Close [Esc]
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-5 items-start">
          {/* Left: Target Nightlords (10 Contracts in 2-column grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {NIGHTLORD_EXPEDITIONS.map((exp) => {
              const active = exp.id === hud.selectedNightlordId;
              return (
                <button
                  key={exp.id}
                  type="button"
                  data-testid={`expedition-target-${exp.id}`}
                  onClick={() => onSelectNightlord(exp.id)}
                  className={`relative w-full text-left p-2.5 border-2 pixel-hud-frame transition-colors cursor-pointer flex items-start gap-2.5 ${
                    active
                      ? 'bg-[#171c28] border-[#fde047]'
                      : 'bg-[#0e121b] border-[#333c4f] hover:border-[#8c7a5b]'
                  }`}
                >
                  {active && (
                    <>
                      <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
                      <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
                    </>
                  )}
                  <PixelBossSprite bossId={exp.id} size={42} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5 mb-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <PixelGem color={exp.accentColor} className="w-2.5 h-2.5" />
                        <span className="font-pixel text-[9px] tracking-[0.06em] uppercase text-[#c7b384] truncate">
                          {exp.codename}
                        </span>
                      </div>
                      {exp.isDlc ? (
                        <span className="font-pixel text-[9px] uppercase text-[#2dd4bf] shrink-0">
                          DLC
                        </span>
                      ) : (
                        <span className="font-pixel text-[9px] text-[#9ca3af] shrink-0">
                          {exp.hp} HP
                        </span>
                      )}
                    </div>
                    <div className="font-pixel text-xs font-bold text-[#f3ead3] truncate pixel-text-shadow">
                      {exp.bossName}
                    </div>
                    <div className="text-[10px] text-[#9ca3af] mt-0.5 truncate">
                      Weak: <span className="text-[#7dd3fc]">{exp.weakness}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Selected Expedition Briefing & Readiness */}
          <div className="bg-[#0d111a] border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] pixel-hud-frame p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="bg-[#090c12] border-2 border-[#5d4a22] pixel-hud-frame p-1.5 shrink-0">
                  <PixelBossSprite bossId={selectedExp.id} size={56} />
                </div>
                <div className="min-w-0">
                  <div
                    className="text-[10px] font-pixel tracking-[0.06em] uppercase mb-1 flex flex-wrap items-center gap-1.5 pixel-text-shadow"
                    style={{ color: selectedExp.accentColor }}
                  >
                    <span>Target · {selectedExp.codename}</span>
                    {selectedExp.isDlc && (
                      <span className="font-pixel text-[9px] text-[#2dd4bf]">
                        · DLC
                      </span>
                    )}
                  </div>
                  <h3 className="font-pixel text-lg font-bold text-[#f3ead3] leading-tight pixel-text-shadow">
                    {selectedExp.bossName}
                  </h3>
                  <div className="text-[10px] text-[#9ca3af] mt-0.5">{selectedExp.subtitle}</div>
                </div>
              </div>
              <p className="text-[11px] text-[#cbd5e1] leading-relaxed">
                {selectedExp.description}
              </p>

              <div className="grid grid-cols-2 gap-2 pixel-box p-3 text-xs">
                <div>
                  <span className="text-[#9ca3af] block text-[9px] uppercase">Nightlord HP</span>
                  <span className="font-pixel font-bold text-[#fca5a5] text-sm pixel-text-shadow">
                    {selectedExp.hp}
                  </span>
                </div>
                <div>
                  <span className="text-[#9ca3af] block text-[9px] uppercase">Weaknesses</span>
                  <span className="font-pixel font-bold text-[#fde047] text-xs pixel-text-shadow">
                    {selectedExp.weakness}
                  </span>
                </div>
              </div>

              {/* Current Loadout Summary */}
              <div className="border-t-2 border-[#232938] pt-3 space-y-2.5">
                <div className="text-[10px] font-pixel tracking-wider uppercase text-[#c7b384]">
                  Active Nightfarer &amp; Relics
                </div>
                <div className="flex items-center gap-3 pixel-box p-2.5">
                  <PixelClassSprite classId={hud.classId} size={44} />
                  <div className="min-w-0">
                    <div className="font-pixel text-xs font-bold text-[#f3ead3] pixel-text-shadow">
                      {cfg.name} · <span className="text-[#c7b384] font-normal">{cfg.epithet}</span>
                    </div>
                    <div className="font-pixel text-[10px] text-[#9ca3af] mt-0.5">
                      HP {hud.maxHp} · FP {hud.maxFp} · {cfg.skillName}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  {equippedRelics.length === 0 ? (
                    <div className="text-[10px] text-[#9ca3af] pixel-box px-3 py-2 leading-relaxed">
                      No starting Relics equipped. Visit the Sacred Relic Altar (East Wing) to slot up to {MAX_EQUIPPED_RELICS} Relics.
                    </div>
                  ) : (
                    equippedRelics.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center gap-2 pixel-box px-2.5 py-1.5 text-[11px]"
                      >
                        <PixelGem color={b.accentColor} className="w-2.5 h-2.5" />
                        <span className="font-pixel text-[#f3ead3] font-semibold truncate">{b.name}</span>
                        <span className="text-[#9ca3af] text-[9px] truncate ml-auto">{b.category}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                data-testid="embark-expedition-btn"
                onClick={onEmbark}
                className="w-full py-3 px-4 bg-[#d4af37] hover:bg-[#eab308] border-2 border-[#fde047] border-b-[#785e2a] text-[#090b10] font-pixel text-xs font-bold tracking-[0.08em] uppercase pixel-hud-frame cursor-pointer transition-colors"
              >
                Embark · Hunt {selectedExp.codename}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 px-4 bg-[#0c1018] border-2 border-[#4d5a75] hover:border-[#8c7a5b] text-[10px] font-pixel tracking-wider uppercase text-[#cbd5e1] pixel-hud-frame cursor-pointer"
              >
                Stay in Roundtable Hold
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. NIGHTFARER MIRROR MODAL (Class Selector & Stats/Arts Preview)
 * ========================================================================== */
interface ClassSelectModalProps {
  hud: HudSnapshot;
  onSelectClass: (id: NightfarerId) => void;
  onClose: () => void;
}

export const ClassSelectModal: React.FC<ClassSelectModalProps> = ({
  hud,
  onSelectClass,
  onClose,
}) => {
  const classIds: NightfarerId[] = NIGHTFARER_ORDER;
  const cfg = NIGHTFARERS[hud.classId];
  const mainDef = WEAPONS[cfg.starterWeaponId];
  const offDef = WEAPONS[cfg.starterLeftWeaponId];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Nightfarer Mirror — Choose Class"
    >
      <div className="souls-panel relative max-w-5xl w-full p-5 md:p-6 max-h-[92vh] overflow-y-auto">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b-2 border-[#4a3a1d]">
          <div>
            <div className="text-[10px] font-pixel tracking-[0.1em] text-[#7dd3fc] uppercase pixel-text-shadow">
              West Armory Wing · Reflection ({classIds.length} Nightfarers)
            </div>
            <h2 className="font-pixel text-lg md:text-xl font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow">
              Nightfarer Mirror · Character Select
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#0c1018] border-2 border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] hover:border-[#fde047] font-pixel text-[10px] tracking-wider uppercase text-[#e7e2d5] pixel-hud-frame pixel-text-shadow cursor-pointer whitespace-nowrap"
          >
            Done [Esc]
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 mb-4">
          {classIds.map((id) => {
            const c = NIGHTFARERS[id];
            const active = hud.classId === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`hub-class-${id}`}
                onClick={() => onSelectClass(id)}
                className={`relative text-left p-2.5 border-2 pixel-hud-frame flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#171d2b] border-[#fde047]'
                    : 'bg-[#0e121b] border-[#333c4f] hover:border-[#8c7a5b]'
                }`}
              >
                {active && (
                  <>
                    <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
                    <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
                  </>
                )}
                <PixelClassSprite classId={id} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="font-pixel text-[11px] font-bold text-[#f3ead3] truncate pixel-text-shadow">
                    {c.name}
                  </div>
                  <div className="text-[9px] text-[#c7b384] truncate">{c.epithet}</div>
                  <div className="font-pixel text-[8px] mt-0.5 truncate">
                    {c.isDlc ? (
                      <span className="text-[#2dd4bf]">
                        DLC {active ? '· EQ' : ''}
                      </span>
                    ) : (
                      <span className={active ? 'text-[#fde047]' : 'text-[#9ca3af]'}>
                        {active ? 'Equipped' : 'Select'}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Detailed Preview */}
        <div className="bg-[#0d111a] border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] pixel-hud-frame p-4 space-y-3.5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="pixel-box p-1 shrink-0">
              <PixelClassSprite classId={hud.classId} size={56} />
            </div>
            <div className="flex-1 min-w-[200px]">
              <div className="flex flex-wrap items-baseline gap-2">
                <h3 className="font-pixel text-lg font-bold text-[#f3ead3] pixel-text-shadow">{cfg.name}</h3>
                <span className="text-[11px] text-[#c7b384]">{cfg.epithet}</span>
                {cfg.isDlc && (
                  <span className="text-[9px] font-pixel tracking-wider uppercase text-[#2dd4bf]">
                    · DLC · Forsaken Hollows
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#cbd5e1] mt-1 leading-relaxed">{cfg.roleSummary}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="pixel-box p-2.5">
              <div className="text-[9px] text-[#9ca3af] uppercase">Base HP</div>
              <div className="font-pixel font-bold text-[#fca5a5] text-sm pixel-text-shadow">{cfg.maxHp}</div>
            </div>
            <div className="pixel-box p-2.5">
              <div className="text-[9px] text-[#9ca3af] uppercase">Base FP</div>
              <div className="font-pixel font-bold text-[#93c5fd] text-sm pixel-text-shadow">{cfg.maxFp}</div>
            </div>
            <div className="pixel-box p-2.5">
              <div className="text-[9px] text-[#9ca3af] uppercase">Stamina</div>
              <div className="font-pixel font-bold text-[#86efac] text-sm pixel-text-shadow">{cfg.maxStamina}</div>
            </div>
            <div className="pixel-box p-2.5">
              <div className="text-[9px] text-[#9ca3af] uppercase">Spd / Pwr</div>
              <div className="font-pixel font-bold text-[#fde047] text-sm pixel-text-shadow">
                {cfg.moveSpeed} / {cfg.baseDamage}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="pixel-box p-3">
              <div className="text-[9px] font-pixel tracking-wider uppercase text-[#86efac]">
                Passive Trait
              </div>
              <div className="font-pixel text-xs font-bold text-[#f3ead3] mt-1 pixel-text-shadow">
                {cfg.passiveName}
              </div>
              <p className="text-[10px] text-[#9ca3af] mt-1 leading-relaxed">{cfg.passiveDesc}</p>
            </div>
            <div className="pixel-box p-3">
              <div className="text-[9px] font-pixel tracking-wider uppercase text-[#7dd3fc]">
                Skill [E] · {cfg.skillCooldown}s · {cfg.skillFpCost}FP
              </div>
              <div className="font-pixel text-xs font-bold text-[#f3ead3] mt-1 pixel-text-shadow">
                {cfg.skillName}
              </div>
              <p className="text-[10px] text-[#9ca3af] mt-1 leading-relaxed">{cfg.skillDesc}</p>
            </div>
            <div className="pixel-box p-3">
              <div className="text-[9px] font-pixel tracking-wider uppercase text-[#fde047]">
                Ultimate [R] · 100%
              </div>
              <div className="font-pixel text-xs font-bold text-[#f3ead3] mt-1 pixel-text-shadow">
                {cfg.ultimateName}
              </div>
              <p className="text-[10px] text-[#9ca3af] mt-1 leading-relaxed">{cfg.ultimateDesc}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
            {mainDef && (
              <div className="flex items-center gap-2 pixel-box px-3 py-1.5">
                <WeaponIcon weaponType={mainDef.weaponType} accentColor={mainDef.accentColor} className="w-5 h-5" />
                <span className="text-[#9ca3af]">Left [LMB]:</span>
                <span className="text-[#f3ead3] font-medium">{mainDef.name}</span>
              </div>
            )}
            {offDef && (
              <div className="flex items-center gap-2 pixel-box px-3 py-1.5">
                <WeaponIcon weaponType={offDef.weaponType} accentColor={offDef.accentColor} className="w-5 h-5" />
                <span className="text-[#9ca3af]">Right [RMB]:</span>
                <span className="text-[#f3ead3] font-medium">{offDef.name}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. RELIC ALTAR MODAL (Equip / Swap Starting Relics up to MAX_EQUIPPED_RELICS)
 * ========================================================================== */
interface RelicAltarModalProps {
  hud: HudSnapshot;
  onToggleRelic: (relicId: string) => void;
  onClearRelics: () => void;
  onClose: () => void;
}

export const RelicAltarModal: React.FC<RelicAltarModalProps> = ({
  hud,
  onToggleRelic,
  onClearRelics,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | RelicCategory>('all');
  const filteredRelics = RELIC_BOONS.filter((b) => filter === 'all' || b.category === filter);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Sacred Relic Altar"
    >
      <div className="souls-panel relative max-w-4xl w-full p-5 md:p-6 max-h-[92vh] overflow-y-auto">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b-2 border-[#4a3a1d]">
          <div>
            <div className="text-[10px] font-pixel tracking-[0.1em] text-[#a5b4fc] uppercase pixel-text-shadow">
              East Wing · Sacred Relic Vessel
            </div>
            <h2 className="font-pixel text-lg md:text-xl font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow">
              Relic Altar · Vessel ({hud.equippedRelicIds.length}/{MAX_EQUIPPED_RELICS})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {hud.equippedRelicIds.length > 0 && (
              <button
                type="button"
                onClick={onClearRelics}
                className="px-3 py-1.5 bg-[#1a0d12] border-2 border-[#7f1d1d] hover:border-[#ef4444] text-[10px] font-pixel tracking-wider uppercase text-[#fca5a5] pixel-hud-frame cursor-pointer whitespace-nowrap"
              >
                Clear Vessel
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-[#0c1018] border-2 border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] hover:border-[#fde047] font-pixel text-[10px] tracking-wider uppercase text-[#e7e2d5] pixel-hud-frame pixel-text-shadow cursor-pointer whitespace-nowrap"
            >
              Done [Esc]
            </button>
          </div>
        </div>

        {/* 3 Active Relic Vessel Slots */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          {Array.from({ length: MAX_EQUIPPED_RELICS }, (_, slotIdx) => {
            const rid = hud.equippedRelicIds[slotIdx];
            const relic = rid ? RELIC_BOONS.find((b) => b.id === rid) : null;
            return (
              <div
                key={`vessel_${slotIdx}`}
                className={`p-3 border-2 pixel-hud-frame min-h-[82px] flex flex-col justify-between ${
                  relic ? 'bg-[#151a28]' : 'bg-[#0a0d14] border-[#2d3548]'
                }`}
                style={relic ? { borderColor: relic.accentColor } : undefined}
              >
                {relic ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel text-[9px] text-[#9ca3af]">
                        VESSEL {slotIdx + 1} · {relic.category.toUpperCase()}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleRelic(relic.id)}
                        className="text-[9px] font-pixel uppercase tracking-wider text-[#fca5a5] hover:text-white cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <div>
                      <div className="font-pixel text-xs font-bold text-[#f3ead3] mt-1 pixel-text-shadow">
                        {relic.name}
                      </div>
                      <div className="text-[10px] text-[#cbd5e1] line-clamp-2 mt-0.5 leading-relaxed">
                        {relic.effectText}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="my-auto text-center text-[10px] text-[#64748b] font-pixel tracking-wider uppercase">
                    Empty Vessel {slotIdx + 1}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {(['all', 'offense', 'defense', 'utility'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1 text-[10px] font-pixel tracking-wider uppercase border-2 pixel-hud-frame cursor-pointer ${
                filter === cat
                  ? 'bg-[#1e2433] border-[#fde047] text-[#fde047]'
                  : 'bg-[#0e121b] border-[#333c4f] text-[#9ca3af] hover:border-[#6e5d3b]'
              }`}
            >
              {cat}
            </button>
          ))}
          <span className="text-[10px] text-[#9ca3af] ml-auto">
            Click a Relic to equip or test in Sparring Grounds
          </span>
        </div>

        {/* Relic Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {filteredRelics.map((boon) => {
            const isEquipped = hud.equippedRelicIds.includes(boon.id);
            return (
              <button
                key={boon.id}
                type="button"
                data-testid={`relic-card-${boon.id}`}
                onClick={() => onToggleRelic(boon.id)}
                className={`relative text-left p-3 border-2 pixel-hud-frame transition-colors cursor-pointer flex flex-col justify-between ${
                  isEquipped
                    ? 'bg-[#171d2c] border-[#fde047]'
                    : 'bg-[#0e121b] border-[#333c4f] hover:border-[#8c7a5b]'
                }`}
              >
                {isEquipped && (
                  <>
                    <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
                    <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
                  </>
                )}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[9px] uppercase tracking-wider text-[#9ca3af]">
                      {boon.category}
                    </span>
                    <span
                      className="text-[9px] font-pixel uppercase tracking-wider font-bold"
                      style={{ color: isEquipped ? '#fde047' : boon.accentColor }}
                    >
                      {isEquipped ? 'Equipped' : 'Slot'}
                    </span>
                  </div>
                  <div className="font-pixel text-xs font-bold text-[#f3ead3] pixel-text-shadow">{boon.name}</div>
                  <p className="text-[10px] text-[#cbd5e1] mt-1 leading-relaxed">
                    {boon.effectText}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. SPARRING ARSENAL MODAL (Equip any Armament into Left/Right Hand for Training)
 * ========================================================================== */
interface SparringArsenalModalProps {
  hud: HudSnapshot;
  onEquipWeapon: (weaponId: string, hand: 'left' | 'right') => void;
  onClose: () => void;
}

export const SparringArsenalModal: React.FC<SparringArsenalModalProps> = ({
  hud,
  onEquipWeapon,
  onClose,
}) => {
  const [targetHand, setTargetHand] = useState<'left' | 'right'>('left');
  const weaponsList = Object.values(WEAPONS);
  const currentActiveDefId =
    targetHand === 'left'
      ? hud.leftHandSlots[hud.activeLeftIndex]?.def.id
      : hud.rightHandSlots[hud.activeRightIndex]?.def.id;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Sparring Arsenal"
    >
      <div className="souls-panel relative max-w-4xl w-full p-5 md:p-6 max-h-[92vh] overflow-y-auto">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b-2 border-[#4a3a1d]">
          <div>
            <div className="text-[10px] font-pixel tracking-[0.1em] text-[#fb923c] uppercase pixel-text-shadow">
              Sparring Grounds · Training Rack
            </div>
            <h2 className="font-pixel text-lg md:text-xl font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow">
              Sparring Arsenal · Test Armaments
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#0c1018] border-2 border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] hover:border-[#fde047] font-pixel text-[10px] tracking-wider uppercase text-[#e7e2d5] pixel-hud-frame pixel-text-shadow cursor-pointer whitespace-nowrap"
          >
            Close [Esc]
          </button>
        </div>

        {/* Target Hand Toggle */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-[10px] text-[#9ca3af] mr-1">Equip to active slot:</span>
          <button
            type="button"
            onClick={() => setTargetHand('left')}
            className={`px-3 py-1.5 text-[10px] font-pixel tracking-wider uppercase border-2 pixel-hud-frame cursor-pointer whitespace-nowrap ${
              targetHand === 'left'
                ? 'bg-[#162032] border-[#7dd3fc] text-[#7dd3fc]'
                : 'bg-[#0e121b] border-[#333c4f] text-[#9ca3af]'
            }`}
          >
            Left Hand [LMB]
          </button>
          <button
            type="button"
            onClick={() => setTargetHand('right')}
            className={`px-3 py-1.5 text-[10px] font-pixel tracking-wider uppercase border-2 pixel-hud-frame cursor-pointer whitespace-nowrap ${
              targetHand === 'right'
                ? 'bg-[#1d1912] border-[#fde047] text-[#fde047]'
                : 'bg-[#0e121b] border-[#333c4f] text-[#9ca3af]'
            }`}
          >
            Right Hand [RMB]
          </button>
          <span className="text-[10px] text-[#9ca3af] ml-auto">
            Training gear resets on Expedition launch
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {weaponsList.map((wep) => {
            const rarity = RARITY_COLORS[wep.rarity];
            const isEquipped = wep.id === currentActiveDefId;
            return (
              <button
                key={wep.id}
                type="button"
                data-testid={`sparring-weapon-${wep.id}`}
                onClick={() => onEquipWeapon(wep.id, targetHand)}
                style={{
                  borderColor: isEquipped ? '#fde047' : rarity.border,
                  background: isEquipped ? 'rgba(30, 36, 52, 0.96)' : rarity.bg,
                }}
                className="relative text-left p-3 border-2 hover:border-[#fde047] pixel-hud-frame transition-colors cursor-pointer flex items-start gap-3"
              >
                <div
                  className="w-9 h-9 bg-[#090b10] border-2 pixel-hud-frame flex items-center justify-center shrink-0 mt-0.5"
                  style={{ borderColor: rarity.border }}
                >
                  <WeaponIcon weaponType={wep.weaponType} accentColor={wep.accentColor} className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[9px] font-pixel uppercase tracking-wider">
                    <span style={{ color: rarity.text }}>{rarity.label}</span>
                    <span className="font-pixel text-[#fde047] font-bold">
                      {wep.isShield ? `-${Math.round((wep.guardBonus ?? 0) * 100)}%` : `${wep.baseAttack} Base`}
                    </span>
                  </div>
                  <div className="font-pixel text-xs font-bold text-[#f3ead3] truncate mt-0.5 pixel-text-shadow">
                    {wep.name}
                  </div>
                  <div className="text-[10px] text-[#cbd5e1] truncate mt-0.5">
                    {wep.passiveBonus}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
