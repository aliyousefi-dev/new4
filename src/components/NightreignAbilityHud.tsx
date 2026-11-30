import React, { useId, useMemo } from 'react';
import { NightfarerId } from '../game/types';

interface NightreignAbilityHudProps {
  classId: NightfarerId;
  skillName: string;
  skillCooldown: number;
  skillMaxCooldown: number;
  skillFpCost: number;
  fp: number;
  ultimateName: string;
  ultimateCharge: number;
  onSkill: () => void;
  onUltimate: () => void;
}

type Px = readonly [number, number, number?, number?]; // [x, y, w=1, h=1]

function buildPixelCircle(size: number) {
  const c = (size - 1) / 2;
  const outerR = size / 2 - 0.15;
  const rimR = outerR - 1.05;
  const innerR = rimR - 1.1;

  const outline: Array<{ x: number; y: number }> = [];
  const rim: Array<{ x: number; y: number; hi: boolean }> = [];
  const interiorRows: Array<{ y: number; x: number; w: number }> = [];

  for (let y = 0; y < size; y++) {
    let rowMinX = size;
    let rowMaxX = -1;
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      if (d <= innerR) {
        if (x < rowMinX) rowMinX = x;
        if (x > rowMaxX) rowMaxX = x;
      } else if (d <= rimR) {
        rim.push({ x, y, hi: x + y < size - 2 });
      } else if (d <= outerR) {
        outline.push({ x, y });
      }
    }
    if (rowMaxX >= rowMinX) {
      interiorRows.push({ y, x: rowMinX, w: rowMaxX - rowMinX + 1 });
    }
  }

  const minInnerY = interiorRows.length > 0 ? interiorRows[0].y : 2;
  const maxInnerY = interiorRows.length > 0 ? interiorRows[interiorRows.length - 1].y : size - 3;

  return { outline, rim, interiorRows, minInnerY, maxInnerY };
}

function renderPx(list: Px[], color: string, opacity = 1) {
  return list.map(([x, y, w = 1, h = 1], idx) => (
    <rect key={idx} x={x} y={y} width={w} height={h} fill={color} fillOpacity={opacity} />
  ));
}

