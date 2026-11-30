import React, { useEffect, useRef, useState } from 'react';
import { QUICK_ITEMS, RARITY_COLORS } from '../game/constants';
import { QuickItemId, QuickItemSlotState, WeaponViewItem } from '../game/types';
import { WeaponIcon } from './WeaponIcon';

interface QuickItemIconProps {
  itemId: QuickItemId;
  depleted?: boolean;
  className?: string;
}

export const QuickItemIcon: React.FC<QuickItemIconProps> = ({
  itemId,
  depleted = false,
  className = 'w-7 h-7',
}) => {
  const toneClass = depleted ? 'opacity-30 grayscale' : '';

  switch (itemId) {
    case 'kukri':
      // Three curved throwing blades fanned in pixel art (matching top quick-slot silhouette)
      return (
        <svg viewBox="0 0 20 20" shapeRendering="crispEdges" className={`pixelated ${toneClass} ${className}`} aria-hidden="true">
          <rect x="9" y="3" width="2" height="2" fill="#78350f" />
          <rect x="8" y="5" width="2" height="2" fill="#94a3b8" />
          <rect x="6" y="7" width="3" height="3" fill="#cbd5e1" />
          <rect x="5" y="10" width="3" height="4" fill="#e2e8f0" />
          <rect x="4" y="14" width="3" height="3" fill="#f8fafc" />
          <rect x="13" y="4" width="2" height="2" fill="#78350f" />
          <rect x="12" y="6" width="2" height="2" fill="#94a3b8" />
          <rect x="10" y="8" width="2" height="3" fill="#cbd5e1" />
          <rect x="9" y="11" width="2" height="3" fill="#e2e8f0" />
          <rect x="8" y="14" width="2" height="2" fill="#f8fafc" />
          <rect x="16" y="5" width="2" height="2" fill="#78350f" />
          <rect x="15" y="7" width="2" height="2" fill="#94a3b8" />
          <rect x="13" y="9" width="2" height="3" fill="#cbd5e1" />
          <rect x="12" y="12" width="2" height="3" fill="#e2e8f0" />
          <rect x="11" y="15" width="2" height="2" fill="#cbd5e1" />
        </svg>
      );

    case 'starlight_shard':
      return (
        <svg viewBox="0 0 20 20" shapeRendering="crispEdges" className={`pixelated ${toneClass} ${className}`} aria-hidden="true">
          <rect x="11" y="2" width="3" height="2" fill="#e0f2fe" />
          <rect x="10" y="4" width="5" height="3" fill="#93c5fd" />
          <rect x="8" y="7" width="6" height="4" fill="#60a5fa" />
          <rect x="7" y="11" width="5" height="4" fill="#3b82f6" />
          <rect x="5" y="15" width="4" height="3" fill="#1d4ed8" />
          <rect x="11" y="5" width="2" height="5" fill="#f8fafc" />
          <rect x="9" y="9" width="2" height="3" fill="#bae6fd" />
        </svg>
      );

    case 'warming_stone':
      return (
        <svg viewBox="0 0 20 20" shapeRendering="crispEdges" className={`pixelated ${toneClass} ${className}`} aria-hidden="true">
          <rect x="5" y="7" width="6" height="6" fill="#d97706" />
          <rect x="6" y="8" width="4" height="4" fill="#fbbf24" />
          <rect x="10" y="5" width="5" height="5" fill="#b45309" />
          <rect x="11" y="6" width="3" height="3" fill="#fde047" />
          <rect x="9" y="10" width="6" height="5" fill="#d97706" />
          <rect x="10" y="11" width="4" height="3" fill="#fde047" />
          <rect x="7" y="9" width="2" height="2" fill="#fef9c3" />
          <rect x="11" y="11" width="2" height="1" fill="#ffffff" />
        </svg>
      );

    case 'exalted_flesh':
      return (
        <svg viewBox="0 0 20 20" shapeRendering="crispEdges" className={`pixelated ${toneClass} ${className}`} aria-hidden="true">
          <rect x="12" y="3" width="4" height="3" fill="#f8fafc" />
          <rect x="11" y="5" width="3" height="3" fill="#cbd5e1" />
          <rect x="6" y="6" width="8" height="8" fill="#9a3412" />
          <rect x="5" y="8" width="9" height="7" fill="#dc2626" />
          <rect x="6" y="9" width="6" height="4" fill="#f97316" />
          <rect x="8" y="10" width="3" height="2" fill="#fed7aa" />
          <rect x="4" y="12" width="4" height="4" fill="#7f1d1d" />
        </svg>
      );

    case 'boiled_crab':
      return (
        <svg viewBox="0 0 20 20" shapeRendering="crispEdges" className={`pixelated ${toneClass} ${className}`} aria-hidden="true">
          <rect x="4" y="4" width="3" height="3" fill="#38bdf8" />
          <rect x="13" y="4" width="3" height="3" fill="#38bdf8" />
          <rect x="5" y="7" width="10" height="7" fill="#0284c7" />
          <rect x="6" y="8" width="8" height="5" fill="#7dd3fc" />
          <rect x="8" y="9" width="4" height="3" fill="#e0f2fe" />
          <rect x="4" y="12" width="2" height="4" fill="#0369a1" />
          <rect x="14" y="12" width="2" height="4" fill="#0369a1" />
          <rect x="7" y="14" width="6" height="2" fill="#075985" />
        </svg>
      );

    case 'fire_pot':
      return (
        <svg viewBox="0 0 20 20" shapeRendering="crispEdges" className={`pixelated ${toneClass} ${className}`} aria-hidden="true">
          <rect x="9" y="2" width="2" height="3" fill="#fde047" />
          <rect x="8" y="4" width="4" height="3" fill="#f97316" />
          <rect x="7" y="7" width="6" height="2" fill="#d97706" />
          <rect x="5" y="9" width="10" height="7" fill="#7c2d12" />
          <rect x="6" y="10" width="8" height="5" fill="#9a3412" />
          <rect x="8" y="11" width="4" height="3" fill="#ea580c" />
          <rect x="9" y="12" width="2" height="1" fill="#fde047" />
          <rect x="6" y="16" width="8" height="2" fill="#451a03" />
        </svg>
      );
  }
};

