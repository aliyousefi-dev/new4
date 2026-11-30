import React, { useEffect, useRef } from 'react';
import { NIGHTFARER_ORDER, NIGHTFARERS } from '../game/constants';
import { getPlayerSprite } from '../game/pixelSprites';
import { NightfarerId } from '../game/types';

interface TitleScreenProps {
  selectedClass: NightfarerId;
  onSelectClass: (id: NightfarerId) => void;
  onStart: () => void;
}

function PixelSpritePreview({ classId, size = 36 }: { classId: NightfarerId; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sprite = getPlayerSprite(classId, false);
    const scale = Math.min((size - 2) / sprite.width, (size - 2) / sprite.height);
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

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedClass,
  onSelectClass,
  onStart,
}) => {
  const classList: NightfarerId[] = NIGHTFARER_ORDER;
  const activeCfg = NIGHTFARERS[selectedClass];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-[#090b10] overflow-hidden">
      {/* Generated 16:9 Pixel-Art Key Art Backdrop */}
      <img
        src="/src/assets/images/nightreign_title_bg_1796039722675.jpg"
        alt="Nightfarer overlooking Limveld under the eclipsed Erdtree"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pixelated pointer-events-none"
      />

      {/* Left-third negative space scrim for guaranteed WCAG AA contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(8,10,15,0.95) 0%, rgba(8,10,15,0.85) 42%, rgba(8,10,15,0.28) 76%, rgba(8,10,15,0.18) 100%)',
        }}
      />

      {/* Main Content Anchored in Left Negative Space */}
      <div className="relative z-10 flex flex-col justify-center flex-1 px-6 md:px-14 max-w-2xl">
        {/* Pixel-Art Elden Ring Nightreign Crest & Title Lockup */}
        <div className="mb-4">
          <div className="flex items-center gap-2.5 mb-2">
            <svg
              viewBox="0 0 16 16"
              shapeRendering="crispEdges"
              className="w-7 h-7 shrink-0 pixelated"
              aria-hidden="true"
            >
              <rect x="5" y="2" width="6" height="1" fill="#d4af37" />
              <rect x="3" y="3" width="2" height="2" fill="#d4af37" />
              <rect x="11" y="3" width="2" height="2" fill="#d4af37" />
              <rect x="2" y="5" width="1" height="6" fill="#d4af37" />
              <rect x="13" y="5" width="1" height="6" fill="#d4af37" />
              <rect x="3" y="11" width="2" height="2" fill="#d4af37" />
              <rect x="11" y="11" width="2" height="2" fill="#d4af37" />
              <rect x="5" y="13" width="6" height="1" fill="#d4af37" />
              <rect x="5" y="5" width="6" height="1" fill="#818cf8" />
              <rect x="4" y="6" width="1" height="4" fill="#818cf8" />
              <rect x="11" y="6" width="1" height="4" fill="#818cf8" />
              <rect x="5" y="10" width="6" height="1" fill="#818cf8" />
              <rect x="7" y="1" width="2" height="14" fill="#fde047" />
              <rect x="4" y="10" width="8" height="1" fill="#fde047" />
            </svg>
            <span className="font-pixel text-[11px] tracking-[0.18em] text-[#c7b384] uppercase pixel-text-shadow">
              Elden Ring
            </span>
          </div>

          <h1 className="font-pixel text-3xl md:text-5xl font-bold tracking-[0.06em] text-[#f3ead3] pixel-text-shadow leading-none">
            NIGHTREIGN
          </h1>
          <div className="souls-divider w-56 mt-3 mb-2.5" />
          <p className="text-xs text-[#b9b2a1] max-w-lg leading-relaxed">
            Gather at the Roundtable Hold, attune your Relics and arms, then embark into Limveld to fell the Nightlord.
          </p>
        </div>

        {/* 10 Playable Nightfarers Pixel-Art Selector Grid */}
        <div
          className="grid grid-cols-2 gap-2 mb-3"
          role="radiogroup"
          aria-label="Choose Nightfarer Class"
        >
          {classList.map((id) => {
            const cfg = NIGHTFARERS[id];
            const active = selectedClass === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                data-testid={`title-class-${id}`}
                onClick={() => onSelectClass(id)}
                className={`relative text-left flex items-center gap-2.5 px-2.5 py-1.5 border-2 pixel-hud-frame transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#facc15] ${
                  active
                    ? 'bg-[#171c26] border-[#a88948] border-t-[#fde047] border-b-[#5d4a22]'
                    : 'bg-[#0e1118]/92 border-[#333c4f] border-t-[#4b5670] border-b-[#1a1f29] hover:border-[#9f8652]'
                }`}
              >
                {active && (
                  <>
                    <span className="pointer-events-none absolute top-0 left-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
                    <span className="pointer-events-none absolute top-0 right-0 w-[2px] h-[2px] bg-[#fde047]" aria-hidden="true" />
                  </>
                )}
                <PixelSpritePreview classId={id} size={34} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="font-pixel text-[11px] font-bold text-[#f3ead3] truncate pixel-text-shadow">
                      {cfg.name}
                    </span>
                    {cfg.isDlc && (
                      <span className="font-pixel text-[8px] text-[#2dd4bf] shrink-0 pixel-text-shadow">
                        DLC
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-[#c7b384] truncate">
                    {cfg.epithet}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Nightfarer Summary Strip */}
        <div className="relative bg-[#0c1018]/95 border-2 border-[#6e5d3b] border-t-[#9f8652] border-b-[#3c3019] px-3.5 py-2 mb-4 pixel-hud-frame">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
            <span className="font-pixel text-[11px] font-bold text-[#fde047] pixel-text-shadow">
              {activeCfg.name} · {activeCfg.epithet}
            </span>
            <span className="font-pixel text-[9px] text-[#9ca3af] pixel-text-shadow">
              {activeCfg.passiveName} · {activeCfg.skillName} · {activeCfg.ultimateName}
            </span>
          </div>
          <p className="text-[11px] text-[#cbd5e1] mt-1 truncate">
            {activeCfg.roleSummary}
          </p>
        </div>

        {/* Primary Pixel-Art Start CTA */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="font-pixel px-6 py-3 text-xs font-bold tracking-[0.08em] uppercase bg-[#d4af37] text-[#090b10] border-2 border-[#fde047] border-b-[#785e2a] border-r-[#785e2a] pixel-hud-frame hover:bg-[#eab308] active:translate-y-px transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            Enter Roundtable Hold
          </button>
          <span className="text-[10px] text-[#9ca3af] font-pixel pixel-text-shadow">
            Press Enter or Space
          </span>
        </div>
      </div>

      {/* Bottom Safe-Margin Flat Single-Line Control Hint */}
      <footer className="relative z-10 px-8 md:px-16 pb-5 pt-2">
        <p className="font-pixel text-[9px] text-[#a1a1aa] pixel-text-shadow whitespace-nowrap overflow-hidden text-ellipsis">
          WASD Move · Alt Walk/Run · Shift/Space Roll · LMB/RMB Attack · 1 Flask · Q Use Item · ↑↓/X Switch Item · ←→ Switch Hand · E Skill · R Ult · F Interact · Tab Map · P Gear
        </p>
      </footer>
    </div>
  );
};