// 24x24 Pixel-Art Skill Sigils
const SkillPixelSigil: React.FC<{ classId: NightfarerId; color: string }> = ({ classId, color }) => {
  if (classId === 'guardian') {
    const rects: Px[] = [
      // Spiraling cyclone + halberd head
      [11, 5, 2, 1],
      [10, 6, 4, 1],
      [11, 7, 2, 11],
      [8, 8, 2, 1],
      [14, 8, 2, 1],
      [6, 10, 2, 3],
      [16, 10, 2, 3],
      [7, 13, 3, 1],
      [14, 13, 3, 1],
      [9, 15, 6, 1],
      [8, 17, 2, 1],
      [14, 17, 2, 1],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'ironeye') {
    // Marking: diagonal dagger & target reticle
    const rects: Px[] = [
      [15, 5, 3, 1],
      [14, 6, 3, 2],
      [12, 8, 3, 2],
      [10, 10, 3, 2],
      [8, 12, 3, 2],
      [7, 14, 2, 2],
      [5, 16, 2, 2],
      [9, 15, 2, 1],
      [6, 11, 2, 2],
      [15, 13, 3, 1],
      [16, 14, 1, 3],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'duchess') {
    // Restage: pocket-watch hourglass & twin echo blades
    const rects: Px[] = [
      [9, 5, 6, 1],
      [8, 6, 2, 3],
      [14, 6, 2, 3],
      [9, 9, 6, 1],
      [11, 10, 2, 4],
      [9, 14, 6, 1],
      [8, 15, 2, 3],
      [14, 15, 2, 3],
      [9, 18, 6, 1],
      [6, 11, 2, 2],
      [16, 11, 2, 2],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'raider') {
    // Retaliate: heavy gauntlet punch + shockwave
    const rects: Px[] = [
      [6, 9, 4, 6],
      [10, 8, 5, 8],
      [15, 10, 2, 4],
      [17, 7, 1, 2],
      [18, 11, 2, 2],
      [17, 15, 1, 2],
      [7, 16, 6, 2],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'executor') {
    // Cursed Sword: katana deflect arc + glint
    const rects: Px[] = [
      [16, 5, 2, 2],
      [14, 7, 2, 2],
      [12, 9, 2, 2],
      [10, 11, 2, 2],
      [8, 13, 2, 2],
      [6, 15, 3, 2],
      [6, 7, 2, 1],
      [5, 8, 1, 4],
      [15, 14, 2, 2],
      [13, 16, 3, 1],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'revenant') {
    // Summon Spirit: spectral bell & rising wisp
    const rects: Px[] = [
      [11, 5, 2, 2],
      [9, 7, 6, 2],
      [8, 9, 8, 5],
      [7, 14, 10, 2],
      [11, 16, 2, 2],
      [6, 8, 1, 2],
      [17, 8, 1, 2],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'scholar') {
    // Analyze: arcane eye & astrolabe rings
    const rects: Px[] = [
      [9, 6, 6, 1],
      [7, 7, 2, 2],
      [15, 7, 2, 2],
      [6, 9, 1, 6],
      [17, 9, 1, 6],
      [7, 15, 2, 2],
      [15, 15, 2, 2],
      [9, 17, 6, 1],
      [10, 10, 4, 4],
      [11, 8, 2, 1],
      [11, 15, 2, 1],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'undertaker') {
    // Trance: twin flame crests & warhammer cross
    const rects: Px[] = [
      [11, 5, 2, 13],
      [8, 7, 8, 3],
      [6, 11, 2, 4],
      [16, 11, 2, 4],
      [9, 16, 6, 2],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'recluse') {
    const rects: Px[] = [
      // Astral 4-point star + orbiting glintstones
      [11, 5, 2, 3],
      [11, 16, 2, 3],
      [5, 11, 3, 2],
      [16, 11, 3, 2],
      [9, 9, 6, 6],
      [10, 8, 4, 1],
      [10, 15, 4, 1],
      [8, 10, 1, 4],
      [15, 10, 1, 4],
      [7, 7, 1, 1],
      [16, 7, 1, 1],
      [7, 16, 1, 1],
      [16, 16, 1, 1],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  // Wylder (Claw Shot): curved grapple chain arc & hooked claw
  const rects: Px[] = [
    // Sweeping outer arc
    [6, 16, 1, 2],
    [5, 13, 1, 3],
    [5, 10, 1, 3],
    [6, 8, 1, 2],
    [7, 7, 2, 1],
    [9, 6, 4, 1],
    // Inner chain curve
    [8, 16, 1, 2],
    [7, 13, 1, 3],
    [7, 10, 1, 2],
    [9, 8, 3, 1],
    // Hooked Claw head
    [13, 6, 3, 1],
    [15, 7, 3, 1],
    [14, 8, 2, 2],
    [12, 9, 2, 2],
    [16, 10, 2, 2],
    [13, 11, 2, 2],
    [11, 12, 2, 1],
    [16, 14, 2, 2],
    [14, 16, 2, 1],
  ];
  return <g>{renderPx(rects, color)}</g>;
};

// 28x28 Pixel-Art Ultimate Sigils
const UltimatePixelSigil: React.FC<{ classId: NightfarerId; color: string }> = ({ classId, color }) => {
  if (classId === 'guardian') {
    const rects: Px[] = [
      // Central spear
      [13, 4, 2, 19],
      [12, 6, 4, 2],
      // Twin spread pixel wings
      [5, 7, 2, 3],
      [7, 9, 2, 3],
      [9, 11, 3, 2],
      [6, 12, 3, 2],
      [8, 14, 4, 2],
      [21, 7, 2, 3],
      [19, 9, 2, 3],
      [16, 11, 3, 2],
      [19, 12, 3, 2],
      [16, 14, 4, 2],
      // Lower crest arc
      [10, 18, 8, 1],
      [11, 20, 6, 1],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'ironeye') {
    // Single Shot: curved greatbow + piercing supersonic arrow
    const rects: Px[] = [
      [10, 5, 2, 3],
      [8, 8, 2, 4],
      [7, 12, 2, 4],
      [8, 16, 2, 4],
      [10, 20, 2, 3],
      [5, 13, 18, 2],
      [19, 11, 2, 2],
      [21, 12, 2, 4],
      [19, 15, 2, 2],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'duchess') {
    // Finale: hooded phantom veil & shadowed twin daggers
    const rects: Px[] = [
      [11, 5, 6, 2],
      [9, 7, 10, 2],
      [8, 9, 3, 9],
      [17, 9, 3, 9],
      [11, 10, 2, 2],
      [15, 10, 2, 2],
      [6, 18, 4, 3],
      [18, 18, 4, 3],
      [12, 16, 4, 5],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'raider') {
    // Totem Stela: towering carved stone monolith + aura base
    const rects: Px[] = [
      [11, 5, 6, 2],
      [10, 7, 8, 13],
      [13, 9, 2, 4],
      [12, 14, 4, 2],
      [6, 20, 16, 2],
      [8, 18, 2, 2],
      [18, 18, 2, 2],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'executor') {
    // Aspects of the Crucible: Beast — beast fangs & twin crucible horns
    const rects: Px[] = [
      [7, 5, 2, 4],
      [9, 7, 2, 3],
      [19, 5, 2, 4],
      [17, 7, 2, 3],
      [9, 10, 10, 7],
      [11, 12, 2, 2],
      [15, 12, 2, 2],
      [8, 18, 3, 4],
      [13, 18, 2, 4],
      [17, 18, 3, 4],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'revenant') {
    // Immortal March: spectral crown & uplifted soul halo
    const rects: Px[] = [
      [7, 8, 2, 7],
      [10, 6, 2, 9],
      [13, 5, 2, 10],
      [16, 6, 2, 9],
      [19, 8, 2, 7],
      [8, 15, 12, 3],
      [9, 19, 10, 2],
      [12, 21, 4, 2],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'scholar') {
    // Communion: two interlocking arcane rings + tether line
    const rects: Px[] = [
      [6, 9, 5, 1],
      [5, 10, 1, 5],
      [11, 10, 1, 5],
      [6, 15, 5, 1],
      [17, 9, 5, 1],
      [16, 10, 1, 5],
      [22, 10, 1, 5],
      [17, 15, 5, 1],
      [11, 12, 6, 2],
      [13, 6, 2, 4],
      [13, 16, 2, 5],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'undertaker') {
    // Loathsome Hex: plunging graveflame spear + crossburst
    const rects: Px[] = [
      [13, 4, 2, 17],
      [10, 12, 8, 2],
      [11, 16, 6, 2],
      [12, 20, 4, 3],
      [7, 8, 2, 3],
      [19, 8, 2, 3],
      [8, 18, 2, 2],
      [18, 18, 2, 2],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  if (classId === 'recluse') {
    const rects: Px[] = [
      // Crescent Night Moon + chalice cross
      [11, 5, 6, 1],
      [9, 6, 3, 1],
      [8, 7, 2, 2],
      [7, 9, 2, 7],
      [8, 16, 2, 2],
      [9, 18, 3, 1],
      [11, 19, 6, 1],
      [16, 18, 2, 1],
      // Central song staff sigil
      [14, 7, 2, 14],
      [11, 12, 8, 2],
      [13, 10, 4, 1],
      [12, 17, 6, 1],
    ];
    return <g>{renderPx(rects, color)}</g>;
  }

  // Wylder (Onslaught Stake): diagonal plunging pilebunker stake + burst pixels
  const rays: Px[] = [
    [13, 4, 2, 1],
    [12, 6, 1, 2],
    [15, 6, 1, 2],
    [10, 9, 1, 3],
    [17, 9, 1, 3],
    [8, 13, 1, 4],
    [19, 13, 1, 4],
  ];
  const stake: Px[] = [
    // Plunging diagonal iron shaft
    [9, 6, 2, 2],
    [10, 8, 2, 2],
    [11, 10, 2, 2],
    [12, 12, 2, 2],
    [13, 14, 2, 2],
    // Crossguard & pilebunker burst
    [10, 14, 3, 1],
    [15, 13, 3, 2],
    [14, 15, 4, 2],
    [11, 16, 3, 2],
    [16, 17, 3, 2],
    [18, 19, 3, 2],
    [13, 19, 2, 3],
    [10, 19, 2, 2],
    [8, 21, 2, 1],
  ];
  return (
    <g>
      {renderPx(rays, color, 0.4)}
      {renderPx(stake, color, 1)}
    </g>
  );
};

export const NightreignAbilityHud: React.FC<NightreignAbilityHudProps> = ({
  classId,
  skillName,
  skillCooldown,
  skillMaxCooldown,
  skillFpCost,
  fp,
  ultimateName,
  ultimateCharge,
  onSkill,
  onUltimate,
}) => {
  const uid = useId().replace(/:/g, '');
  const skillCircle = useMemo(() => buildPixelCircle(24), []);
  const ultCircle = useMemo(() => buildPixelCircle(28), []);

  const maxCd = Math.max(0.1, skillMaxCooldown || 1);
  const skillChargePct =
    skillCooldown <= 0 ? 100 : Math.max(0, Math.min(100, ((maxCd - skillCooldown) / maxCd) * 100));
  const hasEnoughFp = fp >= skillFpCost;
  const skillReady = skillCooldown <= 0 && hasEnoughFp;

  const ultPct = Math.max(0, Math.min(100, ultimateCharge));
  const ultReady = ultPct >= 100;

  // Compute integer pixel waterline Y for crisp stepped fill
  const skillInnerHeight = skillCircle.maxInnerY - skillCircle.minInnerY + 1;
  const skillFilledRows = Math.round((skillChargePct / 100) * skillInnerHeight);
  const skillFillTopY = skillCircle.maxInnerY - skillFilledRows + 1;

  const ultInnerHeight = ultCircle.maxInnerY - ultCircle.minInnerY + 1;
  const ultFilledRows = Math.round((ultPct / 100) * ultInnerHeight);
  const ultFillTopY = ultCircle.maxInnerY - ultFilledRows + 1;

  return (
    <div className="flex items-end justify-center gap-2.5 pointer-events-auto select-none">
      {/* LEFT PIXEL ORB: Character Skill [E] (44px / 48px) */}
      <div className="flex flex-col items-center gap-0.5">
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-skill-btn"
          title={`${skillName} [E] · ${skillFpCost} FP`}
          aria-label={`Character Skill: ${skillName} (E)`}
          onClick={(e) => {
            e.currentTarget.blur();
            onSkill();
          }}
          className={`relative w-11 h-11 md:w-12 md:h-12 flex items-center justify-center cursor-pointer transition-transform duration-100 active:scale-95 ${
            skillReady ? 'hover:scale-105' : 'opacity-90'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            shapeRendering="crispEdges"
            className="pixelated w-full h-full drop-shadow-[2px_2px_0_#05060a]"
            aria-hidden="true"
          >
            <defs>
              <clipPath id={`skill-clip-${uid}`}>
                {skillCircle.interiorRows.map((r) => (
                  <rect key={r.y} x={r.x} y={r.y} width={r.w} height={1} />
                ))}
              </clipPath>
            </defs>

            {/* Outer pixel border */}
            {skillCircle.outline.map((p, i) => (
              <rect key={`so-${i}`} x={p.x} y={p.y} width={1} height={1} fill="#06080e" />
            ))}

            {/* Dark obsidian pixel interior */}
            <g clipPath={`url(#skill-clip-${uid})`}>
              <rect x={0} y={0} width={24} height={24} fill="#0e121f" />

              {/* Stepped pixel-art upward spectral fill */}
              {skillFilledRows > 0 && (
                <>
                  <rect
                    x={0}
                    y={skillFillTopY}
                    width={24}
                    height={skillFilledRows + 2}
                    fill={skillReady ? '#293561' : '#1f293d'}
                  />
                  <rect
                    x={0}
                    y={skillFillTopY}
                    width={24}
                    height={Math.min(4, skillFilledRows)}
                    fill={skillReady ? '#4f5d9c' : '#3a4766'}
                  />
                  {skillChargePct > 2 && skillChargePct < 99.5 && (
                    <rect x={0} y={skillFillTopY} width={24} height={1} fill="#dbeafe" />
                  )}
                </>
              )}

              {/* Etched pixel-art skill sigil */}
              <SkillPixelSigil
                classId={classId}
                color={skillReady ? '#e2e8f0' : '#7b8aa6'}
              />
            </g>

            {/* Pixel metallic rim */}
            {skillCircle.rim.map((p, i) => (
              <rect
                key={`sr-${i}`}
                x={p.x}
                y={p.y}
                width={1}
                height={1}
                fill={
                  skillReady
                    ? p.hi
                      ? '#e2e8f0'
                      : '#94a3b8'
                    : p.hi
                      ? '#64748b'
                      : '#475569'
                }
              />
            ))}
          </svg>

          {/* Compact cooldown or low-FP indicator */}
          {skillCooldown > 0 ? (
            <span className="absolute inset-0 flex items-center justify-center font-pixel text-[10px] font-bold text-[#f8fafc] pixel-text-shadow">
              {skillCooldown}s
            </span>
          ) : (
            !hasEnoughFp && (
              <span className="absolute bottom-1 inset-x-0 text-center font-pixel text-[8px] font-bold text-[#93c5fd] pixel-text-shadow">
                {skillFpCost}FP
              </span>
            )
          )}
        </button>

        <span
          className={`font-pixel text-[9px] leading-none tracking-wider pixel-text-shadow ${
            skillReady ? 'text-[#dbeafe]' : 'text-[#94a3b8]'
          }`}
        >
          [E]
        </span>
      </div>

      {/* RIGHT PIXEL ORB: Ultimate Art [R] (54px / 58px) */}
      <div className="flex flex-col items-center gap-0.5">
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-ultimate-btn"
          title={`${ultimateName} [R] · ${ultReady ? 'READY' : `${ultPct}%`}`}
          aria-label={`Ultimate Art: ${ultimateName} (R)`}
          onClick={(e) => {
            e.currentTarget.blur();
            onUltimate();
          }}
          className={`relative w-[54px] h-[54px] md:w-[58px] md:h-[58px] flex items-center justify-center cursor-pointer transition-transform duration-100 active:scale-95 ${
            ultReady
              ? 'hover:scale-105 drop-shadow-[2px_2px_0_#1e1b4b]'
              : 'drop-shadow-[2px_2px_0_#05060a]'
          }`}
        >
          <svg
            viewBox="0 0 28 28"
            shapeRendering="crispEdges"
            className="pixelated w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <clipPath id={`ult-clip-${uid}`}>
                {ultCircle.interiorRows.map((r) => (
                  <rect key={r.y} x={r.x} y={r.y} width={r.w} height={1} />
                ))}
              </clipPath>
            </defs>

            {/* Outer pixel border */}
            {ultCircle.outline.map((p, i) => (
              <rect key={`uo-${i}`} x={p.x} y={p.y} width={1} height={1} fill="#06080e" />
            ))}

            {/* Dark indigo interior */}
            <g clipPath={`url(#ult-clip-${uid})`}>
              <rect x={0} y={0} width={28} height={28} fill="#0d101d" />

              {/* Stepped pixel-art upward spectral fill */}
              {ultFilledRows > 0 && (
                <>
                  <rect
                    x={0}
                    y={ultFillTopY}
                    width={28}
                    height={ultFilledRows + 2}
                    fill={ultReady ? '#373e78' : '#262e59'}
                  />
                  <rect
                    x={0}
                    y={ultFillTopY}
                    width={28}
                    height={Math.min(5, ultFilledRows)}
                    fill={ultReady ? '#6b75c9' : '#525da8'}
                  />
                  <rect
                    x={0}
                    y={ultFillTopY}
                    width={28}
                    height={Math.min(2, ultFilledRows)}
                    fill={ultReady ? '#a5b4fc' : '#818cf8'}
                  />
                  {/* Crisp 1px bright pixel horizon line */}
                  {ultPct > 1 && ultPct < 100 && (
                    <rect x={0} y={ultFillTopY} width={28} height={1} fill="#eef2ff" />
                  )}
                </>
              )}

              {/* Etched pixel-art Ultimate sigil */}
              <UltimatePixelSigil
                classId={classId}
                color={ultReady ? '#f8fafc' : '#d8e0ff'}
              />
            </g>

            {/* Pixel metallic rim */}
            {ultCircle.rim.map((p, i) => (
              <rect
                key={`ur-${i}`}
                x={p.x}
                y={p.y}
                width={1}
                height={1}
                fill={
                  ultReady
                    ? p.hi
                      ? '#eef2ff'
                      : '#a5b4fc'
                    : p.hi
                      ? '#94a3b8'
                      : '#5b6782'
                }
              />
            ))}
          </svg>

          {/* Compact % readout while charging */}
          {!ultReady && (
            <span className="absolute bottom-1 inset-x-0 text-center font-pixel text-[8px] font-bold text-[#e0e7ff] pixel-text-shadow">
              {ultPct}%
            </span>
          )}
        </button>

        <span
          className={`font-pixel text-[9px] leading-none tracking-wider pixel-text-shadow ${
            ultReady ? 'text-[#e0e7ff] font-bold' : 'text-[#94a3b8]'
          }`}
        >
          [R]
        </span>
      </div>
    </div>
  );
};