interface QuickItemClusterProps {
  leftHandSlots: (WeaponViewItem | null)[];
  rightHandSlots: (WeaponViewItem | null)[];
  activeLeftIndex: number;
  activeRightIndex: number;
  slots: QuickItemSlotState[];
  activeIndex: number;
  useSeq: number;
  onCycleLeft: () => void;
  onCycleRight: () => void;
  onCycleQuickItem: (delta: number) => void;
  onUseActive: () => void;
}

export const QuickItemCluster: React.FC<QuickItemClusterProps> = ({
  leftHandSlots,
  rightHandSlots,
  activeLeftIndex,
  activeRightIndex,
  slots,
  activeIndex,
  useSeq,
  onCycleLeft,
  onCycleRight,
  onCycleQuickItem,
  onUseActive,
}) => {
  const [pulseState, setPulseState] = useState<'none' | 'used' | 'empty'>('none');
  const [leftPulse, setLeftPulse] = useState(false);
  const [rightPulse, setRightPulse] = useState(false);
  const prevSeqRef = useRef(useSeq);
  const prevLeftRef = useRef(activeLeftIndex);
  const prevRightRef = useRef(activeRightIndex);

  useEffect(() => {
    if (useSeq === prevSeqRef.current) return;
    prevSeqRef.current = useSeq;
    const current = slots[activeIndex];
    const nextState = current && current.itemId && current.count >= 0 ? 'used' : 'empty';
    setPulseState(nextState);
    const id = window.setTimeout(() => setPulseState('none'), 170);
    return () => window.clearTimeout(id);
  }, [useSeq, activeIndex, slots]);

  useEffect(() => {
    if (activeLeftIndex === prevLeftRef.current) return;
    prevLeftRef.current = activeLeftIndex;
    setLeftPulse(true);
    const id = window.setTimeout(() => setLeftPulse(false), 170);
    return () => window.clearTimeout(id);
  }, [activeLeftIndex]);

  useEffect(() => {
    if (activeRightIndex === prevRightRef.current) return;
    prevRightRef.current = activeRightIndex;
    setRightPulse(true);
    const id = window.setTimeout(() => setRightPulse(false), 170);
    return () => window.clearTimeout(id);
  }, [activeRightIndex]);

  const activeLeft = leftHandSlots[activeLeftIndex] ?? null;
  const activeRight = rightHandSlots[activeRightIndex] ?? null;
  const activeSlot = slots[activeIndex];
  const activeDef = activeSlot?.itemId ? QUICK_ITEMS[activeSlot.itemId] : null;
  const isActiveDepleted = !activeSlot || !activeSlot.itemId || activeSlot.count <= 0;

  const nextIndex = slots.length > 0 ? (activeIndex + 1) % slots.length : 0;
  const nextSlot = slots[nextIndex];
  const nextDef = nextSlot?.itemId ? QUICK_ITEMS[nextSlot.itemId] : null;
  const isNextDepleted = !nextSlot || !nextSlot.itemId || nextSlot.count <= 0;

  const leftRarity = activeLeft ? RARITY_COLORS[activeLeft.def.rarity] : null;
  const rightRarity = activeRight ? RARITY_COLORS[activeRight.def.rarity] : null;

  const topAnimClass =
    pulseState === 'used'
      ? 'animate-quick-use'
      : pulseState === 'empty'
      ? 'animate-quick-empty'
      : '';

  return (
    <div
      data-testid="quick-item-cluster"
      className="flex items-end gap-2.5 pointer-events-auto"
    >
      {/* Authentic Pixel-Art Elden Ring 4-Slot Cross Cluster:
          Top = Active Quick Item [Q / ↑↓], Bottom = Next Quick Item Preview [↓],
          Left = Active Left-Hand Slot [←], Right = Active Right-Hand Slot [→] */}
      <div className="flex items-end gap-1.5">
        {/* LEFT SLOT: Active Left-Hand Armament (L1/L2/L3) */}
        <div className="pb-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-cross-left"
            aria-label={`Cycle Left Hand Slot (Active L${activeLeftIndex + 1}: ${activeLeft ? activeLeft.def.name : 'Unarmed'})`}
            title={`Left Hand L${activeLeftIndex + 1}${activeLeft ? ` · ${activeLeft.def.name}` : ' · Unarmed'} · Click or [←] to cycle`}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleLeft();
            }}
            style={
              leftRarity
                ? {
                    borderColor: leftPulse ? '#fde047' : leftRarity.border,
                    background: '#0a0d14',
                  }
                : undefined
            }
            className={`relative w-11 h-11 sm:w-12 sm:h-12 border-2 flex items-center justify-center transition-colors cursor-pointer select-none pixel-hud-frame ${
              leftPulse ? 'animate-quick-use' : ''
            } ${!leftRarity ? 'bg-[#080a0f] border-[#4b5563] border-t-[#9ca3af] border-b-[#1f2937] hover:border-[#7dd3fc]' : 'hover:border-[#fde047]'}`}
          >
            {/* Corner pixel ticks */}
            <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#e2e8f0]" aria-hidden="true" />
            <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#e2e8f0]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 left-0 w-[2px] h-[2px] bg-[#334155]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 right-0 w-[2px] h-[2px] bg-[#334155]" aria-hidden="true" />

            <span className="absolute top-0.5 left-1 font-pixel text-[8px] leading-none text-[#7dd3fc] pixel-text-shadow">
              L{activeLeftIndex + 1}
            </span>
            {activeLeft ? (
              <>
                <WeaponIcon
                  weaponType={activeLeft.def.weaponType}
                  accentColor={activeLeft.def.accentColor}
                  className="w-7 h-7 sm:w-8 sm:h-8"
                />
                {activeLeft.upgradeLevel > 0 && (
                  <span className="absolute bottom-0.5 right-1 font-pixel text-[8px] leading-none text-[#fde047] pixel-text-shadow">
                    +{activeLeft.upgradeLevel}
                  </span>
                )}
              </>
            ) : (
              <span className="font-pixel text-[9px] text-[#475569] pixel-text-shadow">-</span>
            )}
          </button>
        </div>

        {/* CENTER COLUMN: Top Active Quick-Item + Bottom Next Quick-Item Preview */}
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-cross-top"
            aria-label={
              activeDef
                ? `Use ${activeDef.name} [Q] (${activeSlot.count}/${activeSlot.maxStack})`
                : 'Empty Quick-Item Slot'
            }
            title={
              activeDef
                ? `${activeDef.name} (${activeSlot.count}/${activeSlot.maxStack}) · Click or [Q] to use · [↑↓] Cycle`
                : 'Empty Quick-Item Slot · [↑↓] Cycle'
            }
            onClick={(e) => {
              e.currentTarget.blur();
              onUseActive();
            }}
            className={`relative w-11 h-11 sm:w-12 sm:h-12 border-2 flex items-center justify-center transition-colors cursor-pointer select-none pixel-hud-frame ${topAnimClass} ${
              isActiveDepleted
                ? 'bg-[#0c0f16] border-[#6e5d3b] border-t-[#9f8652] border-b-[#3c3019] hover:border-[#d4af37]'
                : 'bg-[#0e121c] border-[#a88948] border-t-[#fde047] border-b-[#5d4a22] hover:border-[#fde047]'
            }`}
          >
            {/* Corner pixel ticks */}
            <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
            <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 left-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 right-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />

            <span className="absolute top-0.5 left-1 font-pixel text-[8px] leading-none text-[#e2c26b] pixel-text-shadow">
              Q{activeIndex + 1}
            </span>
            {activeDef ? (
              <QuickItemIcon
                itemId={activeDef.id}
                depleted={isActiveDepleted}
                className="w-7 h-7 sm:w-8 sm:h-8"
              />
            ) : (
              <span className="font-pixel text-[10px] text-[#475569] pixel-text-shadow">-</span>
            )}
            {activeDef && (
              <span
                data-testid="quick-slot-count-active"
                className={`absolute bottom-0.5 right-1 font-pixel text-[10px] font-bold leading-none pixel-text-shadow ${
                  activeSlot.count === 0 ? 'text-[#71717a]' : 'text-[#f8fafc]'
                }`}
              >
                {activeSlot.count}
              </span>
            )}
          </button>

          {/* Compact Pixel-Art Next Quick-Item Preview (cycles on click or ArrowDown) */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-cross-bottom"
            aria-label={
              nextDef
                ? `Switch to next quick item: ${nextDef.name} (${nextSlot.count})`
                : 'Cycle Quick Item'
            }
            title={
              nextDef
                ? `Next: ${nextDef.name} (${nextSlot.count}/${nextSlot.maxStack}) · Click or [↓] to cycle`
                : 'Cycle Quick Item [↓]'
            }
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleQuickItem(1);
            }}
            className="relative w-7 h-7 sm:w-8 sm:h-8 bg-[#090c13] border-2 border-[#5f523b] border-t-[#8c7a5b] border-b-[#2c2416] hover:border-[#fde047] flex items-center justify-center transition-colors cursor-pointer select-none pixel-hud-frame"
          >
            {nextDef ? (
              <QuickItemIcon
                itemId={nextDef.id}
                depleted={isNextDepleted}
                className="w-5 h-5"
              />
            ) : (
              <span className="font-pixel text-[8px] text-[#475569] pixel-text-shadow">-</span>
            )}
          </button>
        </div>

        {/* RIGHT SLOT: Active Right-Hand Armament (R1/R2/R3) */}
        <div className="pb-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-cross-right"
            aria-label={`Cycle Right Hand Slot (Active R${activeRightIndex + 1}: ${activeRight ? activeRight.def.name : 'Empty'})`}
            title={`Right Hand R${activeRightIndex + 1}${activeRight ? ` · ${activeRight.def.name}` : ' · Empty'} · Click or [→] to cycle`}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleRight();
            }}
            style={
              rightRarity
                ? {
                    borderColor: rightPulse ? '#fde047' : rightRarity.border,
                    background: '#0a0d14',
                  }
                : undefined
            }
            className={`relative w-11 h-11 sm:w-12 sm:h-12 border-2 flex items-center justify-center transition-colors cursor-pointer select-none pixel-hud-frame ${
              rightPulse ? 'animate-quick-use' : ''
            } ${!rightRarity ? 'bg-[#080a0f] border-[#5f523b] border-t-[#8c7a5b] border-b-[#2c2416] hover:border-[#d4af37]' : 'hover:border-[#fde047]'}`}
          >
            {/* Corner pixel ticks */}
            <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#e2e8f0]" aria-hidden="true" />
            <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#e2e8f0]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 left-0 w-[2px] h-[2px] bg-[#334155]" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 right-0 w-[2px] h-[2px] bg-[#334155]" aria-hidden="true" />

            <span className="absolute top-0.5 left-1 font-pixel text-[8px] leading-none text-[#e2c26b] pixel-text-shadow">
              R{activeRightIndex + 1}
            </span>
            {activeRight ? (
              <>
                <WeaponIcon
                  weaponType={activeRight.def.weaponType}
                  accentColor={activeRight.def.accentColor}
                  className="w-7 h-7 sm:w-8 sm:h-8"
                />
                {activeRight.upgradeLevel > 0 && (
                  <span className="absolute bottom-0.5 right-1 font-pixel text-[8px] leading-none text-[#fde047] pixel-text-shadow">
                    +{activeRight.upgradeLevel}
                  </span>
                )}
              </>
            ) : (
              <span className="font-pixel text-[9px] text-[#475569] pixel-text-shadow">-</span>
            )}
          </button>
        </div>
      </div>

      {/* Pixel-Art Synced Active Item & Hand Readout Strip */}
      <div className="hidden sm:flex flex-col justify-end pb-0.5 min-w-[164px] max-w-[232px]">
        <div className="relative bg-[#0a0c12] border-2 border-[#7c663a] border-t-[#b59449] border-b-[#3f331b] px-2.5 py-1.5 pixel-hud-frame space-y-1">
          <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
          <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-0 left-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />
          <span className="pointer-events-none absolute bottom-0 right-0 w-[2px] h-[2px] bg-[#785e2a]" aria-hidden="true" />

          <div className="flex items-center justify-between gap-2">
            <span
              data-testid="quick-item-active-name"
              className={`font-pixel text-[10px] font-bold truncate pixel-text-shadow ${
                isActiveDepleted ? 'text-[#71717a]' : 'text-[#f3ead3]'
              }`}
            >
              {activeDef ? activeDef.name : 'Empty Pouch'}
            </span>
            {activeDef && (
              <span
                className="font-pixel text-[9px] font-bold shrink-0 pixel-text-shadow"
                style={{ color: isActiveDepleted ? '#71717a' : activeDef.accentColor }}
              >
                {activeSlot.count}/{activeSlot.maxStack}
              </span>
            )}
          </div>
          <div className="font-pixel text-[8px] text-[#9ca3af] truncate pixel-text-shadow">
            L{activeLeftIndex + 1}: {activeLeft ? activeLeft.def.name : 'Unarmed'} | R{activeRightIndex + 1}: {activeRight ? activeRight.def.name : 'Empty'}
          </div>
          <div className="font-pixel text-[8px] text-[#c7b384] whitespace-nowrap pixel-text-shadow">
            [Q] Use  [↑↓] Item  [←→] Hand
          </div>
        </div>
      </div>
    </div>
  );
};
