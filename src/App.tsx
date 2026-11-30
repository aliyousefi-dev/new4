import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  BoonDraftModal,
  BossRewardModal,
  GraceModal,
  OutcomeModal,
  PauseModal,
  WorldMapModal,
} from './components/Modals';
import {
  ClassSelectModal,
  ExpeditionTableModal,
  RelicAltarModal,
  SparringArsenalModal,
} from './components/RoundtableModals';
import { TitleScreen } from './components/TitleScreen';
import { ROUNDTABLE_HOLD_SIZE } from './game/constants';
import { NightreignEngine } from './game/engine';
import { buildWeaponViewItem, computeLevelUpCost, createInitialQuickItemSlots } from './game/rules';
import { HudSnapshot, NightfarerId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  screenState: 'playing',
  sceneMode: 'roundtable_hold',
  classId: 'wylder',
  level: 1,
  runes: 0,
  nextLevelCost: computeLevelUpCost(1),
  hp: 64,
  maxHp: 64,
  ghostHp: 64,
  fp: 26,
  maxFp: 26,
  stamina: 88,
  maxStamina: 88,
  flasks: 3,
  maxFlasks: 3,
  rightHandSlots: [buildWeaponViewItem({ uid: 'init_r0', defId: 'heater_shield', upgradeLevel: 0 }, 14), null, null],
  leftHandSlots: [buildWeaponViewItem({ uid: 'init_l0', defId: 'wylder_longsword', upgradeLevel: 0 }, 14), null, null],
  activeRightIndex: 0,
  activeLeftIndex: 0,
  quickItemSlots: createInitialQuickItemSlots(),
  activeQuickItemIndex: 0,
  quickItemUseSeq: 0,
  quickItemCooldown: 0,
  activeBuffs: [],
  isPowerstancing: false,
  isSameClassPowerstance: false,
  isRunning: false,
  totalGuardReductionPct: 14,
  smithingStones: 1,
  skillCooldown: 0,
  skillMaxCooldown: 5.5,
  skillFpCost: 12,
  ultimateCharge: 100,
  phase: 'day1',
  phaseLabel: 'Roundtable Hold · Sanctuary',
  phaseTimeLeft: 0,
  isOutsideRing: false,
  ringRadius: ROUNDTABLE_HOLD_SIZE,
  ringCenterX: ROUNDTABLE_HOLD_SIZE / 2,
  ringCenterY: ROUNDTABLE_HOLD_SIZE / 2,
  ringTargetX: ROUNDTABLE_HOLD_SIZE / 2,
  ringTargetY: ROUNDTABLE_HOLD_SIZE / 2,
  worldSize: ROUNDTABLE_HOLD_SIZE,
  playerX: ROUNDTABLE_HOLD_SIZE / 2,
  playerY: 625,
  playerFacingAngle: -Math.PI / 2,
  regionName: 'Roundtable Hall',
  kills: 0,
  bossesSlain: 0,
  totalBosses: 123,
  totalMobsAlive: 560,
  campsCleared: 0,
  totalCamps: 16,
  elapsedSeconds: 0,
  ownedBoons: [],
  boonChoices: [],
  bossRewardChoices: [],
  bossRewardSourceName: null,
  nearbyInteractPrompt: null,
  nearbyInteractKind: null,
  nearbyGroundWeapon: null,
  lostRunes: null,
  selectedNightlordId: 'gladius',
  equippedRelicIds: [],
  nearGraceRestored: false,
  isFlyingHawk: false,
  flightDestName: null,
  nightPortalActive: false,
  nightPortalX: 6400,
  nightPortalY: 6400,
  activeBoss: null,
  activeBosses: [],
  bannerText: null,
  bannerSubtext: null,
  muted: false,
  mapMarkers: [],
  fastTravelTargets: [],
  runSnapshot: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<NightreignEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedClass, setSelectedClass] = useState<NightfarerId>('wylder');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new NightreignEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    if (minimapCanvasRef.current) {
      engine.setMinimapCanvas(minimapCanvasRef.current);
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewRun('wylder', false);
    } else {
      canvas.focus();
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectClass = useCallback((id: NightfarerId) => {
    setSelectedClass(id);
    engineRef.current?.setTitleClass(id);
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.enterRoundtableHold(selectedClass);
    canvasRef.current?.focus();
  }, [selectedClass]);

  const handleBindMinimap = useCallback((el: HTMLCanvasElement | null) => {
    minimapCanvasRef.current = el;
    engineRef.current?.setMinimapCanvas(el);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#090b10]">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        data-testid="game-canvas"
        aria-label="Elden Ring Nightreign 2D Battlefield"
        className="block w-full h-full pixelated outline-none"
      />

      {hud.screenState === 'title' && (
        <TitleScreen
          selectedClass={selectedClass}
          onSelectClass={handleSelectClass}
          onStart={handleStart}
        />
      )}

      {hud.screenState !== 'title' && (
        <GameHud
          hud={hud}
          onBindMinimap={handleBindMinimap}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleMap={() => engineRef.current?.toggleMapOverlay()}
          onRestart={() => engineRef.current?.startNewRun(hud.classId)}
          onSkill={() => engineRef.current?.triggerSkillAction()}
          onUltimate={() => engineRef.current?.triggerUltimateAction()}
          onFlask={() => engineRef.current?.triggerFlaskAction()}
          onInteract={() => engineRef.current?.triggerInteractAction()}
          onCycleLeft={() => engineRef.current?.cycleLeftSlot(1)}
          onCycleRight={() => engineRef.current?.cycleRightSlot(1)}
          onCycleQuickItem={(delta) => engineRef.current?.cycleQuickItem(delta)}
          onUseQuickItem={() => engineRef.current?.triggerQuickItemAction()}
        />
      )}

      {hud.screenState === 'boon_draft' && (
        <BoonDraftModal
          choices={hud.boonChoices}
          onSelect={(id) => engineRef.current?.selectBoon(id)}
        />
      )}

      {hud.screenState === 'boss_reward_draft' && (
        <BossRewardModal
          choices={hud.bossRewardChoices}
          bossName={hud.bossRewardSourceName}
          onSelect={(id) => engineRef.current?.selectBossRewardCard(id)}
        />
      )}

      {hud.screenState === 'grace_menu' && (
        <GraceModal
          hud={hud}
          onLevelUp={() => engineRef.current?.levelUpAtGrace()}
          onClose={() => engineRef.current?.closeGraceMenu()}
        />
      )}

      {hud.screenState === 'map_overlay' && (
        <WorldMapModal
          hud={hud}
          onFastTravel={(targetId) => engineRef.current?.fastTravelWithHawk(targetId)}
          onClose={() => engineRef.current?.toggleMapOverlay()}
        />
      )}

      {hud.screenState === 'expedition_table' && (
        <ExpeditionTableModal
          hud={hud}
          onSelectNightlord={(id) => engineRef.current?.setSelectedNightlord(id)}
          onEmbark={() => {
            engineRef.current?.launchExpeditionFromTable();
            canvasRef.current?.focus();
          }}
          onClose={() => {
            engineRef.current?.closeHubModal();
            canvasRef.current?.focus();
          }}
        />
      )}

      {hud.screenState === 'class_select' && (
        <ClassSelectModal
          hud={hud}
          onSelectClass={(id) => {
            setSelectedClass(id);
            engineRef.current?.setHubClass(id);
          }}
          onClose={() => {
            engineRef.current?.closeHubModal();
            canvasRef.current?.focus();
          }}
        />
      )}

      {hud.screenState === 'relic_altar' && (
        <RelicAltarModal
          hud={hud}
          onToggleRelic={(relicId) => engineRef.current?.toggleEquippedRelic(relicId)}
          onClearRelics={() => engineRef.current?.clearEquippedRelics()}
          onClose={() => {
            engineRef.current?.closeHubModal();
            canvasRef.current?.focus();
          }}
        />
      )}

      {hud.screenState === 'sparring_arsenal' && (
        <SparringArsenalModal
          hud={hud}
          onEquipWeapon={(weaponId, hand) => engineRef.current?.equipSparringWeapon(weaponId, hand)}
          onClose={() => {
            engineRef.current?.closeHubModal();
            canvasRef.current?.focus();
          }}
        />
      )}

      {hud.screenState === 'paused' && (
        <PauseModal
          hud={hud}
          onSelectActive={(hand, idx) => engineRef.current?.setActiveHandSlot(hand, idx)}
          onSelectQuickItem={(idx) => engineRef.current?.selectQuickItemSlot(idx)}
          onSwapSlots={(fh, fi, th, ti) => engineRef.current?.swapWeaponSlots(fh, fi, th, ti)}
          onStrengthen={(hand, idx) => engineRef.current?.strengthenWeaponSlot(hand, idx)}
          onDrop={(hand, idx) => engineRef.current?.dropWeaponSlot(hand, idx)}
          onDiscard={(hand, idx) => engineRef.current?.discardWeaponSlot(hand, idx)}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.startNewRun(hud.classId)}
          onRoundtableHold={() => engineRef.current?.enterRoundtableHold(hud.classId)}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {(hud.screenState === 'victory' || hud.screenState === 'defeat') && hud.runSnapshot && (
        <OutcomeModal
          snapshot={hud.runSnapshot}
          onTryAgain={() => engineRef.current?.startNewRun(hud.classId)}
          onRoundtableHold={() => engineRef.current?.enterRoundtableHold(hud.classId)}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </main>
  );
}
