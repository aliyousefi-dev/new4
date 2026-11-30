import React, { useEffect, useRef, useState } from 'react';
import {
  MAX_EQUIPPED_RELICS,
  MAX_RUN_TALISMANS,
  NIGHTFARERS,
  QUICK_ITEMS,
  RARITY_COLORS,
  RELIC_BOONS,
} from '../game/constants';
import { BossRewardCard, HudSnapshot, RelicBoon, StatusKind, WeaponViewItem } from '../game/types';
import { QuickItemIcon } from './QuickItemCluster';
import { WeaponIcon } from './WeaponIcon';

const PixelGem: React.FC<{ color: string; className?: string }> = ({ color, className = 'w-3 h-3' }) => (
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

interface BoonDraftModalProps {
  choices: RelicBoon[];
  onSelect: (id: string) => void;
}

export const BoonDraftModal: React.FC<BoonDraftModalProps> = ({ choices, onSelect }) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/78 p-4" role="dialog" aria-modal="true" aria-label="Choose Relic Boon">
      <div className="souls-panel relative max-w-3xl w-full p-5 md:p-7">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div className="text-center mb-5">
          <div className="font-pixel text-[10px] tracking-[0.1em] text-[#c7b384] uppercase mb-1 pixel-text-shadow">
            Dormant Power Awakened
          </div>
          <h2 className="font-pixel text-xl md:text-2xl font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow">
            Select a Relic Boon
          </h2>
          <div className="souls-divider w-48 mx-auto mt-3" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {choices.map((boon) => (
            <button
              key={boon.id}
              type="button"
              onClick={() => onSelect(boon.id)}
              className="relative text-left bg-[#10141e] border-2 border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] hover:border-[#fde047] pixel-hud-frame p-4 flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#facc15]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-pixel text-[10px] uppercase tracking-wider text-[#9ca3af]">
                    {boon.category}
                  </span>
                  <PixelGem color={boon.accentColor} className="w-3 h-3" />
                </div>
                <h3 className="font-pixel text-sm font-bold text-[#f3ead3] mb-2 pixel-text-shadow">
                  {boon.name}
                </h3>
                <p className="text-[11px] text-[#d1d5db] leading-relaxed">
                  {boon.effectText}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t-2 border-[#232938] text-[10px] font-pixel tracking-wider text-[#fde047] pixel-text-shadow">
                Claim Relic &gt;
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface BossRewardModalProps {
  choices: BossRewardCard[];
  bossName: string | null;
  onSelect: (id: string) => void;
}

export const BossRewardModal: React.FC<BossRewardModalProps> = ({ choices, bossName, onSelect }) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Dormant Power — Choose Boss Reward"
    >
      <div className="souls-panel relative max-w-4xl w-full p-5 md:p-7">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div className="text-center mb-5">
          <div className="font-pixel text-[10px] tracking-[0.1em] text-[#c084fc] uppercase mb-1 pixel-text-shadow">
            {bossName ? `${bossName} Vanquished` : 'Boss Vanquished'} · Dormant Power
          </div>
          <h2 className="font-pixel text-xl md:text-2xl font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow">
            Choose Your Spoil of Battle
          </h2>
          <div className="souls-divider w-56 mx-auto mt-3" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {choices.map((card, idx) => {
            const rarityStyle = card.rarity ? RARITY_COLORS[card.rarity] : null;
            return (
              <button
                key={card.id}
                type="button"
                data-testid={`boss-reward-card-${idx}`}
                onClick={() => onSelect(card.id)}
                style={{
                  borderColor: rarityStyle ? rarityStyle.border : card.accentColor,
                  background: rarityStyle ? rarityStyle.bg : 'rgba(16, 20, 30, 0.98)',
                }}
                className="relative text-left border-2 hover:border-[#fde047] pixel-hud-frame p-4 flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#facc15]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className="text-[9px] font-pixel uppercase tracking-wider pixel-text-shadow"
                      style={{ color: rarityStyle ? rarityStyle.text : card.accentColor }}
                    >
                      {card.subtitle}
                    </span>
                    <span className="font-pixel text-[10px] text-[#9ca3af]">[{idx + 1}]</span>
                  </div>

                  <div className="flex items-center gap-3 mb-2.5">
                    {card.kind === 'weapon' && card.weaponType ? (
                      <div className="w-10 h-10 bg-[#080a0f] border-2 border-[#5d4a22] pixel-hud-frame flex items-center justify-center shrink-0">
                        <WeaponIcon
                          weaponType={card.weaponType}
                          accentColor={card.accentColor}
                          className="w-7 h-7"
                        />
                      </div>
                    ) : (
                      <div
                        className="w-10 h-10 bg-[#080a0f] border-2 pixel-hud-frame flex items-center justify-center shrink-0"
                        style={{ borderColor: card.accentColor }}
                      >
                        <PixelGem color={card.accentColor} className="w-5 h-5" />
                      </div>
                    )}
                    <h3 className="font-pixel text-sm font-bold text-[#f3ead3] leading-snug pixel-text-shadow">
                      {card.title}
                    </h3>
                  </div>

                  <p className="text-[11px] text-[#d1d5db] leading-relaxed">{card.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t-2 border-[#232938] flex items-center justify-between text-[10px] font-pixel tracking-wider text-[#fde047] pixel-text-shadow">
                  <span>
                    {card.kind === 'weapon'
                      ? 'Take Armament'
                      : card.kind === 'boon'
                      ? 'Absorb Relic'
                      : 'Receive Blessing'}
                  </span>
                  <span className="font-pixel text-[9px] text-[#9ca3af]">[{idx + 1}]</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface GraceModalProps {
  hud: HudSnapshot;
  onLevelUp: () => void;
  onClose: () => void;
}

export const GraceModal: React.FC<GraceModalProps> = ({ hud, onLevelUp, onClose }) => {
  const canAfford = hud.runes >= hud.nextLevelCost;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Site of Grace">
      <div className="souls-panel relative max-w-md w-full p-5 md:p-6">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div className="text-center mb-4">
          <div className="font-pixel text-[10px] tracking-[0.12em] text-[#fde047] uppercase mb-1 pixel-text-shadow">
            Grace Restored
          </div>
          <h2 className="font-pixel text-xl font-bold text-[#f3ead3] pixel-text-shadow">
            Site of Grace
          </h2>
          <p className="text-[11px] text-[#9ca3af] mt-1.5 leading-relaxed">
            HP, FP, Stamina, and Crimson Flasks replenished.
          </p>
          <div className="souls-divider w-36 mx-auto mt-3" />
        </div>

        <div className="pixel-box p-3.5 space-y-2 mb-5 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-[#9ca3af] text-[11px]">Current Level</span>
            <span className="font-pixel font-bold text-[#f3ead3]">LV {hud.level}</span>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-[#9ca3af] text-[11px]">Next Vitals</span>
            <span className="font-pixel text-[10px] text-[#4ade80]">
              {hud.maxHp}→{hud.maxHp + 22} HP · {hud.maxFp}→{hud.maxFp + 12} FP
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#9ca3af] text-[11px]">Held Runes</span>
            <span className="font-pixel font-bold text-[#fde047]">{hud.runes}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#9ca3af] text-[11px]">Runes Needed</span>
            <span className="font-pixel font-bold text-[#e7e2d5]">{hud.nextLevelCost}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={!canAfford}
            onClick={onLevelUp}
            data-testid="grace-levelup-btn"
            className={`w-full py-2.5 px-3 font-pixel text-[11px] font-bold tracking-wider uppercase border-2 pixel-hud-frame transition-colors whitespace-nowrap ${
              canAfford
                ? 'bg-[#d4af37] border-[#fde047] border-b-[#785e2a] text-[#090b10] hover:bg-[#eab308] cursor-pointer'
                : 'bg-[#1a1f2b] text-[#6b7280] border-[#333a4a] cursor-not-allowed'
            }`}
          >
            Level Up [F] (+22 HP, +12 FP)
          </button>

          <button
            type="button"
            onClick={onClose}
            data-testid="grace-close-btn"
            className="w-full py-2.5 px-3 bg-[#0c1018] border-2 border-[#6e5d3b] border-t-[#b59449] border-b-[#3f331b] text-[11px] font-pixel tracking-wider uppercase text-[#e7e2d5] hover:border-[#fde047] pixel-hud-frame pixel-text-shadow cursor-pointer"
          >
            Leave Grace [Esc]
          </button>
        </div>
      </div>
    </div>
  );
};

interface WorldMapModalProps {
  hud: HudSnapshot;
  onFastTravel: (targetId: string) => void;
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({ hud, onFastTravel, onClose }) => {
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string>('Hover map or click a Spirit Hawk / Grace to fast travel');

  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const worldSize = hud.worldSize || 12800;
    const scale = size / worldSize;

    // Base Terrain
    ctx.fillStyle = hud.sceneMode === 'nightlord_arena' ? '#090714' : '#0f1615';
    ctx.fillRect(0, 0, size, size);

    if (hud.sceneMode === 'limveld') {
      // Soft organic biome washes
      const paintBiome = (cx: number, cy: number, r: number, color: string) => {
        const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(15, 22, 21, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
      };
      paintBiome(size * 0.18, size * 0.18, size * 0.36, 'rgba(30, 58, 138, 0.34)'); // Carian NW
      paintBiome(size * 0.82, size * 0.82, size * 0.38, 'rgba(127, 29, 29, 0.34)'); // Caelid SE
      paintBiome(size * 0.5, size * 0.88, size * 0.28, 'rgba(186, 230, 253, 0.16)'); // Frostfield S
      paintBiome(size * 0.84, size * 0.48, size * 0.3, 'rgba(161, 98, 7, 0.22)'); // Leyndell E
      paintBiome(size * 0.82, size * 0.18, size * 0.3, 'rgba(154, 52, 18, 0.24)'); // Mt Gelmir NE

      // Subtle topographic contour rings
      ctx.strokeStyle = 'rgba(140, 122, 91, 0.08)';
      ctx.lineWidth = 1;
      for (const rad of [0.15, 0.28, 0.42]) {
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size * rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // King's Roads
      ctx.fillStyle = '#262b36';
      ctx.fillRect(Math.round(size / 2 - 3), 16, 6, size - 32);
      ctx.fillRect(16, Math.round(size / 2 - 3), size - 32, 6);
    }

    // Night's Tide Safe Circle & Target Arena Circle
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hud.ringCenterX * scale, hud.ringCenterY * scale, Math.max(8, 520 * scale), 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(hud.ringCenterX * scale, hud.ringCenterY * scale, Math.min(size, hud.ringRadius * scale), 0, Math.PI * 2);
    ctx.stroke();

    // Draw 550+ Mobs first as crisp orange-amber dots
    ctx.fillStyle = 'rgba(251, 146, 60, 0.65)';
    for (const m of hud.mapMarkers) {
      if (m.kind !== 'mob') continue;
      ctx.fillRect(Math.round(m.x * scale - 1), Math.round(m.y * scale - 1), 2, 2);
    }

    // Draw Camps, Loot, Bosses, Graces, Hawks, Portal
    for (const m of hud.mapMarkers) {
      if (m.kind === 'mob') continue;
      const mx = Math.round(m.x * scale);
      const my = Math.round(m.y * scale);
      if (m.kind === 'camp_active' || m.kind === 'camp_cleared') {
        ctx.fillStyle = m.kind === 'camp_active' ? '#d97706' : '#475569';
        ctx.fillRect(mx - 3, my - 3, 6, 6);
      } else if (m.kind === 'flask') {
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(mx - 2, my - 2, 5, 5);
      } else if (m.kind === 'weapon') {
        ctx.fillStyle = '#93c5fd';
        ctx.fillRect(mx - 2, my - 2, 5, 5);
      } else if (m.kind === 'boss') {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(mx - 3, my - 3, 6, 6);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1;
        ctx.strokeRect(mx - 3, my - 3, 6, 6);
      } else if (m.kind === 'grace') {
        ctx.fillStyle = m.discovered ? '#fde047' : '#a16207';
        ctx.fillRect(mx - 3, my - 3, 7, 7);
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 1;
        ctx.strokeRect(mx - 3, my - 3, 7, 7);
      } else if (m.kind === 'hawk') {
        ctx.fillStyle = '#05060a';
        ctx.fillRect(mx - 5, my - 5, 10, 10);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(mx - 4, my - 4, 8, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx - 2, my - 2, 4, 4);
      } else if (m.kind === 'portal') {
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(mx - 5, my - 7, 10, 14);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.strokeRect(mx - 5, my - 7, 10, 14);
      } else if (m.kind === 'reward_orb') {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(mx - 4, my - 4, 8, 8);
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(mx - 3, my - 3, 6, 6);
      } else if (m.kind === 'lost_runes') {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(mx - 5, my - 5, 10, 10);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(mx - 3, my - 3, 6, 6);
      }
    }

    // Player Marker
    const px = Math.round(hud.playerX * scale);
    const py = Math.round(hud.playerY * scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 4, py - 4, 8, 8);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(px - 4, py - 4, 8, 8);
  }, [hud]);

  const handleMapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (hud.sceneMode !== 'limveld') return;
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * (hud.worldSize || 12800);
    const wy = ((e.clientY - rect.top) / rect.height) * (hud.worldSize || 12800);

    let best: { id: string; dist: number } | null = null;
    for (const t of hud.fastTravelTargets) {
      const d = Math.hypot(t.x - wx, t.y - wy);
      if (d < 460 && (!best || d < best.dist)) {
        best = { id: t.id, dist: d };
      }
    }
    if (best) {
      onFastTravel(best.id);
    }
  };

  const handleMapMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * (hud.worldSize || 12800);
    const wy = ((e.clientY - rect.top) / rect.height) * (hud.worldSize || 12800);

    let nearest = '';
    let bestD = 420;
    for (const m of hud.mapMarkers) {
      if (m.kind === 'mob') continue;
      const d = Math.hypot(m.x - wx, m.y - wy);
      if (d < bestD) {
        bestD = d;
        nearest =
          m.kind === 'hawk'
            ? `Spirit Hawk: ${m.label} (Click to fly)`
            : m.kind === 'grace' && m.discovered
            ? `Site of Grace: ${m.label} (Click to Hawk travel)`
            : m.label;
      }
    }
    if (nearest) setHoverLabel(nearest);
    else setHoverLabel(`Limveld · Bosses Alive: ${hud.totalBosses - hud.bossesSlain} · Mobs Alive: ${hud.totalMobsAlive}`);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/84 p-4" role="dialog" aria-modal="true" aria-label="Limveld World Map">
      <div className="souls-panel relative max-w-4xl w-full p-5 md:p-6">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-2.5 border-b-2 border-[#4a3a1d]">
          <div className="min-w-0">
            <h2 className="font-pixel text-base md:text-lg font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow">
              Map of Limveld · Spirit Hawk
            </h2>
            <p className="text-[11px] text-[#9ca3af] mt-0.5 truncate">{hoverLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#0c1018] border-2 border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] hover:border-[#fde047] font-pixel text-[10px] tracking-wider uppercase text-[#f3ead3] pixel-hud-frame pixel-text-shadow cursor-pointer whitespace-nowrap"
          >
            Close [Tab]
          </button>
        </div>

        <div className="flex flex-col md:flex-row gap-4 items-center md:items-start">
          <div className="w-[440px] max-w-full aspect-square shrink-0 border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] bg-[#090b10] pixel-hud-frame">
            <canvas
              ref={mapCanvasRef}
              width={440}
              height={440}
              onClick={handleMapClick}
              onMouseMove={handleMapMove}
              className="pixelated w-full h-full block cursor-crosshair"
            />
          </div>

          <div className="flex-1 w-full min-w-0">
            <div className="text-[10px] font-pixel tracking-wider text-[#38bdf8] uppercase mb-2 pixel-text-shadow">
              Summon Spirit Hawk (Fly)
            </div>
            <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
              {hud.fastTravelTargets.length === 0 ? (
                <div className="text-[11px] text-[#9ca3af] p-2.5 pixel-box">
                  Spirit Hawks cannot soar inside the Astral Abyss.
                </div>
              ) : (
                hud.fastTravelTargets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onFastTravel(t.id)}
                    className="w-full text-left px-3 py-2 bg-[#0d111a] border-2 border-[#334155] border-t-[#475569] border-b-[#1e293b] hover:border-[#38bdf8] pixel-hud-frame flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-pixel font-bold text-[#f3ead3] truncate pixel-text-shadow">
                        {t.name}
                      </div>
                      <div className="text-[10px] text-[#9ca3af] truncate">{t.region}</div>
                    </div>
                    <span
                      className={`text-[9px] font-pixel px-1.5 py-0.5 border-2 shrink-0 ${
                        t.kind === 'hawk'
                          ? 'text-[#7dd3fc] border-[#38bdf8] bg-[#0c1a2a]'
                          : 'text-[#fde047] border-[#eab308] bg-[#1a1508]'
                      }`}
                    >
                      {t.kind === 'hawk' ? 'HAWK' : 'GRACE'}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Crisp Pixel Legend */}
        <div className="flex flex-wrap items-center justify-center gap-3.5 mt-4 pt-3 border-t-2 border-[#232938] text-[10px] text-[#d1d5db]">
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#38bdf8] border border-white" /> Spirit Hawk</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#fde047] border border-[#05060a]" /> Grace</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#dc2626] border border-[#fde047]" /> Boss (120+)</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 bg-[#fb923c]" /> Mobs (550+)</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#93c5fd]" /> Armament</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#fb7185]" /> Flask</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#c084fc] border border-[#fde047]" /> Power</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#fde047] border border-[#f97316]" /> Runes</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 bg-[#a855f7] border border-[#fde047]" /> Dark Window</span>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  hud: HudSnapshot;
  onSelectActive: (hand: 'right' | 'left', index: number) => void;
  onSelectQuickItem: (index: number) => void;
  onSwapSlots: (fromHand: 'right' | 'left', fromIdx: number, toHand: 'right' | 'left', toIdx: number) => void;
  onStrengthen: (hand: 'right' | 'left', index: number) => void;
  onDrop: (hand: 'right' | 'left', index: number) => void;
  onDiscard: (hand: 'right' | 'left', index: number) => void;
  onResume: () => void;
  onRestart: () => void;
  onRoundtableHold: () => void;
  onTitle: () => void;
}

type InspectTarget =
  | { kind: 'weapon'; hand: 'right' | 'left'; index: number }
  | { kind: 'talisman'; index: number }
  | { kind: 'relic'; index: number }
  | { kind: 'quick'; index: number }
  | { kind: 'flask' };

function getStatusBadgeColor(status: StatusKind): string {
  switch (status) {
    case 'bleed':
      return '#ef4444';
    case 'frost':
      return '#38bdf8';
    case 'rot':
      return '#fb7185';
    case 'lightning':
      return '#facc15';
    case 'holy':
      return '#fef08a';
    default:
      return '#94a3b8';
  }
}

function formatStatusName(status: StatusKind): string {
  switch (status) {
    case 'bleed':
      return 'Hemorrhage (Bleed)';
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

function renderDelta(delta: number, suffix = '', invertGood = false) {
  if (Math.abs(delta) < 0.001) return null;
  const isGood = invertGood ? delta < 0 : delta > 0;
  const formatted = Number.isInteger(delta) ? `${delta > 0 ? '+' : ''}${delta}` : `${delta > 0 ? '+' : ''}${delta.toFixed(2)}`;
  return (
    <span className={`font-mono-num text-[11px] font-bold ml-1.5 ${isGood ? 'text-[#4ade80]' : 'text-[#f87171]'}`}>
      ({formatted}
      {suffix})
    </span>
  );
}

export const PauseModal: React.FC<PauseModalProps> = ({
  hud,
  onSelectActive,
  onSelectQuickItem,
  onSwapSlots,
  onStrengthen,
  onDrop,
  onDiscard,
  onResume,
  onRestart,
  onRoundtableHold,
  onTitle,
}) => {
  const [inspectTarget, setInspectTarget] = useState<InspectTarget>({
    kind: 'weapon',
    hand: 'left',
    index: hud.activeLeftIndex,
  });
  const [swapSource, setSwapSource] = useState<{ hand: 'right' | 'left'; index: number } | null>(null);

  const cfg = NIGHTFARERS[hud.classId];
  const totalWeaponsCarried =
    hud.rightHandSlots.filter(Boolean).length + hud.leftHandSlots.filter(Boolean).length;

  const selectedWeaponSlot =
    inspectTarget.kind === 'weapon' ? { hand: inspectTarget.hand, index: inspectTarget.index } : null;
  const inspectedItem: WeaponViewItem | null = selectedWeaponSlot
    ? selectedWeaponSlot.hand === 'right'
      ? hud.rightHandSlots[selectedWeaponSlot.index] ?? null
      : hud.leftHandSlots[selectedWeaponSlot.index] ?? null
    : null;

  const activeComparedWeapon: WeaponViewItem | null = selectedWeaponSlot
    ? selectedWeaponSlot.hand === 'right'
      ? hud.rightHandSlots[hud.activeRightIndex] ?? null
      : hud.leftHandSlots[hud.activeLeftIndex] ?? null
    : null;

  const equippedRelics = hud.equippedRelicIds
    .slice(0, MAX_EQUIPPED_RELICS)
    .map((rid) => RELIC_BOONS.find((b) => b.id === rid) ?? null);

  const handleWeaponSlotClick = (hand: 'right' | 'left', index: number) => {
    if (swapSource) {
      if (swapSource.hand === hand && swapSource.index === index) {
        setSwapSource(null);
        return;
      }
      onSwapSlots(swapSource.hand, swapSource.index, hand, index);
      setInspectTarget({ kind: 'weapon', hand, index });
      setSwapSource(null);
      return;
    }
    setInspectTarget({ kind: 'weapon', hand, index });
  };

  const renderSlotTile = (hand: 'right' | 'left', index: number, item: WeaponViewItem | null) => {
    const isInspected =
      inspectTarget.kind === 'weapon' &&
      inspectTarget.hand === hand &&
      inspectTarget.index === index;
    const isActiveHand =
      hand === 'right' ? index === hud.activeRightIndex : index === hud.activeLeftIndex;
    const isSwapOrigin = swapSource?.hand === hand && swapSource?.index === index;
    const rarity = item ? RARITY_COLORS[item.def.rarity] : null;
    const slotTag = `${hand === 'right' ? 'R' : 'L'}${index + 1}`;

    return (
      <button
        key={`${hand}_${index}`}
        type="button"
        onClick={() => handleWeaponSlotClick(hand, index)}
        data-testid={`inv-slot-${hand}-${index}`}
        style={
          item && rarity
            ? {
                borderColor: isInspected ? '#fde047' : isSwapOrigin ? '#38bdf8' : isActiveHand ? '#d4af37' : rarity.border,
                background: isInspected ? 'rgba(26, 32, 46, 0.98)' : rarity.bg,
              }
            : undefined
        }
        className={`relative w-[78px] h-[76px] sm:w-[86px] sm:h-[82px] border-2 pixel-hud-frame flex flex-col items-center justify-center p-1.5 transition-colors cursor-pointer ${
          !item
            ? isInspected
              ? 'border-[#fde047] bg-[#131823]'
              : isSwapOrigin
              ? 'border-[#38bdf8] bg-[#101624]'
              : isActiveHand
              ? 'border-[#d4af37] bg-[#0e121b]'
              : swapSource
              ? 'border-[#38bdf8] bg-[#101624] hover:border-[#fde047]'
              : 'border-[#333c4f] bg-[#0a0d14] hover:border-[#8c7a5b]'
            : ''
        }`}
      >
        {(isInspected || isSwapOrigin) && (
          <>
            <span className={`pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] ${isSwapOrigin ? 'bg-[#38bdf8]' : 'bg-[#fde047]'}`} aria-hidden="true" />
            <span className={`pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] ${isSwapOrigin ? 'bg-[#38bdf8]' : 'bg-[#fde047]'}`} aria-hidden="true" />
            <span className={`pointer-events-none absolute bottom-0 left-0 w-[2px] h-[2px] ${isSwapOrigin ? 'bg-[#38bdf8]' : 'bg-[#fde047]'}`} aria-hidden="true" />
            <span className={`pointer-events-none absolute bottom-0 right-0 w-[2px] h-[2px] ${isSwapOrigin ? 'bg-[#38bdf8]' : 'bg-[#fde047]'}`} aria-hidden="true" />
          </>
        )}

        <span className="absolute top-1 left-1.5 font-pixel text-[9px] text-[#9ca3af] pixel-text-shadow">
          {slotTag}
        </span>

        {isActiveHand && (
          <span
            data-testid={`inv-eq-${hand}-${index}`}
            title={`Equipped / Active in ${hand === 'right' ? 'Right' : 'Left'} Hand`}
            className="absolute top-1 right-1 px-1 bg-[#d4af37] text-[#090b10] font-pixel text-[8px] font-bold leading-tight"
          >
            EQ
          </span>
        )}

        {item ? (
          <>
            <WeaponIcon
              weaponType={item.def.weaponType}
              accentColor={item.def.accentColor}
              className="w-7 h-7 sm:w-8 sm:h-8"
            />
            <span className="mt-1 font-pixel text-[9px] font-bold text-[#f3ead3] leading-none pixel-text-shadow">
              {item.def.isShield
                ? `-${Math.round((item.def.guardBonus ?? 0) * 100)}%`
                : `${item.effectiveAttack} ATK`}
            </span>
            {item.upgradeLevel > 0 && (
              <span className="absolute bottom-1 left-1.5 font-pixel text-[9px] font-bold text-[#fde047] pixel-text-shadow">
                +{item.upgradeLevel}
              </span>
            )}
            {item.def.statusKind !== 'none' && (
              <span
                className="absolute bottom-1 right-1 w-2.5 h-2.5 border border-[#05060a]"
                style={{ backgroundColor: getStatusBadgeColor(item.def.statusKind) }}
                title={formatStatusName(item.def.statusKind)}
              />
            )}
          </>
        ) : (
          <span className="text-[9px] font-pixel text-[#475569]">
            {swapSource ? 'Place' : isActiveHand ? 'Fist' : 'Empty'}
          </span>
        )}
      </button>
    );
  };

  const canUpgradeWithStone =
    inspectedItem !== null && inspectedItem.upgradeLevel < 3 && hud.smithingStones > 0;
  const canUpgradeWithRunes =
    inspectedItem !== null &&
    inspectedItem.upgradeLevel < 3 &&
    hud.smithingStones === 0 &&
    hud.runes >= inspectedItem.upgradeCost;
  const canStrengthen = canUpgradeWithStone || canUpgradeWithRunes;
  const canDiscard = inspectedItem !== null && totalWeaponsCarried > 1;
  const isSelectedHandActive =
    selectedWeaponSlot !== null &&
    (selectedWeaponSlot.hand === 'right'
      ? selectedWeaponSlot.index === hud.activeRightIndex
      : selectedWeaponSlot.index === hud.activeLeftIndex);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/86 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Equipment & Strengthen Armament"
    >
      <div className="souls-panel relative max-w-5xl w-full p-4 md:p-6 max-h-[94vh] overflow-y-auto">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        {/* Pixel Elden Ring Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b-2 border-[#4a3a1d]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0b0f18] border-2 border-[#a88948] border-t-[#e2c26b] border-b-[#5d4a22] pixel-hud-frame flex items-center justify-center shrink-0">
              <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-7 h-7 pixelated" aria-hidden="true">
                <rect x="7" y="1" width="2" height="14" fill="#fde047" />
                <rect x="5" y="2" width="6" height="1" fill="#d4af37" />
                <rect x="4" y="3" width="2" height="1" fill="#d4af37" />
                <rect x="10" y="3" width="2" height="1" fill="#d4af37" />
                <rect x="3" y="4" width="1" height="5" fill="#d4af37" />
                <rect x="12" y="4" width="1" height="5" fill="#d4af37" />
                <rect x="6" y="4" width="4" height="1" fill="#818cf8" />
                <rect x="5" y="5" width="1" height="3" fill="#818cf8" />
                <rect x="10" y="5" width="1" height="3" fill="#818cf8" />
                <rect x="6" y="8" width="4" height="1" fill="#818cf8" />
                <rect x="4" y="9" width="2" height="2" fill="#d4af37" />
                <rect x="10" y="9" width="2" height="2" fill="#d4af37" />
                <rect x="5" y="11" width="6" height="1" fill="#fde047" />
                <rect x="6" y="12" width="4" height="1" fill="#b45309" />
              </svg>
            </div>
            <div>
              <div className="text-[9px] font-pixel tracking-[0.12em] text-[#c7b384] uppercase pixel-text-shadow">
                Elden Ring · Nightreign
              </div>
              <h2 className="font-pixel text-base md:text-xl font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow">
                Equipment &amp; Armaments
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[10px] font-pixel">
            <span className="px-2.5 py-1 bg-[#0b0e15] border-2 border-[#4d5a75] text-[#cbd5e1] pixel-hud-frame pixel-text-shadow">
              {cfg.name} · <strong className="text-[#fde047]">LV {hud.level}</strong>
            </span>
            <span className="px-2.5 py-1 bg-[#140e21] border-2 border-[#7e22ce] text-[#d8b4fe] pixel-hud-frame pixel-text-shadow">
              Stones <strong className="text-[#f3e8ff]">{hud.smithingStones}</strong>
            </span>
            <span className="px-2.5 py-1 bg-[#141108] border-2 border-[#8c7a5b] text-[#fde047] pixel-hud-frame pixel-text-shadow">
              Runes <strong>{hud.runes}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-5 items-start">
          {/* LEFT COLUMN: Structured Nightreign Equipment Slots */}
          <div className="space-y-3.5 mx-auto lg:mx-0">
            {/* 1. Left Hand Slots (L1-L3) */}
            <div className="pixel-box p-2.5">
              <div className="flex items-center justify-between text-[9px] font-pixel tracking-wider uppercase mb-1.5">
                <span className="text-[#7dd3fc]">Left Hand [LMB]</span>
                <span className="font-pixel text-[#9ca3af]">[←] · {hud.leftHandSlots.filter(Boolean).length}/3</span>
              </div>
              <div className="flex gap-2">
                {hud.leftHandSlots.map((item, idx) => renderSlotTile('left', idx, item))}
              </div>
            </div>

            {/* 2. Right Hand Slots (R1-R3) */}
            <div className="pixel-box p-2.5">
              <div className="flex items-center justify-between text-[9px] font-pixel tracking-wider uppercase mb-1.5">
                <span className="text-[#e2c26b]">Right Hand [RMB]</span>
                <span className="font-pixel text-[#9ca3af]">[→] · {hud.rightHandSlots.filter(Boolean).length}/3</span>
              </div>
              <div className="flex gap-2">
                {hud.rightHandSlots.map((item, idx) => renderSlotTile('right', idx, item))}
              </div>
            </div>

            {/* 3. Run Talismans (Strictly 2 Run Slots) */}
            <div className="pixel-box p-2.5">
              <div className="flex items-center justify-between text-[9px] font-pixel tracking-wider uppercase mb-1.5">
                <span className="text-[#c7b384]">Run Talismans</span>
                <span className="font-pixel text-[#9ca3af]">
                  {Math.min(MAX_RUN_TALISMANS, hud.ownedBoons.length)}/{MAX_RUN_TALISMANS}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: MAX_RUN_TALISMANS }, (_, idx) => {
                  const talisman = hud.ownedBoons[idx] ?? null;
                  const isInspected =
                    inspectTarget.kind === 'talisman' && inspectTarget.index === idx;
                  return (
                    <button
                      key={`talisman_${idx}`}
                      type="button"
                      data-testid={`inv-talisman-${idx}`}
                      onClick={() => {
                        setSwapSource(null);
                        setInspectTarget({ kind: 'talisman', index: idx });
                      }}
                      className={`relative h-[58px] px-2.5 py-1.5 border-2 pixel-hud-frame flex items-center gap-2 text-left transition-colors cursor-pointer ${
                        isInspected
                          ? 'border-[#fde047] bg-[#161b28]'
                          : talisman
                          ? 'border-[#7c663a] bg-[#0e121b] hover:border-[#d4af37]'
                          : 'border-[#333c4f] bg-[#0a0d14] hover:border-[#5f523b]'
                      }`}
                    >
                      <span className="absolute top-0.5 right-1 font-pixel text-[8px] text-[#64748b]">
                        T{idx + 1}
                      </span>
                      {talisman ? (
                        <>
                          <PixelGem color={talisman.accentColor} className="w-3 h-3" />
                          <span className="text-[9px] font-pixel font-semibold text-[#f3ead3] leading-tight line-clamp-2 pixel-text-shadow">
                            {talisman.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-[9px] font-pixel text-[#475569] mx-auto">
                          Empty
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Quick Items (4 Slots) & Sacred Flask */}
            <div className="pixel-box p-2.5">
              <div className="flex items-center justify-between text-[9px] font-pixel tracking-wider uppercase mb-1.5">
                <span className="text-[#f3ead3]">Quick Items &amp; Flask</span>
                <span className="font-pixel text-[#9ca3af]">[↑↓] · [Q]</span>
              </div>
              <div className="flex gap-1.5">
                {/* Sacred Flask Slot */}
                <button
                  type="button"
                  data-testid="inv-flask"
                  onClick={() => {
                    setSwapSource(null);
                    setInspectTarget({ kind: 'flask' });
                  }}
                  className={`relative w-[54px] h-[56px] border-2 pixel-hud-frame p-1 flex flex-col items-center justify-between cursor-pointer transition-colors ${
                    inspectTarget.kind === 'flask'
                      ? 'border-[#fde047] bg-[#1b1116]'
                      : 'border-[#7f1d1d] bg-[#110b0e] hover:border-[#ef4444]'
                  }`}
                >
                  <span className="font-pixel text-[8px] text-[#fca5a5] self-start">[1]</span>
                  <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="w-4 h-4 pixelated" aria-hidden="true">
                    <rect x="6" y="1" width="4" height="2" fill="#d4af37" />
                    <rect x="5" y="3" width="6" height="2" fill="#fde047" />
                    <rect x="4" y="6" width="8" height="2" fill="#d4af37" />
                    <rect x="3" y="8" width="10" height="5" fill="#dc2626" />
                    <rect x="5" y="9" width="2" height="2" fill="#fca5a5" />
                    <rect x="4" y="13" width="8" height="2" fill="#9f8652" />
                  </svg>
                  <span className="font-pixel text-[9px] font-bold text-[#f3ead3] leading-none">
                    {hud.flasks}/{hud.maxFlasks}
                  </span>
                </button>

                {/* 4 Quick-Item Slots (Q1-Q4) */}
                {hud.quickItemSlots.map((qSlot, idx) => {
                  const qDef = qSlot.itemId ? QUICK_ITEMS[qSlot.itemId] : null;
                  const isActiveQuick = idx === hud.activeQuickItemIndex;
                  const isInspected =
                    inspectTarget.kind === 'quick' && inspectTarget.index === idx;
                  const depleted = !qDef || qSlot.count <= 0;

                  return (
                    <button
                      key={`inv_quick_${idx}`}
                      type="button"
                      data-testid={`inv-quick-${idx}`}
                      onClick={() => {
                        setSwapSource(null);
                        setInspectTarget({ kind: 'quick', index: idx });
                      }}
                      className={`relative flex-1 min-w-[48px] h-[56px] border-2 pixel-hud-frame p-1 flex flex-col items-center justify-between cursor-pointer transition-colors ${
                        isInspected
                          ? 'border-[#fde047] bg-[#161b28]'
                          : isActiveQuick
                          ? 'border-[#d4af37] bg-[#111622]'
                          : 'border-[#333c4f] bg-[#0b0e15] hover:border-[#8c7a5b]'
                      }`}
                    >
                      <span className="absolute top-0.5 left-1 font-pixel text-[8px] text-[#9ca3af]">
                        Q{idx + 1}
                      </span>
                      {isActiveQuick && (
                        <span className="absolute top-0.5 right-0.5 px-1 bg-[#d4af37] text-[#090b10] font-pixel text-[7px] font-bold leading-tight">
                          EQ
                        </span>
                      )}
                      {qDef ? (
                        <>
                          <div className="mt-2">
                            <QuickItemIcon itemId={qDef.id} depleted={depleted} className="w-5 h-5" />
                          </div>
                          <span
                            className={`font-pixel text-[9px] font-bold leading-none ${
                              depleted ? 'text-[#71717a]' : 'text-[#f3ead3]'
                            }`}
                          >
                            {qSlot.count}/{qSlot.maxStack}
                          </span>
                        </>
                      ) : (
                        <span className="text-[9px] font-pixel text-[#475569] my-auto">-</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Pre-Run Relics (Roundtable Hold Vessel - Separate from Run Talismans) */}
            <div className="pixel-box p-2.5">
              <div className="flex items-center justify-between text-[9px] font-pixel tracking-wider uppercase mb-1.5">
                <span className="text-[#a5b4fc]">Pre-Run Vessel Relics</span>
                <span className="font-pixel text-[#9ca3af]">
                  {hud.equippedRelicIds.length}/{MAX_EQUIPPED_RELICS}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {Array.from({ length: MAX_EQUIPPED_RELICS }, (_, idx) => {
                  const relic = equippedRelics[idx] ?? null;
                  const isInspected =
                    inspectTarget.kind === 'relic' && inspectTarget.index === idx;
                  return (
                    <button
                      key={`pre_relic_${idx}`}
                      type="button"
                      data-testid={`inv-relic-${idx}`}
                      onClick={() => {
                        setSwapSource(null);
                        setInspectTarget({ kind: 'relic', index: idx });
                      }}
                      className={`h-[48px] px-1.5 py-1 border-2 pixel-hud-frame flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                        isInspected
                          ? 'border-[#fde047] bg-[#171c2b]'
                          : relic
                          ? 'border-[#4f46e5] bg-[#0f1322] hover:border-[#818cf8]'
                          : 'border-[#2d3548] bg-[#0a0c12] hover:border-[#475569]'
                      }`}
                    >
                      {relic ? (
                        <>
                          <PixelGem color={relic.accentColor} className="w-2.5 h-2.5 mb-0.5" />
                          <span className="text-[8px] font-pixel text-[#e2e8f0] leading-tight line-clamp-1">
                            {relic.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-[8px] font-pixel text-[#475569]">Empty</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Detailed Inspector, Stat Comparison & Actions */}
          <div className="bg-[#0d111a] border-2 border-[#8c7a5b] border-t-[#e2c26b] border-b-[#4a3a1d] pixel-hud-frame p-4 md:p-5 flex flex-col justify-between min-h-[430px]">
            {swapSource && (
              <div className="mb-3 px-3 py-2 bg-[#0c1e2e] border-2 border-[#38bdf8] text-[11px] text-[#bae6fd] pixel-hud-frame">
                Select any Left or Right slot to swap with{' '}
                <strong>
                  {swapSource.hand === 'right' ? 'R' : 'L'}
                  {swapSource.index + 1}
                </strong>
                . Click the same slot to cancel.
              </div>
            )}

            {/* WEAPON / HAND SLOT INSPECTOR */}
            {inspectTarget.kind === 'weapon' && selectedWeaponSlot && (
              inspectedItem ? (
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-12 h-12 bg-[#080a0f] border-2 pixel-hud-frame flex items-center justify-center shrink-0"
                        style={{ borderColor: RARITY_COLORS[inspectedItem.def.rarity].border }}
                      >
                        <WeaponIcon
                          weaponType={inspectedItem.def.weaponType}
                          accentColor={inspectedItem.def.accentColor}
                          className="w-9 h-9"
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span
                            className="px-2 py-0.5 text-[9px] font-pixel uppercase tracking-wider border-2"
                            style={{
                              color: RARITY_COLORS[inspectedItem.def.rarity].text,
                              borderColor: RARITY_COLORS[inspectedItem.def.rarity].border,
                              backgroundColor: RARITY_COLORS[inspectedItem.def.rarity].bg,
                            }}
                          >
                            {RARITY_COLORS[inspectedItem.def.rarity].label}
                          </span>
                          <span className="text-[9px] font-pixel text-[#9ca3af] uppercase">
                            {selectedWeaponSlot.hand === 'right' ? 'Right' : 'Left'} ·{' '}
                            {selectedWeaponSlot.hand === 'right' ? 'R' : 'L'}
                            {selectedWeaponSlot.index + 1} · {inspectedItem.def.weaponType.replace('_', ' ')}
                          </span>
                          {isSelectedHandActive && (
                            <span className="px-1.5 py-0.5 bg-[#d4af37] text-[#090b10] font-pixel text-[8px] font-bold">
                              ACTIVE EQ
                            </span>
                          )}
                        </div>
                        <h3 className="font-pixel text-base md:text-lg font-bold text-[#f3ead3] pixel-text-shadow">
                          {inspectedItem.def.name}
                          {inspectedItem.upgradeLevel > 0 ? ` +${inspectedItem.upgradeLevel}` : ''}
                        </h3>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[9px] text-[#9ca3af] uppercase">
                        {inspectedItem.def.isShield ? 'Guard Negation' : 'Attack Power'}
                      </div>
                      <div className="font-pixel text-lg font-bold text-[#fde047] pixel-text-shadow">
                        {inspectedItem.def.isShield
                          ? `${Math.round((inspectedItem.def.guardBonus ?? 0) * 100)}%`
                          : inspectedItem.effectiveAttack}
                        {!isSelectedHandActive &&
                          activeComparedWeapon &&
                          !inspectedItem.def.isShield &&
                          !activeComparedWeapon.def.isShield &&
                          renderDelta(inspectedItem.effectiveAttack - activeComparedWeapon.effectiveAttack)}
                      </div>
                    </div>
                  </div>

                  <div className="souls-divider" />

                  <p className="text-[11px] text-[#cbd5e1] leading-relaxed">
                    {inspectedItem.def.description}
                  </p>

                  {/* Stat Grid + Active Hand Comparison */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs pixel-box p-3">
                    <div>
                      <span className="text-[#9ca3af] block text-[10px]">Base ATK / Scaling</span>
                      <span className="font-mono-num text-[#f3ead3]">
                        {inspectedItem.def.baseAttack} Base · x{inspectedItem.def.damageMult.toFixed(2)}
                        {!isSelectedHandActive &&
                          activeComparedWeapon &&
                          renderDelta(inspectedItem.def.baseAttack - activeComparedWeapon.def.baseAttack)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#9ca3af] block text-[10px]">Affinity / Status</span>
                      <span
                        className="font-mono-num font-bold"
                        style={{ color: getStatusBadgeColor(inspectedItem.def.statusKind) }}
                      >
                        {formatStatusName(inspectedItem.def.statusKind)}
                        {inspectedItem.def.statusBuildup > 0 ? ` (${inspectedItem.def.statusBuildup})` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#9ca3af] block text-[10px]">Reach / Arc</span>
                      <span className="font-mono-num text-[#e2e8f0]">
                        {Math.round(inspectedItem.def.reachMult * 100)}% · {Math.round(inspectedItem.def.arcMult * 100)}%
                        {!isSelectedHandActive &&
                          activeComparedWeapon &&
                          renderDelta(Math.round((inspectedItem.def.reachMult - activeComparedWeapon.def.reachMult) * 100), '%')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#9ca3af] block text-[10px]">Swing Interval</span>
                      <span className="font-mono-num text-[#e2e8f0]">
                        x{inspectedItem.def.cooldownMult.toFixed(2)}
                        {!isSelectedHandActive &&
                          activeComparedWeapon &&
                          renderDelta(inspectedItem.def.cooldownMult - activeComparedWeapon.def.cooldownMult, '', true)}
                      </span>
                    </div>
                    <div className="col-span-2 pt-1.5 border-t border-[#1e2433]">
                      <span className="text-[#9ca3af] text-[10px] mr-1.5">Passive Trait:</span>
                      <span className="text-[#7dd3fc] font-medium">{inspectedItem.def.passiveBonus}</span>
                    </div>
                  </div>

                  {hud.isSameClassPowerstance ? (
                    <div className="px-2.5 py-1.5 bg-[#23121a] border-2 border-[#facc15] text-[10px] text-[#fde047] pixel-hud-frame">
                      Same-Class Powerstance Active: Matching Left &amp; Right armament types unleash heavy X-cleaves and astral waves.
                    </div>
                  ) : hud.isPowerstancing ? (
                    <div className="px-2.5 py-1.5 bg-[#1b1410] border-2 border-[#a88948] text-[10px] text-[#fde047] pixel-hud-frame">
                      Dual-Wield Active: Equip two armaments of the same weapon class in Left &amp; Right hands for full Powerstance strikes.
                    </div>
                  ) : (
                    <div className="px-2.5 py-1.5 bg-[#0f141e] border-2 border-[#334155] text-[10px] text-[#94a3b8] pixel-hud-frame">
                      Guard Negation: <strong className="text-[#93c5fd]">{hud.totalGuardReductionPct}%</strong> · Cycle hands in battle with <strong className="text-[#e2e8f0]">← / →</strong>.
                    </div>
                  )}

                  {/* Armament Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={!canStrengthen}
                      onClick={() => onStrengthen(selectedWeaponSlot.hand, selectedWeaponSlot.index)}
                      data-testid="strengthen-armament-btn"
                      className={`py-2 px-3 text-[10px] font-pixel font-bold tracking-wider uppercase border-2 pixel-hud-frame transition-colors whitespace-nowrap truncate ${
                        canStrengthen
                          ? 'bg-[#6d28d9] hover:bg-[#7c3aed] text-white border-[#c084fc] cursor-pointer'
                          : 'bg-[#1a1e29] text-[#64748b] border-[#2c3344] cursor-not-allowed'
                      }`}
                    >
                      {inspectedItem.upgradeLevel >= 3
                        ? 'Max Strengthened (+3)'
                        : hud.smithingStones > 0
                        ? `Strengthen +${inspectedItem.upgradeLevel + 1} (1 Stone)`
                        : `Strengthen +${inspectedItem.upgradeLevel + 1} (${inspectedItem.upgradeCost} R)`}
                    </button>

                    <button
                      type="button"
                      disabled={isSelectedHandActive}
                      onClick={() => onSelectActive(selectedWeaponSlot.hand, selectedWeaponSlot.index)}
                      data-testid="set-active-hand-btn"
                      className={`py-2 px-3 text-[10px] font-pixel tracking-wider uppercase border-2 pixel-hud-frame whitespace-nowrap truncate ${
                        isSelectedHandActive
                          ? 'bg-[#1e2536] border-[#d4af37] text-[#fde047] cursor-default'
                          : 'bg-[#121723] border-[#8c7a5b] text-[#f3ead3] hover:border-[#fde047] cursor-pointer'
                      }`}
                    >
                      {isSelectedHandActive
                        ? `Equipped (${selectedWeaponSlot.hand === 'right' ? 'R' : 'L'}${selectedWeaponSlot.index + 1})`
                        : `Set Active ${selectedWeaponSlot.hand === 'right' ? 'R' : 'L'}${selectedWeaponSlot.index + 1} [EQ]`}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSwapSource(swapSource ? null : { hand: selectedWeaponSlot.hand, index: selectedWeaponSlot.index })
                      }
                      className={`py-2 px-3 text-[10px] font-pixel tracking-wider uppercase border-2 pixel-hud-frame cursor-pointer whitespace-nowrap truncate ${
                        swapSource
                          ? 'bg-[#0c2d48] border-[#38bdf8] text-[#e0f2fe]'
                          : 'bg-[#121723] border-[#3a4559] text-[#d1d5db] hover:border-[#38bdf8]'
                      }`}
                    >
                      {swapSource ? 'Cancel Swap' : 'Move / Swap Slot'}
                    </button>

                    <button
                      type="button"
                      disabled={!canDiscard}
                      onClick={() => onDrop(selectedWeaponSlot.hand, selectedWeaponSlot.index)}
                      data-testid="drop-weapon-btn"
                      className={`py-2 px-3 text-[10px] font-pixel tracking-wider uppercase border-2 pixel-hud-frame whitespace-nowrap truncate ${
                        canDiscard
                          ? 'bg-[#171822] border-[#d4af37] text-[#fde047] hover:border-[#fde047] cursor-pointer'
                          : 'bg-[#141720] border-[#262c3a] text-[#475569] cursor-not-allowed'
                      }`}
                    >
                      {canDiscard ? 'Drop on Ground' : 'Keep Last Gear'}
                    </button>

                    <button
                      type="button"
                      disabled={!canDiscard}
                      onClick={() => onDiscard(selectedWeaponSlot.hand, selectedWeaponSlot.index)}
                      className={`sm:col-span-2 py-2 px-3 text-[10px] font-pixel tracking-wider uppercase border-2 pixel-hud-frame whitespace-nowrap truncate ${
                        canDiscard
                          ? 'bg-[#1c1014] border-[#7f1d1d] text-[#fca5a5] hover:border-[#ef4444] cursor-pointer'
                          : 'bg-[#141720] border-[#262c3a] text-[#475569] cursor-not-allowed'
                      }`}
                    >
                      {canDiscard
                        ? `Salvage for Runes (+${45 + inspectedItem.upgradeLevel * 65} Runes)`
                        : 'Keep Last Armament'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4 space-y-3">
                  <div className="font-pixel text-sm tracking-wider text-[#e2c26b] pixel-text-shadow">
                    Empty {selectedWeaponSlot.hand === 'right' ? 'Right' : 'Left'} Slot ({selectedWeaponSlot.hand === 'right' ? 'R' : 'L'}
                    {selectedWeaponSlot.index + 1})
                  </div>
                  <p className="text-[11px] text-[#9ca3af] max-w-sm leading-relaxed">
                    {selectedWeaponSlot.hand === 'left'
                      ? 'An active empty Left-Hand slot fights bare-handed with quick fists. Select any armament and choose Move / Swap Slot to place it here.'
                      : 'An active empty Right-Hand slot leaves your offhand open. Place a shield, staff, seal, or paired weapon here for dual-wielding.'}
                  </p>
                  {!isSelectedHandActive && (
                    <button
                      type="button"
                      onClick={() => onSelectActive(selectedWeaponSlot.hand, selectedWeaponSlot.index)}
                      className="px-4 py-2 bg-[#121723] border-2 border-[#8c7a5b] hover:border-[#fde047] pixel-hud-frame text-[10px] font-pixel tracking-wider uppercase text-[#f3ead3] cursor-pointer"
                    >
                      Set {selectedWeaponSlot.hand === 'right' ? 'R' : 'L'}
                      {selectedWeaponSlot.index + 1} Active (Fist)
                    </button>
                  )}
                </div>
              )
            )}

            {/* QUICK ITEM INSPECTOR */}
            {inspectTarget.kind === 'quick' && (() => {
              const qSlot = hud.quickItemSlots[inspectTarget.index];
              const qDef = qSlot?.itemId ? QUICK_ITEMS[qSlot.itemId] : null;
              const isActiveQuick = inspectTarget.index === hud.activeQuickItemIndex;
              return qDef ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 bg-[#080a0f] border-2 pixel-hud-frame flex items-center justify-center shrink-0"
                        style={{ borderColor: qDef.accentColor }}
                      >
                        <QuickItemIcon itemId={qDef.id} depleted={qSlot.count <= 0} className="w-8 h-8" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[9px] font-pixel uppercase text-[#c7b384]">
                            Quick Slot Q{inspectTarget.index + 1} · {qDef.category}
                          </span>
                          {isActiveQuick && (
                            <span className="px-1.5 py-0.5 bg-[#d4af37] text-[#090b10] font-pixel text-[8px] font-bold">
                              ACTIVE EQ
                            </span>
                          )}
                        </div>
                        <h3 className="font-pixel text-base font-bold text-[#f3ead3] pixel-text-shadow">{qDef.name}</h3>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[9px] text-[#9ca3af] uppercase">Carried</div>
                      <div className="font-pixel text-lg font-bold text-[#fde047] pixel-text-shadow">
                        {qSlot.count}/{qSlot.maxStack}
                      </div>
                    </div>
                  </div>
                  <div className="souls-divider" />
                  <p className="text-[11px] text-[#cbd5e1] leading-relaxed">{qDef.description}</p>
                  <div className="pixel-box p-3 text-[11px]">
                    <div className="text-[9px] text-[#9ca3af] uppercase mb-1">Consumable Effect</div>
                    <div className="text-[#f3ead3] font-medium">{qDef.effectSummary}</div>
                    <div className="text-[10px] text-[#9ca3af] mt-2">
                      Press <strong className="text-[#fde047]">↑ / ↓</strong> or <strong className="text-[#fde047]">X</strong> to cycle pouch items and <strong className="text-[#fde047]">Q</strong> to use during combat.
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isActiveQuick}
                    onClick={() => onSelectQuickItem(inspectTarget.index)}
                    data-testid="set-active-quick-btn"
                    className={`w-full py-2.5 px-4 text-[10px] font-pixel font-bold tracking-wider uppercase border-2 pixel-hud-frame ${
                      isActiveQuick
                        ? 'bg-[#1e2536] border-[#d4af37] text-[#fde047] cursor-default'
                        : 'bg-[#121723] border-[#d4af37] text-[#f3ead3] hover:bg-[#1a2234] cursor-pointer'
                    }`}
                  >
                    {isActiveQuick ? `Active Quick Item (Q${inspectTarget.index + 1})` : `Set Q${inspectTarget.index + 1} Active [EQ]`}
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4 space-y-2">
                  <div className="font-pixel text-sm text-[#c7b384] pixel-text-shadow">
                    Empty Quick Slot (Q{inspectTarget.index + 1})
                  </div>
                  <p className="text-[11px] text-[#9ca3af] max-w-xs leading-relaxed">
                    Loot Supply Pouches across Limveld to stock throwing blades, starlight shards, and protective tools.
                  </p>
                </div>
              );
            })()}

            {/* SACRED FLASK INSPECTOR */}
            {inspectTarget.kind === 'flask' && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[9px] font-pixel uppercase text-[#fca5a5] mb-1">
                      Sacred Vial · Key [1]
                    </div>
                    <h3 className="font-pixel text-lg font-bold text-[#f3ead3] pixel-text-shadow">
                      Flask of Crimson Tears
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-[9px] text-[#9ca3af] uppercase">Charges</div>
                    <div className="font-pixel text-lg font-bold text-[#fca5a5] pixel-text-shadow">
                      {hud.flasks}/{hud.maxFlasks}
                    </div>
                  </div>
                </div>
                <div className="souls-divider" />
                <p className="text-[11px] text-[#cbd5e1] leading-relaxed">
                  A sacred golden vessel filled with crimson tears. Drinking restores substantial HP even amid the Night&apos;s Tide.
                </p>
                <div className="pixel-box p-3 text-[11px] space-y-1.5">
                  <div className="text-[#4ade80]">Restores ~60% Max HP upon drinking with [1].</div>
                  <div className="text-[#9ca3af]">Replenished in full at Sites of Grace and expanded by Golden Seeds in Limveld.</div>
                </div>
              </div>
            )}

            {/* RUN TALISMAN INSPECTOR (MAX 2) */}
            {inspectTarget.kind === 'talisman' && (() => {
              const talisman = hud.ownedBoons[inspectTarget.index] ?? null;
              return talisman ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-[9px] font-pixel uppercase text-[#fde047] mb-1">
                      <span>Run Talisman Pouch T{inspectTarget.index + 1}</span>
                      <span>·</span>
                      <span>{talisman.category}</span>
                    </div>
                    <h3 className="font-pixel text-lg font-bold text-[#f3ead3] pixel-text-shadow">{talisman.name}</h3>
                  </div>
                  <div className="souls-divider" />
                  <div className="pixel-box p-3.5 text-xs space-y-2">
                    <div className="text-[9px] text-[#9ca3af] uppercase">Talisman Effect</div>
                    <div className="text-[11px] text-[#f3ead3] font-medium leading-relaxed">{talisman.effectText}</div>
                  </div>
                  <p className="text-[11px] text-[#9ca3af] leading-relaxed">
                    Run Talismans occupy up to {MAX_RUN_TALISMANS} pouch slots for the current expedition and are distinct from your pre-run Roundtable Hold Relics.
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4 space-y-2">
                  <div className="font-pixel text-sm text-[#c7b384] pixel-text-shadow">
                    Empty Run Talisman Slot (T{inspectTarget.index + 1})
                  </div>
                  <p className="text-[11px] text-[#9ca3af] max-w-sm leading-relaxed">
                    You may carry up to {MAX_RUN_TALISMANS} Talismans during an expedition. Clear Ruin Camps or claim Dormant Power spoils from fallen bosses to fill this pouch.
                  </p>
                </div>
              );
            })()}

            {/* PRE-RUN RELIC INSPECTOR (ROUNDTABLE HOLD) */}
            {inspectTarget.kind === 'relic' && (() => {
              const relic = equippedRelics[inspectTarget.index] ?? null;
              return relic ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-[9px] font-pixel uppercase text-[#a5b4fc] mb-1">
                      <span>Roundtable Hold Pre-Run Relic ({inspectTarget.index + 1}/{MAX_EQUIPPED_RELICS})</span>
                      <span>·</span>
                      <span>{relic.category}</span>
                    </div>
                    <h3 className="font-pixel text-lg font-bold text-[#f3ead3] pixel-text-shadow">{relic.name}</h3>
                  </div>
                  <div className="souls-divider" />
                  <div className="pixel-box p-3.5 text-xs space-y-2">
                    <div className="text-[9px] text-[#9ca3af] uppercase">Vessel Blessing</div>
                    <div className="text-[11px] text-[#e2e8f0] font-medium leading-relaxed">{relic.effectText}</div>
                  </div>
                  <p className="text-[11px] text-[#9ca3af] leading-relaxed">
                    Pre-run Relics are attuned at the Relic Altar in Roundtable Hold before embarking and do not consume your {MAX_RUN_TALISMANS} in-run Talisman slots.
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-4 space-y-2">
                  <div className="font-pixel text-sm text-[#a5b4fc] pixel-text-shadow">
                    Empty Pre-Run Relic Slot ({inspectTarget.index + 1}/{MAX_EQUIPPED_RELICS})
                  </div>
                  <p className="text-[11px] text-[#9ca3af] max-w-sm leading-relaxed">
                    Attune up to {MAX_EQUIPPED_RELICS} Relics at the Relic Altar inside Roundtable Hold before launching an expedition.
                  </p>
                </div>
              );
            })()}

            <div className="pt-3 mt-4 border-t-2 border-[#3b3427] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onResume}
                className="flex-1 min-w-[140px] py-2.5 px-3 bg-[#d4af37] border-2 border-[#fde047] border-b-[#785e2a] text-[#090b10] font-pixel text-[10px] sm:text-xs font-bold tracking-wider uppercase hover:bg-[#eab308] pixel-hud-frame cursor-pointer whitespace-nowrap"
              >
                Resume [P / Esc]
              </button>
              {hud.sceneMode !== 'roundtable_hold' && (
                <>
                  <button
                    type="button"
                    onClick={onRestart}
                    className="py-2.5 px-3 bg-[#0c1018] border-2 border-[#6e5d3b] border-t-[#b59449] border-b-[#3f331b] text-[#e7e2d5] font-pixel text-[10px] sm:text-xs tracking-wider uppercase hover:border-[#d4af37] pixel-hud-frame cursor-pointer whitespace-nowrap"
                  >
                    Restart
                  </button>
                  <button
                    type="button"
                    onClick={onRoundtableHold}
                    className="py-2.5 px-3 bg-[#0c1018] border-2 border-[#6e5d3b] border-t-[#b59449] border-b-[#3f331b] text-[#fde047] font-pixel text-[10px] sm:text-xs tracking-wider uppercase hover:border-[#fde047] pixel-hud-frame cursor-pointer whitespace-nowrap"
                  >
                    Roundtable Hold
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onTitle}
                className="py-2.5 px-3 bg-[#0c1018] border-2 border-[#3a352a] text-[#9ca3af] font-pixel text-[10px] sm:text-xs tracking-wider uppercase hover:text-[#e7e2d5] hover:border-[#6e5d3b] pixel-hud-frame cursor-pointer whitespace-nowrap"
              >
                Title
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  snapshot: NonNullable<HudSnapshot['runSnapshot']>;
  onTryAgain: () => void;
  onRoundtableHold: () => void;
  onTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  snapshot,
  onTryAgain,
  onRoundtableHold,
  onTitle,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 p-4" role="dialog" aria-modal="true" aria-label={snapshot.victory ? 'Nightlord Felled' : 'You Died'}>
      <div className="souls-panel relative max-w-md w-full p-6 md:p-7 text-center">
        <span className="pointer-events-none absolute top-0 left-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute top-0 right-0 w-[3px] h-[3px] bg-[#fde047]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 left-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />
        <span className="pointer-events-none absolute bottom-0 right-0 w-[3px] h-[3px] bg-[#785e2a]" aria-hidden="true" />

        <div
          className={`font-pixel text-2xl md:text-3xl font-bold tracking-[0.08em] mb-2 pixel-text-shadow ${
            snapshot.victory ? 'text-[#facc15]' : 'text-[#dc2626]'
          }`}
        >
          {snapshot.victory ? 'NIGHTLORD FELLED' : 'YOU DIED'}
        </div>
        <p className="text-[11px] text-[#9ca3af] mb-4">{snapshot.phaseReached}</p>
        <div className="souls-divider w-48 mx-auto mb-5" />

        <div className="grid grid-cols-2 gap-3 text-left mb-6">
          <div className="pixel-box p-3">
            <div className="text-[9px] uppercase tracking-wider text-[#9ca3af]">Level / Foes</div>
            <div className="font-pixel text-sm font-bold text-[#f3ead3] mt-0.5 pixel-text-shadow">
              LV {snapshot.level} · {snapshot.kills}
            </div>
          </div>
          <div className="pixel-box p-3">
            <div className="text-[9px] uppercase tracking-wider text-[#9ca3af]">Bosses / Camps</div>
            <div className="font-pixel text-sm font-bold text-[#f3ead3] mt-0.5 pixel-text-shadow">
              {snapshot.bossesSlain}B · {snapshot.campsCleared}C
            </div>
          </div>
          <div className="pixel-box p-3">
            <div className="text-[9px] uppercase tracking-wider text-[#9ca3af]">Time Survived</div>
            <div className="font-pixel text-sm font-bold text-[#f3ead3] mt-0.5 pixel-text-shadow">
              {snapshot.elapsedSeconds}s
            </div>
          </div>
          <div className="pixel-box p-3">
            <div className="text-[9px] uppercase tracking-wider text-[#9ca3af]">Expedition Score</div>
            <div className="font-pixel text-sm font-bold text-[#fde047] mt-0.5 pixel-text-shadow">
              {snapshot.score}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onTryAgain}
            className="flex-1 py-2.5 px-3 bg-[#d4af37] border-2 border-[#fde047] border-b-[#785e2a] text-[#090b10] font-pixel text-[10px] sm:text-xs font-bold tracking-wider uppercase hover:bg-[#eab308] pixel-hud-frame cursor-pointer whitespace-nowrap"
          >
            {snapshot.victory ? 'Play Again' : 'Try Again'}
          </button>
          <button
            type="button"
            onClick={onRoundtableHold}
            className="flex-1 py-2.5 px-3 bg-[#0c1018] border-2 border-[#d4af37] text-[#fde047] font-pixel text-[10px] sm:text-xs tracking-wider uppercase hover:bg-[#171c26] pixel-hud-frame cursor-pointer whitespace-nowrap"
          >
            Roundtable
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="py-2.5 px-3 bg-[#0c1018] border-2 border-[#6e5d3b] text-[#e7e2d5] font-pixel text-[10px] sm:text-xs tracking-wider uppercase hover:border-[#d4af37] pixel-hud-frame cursor-pointer whitespace-nowrap"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
};
