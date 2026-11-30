import { MusicMood, soundEngine } from './audio';
import {
  getRegionName,
  MAX_EQUIPPED_RELICS,
  MAX_RUN_TALISMANS,
  NIGHTFARERS,
  NIGHTLORD_ARENA_SIZE,
  NIGHTLORD_EXPEDITIONS,
  QUICK_ITEMS,
  RARITY_COLORS,
  RELIC_BOONS,
  ROUNDTABLE_HOLD_SIZE,
  SANCTUARY_RING_RADIUS,
  SANCTUARY_X,
  SANCTUARY_Y,
  WEAPONS,
  WORLD_SIZE,
} from './constants';
import {
  getBeastFormSprite,
  getConsumablePouchSprite,
  getEnemySprite,
  getFlaskPickupSprite,
  getGraceSprite,
  getHawkTreeSprite,
  getHubStationSprite,
  getPedestalPlinthSprite,
  getPlayerSprite,
  getShrineChestSprite,
  getSpiritHawkSprite,
  getSpiritSprite,
  getWeaponPedestalSprite,
  getWeaponSprite,
} from './pixelSprites';
import {
  addQuickItemToSlots,
  applyBoonToStats,
  applyEquippedRelics,
  applyGuardianSteelGuardToStamina,
  applyLevelUp,
  applyStatusBuildup,
  buildWeaponViewItem,
  canClaimAttackToken,
  canSpendStamina,
  checkArcHit,
  checkCircleOverlap,
  computeBagcraftBonus,
  computeBleedBurst,
  computeDamage,
  computeLevelUpCost,
  computeRestageEchoDamage,
  computeRingState,
  computeWeaponEffectiveAttack,
  computeWeaponUpgradeCost,
  consumeQuickItemAtSlot,
  createInitialPlayerStats,
  createInitialQuickItemSlots,
  cycleHandSlot,
  cycleQuickItemSlot,
  findSafeRespawnNearDeath,
  isPermadeathPhase,
  isPointInsideSafeRing,
  isSameClassWeaponPair,
  isValidNightfarerId,
  isValidNightlordId,
  normalizeAngleDiff,
  resolveElementalCocktail,
  restockQuickItemSlots,
  rollBoonChoices,
  rollBossRewardCards,
  shouldEnemyAggro,
  shouldEnemyLeash,
} from './rules';
import {
  ActiveBossHud,
  ActiveBuffHud,
  AllySpiritEntity,
  AllySpiritKind,
  BossRewardCard,
  BossRewardDrop,
  EnemyEntity,
  FastTravelTarget,
  GamePhase,
  GameScreenState,
  GroundWeaponPreview,
  HazardZone,
  HubStation,
  HudSnapshot,
  LostRunesDrop,
  MapMarkerSummary,
  NightfarerId,
  NightlordId,
  PlayerStats,
  ProjectileEntity,
  QuickItemId,
  QuickItemSlotState,
  RelicBoon,
  RingState,
  RuinCamp,
  RunePickup,
  SceneMode,
  SiteOfGrace,
  SpiritHawkPerch,
  StatusKind,
  WeaponDef,
  WeaponInstance,
  WeaponViewItem,
  WorldLootNode,
  WorldObstacle,
} from './types';
import { generateLimveldWorld, generateRoundtableHold, makeEnemy } from './worldGen';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isCrit: boolean;
}

interface SlashVfx {
  x: number;
  y: number;
  angle: number;
  reach: number;
  arc: number;
  color: string;
  life: number;
  maxLife: number;
  lineWidth?: number;
  powerstance?: boolean;
}

interface Afterimage {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  facingLeft: boolean;
}

interface LightningArcVfx {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
  color: string;
}

interface DuchessHistoryFrame {
  t: number;
  x: number;
  y: number;
  aimAngle: number;
  facingLeft: boolean;
  walkStep: boolean;
  rolling: boolean;
  weaponType: WeaponDef['weaponType'];
  accentColor: string;
}

interface DuchessRecordedAttack {
  t: number;
  x: number;
  y: number;
  angle: number;
  reach: number;
  arc: number;
  weaponType: WeaponDef['weaponType'];
  accentColor: string;
  isRanged: boolean;
  comboStep: number;
}

interface RestagePendingHit {
  enemyId: number;
  echoDmg: number;
  fallbackAtk: number;
  statusKind: StatusKind;
  statusBuildup: number;
  applied: boolean;
}

interface RestagePhantomReplay {
  triggerX: number;
  triggerY: number;
  frames: DuchessHistoryFrame[];
  attacks: Array<DuchessRecordedAttack & { fired: boolean }>;
  startT: number;
  endT: number;
  elapsed: number;
  duration: number;
  pendingHits: RestagePendingHit[];
  synthSlashFired: boolean;
}

interface FlightState {
  active: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  destName: string;
}

const MAX_PARTICLES = 260;
const MAX_FLOATING_TEXTS = 56;

export class NightreignEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private onHudUpdate: (hud: HudSnapshot) => void;

  private rafId = 0;
  private lastTimestamp = 0;
  private hudSyncTimer = 0;

  // Screen & State Machine
  private screenState: GameScreenState = 'title';
  private sceneMode: SceneMode = 'limveld';
  private classId: NightfarerId = 'wylder';
  private dayPhase: GamePhase = 'day1';
  private phaseElapsed = 0;
  private elapsedSeconds = 0;
  private ring: RingState = computeRingState('day1', 0);

  // Randomized Boss Regions & Dark Window Portal
  private night1Region = { id: 'arena_sanctuary', name: "Night's Sanctuary Plaza", x: SANCTUARY_X, y: SANCTUARY_Y };
  private night2Region = { id: 'arena_stormhill', name: 'Stormhill Colosseum', x: 6400, y: 3400 };
  private nightPortalActive = false;
  private nightPortalX = SANCTUARY_X;
  private nightPortalY = SANCTUARY_Y;

  // World
  private graces: SiteOfGrace[] = [];
  private hawkPerches: SpiritHawkPerch[] = [];
  private camps: RuinCamp[] = [];
  private lootNodes: WorldLootNode[] = [];
  private obstacles: WorldObstacle[] = [];
  private hubStations: HubStation[] = [];
  private enemies: EnemyEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private hazards: HazardZone[] = [];
  private pickups: RunePickup[] = [];
  private bossRewardDrops: BossRewardDrop[] = [];
  private nextEntityId = 1000;
  private totalWorldBosses = 120;
  private selectedNightlordId: NightlordId = 'gladius';
  private equippedRelicIds: string[] = [];

  // Player & Limited 3+3 Left/Right Weapons
  private playerX = SANCTUARY_X;
  private playerY = SANCTUARY_Y + 86;
  private playerVx = 0;
  private playerVy = 0;
  private playerRadius = 15;
  private aimAngle = -Math.PI / 2;
  private facingLeft = false;
  private walkDist = 0;
  private isRunning = false;
  private stats: PlayerStats = createInitialPlayerStats('wylder');
  private rightHandSlots: (WeaponInstance | null)[] = [null, null, null];
  private leftHandSlots: (WeaponInstance | null)[] = [null, null, null];
  private activeRightIndex = 0;
  private activeLeftIndex = 0;
  private quickItemSlots: QuickItemSlotState[] = createInitialQuickItemSlots();
  private activeQuickItemIndex = 0;
  private quickItemCooldown = 0;
  private quickItemUseSeq = 0;
  private fleshBuffTimer = 0;
  private crabBuffTimer = 0;
  private starlightRegenTimer = 0;
  private smithingStones = 1;
  private nextWeaponUid = 1;
  private offhandCooldown = 0;
  private nearGraceRestored = false;
  private graceRestoreChimeCooldown = 0;
  private flight: FlightState = {
    active: false,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
    progress: 0,
    duration: 2,
    destName: '',
  };

  // Combat / Movement Timers
  private attackTimer = 0;
  private attackDuration = 0;
  private attackCooldown = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private attackHitIds = new Set<number>();

  private rollTimer = 0;
  private rollCooldown = 0;
  private rollDirX = 0;
  private rollDirY = 0;
  private iframeTimer = 0;

  private skillCooldown = 0;
  private ultimateCharge = 35;
  private flaskAnimTimer = 0;
  private playerHitFlash = 0;
  private nightflameTickTimer = 0;

  // Buffers
  private rollBufferTimer = 0;
  private attackBufferTimer = 0;
  private rightAttackBufferTimer = 0;

  // Juice
  private hitstopTimer = 0;
  private trauma = 0;
  private squashX = 1;
  private squashY = 1;

  // Camera
  private camX = SANCTUARY_X;
  private camY = SANCTUARY_Y;
  private viewW = 960;
  private viewH = 600;

  // Progression
  private kills = 0;
  private bossesSlain = 0;
  private ownedBoons: RelicBoon[] = [];
  private boonChoices: RelicBoon[] = [];
  private bossRewardChoices: BossRewardCard[] = [];
  private bossRewardSourceName: string | null = null;
  private pendingBossDropId: string | null = null;
  private pendingCampId: string | null = null;
  private bannerText: string | null = null;
  private bannerSubtext: string | null = null;
  private bannerTimer = 0;
  private runSnapshot: HudSnapshot['runSnapshot'] = null;
  private defeatDelayTimer = 0;
  private pendingDeathIsReal = false;
  private lostRunes: LostRunesDrop | null = null;
  private bossSpawnedNight1 = false;
  private bossSpawnedNight2 = false;
  private bossSpawnedNightlord = false;
  private runSeedCounter = 2026;

  // Input
  private keysHeld = new Set<string>();
  private mouseClientX = 0;
  private mouseClientY = 0;
  private hasMouseMoved = false;
  private rightMouseDown = false;
  private leftMouseDown = false;
  private canvasBounds: DOMRect | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private terrainPattern: CanvasPattern | null = null;
  private abyssPattern: CanvasPattern | null = null;
  private lastHudKey = '';
  private needsStaticRender = true;
  private minimapFrame = 0;

  // Pooled FX
  private particles: Particle[] = [];
  private particleIdx = 0;
  private floatingTexts: FloatingText[] = [];
  private textIdx = 0;
  private slashes: SlashVfx[] = [];
  private afterimages: Afterimage[] = [];
  private phalanxAngle = 0;
  private phalanxSlots: boolean[] = [true, true, true, true];
  private phalanxWarmupTimer = 1.25;
  private phalanxRespawnTimer = 0;
  private phalanxFireDelay = 0;
  private lightningAuraTimer = 3.0;
  private frostAuraTimer = 0.85;
  private goldenVowCooldown = 0;
  private lightningArcs: LightningArcVfx[] = [];

  // Nightfarer Class-Specific States (All 10 Nightfarers)
  private sixthSenseReady = true;
  private stealthTimer = 0;
  private resolveStacks = 0;
  private resolveTimer = 0;
  private recluseResidues: Array<'flame' | 'lightning' | 'frost' | 'holy'> = [];
  private recluseFpGainCooldown = 0;
  private tenacityTimer = 0;
  private cursedSwordTimer = 0;
  private cursedSwordCharges = 0;
  private beastFormTimer = 0;
  private allySpirits: AllySpiritEntity[] = [];
  private nextSpiritKindIdx = 0;
  private immortalTimer = 0;
  private bagcraftTier = 0;
  private analyzeBuffTimer = 0;
  private tranceTimer = 0;
  private grappleDash: { targetX: number; targetY: number; timer: number } | null = null;
  private isCommunionSync = false;
  private duchessHistory: DuchessHistoryFrame[] = [];
  private duchessAttackHistory: DuchessRecordedAttack[] = [];
  private duchessSampleTimer = 0;
  private restageReplays: RestagePhantomReplay[] = [];
  private duchessSpectralSprites: [HTMLCanvasElement | null, HTMLCanvasElement | null] = [null, null];

  // Nightlord Arena Environmental / Phase 2 States
  private blizzardFogTimer = 0;
  private sleepSlowTimer = 0;
  private skyTearPhase2 = false;
  private skyTearElementIdx = 0;
  private isSharedPoolSync = false;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Could not initialize 2D context');
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#fff' });
    }
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.floatingTexts.push({ active: false, x: 0, y: 0, vy: 0, text: '', color: '#fff', life: 0, maxLife: 1, isCrit: false });
    }

    this.loadHubPreferences();
    this.enterRoundtableHold(this.classId, false);
    this.bindEvents();
    this.handleResize();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private loadHubPreferences() {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const savedClass = window.localStorage.getItem('nightreign_class_id');
      if (savedClass && isValidNightfarerId(savedClass)) {
        this.classId = savedClass;
      }
      const savedBoss = window.localStorage.getItem('nightreign_target_nightlord');
      if (savedBoss && isValidNightlordId(savedBoss)) {
        this.selectedNightlordId = savedBoss;
      }
      const savedRelicsRaw = window.localStorage.getItem('nightreign_equipped_relics');
      if (savedRelicsRaw) {
        const parsed = JSON.parse(savedRelicsRaw);
        if (Array.isArray(parsed)) {
          this.equippedRelicIds = parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_EQUIPPED_RELICS);
        }
      }
    } catch {
      // Ignore storage failures
    }
  }

  private saveHubPreferences() {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem('nightreign_class_id', this.classId);
      window.localStorage.setItem('nightreign_target_nightlord', this.selectedNightlordId);
      window.localStorage.setItem('nightreign_equipped_relics', JSON.stringify(this.equippedRelicIds));
    } catch {
      // Ignore storage failures
    }
  }

  public setMinimapCanvas(el: HTMLCanvasElement | null) {
    this.minimapCanvas = el;
    if (el) this.renderMinimap();
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
    soundEngine.stopMusic();
    this.unbindEvents();
    this.resizeObserver?.disconnect();
  }

  public enterRoundtableHold(classId?: NightfarerId, fromUserGesture = true) {
    if (fromUserGesture) soundEngine.unlock();
    const chosenClass = classId ?? this.classId;
    this.classId = chosenClass;
    this.saveHubPreferences();

    const hold = generateRoundtableHold();
    this.sceneMode = 'roundtable_hold';
    this.screenState = 'playing';
    this.dayPhase = 'day1';
    this.phaseElapsed = 0;
    this.elapsedSeconds = 0;

    this.graces = hold.graces;
    this.hawkPerches = [];
    this.camps = [];
    this.lootNodes = hold.lootNodes;
    this.obstacles = hold.obstacles;
    this.hubStations = hold.stations;
    this.enemies = hold.dummies;
    this.projectiles = [];
    this.hazards = [];
    this.pickups = [];
    this.bossRewardDrops = [];
    this.lostRunes = null;
    this.nightPortalActive = false;
    this.flight.active = false;
    this.runSnapshot = null;

    const mid = ROUNDTABLE_HOLD_SIZE / 2;
    this.ring = {
      centerX: mid,
      centerY: mid,
      currentRadius: ROUNDTABLE_HOLD_SIZE,
      targetRadius: ROUNDTABLE_HOLD_SIZE,
      phase: 'day1',
      phaseLabel: 'Roundtable Hold · Sanctuary',
      phaseTimeLeft: 0,
      nightflameDps: 0,
      isShrinking: false,
    };

    this.playerX = hold.playerSpawnX;
    this.playerY = hold.playerSpawnY;
    this.playerVx = 0;
    this.playerVy = 0;
    this.aimAngle = -Math.PI / 2;
    this.facingLeft = false;
    this.isRunning = false;
    this.camX = this.playerX;
    this.camY = this.playerY;

    this.applyLoadoutToPlayer(chosenClass, true);
    this.smithingStones = 3;
    this.ultimateCharge = 100;
    this.skillCooldown = 0;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.iframeTimer = 0;
    this.flaskAnimTimer = 0;
    this.playerHitFlash = 0;
    this.defeatDelayTimer = 0;
    this.pendingDeathIsReal = false;

    for (const p of this.particles) p.active = false;
    for (const f of this.floatingTexts) f.active = false;
    this.slashes = [];
    this.afterimages = [];
    this.lightningArcs = [];
    this.phalanxAngle = 0;
    this.resetPhalanxSet(false);
    this.lightningAuraTimer = 3.0;
    this.frostAuraTimer = 0.85;
    this.goldenVowCooldown = 0;
    this.resetClassMechanicsState();
    this.quickItemSlots = createInitialQuickItemSlots();
    this.activeQuickItemIndex = 0;
    this.quickItemCooldown = 0;
    this.quickItemUseSeq = 0;
    this.fleshBuffTimer = 0;
    this.crabBuffTimer = 0;
    this.starlightRegenTimer = 0;

    this.clearInputs();
    this.showBanner('ROUNDTABLE HOLD', 'Prepare at the Relic Altar & Mirror · Approach the Table to Embark', 3.4);
    if (fromUserGesture) {
      soundEngine.playGraceRest();
    }
    this.syncBodyState();
    this.emitHud();
  }

  private applyLoadoutToPlayer(classId: NightfarerId, resetWeapons: boolean) {
    this.classId = classId;
    const base = createInitialPlayerStats(classId);
    const applied = applyEquippedRelics(base, this.equippedRelicIds);
    this.equippedRelicIds = applied.equippedIds;
    this.stats = applied.stats;
    this.ownedBoons = [];

    if (resetWeapons) {
      const cfg = NIGHTFARERS[classId];
      this.nextWeaponUid = 1;
      this.leftHandSlots = [
        { uid: `w_${this.nextWeaponUid++}`, defId: cfg.starterWeaponId, upgradeLevel: 0 },
        null,
        null,
      ];
      this.rightHandSlots = [
        { uid: `w_${this.nextWeaponUid++}`, defId: cfg.starterLeftWeaponId, upgradeLevel: 0 },
        null,
        null,
      ];
      this.activeRightIndex = 0;
      this.activeLeftIndex = 0;
    }

    if (this.stats.carianPhalanx) {
      this.resetPhalanxSet(false);
    }
  }

  private resetClassMechanicsState() {
    this.sixthSenseReady = true;
    this.stealthTimer = 0;
    this.resolveStacks = 0;
    this.resolveTimer = 0;
    this.recluseResidues = [];
    this.recluseFpGainCooldown = 0;
    this.tenacityTimer = 0;
    this.cursedSwordTimer = 0;
    this.cursedSwordCharges = 0;
    this.beastFormTimer = 0;
    this.allySpirits = [];
    this.nextSpiritKindIdx = 0;
    this.immortalTimer = 0;
    this.bagcraftTier = 0;
    this.analyzeBuffTimer = 0;
    this.tranceTimer = 0;
    this.grappleDash = null;
    this.isCommunionSync = false;
    this.duchessHistory = [];
    this.duchessAttackHistory = [];
    this.duchessSampleTimer = 0;
    this.restageReplays = [];
  }

  public setHubClass(classId: NightfarerId) {
    this.classId = classId;
    this.resetClassMechanicsState();
    this.applyLoadoutToPlayer(classId, true);
    this.saveHubPreferences();
    if (this.sceneMode === 'roundtable_hold') {
      this.ultimateCharge = 100;
      this.skillCooldown = 0;
      this.spawnBurst(this.playerX, this.playerY, NIGHTFARERS[classId].accentHex, 20, 120);
      this.showBanner(NIGHTFARERS[classId].name.toUpperCase(), `${NIGHTFARERS[classId].epithet} · ${NIGHTFARERS[classId].roleSummary}`, 2.4);
    }
    this.emitHud();
  }

  public toggleEquippedRelic(relicId: string) {
    const idx = this.equippedRelicIds.indexOf(relicId);
    if (idx >= 0) {
      this.equippedRelicIds = this.equippedRelicIds.filter((id) => id !== relicId);
    } else if (this.equippedRelicIds.length < MAX_EQUIPPED_RELICS) {
      this.equippedRelicIds = [...this.equippedRelicIds, relicId];
    } else {
      // Replace the oldest equipped slot if all 3 are full
      this.equippedRelicIds = [...this.equippedRelicIds.slice(1), relicId];
    }
    this.applyLoadoutToPlayer(this.classId, false);
    this.saveHubPreferences();
    this.spawnBurst(this.playerX, this.playerY, '#818cf8', 16, 100);
    this.emitHud();
  }

  public clearEquippedRelics() {
    this.equippedRelicIds = [];
    this.applyLoadoutToPlayer(this.classId, false);
    this.saveHubPreferences();
    this.emitHud();
  }

  public setSelectedNightlord(id: NightlordId) {
    this.selectedNightlordId = id;
    this.saveHubPreferences();
    this.emitHud();
  }

  public equipSparringWeapon(weaponId: string, hand: 'left' | 'right') {
    if (this.sceneMode !== 'roundtable_hold') return;
    if (!WEAPONS[weaponId]) return;
    const inst: WeaponInstance = {
      uid: `spar_${this.nextWeaponUid++}`,
      defId: weaponId,
      upgradeLevel: 0,
    };
    if (hand === 'left') {
      this.leftHandSlots[this.activeLeftIndex] = inst;
    } else {
      this.rightHandSlots[this.activeRightIndex] = inst;
    }
    soundEngine.playRunePickup();
    this.spawnBurst(this.playerX, this.playerY, WEAPONS[weaponId].accentColor, 14, 100);
    this.emitHud();
  }

  public closeHubModal() {
    if (
      this.screenState === 'expedition_table' ||
      this.screenState === 'class_select' ||
      this.screenState === 'relic_altar' ||
      this.screenState === 'sparring_arsenal'
    ) {
      this.screenState = 'playing';
      this.clearInputs();
      this.syncBodyState();
      this.emitHud();
    }
  }

  public launchExpeditionFromTable() {
    this.startNewRun(this.classId, true);
  }

  public startNewRun(classId: NightfarerId, fromUserGesture = true) {
    if (fromUserGesture) soundEngine.unlock();
    this.runSeedCounter = fromUserGesture ? ((Date.now() ^ (this.runSeedCounter * 31)) >>> 0) : 2026;
    const dropName = this.initWorld(classId, 'playing');
    const targetExp =
      NIGHTLORD_EXPEDITIONS.find((e) => e.id === this.selectedNightlordId) ?? NIGHTLORD_EXPEDITIONS[0];
    this.showBanner(
      dropName.toUpperCase(),
      `Expedition: ${targetExp.codename} · Day I Zone: ${this.night1Region.name}`,
      4.2
    );
    this.syncBodyState();
    this.emitHud();
  }

  public setTitleClass(classId: NightfarerId) {
    this.classId = classId;
    this.applyLoadoutToPlayer(classId, false);
    this.saveHubPreferences();
    this.emitHud();
  }

  public returnToTitle() {
    this.initWorld(this.classId, 'title');
    this.syncBodyState();
    this.emitHud();
  }

  public togglePause() {
    if (this.screenState === 'playing') {
      this.screenState = 'paused';
      this.clearInputs();
      this.syncBodyState();
      this.emitHud();
    } else if (this.screenState === 'paused') {
      this.screenState = 'playing';
      this.clearInputs();
      this.syncBodyState();
      this.emitHud();
    }
  }

  public toggleMapOverlay() {
    if (this.screenState === 'playing') {
      this.screenState = 'map_overlay';
      this.clearInputs();
      this.syncBodyState();
      this.emitHud();
    } else if (this.screenState === 'map_overlay') {
      this.screenState = 'playing';
      this.clearInputs();
      this.syncBodyState();
      this.emitHud();
    }
  }

  public fastTravelWithHawk(targetId: string) {
    if (this.sceneMode !== 'limveld' || this.flight.active) return;
    const grace = this.graces.find((g) => g.id === targetId);
    const perch = this.hawkPerches.find((p) => p.id === targetId);
    const dest = grace || perch;
    if (!dest) return;

    const dist = Math.hypot(dest.x - this.playerX, dest.y - this.playerY);
    const duration = Math.max(1.3, Math.min(3.2, dist / 2400));

    this.flight = {
      active: true,
      startX: this.playerX,
      startY: this.playerY,
      targetX: dest.x,
      targetY: dest.y + 42,
      progress: 0,
      duration,
      destName: dest.name,
    };
    this.screenState = 'playing';
    this.clearInputs();
    soundEngine.playSkill();
    this.showBanner('SPECTRAL HAWK SUMMONED', `Soaring toward ${dest.name}`, 2.4);
    this.syncBodyState();
    this.emitHud();
  }

  public selectRightSlot(index: number) {
    if (index >= 0 && index < 3) {
      this.activeRightIndex = index;
      this.comboStep = 0;
      soundEngine.playQuickSwitch();
      this.emitHud();
    }
  }

  public selectLeftSlot(index: number) {
    if (index >= 0 && index < 3) {
      this.activeLeftIndex = index;
      this.comboStep = 0;
      soundEngine.playQuickSwitch();
      this.emitHud();
    }
  }

  public cycleRightSlot(delta = 1) {
    this.activeRightIndex = cycleHandSlot(this.activeRightIndex, delta, 3);
    this.comboStep = 0;
    soundEngine.playQuickSwitch();
    this.emitHud();
  }

  public cycleLeftSlot(delta = 1) {
    this.activeLeftIndex = cycleHandSlot(this.activeLeftIndex, delta, 3);
    this.comboStep = 0;
    soundEngine.playQuickSwitch();
    this.emitHud();
  }

  public setActiveHandSlot(hand: 'right' | 'left', index: number) {
    if (hand === 'right') this.selectRightSlot(index);
    else this.selectLeftSlot(index);
  }

  public selectWeaponSlot(index: number) {
    if (index === 3) {
      this.cycleRightSlot(1);
    } else {
      this.selectLeftSlot(index);
    }
  }

  public swapWeaponSlots(fromHand: 'right' | 'left', fromIdx: number, toHand: 'right' | 'left', toIdx: number) {
    if (fromIdx < 0 || fromIdx > 2 || toIdx < 0 || toIdx > 2) return;
    if (fromHand === toHand && fromIdx === toIdx) return;

    const srcArr = fromHand === 'right' ? this.rightHandSlots : this.leftHandSlots;
    const dstArr = toHand === 'right' ? this.rightHandSlots : this.leftHandSlots;
    const srcItem = srcArr[fromIdx];
    const dstItem = dstArr[toIdx];
    if (!srcItem && !dstItem) return;

    // Never allow Left Hand (Primary LMB) to become completely empty if no other Left Hand weapon exists
    if (fromHand === 'left' && toHand === 'right' && !dstItem) {
      const otherLeft = this.leftHandSlots.some((w, i) => i !== fromIdx && w !== null);
      if (!otherLeft) return;
    }

    srcArr[fromIdx] = dstItem;
    dstArr[toIdx] = srcItem;

    if (!this.leftHandSlots[this.activeLeftIndex]) {
      const firstL = this.leftHandSlots.findIndex((w) => w !== null);
      if (firstL >= 0) this.activeLeftIndex = firstL;
    }
    if (!this.rightHandSlots[this.activeRightIndex]) {
      const firstR = this.rightHandSlots.findIndex((w) => w !== null);
      this.activeRightIndex = firstR >= 0 ? firstR : 0;
    }

    soundEngine.playRunePickup();
    this.emitHud();
  }

  public strengthenWeaponSlot(hand: 'right' | 'left', index: number): boolean {
    if (index < 0 || index > 2) return false;
    const arr = hand === 'right' ? this.rightHandSlots : this.leftHandSlots;
    const inst = arr[index];
    if (!inst || inst.upgradeLevel >= 3) return false;
    const def = WEAPONS[inst.defId];
    if (!def) return false;

    if (this.smithingStones > 0) {
      this.smithingStones -= 1;
      inst.upgradeLevel += 1;
    } else {
      const cost = computeWeaponUpgradeCost(def.rarity, inst.upgradeLevel);
      if (this.stats.runes < cost) return false;
      this.stats.runes -= cost;
      inst.upgradeLevel += 1;
    }

    soundEngine.playGraceRest();
    this.spawnBurst(this.playerX, this.playerY, RARITY_COLORS[def.rarity].border, 16, 120);
    this.emitHud();
    return true;
  }

  public discardWeaponSlot(hand: 'right' | 'left', index: number): boolean {
    if (index < 0 || index > 2) return false;
    const arr = hand === 'right' ? this.rightHandSlots : this.leftHandSlots;
    const inst = arr[index];
    if (!inst) return false;

    const totalCarried =
      this.rightHandSlots.filter(Boolean).length + this.leftHandSlots.filter(Boolean).length;
    if (totalCarried <= 1) return false;

    // Ensure at least one Left-Hand weapon stays or promote a Right-Hand one
    arr[index] = null;
    if (!this.leftHandSlots.some(Boolean)) {
      const promoteIdx = this.rightHandSlots.findIndex((w) => w !== null);
      if (promoteIdx >= 0) {
        this.leftHandSlots[0] = this.rightHandSlots[promoteIdx];
        this.rightHandSlots[promoteIdx] = null;
        this.activeLeftIndex = 0;
      }
    }
    if (!this.leftHandSlots[this.activeLeftIndex]) {
      const firstL = this.leftHandSlots.findIndex((w) => w !== null);
      if (firstL >= 0) this.activeLeftIndex = firstL;
    }
    if (!this.rightHandSlots[this.activeRightIndex]) {
      const firstR = this.rightHandSlots.findIndex((w) => w !== null);
      this.activeRightIndex = firstR >= 0 ? firstR : 0;
    }

    const salvage = 45 + inst.upgradeLevel * 65;
    this.stats.runes += salvage;
    soundEngine.playRunePickup();
    this.emitHud();
    return true;
  }

  public dropWeaponSlot(hand: 'right' | 'left', index: number): boolean {
    if (index < 0 || index > 2) return false;
    const arr = hand === 'right' ? this.rightHandSlots : this.leftHandSlots;
    const inst = arr[index];
    if (!inst) return false;

    const totalCarried =
      this.rightHandSlots.filter(Boolean).length + this.leftHandSlots.filter(Boolean).length;
    if (totalCarried <= 1) return false;

    const def = WEAPONS[inst.defId];
    if (!def) return false;

    arr[index] = null;
    if (!this.leftHandSlots.some(Boolean)) {
      const promoteIdx = this.rightHandSlots.findIndex((w) => w !== null);
      if (promoteIdx >= 0) {
        this.leftHandSlots[0] = this.rightHandSlots[promoteIdx];
        this.rightHandSlots[promoteIdx] = null;
        this.activeLeftIndex = 0;
      }
    }
    if (!this.leftHandSlots[this.activeLeftIndex]) {
      const firstL = this.leftHandSlots.findIndex((w) => w !== null);
      if (firstL >= 0) this.activeLeftIndex = firstL;
    }
    if (!this.rightHandSlots[this.activeRightIndex]) {
      const firstR = this.rightHandSlots.findIndex((w) => w !== null);
      this.activeRightIndex = firstR >= 0 ? firstR : 0;
    }

    const activeDrops = this.lootNodes.filter((n) => !n.collected && n.kind === 'dropped_weapon').length;
    const angleOffset = (activeDrops % 6) * (Math.PI / 3);
    const dropDist = 36 + (activeDrops % 2) * 14;
    const dropX = this.playerX + Math.cos(angleOffset) * dropDist;
    const dropY = this.playerY + Math.sin(angleOffset) * dropDist;
    const upgradeSuffix = inst.upgradeLevel > 0 ? ` +${inst.upgradeLevel}` : '';

    this.lootNodes.push({
      id: `drop_${this.nextEntityId++}`,
      x: dropX,
      y: dropY,
      kind: 'dropped_weapon',
      weaponId: inst.defId,
      upgradeLevel: inst.upgradeLevel,
      collected: false,
      label: `${def.name}${upgradeSuffix} (${RARITY_COLORS[def.rarity].label})`,
    });

    soundEngine.playRunePickup();
    this.spawnBurst(dropX, dropY, RARITY_COLORS[def.rarity].border, 14, 90);
    this.emitHud();
    return true;
  }

  public toggleMute(): boolean {
    const m = soundEngine.toggleMute();
    this.emitHud();
    return m;
  }

  public selectBoon(boonId: string) {
    if (this.screenState !== 'boon_draft') return;
    const chosen = this.boonChoices.find((b) => b.id === boonId);
    if (!chosen) return;
    this.ownedBoons =
      this.ownedBoons.length >= MAX_RUN_TALISMANS
        ? [...this.ownedBoons.slice(1), chosen]
        : [...this.ownedBoons, chosen];
    this.stats = applyBoonToStats(this.stats, chosen.id);
    if (chosen.id === 'carian_phalanx') {
      this.resetPhalanxSet(true);
    }
    if (this.pendingCampId) {
      const camp = this.camps.find((c) => c.id === this.pendingCampId);
      if (camp) camp.boonClaimed = true;
    }
    this.pendingCampId = null;
    this.boonChoices = [];
    this.screenState = 'playing';
    soundEngine.playGraceRest();
    this.showBanner(chosen.name.toUpperCase(), chosen.effectText, 2.8);
    this.clearInputs();
    this.syncBodyState();
    this.emitHud();
  }

  public selectBossRewardCard(cardId: string) {
    if (this.screenState !== 'boss_reward_draft') return;
    const chosen = this.bossRewardChoices.find((c) => c.id === cardId);
    if (!chosen) return;

    if (this.pendingBossDropId) {
      this.bossRewardDrops = this.bossRewardDrops.filter((d) => d.id !== this.pendingBossDropId);
    }
    this.pendingBossDropId = null;
    this.bossRewardChoices = [];
    this.bossRewardSourceName = null;
    this.screenState = 'playing';

    if (chosen.kind === 'weapon' && chosen.weaponId) {
      this.grantWeapon(chosen.weaponId);
    } else if (chosen.kind === 'boon' && chosen.boonId) {
      const boonObj: RelicBoon = {
        id: chosen.boonId,
        name: chosen.title,
        category: 'offense',
        effectText: chosen.description,
        accentColor: chosen.accentColor,
      };
      this.ownedBoons =
        this.ownedBoons.length >= MAX_RUN_TALISMANS
          ? [...this.ownedBoons.slice(1), boonObj]
          : [...this.ownedBoons, boonObj];
      this.stats = applyBoonToStats(this.stats, chosen.boonId);
      if (chosen.boonId === 'carian_phalanx') {
        this.resetPhalanxSet(true);
      }
      soundEngine.playGraceRest();
      this.spawnBurst(this.playerX, this.playerY, chosen.accentColor, 20, 140);
      this.showBanner(chosen.title.toUpperCase(), chosen.description, 3.0);
    } else if (chosen.kind === 'blessing') {
      if (chosen.blessingKind === 'stones') {
        this.smithingStones += 2;
        this.stats.runes += 350;
      } else if (chosen.blessingKind === 'flask') {
        this.stats.maxFlasks += 1;
        this.stats.flasks = this.stats.maxFlasks;
        this.stats.flaskHeal += 25;
      } else {
        this.stats.maxHp += 28;
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 28);
        this.stats.ghostHp = this.stats.hp;
        this.stats.maxFp += 12;
        this.stats.fp = Math.min(this.stats.maxFp, this.stats.fp + 12);
        this.stats.baseDamage += 6;
      }
      soundEngine.playGraceRest();
      this.spawnBurst(this.playerX, this.playerY, chosen.accentColor, 22, 150);
      this.showBanner(chosen.title.toUpperCase(), chosen.description, 3.0);
    }

    this.clearInputs();
    this.syncBodyState();
    this.emitHud();
  }

  public levelUpAtGrace() {
    if (this.screenState !== 'grace_menu') return;
    const next = applyLevelUp(this.stats);
    if (!next) return;
    this.stats = next;
    soundEngine.playGraceRest();
    this.spawnBurst(this.playerX, this.playerY, '#facc15', 18, 120);
    this.emitHud();
  }

  public closeGraceMenu() {
    if (this.screenState !== 'grace_menu') return;
    this.screenState = 'playing';
    this.clearInputs();
    this.syncBodyState();
    this.emitHud();
  }

  public triggerSkillAction() {
    if (this.screenState === 'playing' && !this.flight.active) this.performSkill();
  }

  public triggerUltimateAction() {
    if (this.screenState === 'playing' && !this.flight.active) this.performUltimate();
  }

  public triggerOffhandAction() {
    if (this.screenState === 'playing' && !this.flight.active) this.performOffhandAction();
  }

  public triggerFlaskAction() {
    if (this.screenState === 'playing' && !this.flight.active) this.drinkFlask();
  }

  public triggerInteractAction() {
    if (this.screenState === 'playing' && !this.flight.active) this.tryInteract();
  }

  public selectQuickItemSlot(index: number) {
    if ((this.screenState !== 'playing' && this.screenState !== 'paused') || this.flight.active) return;
    const clamped = Math.max(0, Math.min(this.quickItemSlots.length - 1, index));
    if (clamped !== this.activeQuickItemIndex) {
      this.activeQuickItemIndex = clamped;
      soundEngine.playQuickSwitch();
      this.emitHud();
    }
  }

  public cycleQuickItem(delta: number) {
    if (this.screenState !== 'playing' || this.flight.active) return;
    this.activeQuickItemIndex = cycleQuickItemSlot(
      this.activeQuickItemIndex,
      delta,
      this.quickItemSlots.length
    );
    soundEngine.playQuickSwitch();
    this.emitHud();
  }

  public triggerQuickItemAction() {
    if (this.screenState === 'playing' && !this.flight.active) {
      this.useActiveQuickItem();
    }
  }

  private getActiveLeftPair(): { inst: WeaponInstance; def: WeaponDef } {
    const inst =
      this.leftHandSlots[this.activeLeftIndex] ||
      this.leftHandSlots.find((w): w is WeaponInstance => w !== null) || {
        uid: 'fallback_l',
        defId: NIGHTFARERS[this.classId].starterWeaponId,
        upgradeLevel: 0,
      };
    const def = WEAPONS[inst.defId] || WEAPONS[NIGHTFARERS[this.classId].starterWeaponId];
    return { inst, def };
  }

  private getEquippedLeftPairOrNull(): { inst: WeaponInstance; def: WeaponDef } | null {
    const inst = this.leftHandSlots[this.activeLeftIndex];
    if (!inst) return null;
    const def = WEAPONS[inst.defId];
    if (!def) return null;
    return { inst, def };
  }

  private getActiveRightPair(): { inst: WeaponInstance; def: WeaponDef } | null {
    const inst = this.rightHandSlots[this.activeRightIndex];
    if (!inst) return null;
    const def = WEAPONS[inst.defId];
    if (!def) return null;
    return { inst, def };
  }

  private getActiveWeapon(): WeaponDef {
    return this.getActiveLeftPair().def;
  }

  private isPowerstancingNow(): boolean {
    const left = this.getEquippedLeftPairOrNull();
    const right = this.getActiveRightPair();
    if (!left || !right) return false;
    return !left.def.isShield && !right.def.isShield && !left.def.rangedBolt && !right.def.rangedBolt;
  }

  private isSameClassPowerstanceNow(): boolean {
    const left = this.getEquippedLeftPairOrNull();
    const right = this.getActiveRightPair();
    if (!left) return false;
    return isSameClassWeaponPair(left.def, right?.def);
  }

  private getTotalGuardReductionPct(): number {
    const left = this.getEquippedLeftPairOrNull();
    const right = this.getActiveRightPair();
    let bonus = 0;
    if (this.classId === 'guardian' && this.hazards.some((h) => h.kind === 'guardian_ward' && Math.hypot(h.x - this.playerX, h.y - this.playerY) <= h.radius)) {
      bonus += 0.35;
    }
    if (this.beastFormTimer > 0) bonus += 0.35;
    if (this.analyzeBuffTimer > 0) bonus += 0.22;
    if (this.tranceTimer > 0) bonus += 0.2;
    if (this.crabBuffTimer > 0) bonus += 0.22;
    const sum = this.stats.damageReduction + (left?.def.guardBonus ?? 0) + (right?.def.guardBonus ?? 0) + bonus;
    return Math.min(0.8, sum);
  }

  private getTotalCritChance(): number {
    const left = this.getEquippedLeftPairOrNull();
    const right = this.getActiveRightPair();
    const stealthCrit = this.stealthTimer > 0 ? 1 : 0;
    const fleshCrit = this.fleshBuffTimer > 0 ? 0.1 : 0;
    return Math.min(1, this.stats.critChance + (left?.def.critBonus ?? 0) + (right?.def.critBonus ?? 0) + stealthCrit + fleshCrit);
  }

  private getTotalLifestealOnHit(): number {
    const left = this.getEquippedLeftPairOrNull();
    const right = this.getActiveRightPair();
    return (left?.def.lifestealHit ?? 0) + (right?.def.lifestealHit ?? 0);
  }

  private getTotalFpRegenBonus(): number {
    const left = this.getEquippedLeftPairOrNull();
    const right = this.getActiveRightPair();
    return (left?.def.fpRegenBonus ?? 0) + (right?.def.fpRegenBonus ?? 0);
  }

  private getEffectiveAttackPower(): number {
    const left = this.getEquippedLeftPairOrNull();
    const right = this.getActiveRightPair();
    let total = left
      ? computeWeaponEffectiveAttack(this.stats.baseDamage, left.def, left.inst.upgradeLevel)
      : Math.max(8, Math.round(this.stats.baseDamage * 0.6));
    if (this.isPowerstancingNow() && right) {
      total += Math.round(computeWeaponEffectiveAttack(this.stats.baseDamage, right.def, right.inst.upgradeLevel) * 0.38);
    }
    let mult = 1;
    if (this.resolveStacks > 0) mult += this.resolveStacks * 0.1;
    if (this.tenacityTimer > 0) mult += 0.25;
    if (this.beastFormTimer > 0) mult += 0.3;
    if (this.analyzeBuffTimer > 0) mult += 0.22;
    if (this.fleshBuffTimer > 0) mult += 0.25;
    if (this.classId === 'scholar' && this.bagcraftTier > 0) {
      mult += computeBagcraftBonus(this.bagcraftTier, this.stats.flaskHeal).dmgBonusPct / 100;
    }
    if (this.hazards.some((h) => h.kind === 'totem_stela' && Math.hypot(h.x - this.playerX, h.y - this.playerY) <= 175)) {
      mult += 0.25;
    }
    return Math.round(total * mult);
  }

  private getActiveWorldSize(): number {
    if (this.sceneMode === 'roundtable_hold') return ROUNDTABLE_HOLD_SIZE;
    return this.sceneMode === 'nightlord_arena' ? NIGHTLORD_ARENA_SIZE : WORLD_SIZE;
  }

  private initWorld(classId: NightfarerId, state: GameScreenState): string {
    this.classId = classId;
    this.screenState = state;
    this.sceneMode = 'limveld';
    this.dayPhase = 'day1';
    this.phaseElapsed = 0;
    this.elapsedSeconds = 0;

    const world = generateLimveldWorld(this.runSeedCounter);
    this.graces = world.graces;
    this.hawkPerches = world.hawkPerches;
    this.camps = world.camps;
    this.lootNodes = world.lootNodes;
    this.obstacles = world.obstacles;
    this.hubStations = [];
    this.enemies = world.enemies;
    this.projectiles = [];
    this.hazards = [];
    this.pickups = [];
    this.bossRewardDrops = [];
    this.night1Region = world.night1Region;
    this.night2Region = world.night2Region;
    this.totalWorldBosses = world.totalWorldBosses + 3;

    this.ring = computeRingState('day1', 0, this.night1Region.x, this.night1Region.y);
    this.nightPortalActive = false;
    this.nightPortalX = this.night2Region.x;
    this.nightPortalY = this.night2Region.y;

    this.playerX = world.playerSpawnX;
    this.playerY = world.playerSpawnY;
    this.playerVx = 0;
    this.playerVy = 0;
    this.aimAngle = -Math.PI / 2;
    this.facingLeft = false;
    this.isRunning = false;
    this.camX = this.playerX;
    this.camY = this.playerY;
    this.flight.active = false;

    this.applyLoadoutToPlayer(classId, true);
    this.smithingStones = 1;
    this.offhandCooldown = 0;
    this.nearGraceRestored = false;
    this.graceRestoreChimeCooldown = 0;

    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.comboStep = 0;
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.iframeTimer = 0;
    this.skillCooldown = 0;
    this.ultimateCharge = 35;
    this.flaskAnimTimer = 0;
    this.playerHitFlash = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.squashX = 1;
    this.squashY = 1;

    this.kills = 0;
    this.bossesSlain = 0;
    this.boonChoices = [];
    this.bossRewardChoices = [];
    this.bossRewardSourceName = null;
    this.pendingBossDropId = null;
    this.pendingCampId = null;
    this.runSnapshot = null;
    this.defeatDelayTimer = 0;
    this.pendingDeathIsReal = false;
    this.lostRunes = null;
    this.bossSpawnedNight1 = false;
    this.bossSpawnedNight2 = false;
    this.bossSpawnedNightlord = false;
    this.bannerText = null;
    this.bannerSubtext = null;
    this.bannerTimer = 0;

    for (const p of this.particles) p.active = false;
    for (const f of this.floatingTexts) f.active = false;
    this.slashes = [];
    this.afterimages = [];
    this.lightningArcs = [];
    this.phalanxAngle = 0;
    this.resetPhalanxSet(false);
    this.lightningAuraTimer = 3.0;
    this.frostAuraTimer = 0.85;
    this.goldenVowCooldown = 0;
    this.blizzardFogTimer = 0;
    this.sleepSlowTimer = 0;
    this.skyTearPhase2 = false;
    this.skyTearElementIdx = 0;
    this.resetClassMechanicsState();
    this.quickItemSlots = createInitialQuickItemSlots();
    this.activeQuickItemIndex = 0;
    this.quickItemCooldown = 0;
    this.quickItemUseSeq = 0;
    this.fleshBuffTimer = 0;
    this.crabBuffTimer = 0;
    this.starlightRegenTimer = 0;
    this.clearInputs();
    this.syncBodyState();
    return world.dropSiteName;
  }

  private enterNightlordArenaScene() {
    this.sceneMode = 'nightlord_arena';
    this.dayPhase = 'nightlord';
    this.phaseElapsed = 0;
    this.nightPortalActive = false;
    this.flight.active = false;

    const mid = NIGHTLORD_ARENA_SIZE / 2;
    this.ring = computeRingState('nightlord', 0, mid, mid);

    // Clear Limveld scene entities and construct the Astral Abyss Boss Scene
    this.camps = [];
    this.hawkPerches = [];
    this.lootNodes = [];
    this.projectiles = [];
    this.hazards = [];
    this.pickups = [];
    this.bossRewardDrops = [];
    this.lostRunes = null;

    this.graces = [
      {
        id: 'grace_astral_threshold',
        x: mid,
        y: mid + 520,
        name: 'Spirit Shelter Grace',
        region: 'Astral Abyss',
        discovered: true,
      },
    ];

    this.obstacles = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      this.obstacles.push({
        id: `abyss_pillar_${i}`,
        x: Math.round(mid + Math.cos(ang) * 430),
        y: Math.round(mid + Math.sin(ang) * 430),
        radius: 28,
        kind: 'crystal',
      });
    }

    this.playerX = mid;
    this.playerY = mid + 340;
    this.camX = this.playerX;
    this.camY = this.playerY;

    // Replenish player vitals on entering the Dark Window sanctuary
    this.stats.hp = this.stats.maxHp;
    this.stats.ghostHp = this.stats.maxHp;
    this.stats.fp = this.stats.maxFp;
    this.stats.stamina = this.stats.maxStamina;
    this.stats.flasks = this.stats.maxFlasks;
    this.quickItemSlots = restockQuickItemSlots(this.quickItemSlots).slots;
    if (this.classId === 'wylder') this.sixthSenseReady = true;
    for (const s of this.allySpirits) {
      s.x = this.playerX + 32;
      s.y = this.playerY + 18;
    }

    this.blizzardFogTimer = 0;
    this.sleepSlowTimer = 0;
    this.skyTearPhase2 = false;
    this.skyTearElementIdx = 0;

    // Spawn Selected Nightlord Super Boss (including dual encounters for Sentient Pest & Balancers)
    const targetExp =
      NIGHTLORD_EXPEDITIONS.find((e) => e.id === this.selectedNightlordId) ?? NIGHTLORD_EXPEDITIONS[0];
    if (targetExp.id === 'gnoster') {
      const beetle = makeEnemy('gnoster', mid - 75, mid - 180, undefined, 1, undefined, 'Fortis & Gnoster, Wisdom of Night', 'Sentient Pest · Shared Bond');
      beetle.isSuperBoss = true;
      beetle.hp = targetExp.hp;
      beetle.maxHp = targetExp.hp;
      const moth = makeEnemy('gnoster_moth', mid + 95, mid - 230, undefined, 1, undefined, 'Gnoster, Luminous Moth', 'Sentient Pest · Skybound');
      moth.isSuperBoss = true;
      moth.hp = targetExp.hp;
      moth.maxHp = targetExp.hp;
      this.enemies = [beetle, moth];
    } else if (targetExp.id === 'balancers') {
      const seraphA = makeEnemy('balancers', mid - 140, mid - 180, undefined, 1, undefined, 'Balancers, Twin Seraphs', 'Harmonia · Seraph of Dawn');
      seraphA.isSuperBoss = true;
      seraphA.hp = targetExp.hp;
      seraphA.maxHp = targetExp.hp;
      const seraphB = makeEnemy('balancers', mid + 140, mid - 180, undefined, 1, undefined, 'Balancers, Seraph of Dusk', 'Harmonia · Mirror Construct');
      seraphB.isSuperBoss = true;
      seraphB.hp = targetExp.hp;
      seraphB.maxHp = targetExp.hp;
      seraphB.attackCooldown = 0.95;
      this.enemies = [seraphA, seraphB];
    } else {
      const superBoss = makeEnemy(targetExp.id, mid, mid - 180, undefined, 1, undefined, targetExp.bossName, targetExp.subtitle);
      superBoss.isSuperBoss = true;
      superBoss.hp = targetExp.hp;
      superBoss.maxHp = targetExp.hp;
      this.enemies = [superBoss];
    }
    this.bossSpawnedNightlord = true;

    this.lightningArcs = [];
    soundEngine.playBossAwaken();
    this.trauma = 0.85;
    this.showBanner('THE DARK WINDOW', `${targetExp.bossName} awaits in the Astral Abyss`, 4.8);
    this.spawnBurst(this.playerX, this.playerY, '#818cf8', 36, 190);
    this.emitHud();
  }

  private syncBodyState() {
    this.needsStaticRender = true;
    if (typeof document === 'undefined') return;
    let bodyState = 'playing';
    if (this.screenState === 'title') bodyState = 'title';
    else if (
      this.screenState === 'paused' ||
      this.screenState === 'boon_draft' ||
      this.screenState === 'boss_reward_draft' ||
      this.screenState === 'grace_menu' ||
      this.screenState === 'map_overlay' ||
      this.screenState === 'expedition_table' ||
      this.screenState === 'class_select' ||
      this.screenState === 'relic_altar' ||
      this.screenState === 'sparring_arsenal'
    ) {
      bodyState = 'paused';
    } else if (this.screenState === 'victory' || this.screenState === 'defeat') {
      bodyState = 'gameover';
    }
    document.body.dataset.state = bodyState;
  }

  private clearInputs() {
    this.keysHeld.clear();
    this.rightMouseDown = false;
    this.leftMouseDown = false;
    this.rollBufferTimer = 0;
    this.attackBufferTimer = 0;
    this.rightAttackBufferTimer = 0;
  }

  private handleResize = () => {
    const rect = this.canvas.getBoundingClientRect();
    const pixelScale = 1.5;
    const w = Math.max(320, Math.round(rect.width / pixelScale));
    const h = Math.max(240, Math.round(rect.height / pixelScale));
    this.viewW = w;
    this.viewH = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.canvasBounds = rect;
    this.needsStaticRender = true;
  };

  private screenToWorld(clientX: number, clientY: number) {
    const rect = this.canvasBounds || this.canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * this.viewW;
    const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * this.viewH;
    return {
      x: this.camX - this.viewW / 2 + sx,
      y: this.camY - this.viewH / 2 + sy,
    };
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    soundEngine.unlock();

    if (this.screenState === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.enterRoundtableHold(this.classId);
      }
      return;
    }

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (e.code === 'Tab' || e.code === 'KeyN') {
      if (this.sceneMode !== 'roundtable_hold' && (this.screenState === 'playing' || this.screenState === 'map_overlay')) {
        e.preventDefault();
        this.toggleMapOverlay();
      }
      return;
    }

    if (
      this.screenState === 'expedition_table' ||
      this.screenState === 'class_select' ||
      this.screenState === 'relic_altar' ||
      this.screenState === 'sparring_arsenal'
    ) {
      if (e.code === 'Escape') {
        e.preventDefault();
        this.closeHubModal();
      }
      return;
    }

    if (this.screenState === 'grace_menu') {
      if (e.code === 'KeyF' || e.code === 'Enter') {
        e.preventDefault();
        this.levelUpAtGrace();
        return;
      }
      if (e.code === 'Escape') {
        e.preventDefault();
        this.closeGraceMenu();
        return;
      }
      return;
    }

    if (this.screenState === 'boss_reward_draft') {
      if (e.code === 'Digit1' && this.bossRewardChoices[0]) {
        this.selectBossRewardCard(this.bossRewardChoices[0].id);
      } else if (e.code === 'Digit2' && this.bossRewardChoices[1]) {
        this.selectBossRewardCard(this.bossRewardChoices[1].id);
      } else if (e.code === 'Digit3' && this.bossRewardChoices[2]) {
        this.selectBossRewardCard(this.bossRewardChoices[2].id);
      }
      return;
    }

    if (this.screenState === 'boon_draft') {
      if (e.code === 'Digit1' && this.boonChoices[0]) {
        this.selectBoon(this.boonChoices[0].id);
      } else if (e.code === 'Digit2' && this.boonChoices[1]) {
        this.selectBoon(this.boonChoices[1].id);
      } else if (e.code === 'Digit3' && this.boonChoices[2]) {
        this.selectBoon(this.boonChoices[2].id);
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.screenState === 'map_overlay') {
        e.preventDefault();
        this.toggleMapOverlay();
        return;
      }
      if (this.screenState === 'playing' || this.screenState === 'paused') {
        e.preventDefault();
        this.togglePause();
        return;
      }
    }

    if (this.screenState !== 'playing' || this.flight.active) return;

    if (e.code === 'AltLeft' || e.code === 'AltRight') {
      e.preventDefault();
      this.isRunning = !this.isRunning;
      this.emitHud();
      return;
    }

    if (e.code === 'Digit1') {
      this.drinkFlask();
      return;
    }

    if (e.code === 'ArrowLeft') {
      e.preventDefault();
      this.cycleLeftSlot(1);
      return;
    }

    if (e.code === 'ArrowRight') {
      e.preventDefault();
      this.cycleRightSlot(1);
      return;
    }

    if (e.code === 'ArrowUp') {
      e.preventDefault();
      this.cycleQuickItem(-1);
      return;
    }

    if (e.code === 'ArrowDown' || e.code === 'KeyX') {
      e.preventDefault();
      this.cycleQuickItem(1);
      return;
    }

    if (e.code === 'KeyQ') {
      this.useActiveQuickItem();
      return;
    }

    this.keysHeld.add(e.code);

    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      this.rollBufferTimer = 0.13;
    } else if (e.code === 'KeyJ') {
      this.attackBufferTimer = 0.13;
    } else if (e.code === 'KeyC') {
      this.rightAttackBufferTimer = 0.13;
    } else if (e.code === 'KeyE') {
      this.performSkill();
    } else if (e.code === 'KeyR') {
      this.performUltimate();
    } else if (e.code === 'KeyF') {
      this.tryInteract();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.hasMouseMoved = true;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.screenState !== 'playing' || this.flight.active) return;
    if (e.target !== this.canvas) return;
    soundEngine.unlock();
    this.mouseClientX = e.clientX;
    this.mouseClientY = e.clientY;
    this.hasMouseMoved = true;

    if (e.button === 0) {
      this.leftMouseDown = true;
      this.attackBufferTimer = 0.13;
    } else if (e.button === 2) {
      e.preventDefault();
      this.rightMouseDown = true;
      this.rightAttackBufferTimer = 0.13;
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 2) this.rightMouseDown = false;
    if (e.button === 0) this.leftMouseDown = false;
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.screenState === 'playing' || e.target === this.canvas) e.preventDefault();
  };

  private onBlur = () => {
    this.clearInputs();
  };

  private onVisibilityChange = () => {
    if (document.hidden) this.clearInputs();
  };

  private onGlobalPointerUnlock = () => {
    soundEngine.unlock();
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('pointerdown', this.onGlobalPointerUnlock, { passive: true });
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('resize', this.handleResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.canvas);
    }
  }

  private unbindEvents() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerdown', this.onGlobalPointerUnlock);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('resize', this.handleResize);
  }

  private loop = (now: number) => {
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.screenState === 'playing') {
      this.updateVisualTimers(dt);
      if (this.defeatDelayTimer > 0) {
        this.defeatDelayTimer -= dt;
        if (this.defeatDelayTimer <= 0) {
          if (this.pendingDeathIsReal) {
            this.finalizeOutcome(false);
          } else {
            this.respawnNearDeath();
          }
        }
      } else if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateSimulation(dt);
      }
      this.render();
      this.needsStaticRender = false;
    } else if (this.needsStaticRender) {
      this.render();
      this.needsStaticRender = false;
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateVisualTimers(dt: number) {
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 2.2);
    if (this.playerHitFlash > 0) this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);
    if (this.graceRestoreChimeCooldown > 0) this.graceRestoreChimeCooldown = Math.max(0, this.graceRestoreChimeCooldown - dt);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSubtext = null;
      }
    }

    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    if (this.stats.ghostHp > this.stats.hp) {
      this.stats.ghostHp = Math.max(this.stats.hp, this.stats.ghostHp - dt * 36);
    } else {
      this.stats.ghostHp = this.stats.hp;
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) p.active = false;
    }

    for (const f of this.floatingTexts) {
      if (!f.active) continue;
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) f.active = false;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dt;
      if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
    }
  }

  private updateSimulation(dt: number) {
    this.elapsedSeconds += dt;
    this.phaseElapsed += dt;
    if (this.blizzardFogTimer > 0) this.blizzardFogTimer = Math.max(0, this.blizzardFogTimer - dt);
    if (this.sleepSlowTimer > 0) this.sleepSlowTimer = Math.max(0, this.sleepSlowTimer - dt);

    this.updateDayNightProgression();

    if (this.flight.active) {
      this.updateSpiritHawkFlight(dt);
    } else {
      if (this.hasMouseMoved) {
        const worldMouse = this.screenToWorld(this.mouseClientX, this.mouseClientY);
        this.aimAngle = Math.atan2(worldMouse.y - this.playerY, worldMouse.x - this.playerX);
        this.facingLeft = Math.cos(this.aimAngle) < 0;
      }
      this.updatePlayer(dt);
      this.updatePassives(dt);
    }

    this.updateRestageReplays(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updatePickups(dt);
    if (this.sceneMode === 'limveld') {
      this.checkCampClears();
    }

    const lookAheadX = this.flight.active ? 0 : Math.cos(this.aimAngle) * 24;
    const lookAheadY = this.flight.active ? 0 : Math.sin(this.aimAngle) * 24;
    this.camX += (this.playerX + lookAheadX - this.camX) * Math.min(1, dt * 8.5);
    this.camY += (this.playerY + lookAheadY - this.camY) * Math.min(1, dt * 8.5);
  }

  private updateSpiritHawkFlight(dt: number) {
    this.flight.progress += dt / Math.max(0.5, this.flight.duration);
    const t = Math.min(1, this.flight.progress);
    // Smooth easeInOutQuad
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    this.playerX = this.flight.startX + (this.flight.targetX - this.flight.startX) * ease;
    this.playerY = this.flight.startY + (this.flight.targetY - this.flight.startY) * ease;
    this.facingLeft = this.flight.targetX < this.flight.startX;
    this.iframeTimer = 0.25;

    if (Math.random() < 0.6) {
      this.spawnBurst(this.playerX, this.playerY + 12, '#7dd3fc', 1, 70);
    }

    if (t >= 1) {
      this.flight.active = false;
      this.spawnBurst(this.playerX, this.playerY, '#38bdf8', 18, 120);
      this.showBanner('ARRIVED', this.flight.destName, 2.0);
    }
  }

  private updateDayNightProgression() {
    if (this.sceneMode === 'roundtable_hold') {
      return;
    }
    if (this.sceneMode === 'nightlord_arena') {
      const mid = NIGHTLORD_ARENA_SIZE / 2;
      this.ring = computeRingState('nightlord', this.phaseElapsed, mid, mid);
      return;
    }

    const activeRegion =
      this.dayPhase === 'day1' || this.dayPhase === 'night1' ? this.night1Region : this.night2Region;

    this.ring = computeRingState(this.dayPhase, this.phaseElapsed, activeRegion.x, activeRegion.y);

    if (this.dayPhase === 'day1' && this.ring.phaseTimeLeft <= 0) {
      this.dayPhase = 'night1';
      this.phaseElapsed = 0;
      this.ring = computeRingState('night1', 0, this.night1Region.x, this.night1Region.y);
      if (!this.bossSpawnedNight1) {
        this.bossSpawnedNight1 = true;
        const margit = makeEnemy('margit', this.night1Region.x, this.night1Region.y - 140);
        this.enemies.push(margit);
        soundEngine.playBossAwaken();
        this.trauma = 0.55;
        this.showBanner('NIGHT I FELL', `Margit manifests at ${this.night1Region.name}!`, 4.2);
      }
    } else if (this.dayPhase === 'day2' && this.ring.phaseTimeLeft <= 0) {
      this.dayPhase = 'night2';
      this.phaseElapsed = 0;
      this.ring = computeRingState('night2', 0, this.night2Region.x, this.night2Region.y);
      if (!this.bossSpawnedNight2) {
        this.bossSpawnedNight2 = true;
        const morgott = makeEnemy('morgott', this.night2Region.x, this.night2Region.y - 160);
        this.enemies.push(morgott);
        soundEngine.playBossAwaken();
        this.trauma = 0.68;
        this.showBanner('NIGHT II CRUCIBLE', `Morgott, Grace-Given Shade rises at ${this.night2Region.name}!`, 4.4);
      }
    }
  }

  private updatePlayer(dt: number) {
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.offhandCooldown > 0) this.offhandCooldown = Math.max(0, this.offhandCooldown - dt);
    if (this.rollCooldown > 0) this.rollCooldown = Math.max(0, this.rollCooldown - dt);
    if (this.iframeTimer > 0) this.iframeTimer = Math.max(0, this.iframeTimer - dt);
    if (this.skillCooldown > 0) this.skillCooldown = Math.max(0, this.skillCooldown - dt);
    if (this.flaskAnimTimer > 0) this.flaskAnimTimer = Math.max(0, this.flaskAnimTimer - dt);
    if (this.quickItemCooldown > 0) this.quickItemCooldown = Math.max(0, this.quickItemCooldown - dt);
    if (this.fleshBuffTimer > 0) this.fleshBuffTimer = Math.max(0, this.fleshBuffTimer - dt);
    if (this.crabBuffTimer > 0) this.crabBuffTimer = Math.max(0, this.crabBuffTimer - dt);
    if (this.starlightRegenTimer > 0) this.starlightRegenTimer = Math.max(0, this.starlightRegenTimer - dt);
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }
    if (this.rollBufferTimer > 0) this.rollBufferTimer -= dt;
    if (this.attackBufferTimer > 0) this.attackBufferTimer -= dt;
    if (this.rightAttackBufferTimer > 0) this.rightAttackBufferTimer -= dt;
    if (this.leftMouseDown && this.attackCooldown <= 0 && this.attackTimer <= 0) {
      this.attackBufferTimer = 0.08;
    }
    if (this.rightMouseDown && this.offhandCooldown <= 0 && this.rollTimer <= 0) {
      this.rightAttackBufferTimer = 0.08;
    }

    if (this.rollTimer <= 0 && this.attackTimer <= 0) {
      const tenacityRegen = this.tenacityTimer > 0 ? 1.5 : 1;
      const tranceRegen = this.tranceTimer > 0 ? 1.25 : 1;
      const crabRegen = this.crabBuffTimer > 0 ? 1.25 : 1;
      const stamRate = 34 * this.stats.staminaRegenMult * tenacityRegen * tranceRegen * crabRegen;
      this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + stamRate * dt);
    }
    const hasStarlight =
      this.ownedBoons.some((b) => b.id === 'starlight_crest') ||
      this.equippedRelicIds.includes('starlight_crest');
    const baseFpRegen = hasStarlight ? 3.8 : 1.5;
    const starlightRegen = this.starlightRegenTimer > 0 ? 4.5 : 0;
    const fpRegen = baseFpRegen + starlightRegen + this.getTotalFpRegenBonus();
    this.stats.fp = Math.min(this.stats.maxFp, this.stats.fp + fpRegen * dt);

    // Near Site of Grace: Auto-discover AND replenish HP, FP, Stamina & Flasks to full!
    let inGraceAura = false;
    for (const g of this.graces) {
      if (Math.hypot(g.x - this.playerX, g.y - this.playerY) < 110) {
        inGraceAura = true;
        if (!g.discovered) {
          g.discovered = true;
          this.showBanner('SITE OF GRACE DISCOVERED', `${g.name} · Vitals Restored`, 2.4);
        }
        const neededRestore =
          this.stats.hp < this.stats.maxHp ||
          this.stats.fp < this.stats.maxFp ||
          this.stats.flasks < this.stats.maxFlasks ||
          (this.classId === 'wylder' && !this.sixthSenseReady);
        this.stats.hp = this.stats.maxHp;
        this.stats.ghostHp = this.stats.maxHp;
        this.stats.fp = this.stats.maxFp;
        this.stats.stamina = this.stats.maxStamina;
        this.stats.flasks = this.stats.maxFlasks;
        if (this.classId === 'wylder') {
          this.sixthSenseReady = true;
        }
        if (neededRestore && this.graceRestoreChimeCooldown <= 0) {
          this.graceRestoreChimeCooldown = 1.6;
          soundEngine.playGraceRest();
          this.spawnBurst(g.x, g.y, '#fde047', 14, 90);
          this.spawnFloatingText(this.playerX, this.playerY - 26, 'GRACE RESTORED', '#fde047', false);
        }
        break;
      }
    }
    this.nearGraceRestored = inGraceAura;

    // Entering the Dark Window Portal transitions cleanly into the Nightlord Super Boss scene!
    if (this.nightPortalActive && Math.hypot(this.nightPortalX - this.playerX, this.nightPortalY - this.playerY) < 56) {
      this.enterNightlordArenaScene();
      return;
    }

    // Ground props & drops (weapons, pedestals, and Sacred Flask Seeds) are collected via [F] interaction

    // Night's Tide damage outside ring
    if (this.sceneMode !== 'roundtable_hold' && !isPointInsideSafeRing(this.playerX, this.playerY, this.ring)) {
      this.nightflameTickTimer += dt;
      if (this.nightflameTickTimer >= 0.65) {
        this.nightflameTickTimer = 0;
        const dmg = Math.round(this.ring.nightflameDps * 0.65);
        this.applyPlayerDamage(dmg, true);
        this.spawnBurst(this.playerX, this.playerY, '#6366f1', 6, 60);
      }
    } else {
      this.nightflameTickTimer = 0;
    }

    // Movement vector (WASD)
    let ix = 0;
    let iy = 0;
    if (this.keysHeld.has('KeyW')) iy -= 1;
    if (this.keysHeld.has('KeyS')) iy += 1;
    if (this.keysHeld.has('KeyA')) ix -= 1;
    if (this.keysHeld.has('KeyD')) ix += 1;
    const len = Math.hypot(ix, iy);
    if (len > 0) {
      ix /= len;
      iy /= len;
      if (!this.hasMouseMoved) {
        this.aimAngle = Math.atan2(iy, ix);
        this.facingLeft = ix < 0;
      }
    }

    const dodgeCost = applyGuardianSteelGuardToStamina(20, this.classId, true);
    if (this.rollBufferTimer > 0 && this.rollTimer <= 0 && this.rollCooldown <= 0 && canSpendStamina(this.stats.stamina, dodgeCost)) {
      this.rollBufferTimer = 0;
      this.stats.stamina = Math.max(0, this.stats.stamina - dodgeCost);
      this.attackTimer = 0;
      this.rollTimer = this.classId === 'duchess' ? 0.22 : 0.28;
      this.rollCooldown = this.classId === 'duchess' ? 0.22 : 0.42;
      this.iframeTimer = this.classId === 'duchess' ? 0.24 : 0.25;
      this.rollDirX = len > 0 ? ix : Math.cos(this.aimAngle);
      this.rollDirY = len > 0 ? iy : Math.sin(this.aimAngle);
      this.squashX = 1.24;
      this.squashY = 0.78;
      soundEngine.playRoll();
      this.spawnBurst(this.playerX, this.playerY + 8, this.classId === 'duchess' ? '#c4b5fd' : '#94a3b8', 7, 75);

      if (this.stats.lightningRoll) {
        this.hazards.push({
          id: this.nextEntityId++,
          x: this.playerX,
          y: this.playerY,
          radius: 76,
          timer: 0.14,
          maxTimer: 0.14,
          damage: Math.round(this.stats.baseDamage * 0.9),
          fromPlayer: true,
          kind: 'whirlwind',
          triggered: false,
        });
      }

      if (this.stats.astralRollSlash) {
        const rollAngle = Math.atan2(this.rollDirY, this.rollDirX);
        const effAtk = this.getEffectiveAttackPower();
        this.slashes.push({
          x: this.playerX + this.rollDirX * 18,
          y: this.playerY + this.rollDirY * 18,
          angle: rollAngle,
          reach: 84,
          arc: 1.9,
          color: '#a78bfa',
          life: 0.18,
          maxLife: 0.18,
          lineWidth: 7,
        });
        this.spawnBurst(this.playerX, this.playerY, '#a78bfa', 10, 125);
        for (const e of this.enemies) {
          if (e.state === 'dying') continue;
          if (checkCircleOverlap(this.playerX + this.rollDirX * 24, this.playerY + this.rollDirY * 24, 86, e.x, e.y, e.radius)) {
            this.damageEnemy(e, 0.9, false, 110, 'none', 0, effAtk);
          }
        }
      }
    }

    const attackStamCost = applyGuardianSteelGuardToStamina(14, this.classId, false);
    if (this.attackBufferTimer > 0 && this.rollTimer <= 0 && this.attackTimer <= 0 && this.attackCooldown <= 0) {
      if (canSpendStamina(this.stats.stamina, attackStamCost)) {
        this.attackBufferTimer = 0;
        this.startPrimaryAttack();
      }
    }

    if (this.rightAttackBufferTimer > 0 && this.rollTimer <= 0 && this.offhandCooldown <= 0) {
      this.rightAttackBufferTimer = 0;
      this.performOffhandAction();
    }

    if (this.grappleDash) {
      this.grappleDash.timer -= dt;
      this.iframeTimer = Math.max(this.iframeTimer, 0.12);
      const dx = this.grappleDash.targetX - this.playerX;
      const dy = this.grappleDash.targetY - this.playerY;
      const dist = Math.hypot(dx, dy);
      if (dist > 14 && this.grappleDash.timer > 0) {
        const dashSpd = 760;
        this.playerVx = (dx / dist) * dashSpd;
        this.playerVy = (dy / dist) * dashSpd;
        this.afterimages.push({
          x: this.playerX,
          y: this.playerY,
          life: 0.14,
          maxLife: 0.14,
          facingLeft: this.facingLeft,
        });
      } else {
        this.grappleDash = null;
        this.playerVx = 0;
        this.playerVy = 0;
        const effAtk = this.getEffectiveAttackPower();
        this.slashes.push({
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle,
          reach: 94,
          arc: 2.1,
          color: '#f97316',
          life: 0.22,
          maxLife: 0.22,
          lineWidth: 8,
        });
        this.spawnBurst(this.playerX, this.playerY, '#f97316', 16, 155);
        for (const e of this.enemies) {
          if (e.state !== 'dying' && checkCircleOverlap(this.playerX, this.playerY, 96, e.x, e.y, e.radius)) {
            this.damageEnemy(e, 1.45, false, 200, 'none', 0, effAtk);
          }
        }
      }
    } else if (this.rollTimer > 0) {
      this.rollTimer -= dt;
      const rollSpeed = this.stats.moveSpeed * (this.classId === 'duchess' ? 2.45 : 2.25);
      this.playerVx = this.rollDirX * rollSpeed;
      this.playerVy = this.rollDirY * rollSpeed;
      if (Math.random() < 0.65) {
        this.afterimages.push({
          x: this.playerX,
          y: this.playerY,
          life: 0.16,
          maxLife: 0.16,
          facingLeft: this.facingLeft,
        });
      }
    } else if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      const progress = 1 - this.attackTimer / Math.max(0.01, this.attackDuration);
      if (progress >= 0.22 && progress <= 0.65) {
        this.resolveMeleeSwingHits();
      }
      const lunge = progress < 0.35 ? 110 : 25;
      this.playerVx = Math.cos(this.aimAngle) * lunge;
      this.playerVy = Math.sin(this.aimAngle) * lunge;
    } else {
      const slowMult = (this.flaskAnimTimer > 0 ? 0.55 : 1) * (this.sleepSlowTimer > 0 ? 0.58 : 1);
      const gaitMult = this.isRunning ? 1.34 : 0.86;
      const classBuffMult =
        (this.tranceTimer > 0 ? 1.24 : 1) *
        (this.beastFormTimer > 0 ? 1.18 : 1) *
        (this.stealthTimer > 0 ? 1.15 : 1);
      this.playerVx = ix * this.stats.moveSpeed * gaitMult * slowMult * classBuffMult;
      this.playerVy = iy * this.stats.moveSpeed * gaitMult * slowMult * classBuffMult;
    }

    const prevX = this.playerX;
    const prevY = this.playerY;
    this.playerX += this.playerVx * dt;
    this.playerY += this.playerVy * dt;
    this.resolveObstacleCollisions(true);
    this.walkDist += Math.hypot(this.playerX - prevX, this.playerY - prevY);
  }

  private buildLightningArcPoints(x1: number, y1: number, x2: number, y2: number, segments = 5): Array<{ x: number; y: number }> {
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    for (let s = 1; s < segments; s++) {
      const t = s / segments;
      const jitter = (Math.random() - 0.5) * Math.min(28, len * 0.24);
      pts.push({
        x: x1 + dx * t + nx * jitter,
        y: y1 + dy * t + ny * jitter,
      });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
  }

  private resetPhalanxSet(withBurst: boolean) {
    this.phalanxSlots = [true, true, true, true];
    this.phalanxWarmupTimer = 1.25;
    this.phalanxRespawnTimer = 0;
    this.phalanxFireDelay = 0;
    if (withBurst) {
      for (let i = 0; i < 4; i++) {
        const ang = this.phalanxAngle + (i * Math.PI) / 2;
        const sx = this.playerX + Math.cos(ang) * 34;
        const sy = this.playerY + Math.sin(ang) * 34;
        this.spawnBurst(sx, sy, '#7dd3fc', 5, 65);
      }
    }
  }

  private updatePassives(dt: number) {
    // 1. Carian Glintblade Phalanx: all 4 orbiting glintstone swords spawn together,
    // rotate for a warmup delay, then project sequentially at nearby enemies before respawning as a full set
    if (this.stats.carianPhalanx) {
      this.phalanxAngle = (this.phalanxAngle + dt * 2.65) % (Math.PI * 2);

      const anyActive = this.phalanxSlots.some(Boolean);
      if (!anyActive) {
        this.phalanxRespawnTimer = Math.max(0, this.phalanxRespawnTimer - dt);
        if (this.phalanxRespawnTimer <= 0) {
          this.resetPhalanxSet(true);
        }
      } else if (this.phalanxWarmupTimer > 0) {
        // Let all 4 freshly spawned swords orbit visibly before firing
        this.phalanxWarmupTimer = Math.max(0, this.phalanxWarmupTimer - dt);
      } else {
        if (this.phalanxFireDelay > 0) {
          this.phalanxFireDelay = Math.max(0, this.phalanxFireDelay - dt);
        }

        if (this.phalanxFireDelay <= 0) {
          const readyIdx = this.phalanxSlots.findIndex(Boolean);
          if (readyIdx >= 0) {
            let nearest: EnemyEntity | null = null;
            let bestDistSq = 360 * 360;
            for (const e of this.enemies) {
              if (e.state === 'dying') continue;
              const dSq = (e.x - this.playerX) * (e.x - this.playerX) + (e.y - this.playerY) * (e.y - this.playerY);
              if (dSq < bestDistSq) {
                bestDistSq = dSq;
                nearest = e;
              }
            }
            if (nearest) {
              const orbitAng = this.phalanxAngle + (readyIdx * Math.PI) / 2;
              const sx = this.playerX + Math.cos(orbitAng) * 34;
              const sy = this.playerY + Math.sin(orbitAng) * 34;
              const shotAng = Math.atan2(nearest.y - sy, nearest.x - sx);
              const speed = 520;
              this.projectiles.push({
                id: this.nextEntityId++,
                fromPlayer: true,
                x: sx,
                y: sy,
                vx: Math.cos(shotAng) * speed,
                vy: Math.sin(shotAng) * speed,
                radius: 8,
                damage: Math.max(14, Math.round(this.getEffectiveAttackPower() * 0.72)),
                life: 0.95,
                maxLife: 0.95,
                color: '#38bdf8',
                kind: 'glintstone',
                pierce: 1,
                isSword: true,
              });
              this.spawnBurst(sx, sy, '#7dd3fc', 6, 85);
              this.phalanxSlots[readyIdx] = false;
              this.phalanxFireDelay = 0.24;
              if (!this.phalanxSlots.some(Boolean)) {
                this.phalanxRespawnTimer = 2.6;
              }
            }
          }
        }
      }
    }

    // 2. Dragonbolt Tempest: Electric light arcs around player every 3.0s
    if (this.stats.lightningAura) {
      this.lightningAuraTimer -= dt;
      if (this.lightningAuraTimer <= 0) {
        this.lightningAuraTimer = 3.0;
        const arcCount = 6;
        for (let k = 0; k < arcCount; k++) {
          const ang = (k / arcCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
          const reach = 105 + Math.random() * 55;
          this.lightningArcs.push({
            points: this.buildLightningArcPoints(
              this.playerX,
              this.playerY,
              this.playerX + Math.cos(ang) * reach,
              this.playerY + Math.sin(ang) * reach,
              5
            ),
            life: 0.26,
            maxLife: 0.26,
            color: '#facc15',
          });
        }
        this.spawnBurst(this.playerX, this.playerY, '#facc15', 14, 155);

        const auraDmg = Math.max(14, Math.round(this.getEffectiveAttackPower() * 0.68));
        let struckAny = false;
        for (const e of this.enemies) {
          if (e.state === 'dying') continue;
          if (Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 195 + e.radius) {
            struckAny = true;
            this.lightningArcs.push({
              points: this.buildLightningArcPoints(this.playerX, this.playerY, e.x, e.y, 6),
              life: 0.3,
              maxLife: 0.3,
              color: '#fef08a',
            });
            this.damageEnemy(e, 1.0, false, 60, 'lightning', 36, auraDmg);
          }
        }
        if (struckAny) {
          soundEngine.playCast();
        }
      }
    }

    // 3. Borealis's Mist: Chilling frost aura pulsing every 0.85s
    if (this.stats.frostAura) {
      this.frostAuraTimer -= dt;
      if (this.frostAuraTimer <= 0) {
        this.frostAuraTimer = 0.85;
        for (let k = 0; k < 4; k++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 35 + Math.random() * 65;
          this.spawnBurst(this.playerX + Math.cos(ang) * dist, this.playerY + Math.sin(ang) * dist, '#7dd3fc', 2, 35);
        }
        const mistDmg = Math.max(6, Math.round(this.stats.baseDamage * 0.38));
        for (const e of this.enemies) {
          if (e.state === 'dying') continue;
          if (Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 125 + e.radius) {
            this.damageEnemy(e, 1.0, false, 0, 'frost', 18, mistDmg);
          }
        }
      }
    }

    // 4. Sacred Golden Vow cooldown tick
    if (this.goldenVowCooldown > 0) {
      this.goldenVowCooldown = Math.max(0, this.goldenVowCooldown - dt);
    }

    // 5. Nightfarer Class-Specific Passive & Buff Timers
    if (this.stealthTimer > 0) this.stealthTimer = Math.max(0, this.stealthTimer - dt);
    if (this.resolveTimer > 0) {
      this.resolveTimer = Math.max(0, this.resolveTimer - dt);
      if (this.resolveTimer <= 0) this.resolveStacks = 0;
    }
    if (this.recluseFpGainCooldown > 0) this.recluseFpGainCooldown = Math.max(0, this.recluseFpGainCooldown - dt);
    if (this.tenacityTimer > 0) this.tenacityTimer = Math.max(0, this.tenacityTimer - dt);
    if (this.cursedSwordTimer > 0) this.cursedSwordTimer = Math.max(0, this.cursedSwordTimer - dt);
    if (this.beastFormTimer > 0) this.beastFormTimer = Math.max(0, this.beastFormTimer - dt);
    if (this.immortalTimer > 0) this.immortalTimer = Math.max(0, this.immortalTimer - dt);
    if (this.analyzeBuffTimer > 0) this.analyzeBuffTimer = Math.max(0, this.analyzeBuffTimer - dt);
    if (this.tranceTimer > 0) this.tranceTimer = Math.max(0, this.tranceTimer - dt);

    if (this.classId === 'duchess') {
      this.duchessSampleTimer += dt;
      if (this.duchessSampleTimer >= 0.035) {
        this.duchessSampleTimer = 0;
        this.recordDuchessFrame();
      }
    }

    this.updateAllySpirits(dt);
  }

  private recordDuchessFrame() {
    const wep = this.getActiveWeapon();
    this.duchessHistory.push({
      t: this.elapsedSeconds,
      x: this.playerX,
      y: this.playerY,
      aimAngle: this.aimAngle,
      facingLeft: this.facingLeft,
      walkStep: Math.floor(this.walkDist / 20) % 2 === 1,
      rolling: this.rollTimer > 0,
      weaponType: wep.weaponType,
      accentColor: wep.accentColor,
    });
    const cutoff = this.elapsedSeconds - 3.2;
    while (this.duchessHistory.length > 0 && this.duchessHistory[0].t < cutoff) {
      this.duchessHistory.shift();
    }
    if (this.duchessHistory.length > 100) {
      this.duchessHistory.shift();
    }
  }

  private recordDuchessAttack(reach: number, arc: number, weaponDef: WeaponDef, isRanged: boolean) {
    if (this.classId !== 'duchess') return;
    this.recordDuchessFrame();
    this.duchessAttackHistory.push({
      t: this.elapsedSeconds,
      x: this.playerX,
      y: this.playerY,
      angle: this.aimAngle,
      reach,
      arc,
      weaponType: weaponDef.weaponType,
      accentColor: weaponDef.accentColor,
      isRanged,
      comboStep: this.comboStep,
    });
    const cutoff = this.elapsedSeconds - 3.2;
    while (this.duchessAttackHistory.length > 0 && this.duchessAttackHistory[0].t < cutoff) {
      this.duchessAttackHistory.shift();
    }
  }

  private spawnAllySpirit(kind: AllySpiritKind, x: number, y: number, life = 28) {
    const baseAtk = Math.max(12, Math.round(this.getEffectiveAttackPower() * 0.72));
    const specs: Record<AllySpiritKind, { name: string; hp: number; dmgMult: number; speed: number; radius: number }> = {
      helen: { name: 'Helen, Page Duelist', hp: 140, dmgMult: 0.85, speed: 215, radius: 13 },
      frederick: { name: 'Frederick, Pumpkin Brute', hp: 240, dmgMult: 1.35, speed: 155, radius: 17 },
      sebastian: { name: 'Sebastian, Spirit Warden', hp: 180, dmgMult: 1.05, speed: 120, radius: 16 },
      ghost: { name: 'Risen Shade', hp: 90, dmgMult: 0.65, speed: 195, radius: 12 },
    };
    const spec = specs[kind];
    if (kind !== 'ghost') {
      this.allySpirits = this.allySpirits.filter((s) => s.kind !== kind);
    } else {
      const ghosts = this.allySpirits.filter((s) => s.kind === 'ghost');
      if (ghosts.length >= 3) {
        const oldestId = ghosts[0].id;
        this.allySpirits = this.allySpirits.filter((s) => s.id !== oldestId);
      }
    }

    this.allySpirits.push({
      id: this.nextEntityId++,
      kind,
      name: spec.name,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: spec.radius,
      hp: spec.hp,
      maxHp: spec.hp,
      damage: Math.max(8, Math.round(baseAtk * spec.dmgMult)),
      speed: spec.speed,
      life,
      maxLife: life,
      attackCooldown: 0.25,
      facingLeft: false,
      enragedTimer: this.immortalTimer > 0 ? 6.0 : 0,
    });
    this.spawnBurst(x, y, kind === 'ghost' ? '#a5b4fc' : '#38bdf8', 16, 115);
  }

  private updateAllySpirits(dt: number) {
    const worldSize = this.getActiveWorldSize();
    for (let i = this.allySpirits.length - 1; i >= 0; i--) {
      const s = this.allySpirits[i];
      if (this.immortalTimer > 0) {
        s.hp = Math.min(s.maxHp, s.hp + 8 * dt);
      } else {
        s.life -= dt;
      }
      if (s.attackCooldown > 0) s.attackCooldown = Math.max(0, s.attackCooldown - dt);
      if (s.enragedTimer > 0) s.enragedTimer = Math.max(0, s.enragedTimer - dt);
      if (s.life <= 0 || s.hp <= 0) {
        this.spawnBurst(s.x, s.y, '#7dd3fc', 10, 80);
        this.allySpirits.splice(i, 1);
        continue;
      }

      // Pick nearest non-dying enemy within 440px
      let target: EnemyEntity | null = null;
      let bestSq = 440 * 440;
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        const dSq = (e.x - s.x) * (e.x - s.x) + (e.y - s.y) * (e.y - s.y);
        if (dSq < bestSq) {
          bestSq = dSq;
          target = e;
        }
      }

      if (target) {
        const dx = target.x - s.x;
        const dy = target.y - s.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const enragedMult = s.enragedTimer > 0 ? 1.35 : 1;
        s.facingLeft = dx < 0;

        if (s.kind === 'sebastian') {
          if (dist < 130) {
            s.vx = (-dx / dist) * s.speed;
            s.vy = (-dy / dist) * s.speed;
          } else if (dist > 250) {
            s.vx = (dx / dist) * s.speed;
            s.vy = (dy / dist) * s.speed;
          } else {
            s.vx *= 0.85;
            s.vy *= 0.85;
          }
          if (s.attackCooldown <= 0 && dist < 390) {
            s.attackCooldown = s.enragedTimer > 0 ? 0.72 : 1.05;
            const ang = Math.atan2(dy, dx);
            this.projectiles.push({
              id: this.nextEntityId++,
              fromPlayer: true,
              x: s.x + Math.cos(ang) * 14,
              y: s.y + Math.sin(ang) * 14,
              vx: Math.cos(ang) * 460,
              vy: Math.sin(ang) * 460,
              radius: 9,
              damage: Math.round(s.damage * enragedMult),
              life: 0.95,
              maxLife: 0.95,
              color: '#93c5fd',
              kind: 'spirit_beam',
              statusKind: 'holy',
              statusBuildup: 18,
              pierce: 2,
            });
            this.spawnBurst(s.x, s.y, '#93c5fd', 6, 75);
          }
        } else {
          const desiredRange = target.radius + s.radius + 18;
          if (dist > desiredRange) {
            s.vx = (dx / dist) * s.speed * enragedMult;
            s.vy = (dy / dist) * s.speed * enragedMult;
          } else {
            s.vx *= 0.8;
            s.vy *= 0.8;
            if (s.attackCooldown <= 0) {
              s.attackCooldown = (s.kind === 'helen' ? 0.58 : s.kind === 'frederick' ? 1.1 : 0.85) / enragedMult;
              const ang = Math.atan2(dy, dx);
              this.slashes.push({
                x: s.x,
                y: s.y,
                angle: ang,
                reach: s.kind === 'frederick' ? 68 : 48,
                arc: s.kind === 'frederick' ? 2.1 : 1.5,
                color: s.enragedTimer > 0 ? '#fde047' : '#7dd3fc',
                life: 0.16,
                maxLife: 0.16,
                lineWidth: 5,
              });
              this.damageEnemy(
                target,
                enragedMult,
                false,
                s.kind === 'frederick' ? 160 : 80,
                s.kind === 'ghost' ? 'frost' : 'none',
                s.kind === 'ghost' ? 14 : 0,
                s.damage
              );
            }
          }
        }
      } else {
        // Follow player at a comfortable offset
        const idxOffset = (i % 5) * 1.25;
        const followX = this.playerX + Math.cos(idxOffset + this.elapsedSeconds * 0.6) * 58;
        const followY = this.playerY + Math.sin(idxOffset + this.elapsedSeconds * 0.6) * 58;
        const dx = followX - s.x;
        const dy = followY - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 22) {
          s.facingLeft = dx < 0;
          s.vx = (dx / dist) * Math.max(s.speed, this.stats.moveSpeed * 1.05);
          s.vy = (dy / dist) * Math.max(s.speed, this.stats.moveSpeed * 1.05);
        } else {
          s.vx *= 0.82;
          s.vy *= 0.82;
        }
      }

      s.x = Math.max(36, Math.min(worldSize - 36, s.x + s.vx * dt));
      s.y = Math.max(36, Math.min(worldSize - 36, s.y + s.vy * dt));
    }
  }

  private grantWeapon(weaponId: string, upgradeLevel = 0, allowDuplicateFromGround = false) {
    const wep = WEAPONS[weaponId];
    if (!wep) return;

    // For fresh boss/pedestal copies when not explicitly picked up from a dropped item, convert duplicate to Stones + Runes
    if (!allowDuplicateFromGround) {
      const rightMatch = this.rightHandSlots.findIndex((w) => w?.defId === weaponId);
      if (rightMatch >= 0) {
        this.activeRightIndex = rightMatch;
        this.stats.runes += 150;
        this.smithingStones += 1;
        soundEngine.playRunePickup();
        this.showBanner(`${wep.name.toUpperCase()}`, 'Duplicate Armament · +150 Runes & +1 Smithing Stone', 2.4);
        this.emitHud();
        return;
      }
      const leftMatch = this.leftHandSlots.findIndex((w) => w?.defId === weaponId);
      if (leftMatch >= 0) {
        this.activeLeftIndex = leftMatch;
        this.stats.runes += 150;
        this.smithingStones += 1;
        soundEngine.playRunePickup();
        this.showBanner(`${wep.name.toUpperCase()}`, 'Duplicate Armament · +150 Runes & +1 Smithing Stone', 2.4);
        this.emitHud();
        return;
      }
    }

    const inst: WeaponInstance = {
      uid: `w_${this.nextWeaponUid++}`,
      defId: weaponId,
      upgradeLevel,
    };

    const preferRight = wep.isShield || (Boolean(wep.rangedBolt) && this.classId !== 'recluse');
    let placedHand: 'right' | 'left' | null = null;

    if (preferRight) {
      const emptyR = this.rightHandSlots.findIndex((w) => w === null);
      if (emptyR >= 0) {
        this.rightHandSlots[emptyR] = inst;
        this.activeRightIndex = emptyR;
        placedHand = 'right';
      } else {
        const emptyL = this.leftHandSlots.findIndex((w) => w === null);
        if (emptyL >= 0) {
          this.leftHandSlots[emptyL] = inst;
          this.activeLeftIndex = emptyL;
          placedHand = 'left';
        }
      }
    } else {
      const emptyL = this.leftHandSlots.findIndex((w) => w === null);
      if (emptyL >= 0) {
        this.leftHandSlots[emptyL] = inst;
        this.activeLeftIndex = emptyL;
        placedHand = 'left';
      } else {
        const emptyR = this.rightHandSlots.findIndex((w) => w === null);
        if (emptyR >= 0) {
          this.rightHandSlots[emptyR] = inst;
          this.activeRightIndex = emptyR;
          placedHand = 'right';
        }
      }
    }

    let replacedName: string | null = null;
    if (!placedHand) {
      // All 6 limited slots are full: swap lowest-rarity slot and drop the replaced weapon cleanly on the ground!
      const rarityRank: Record<string, number> = { common: 0, rare: 1, epic: 2, legendary: 3 };
      const targetHand: 'right' | 'left' = preferRight ? 'right' : 'left';
      const targetArr = targetHand === 'right' ? this.rightHandSlots : this.leftHandSlots;
      let replaceIdx = targetHand === 'right' ? this.activeRightIndex : this.activeLeftIndex;
      let lowestRank = 99;
      targetArr.forEach((slotInst, i) => {
        if (!slotInst) return;
        const r = rarityRank[WEAPONS[slotInst.defId]?.rarity ?? 'common'] ?? 0;
        if (r < lowestRank) {
          lowestRank = r;
          replaceIdx = i;
        }
      });
      const oldInst = targetArr[replaceIdx];
      const oldDef = oldInst ? WEAPONS[oldInst.defId] : null;
      replacedName = oldDef ? `${oldDef.name}${oldInst!.upgradeLevel > 0 ? ` +${oldInst!.upgradeLevel}` : ''}` : null;
      if (oldInst && oldDef) {
        this.lootNodes.push({
          id: `drop_${this.nextEntityId++}`,
          x: this.playerX + 28,
          y: this.playerY + 26,
          kind: 'dropped_weapon',
          weaponId: oldInst.defId,
          upgradeLevel: oldInst.upgradeLevel,
          collected: false,
          label: `${replacedName} (${RARITY_COLORS[oldDef.rarity].label})`,
        });
      }
      targetArr[replaceIdx] = inst;
      if (targetHand === 'right') this.activeRightIndex = replaceIdx;
      else this.activeLeftIndex = replaceIdx;
      placedHand = targetHand;
    }

    const atk = computeWeaponEffectiveAttack(this.stats.baseDamage, wep, upgradeLevel);
    const rarityLabel = RARITY_COLORS[wep.rarity].label.toUpperCase();
    const upgradeTag = upgradeLevel > 0 ? ` +${upgradeLevel}` : '';
    soundEngine.playGraceRest();
    this.spawnBurst(this.playerX, this.playerY, RARITY_COLORS[wep.rarity].border, 22, 150);
    this.showBanner(
      `${rarityLabel} ARMAMENT · ${wep.name.toUpperCase()}${upgradeTag}`,
      replacedName
        ? `Placed in ${placedHand.toUpperCase()} Hand (Dropped ${replacedName}) · ATK ${atk}`
        : `Added to ${placedHand.toUpperCase()} Hand · ATK ${atk} · ${wep.passiveBonus}`,
      3.4
    );
    this.emitHud();
  }

  private performOffhandAction() {
    const right = this.getActiveRightPair();
    if (!right || this.offhandCooldown > 0 || this.rollTimer > 0) return;

    const effAtk = computeWeaponEffectiveAttack(this.stats.baseDamage, right.def, right.inst.upgradeLevel);
    const sameClass = this.isSameClassPowerstanceNow();
    const left = this.getActiveLeftPair();

    if (right.def.isShield) {
      const shieldCost = applyGuardianSteelGuardToStamina(14, this.classId, false);
      if (!canSpendStamina(this.stats.stamina, shieldCost)) return;
      this.stats.stamina = Math.max(0, this.stats.stamina - shieldCost);
      this.offhandCooldown = 0.72 * (this.tranceTimer > 0 ? 0.75 : 1);
      this.iframeTimer = Math.max(this.iframeTimer, 0.34);
      soundEngine.playSkill();

      const reach = 74;
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach,
        arc: 2.1,
        color: right.def.accentColor,
        life: 0.2,
        maxLife: 0.2,
      });
      this.spawnBurst(
        this.playerX + Math.cos(this.aimAngle) * 26,
        this.playerY + Math.sin(this.aimAngle) * 26,
        right.def.accentColor,
        14,
        125
      );

      for (const proj of this.projectiles) {
        if (!proj.fromPlayer && Math.hypot(proj.x - this.playerX, proj.y - this.playerY) < 95) {
          proj.fromPlayer = true;
          proj.vx *= -1.35;
          proj.vy *= -1.35;
          proj.color = right.def.accentColor;
        }
      }

      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        if (checkArcHit(this.playerX, this.playerY, this.aimAngle, reach + 8, 1.15, e.x, e.y, e.radius)) {
          this.damageEnemy(e, 1.15, false, 240, right.def.statusKind, right.def.statusBuildup, effAtk);
          if (!e.isBoss) {
            e.state = 'staggered';
            e.stateTimer = 0.55;
          }
        }
      }
      return;
    }

    if (right.def.rangedBolt) {
      const isBow = right.def.weaponType === 'bow';
      if (isBow) {
        const bowStamCost = applyGuardianSteelGuardToStamina(10, this.classId, false);
        if (!canSpendStamina(this.stats.stamina, bowStamCost)) return;
        this.stats.stamina = Math.max(0, this.stats.stamina - bowStamCost);
        this.offhandCooldown = 0.38 * right.def.cooldownMult * (this.tranceTimer > 0 ? 0.72 : 1);
        soundEngine.playBowLoose(sameClass || right.def.id === 'lion_greatbow');
        const offsets = sameClass ? [-0.16, 0, 0.16] : [0];
        const isGreatbow = right.def.id === 'lion_greatbow';
        const speed = isGreatbow ? 740 : sameClass ? 680 : 640;
        for (const off of offsets) {
          const ang = this.aimAngle + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            x: this.playerX + Math.cos(ang) * 18,
            y: this.playerY + Math.sin(ang) * 18,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            radius: isGreatbow ? 10 : 6,
            damage: Math.round(effAtk * (sameClass ? 0.92 : 0.95)),
            life: 1.1,
            maxLife: 1.1,
            color: right.def.accentColor,
            kind: 'arrow',
            statusKind: right.def.statusKind,
            statusBuildup: right.def.statusBuildup,
            pierce: isGreatbow ? 3 : 2,
          });
        }
        this.recordDuchessAttack(165, 0.9, right.def, true);
        return;
      }

      if (this.stats.fp < 6) return;
      this.stats.fp -= 6;
      this.offhandCooldown = 0.45 * right.def.cooldownMult * (this.tranceTimer > 0 ? 0.72 : 1);
      soundEngine.playCast();
      const offsets = sameClass ? [-0.2, 0, 0.2] : [-0.09, 0.09];
      for (const off of offsets) {
        const ang = this.aimAngle + off;
        const speed = sameClass ? 520 : 470;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: this.playerX + Math.cos(ang) * 18,
          y: this.playerY + Math.sin(ang) * 18,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: sameClass ? 10 : 7,
          damage: Math.round(effAtk * (sameClass ? 0.96 : 0.78)),
          life: 0.92,
          maxLife: 0.92,
          color: right.def.accentColor,
          kind: 'glintstone',
          statusKind: right.def.statusKind,
          statusBuildup: right.def.statusBuildup,
          pierce: sameClass ? 2 : 1,
        });
      }
      if (sameClass) {
        this.spawnBurst(this.playerX, this.playerY, right.def.accentColor, 14, 140);
      }
      this.recordDuchessAttack(145, 0.9, right.def, true);
      return;
    }

    // Off-hand strike (or Mega Powerstance Cross-Cleave when matching class!)
    const stamCost = applyGuardianSteelGuardToStamina(sameClass ? 16 : 12, this.classId, false);
    if (!canSpendStamina(this.stats.stamina, stamCost)) return;
    this.stats.stamina = Math.max(0, this.stats.stamina - stamCost);
    this.offhandCooldown = (sameClass ? 0.5 : 0.44) * right.def.cooldownMult * (this.tranceTimer > 0 ? 0.72 : 1);
    soundEngine.playSwing(sameClass);
    const baseReach = NIGHTFARERS[this.classId].attackReach * right.def.reachMult;
    const baseArc = NIGHTFARERS[this.classId].attackArcRad * right.def.arcMult;
    const reach = sameClass ? baseReach * 1.34 : baseReach;
    const arc = sameClass ? baseArc * 1.38 : baseArc;

    if (sameClass) {
      // Big X-Slash Powerstance Cross Animation
      this.slashes.push(
        {
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle - 0.24,
          reach,
          arc,
          color: right.def.accentColor,
          life: 0.24,
          maxLife: 0.24,
          lineWidth: 10,
          powerstance: true,
        },
        {
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle + 0.24,
          reach: reach * 1.04,
          arc,
          color: left.def.accentColor,
          life: 0.24,
          maxLife: 0.24,
          lineWidth: 10,
          powerstance: true,
        },
        {
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle,
          reach: reach * 1.12,
          arc: arc * 1.08,
          color: '#fde047',
          life: 0.2,
          maxLife: 0.2,
          lineWidth: 5,
          powerstance: true,
        }
      );
      this.spawnBurst(
        this.playerX + Math.cos(this.aimAngle) * (reach * 0.55),
        this.playerY + Math.sin(this.aimAngle) * (reach * 0.55),
        '#fde047',
        16,
        160
      );
      this.trauma = Math.min(1, this.trauma + 0.24);
      this.squashX = 1.28;
      this.squashY = 0.78;
    } else {
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach,
        arc,
        color: right.def.accentColor,
        life: 0.16,
        maxLife: 0.16,
      });
    }

    const totalAtk = sameClass ? Math.round((effAtk + this.getEffectiveAttackPower()) * 0.65) : effAtk;
    this.recordDuchessAttack(reach, arc, right.def, false);
    for (const e of this.enemies) {
      if (e.state === 'dying') continue;
      if (checkArcHit(this.playerX, this.playerY, this.aimAngle, reach, arc * 0.62, e.x, e.y, e.radius)) {
        this.damageEnemy(
          e,
          sameClass ? 1.48 : 1.08,
          !sameClass,
          sameClass ? 210 : 130,
          right.def.statusKind,
          sameClass ? Math.round(right.def.statusBuildup * 1.35) : right.def.statusBuildup,
          totalAtk
        );
      }
    }
  }

  private startPrimaryAttack() {
    const cfg = NIGHTFARERS[this.classId];
    const equippedLeft = this.getEquippedLeftPairOrNull();
    const effectiveAtk = this.getEffectiveAttackPower();

    // Unarmed jab when active Left-Hand slot (L1/L2/L3) is empty
    if (!equippedLeft && this.beastFormTimer <= 0) {
      const bareCost = applyGuardianSteelGuardToStamina(10, this.classId, false);
      this.stats.stamina = Math.max(0, this.stats.stamina - bareCost);
      this.comboStep = (this.comboStep % 3) + 1;
      this.comboResetTimer = 0.7;
      this.attackHitIds.clear();
      this.attackDuration = 0.16;
      this.attackTimer = 0.16;
      this.attackCooldown = 0.22;
      soundEngine.playSwing(false);
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach: 46,
        arc: 1.15,
        color: '#cbd5e1',
        life: 0.14,
        maxLife: 0.14,
        lineWidth: 3,
      });
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        if (checkArcHit(this.playerX, this.playerY, this.aimAngle, 48, 1.2, e.x, e.y, e.radius)) {
          this.damageEnemy(e, 1.0, false, 95, 'none', 0, effectiveAtk);
        }
      }
      return;
    }

    const left = equippedLeft || this.getActiveLeftPair();
    const wep = left.def;
    const right = this.getActiveRightPair();
    const sameClass = this.isSameClassPowerstanceNow();

    if (wep.isShield) {
      const shieldCost = applyGuardianSteelGuardToStamina(14, this.classId, false);
      this.stats.stamina = Math.max(0, this.stats.stamina - shieldCost);
      this.attackCooldown = 0.65 * (this.tranceTimer > 0 ? 0.75 : 1);
      this.iframeTimer = Math.max(this.iframeTimer, 0.34);
      soundEngine.playSkill();
      const reach = 74;
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach,
        arc: 2.1,
        color: wep.accentColor,
        life: 0.2,
        maxLife: 0.2,
      });
      this.spawnBurst(
        this.playerX + Math.cos(this.aimAngle) * 26,
        this.playerY + Math.sin(this.aimAngle) * 26,
        wep.accentColor,
        14,
        125
      );
      for (const proj of this.projectiles) {
        if (!proj.fromPlayer && Math.hypot(proj.x - this.playerX, proj.y - this.playerY) < 95) {
          proj.fromPlayer = true;
          proj.vx *= -1.35;
          proj.vy *= -1.35;
          proj.color = wep.accentColor;
        }
      }
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        if (checkArcHit(this.playerX, this.playerY, this.aimAngle, reach + 8, 1.15, e.x, e.y, e.radius)) {
          this.damageEnemy(e, 1.15, false, 240, wep.statusKind, wep.statusBuildup, effectiveAtk);
          if (!e.isBoss) {
            e.state = 'staggered';
            e.stateTimer = 0.55;
          }
        }
      }
      return;
    }

    const primaryStamCost = applyGuardianSteelGuardToStamina(14, this.classId, false);
    this.stats.stamina = Math.max(0, this.stats.stamina - primaryStamCost);
    this.comboStep = (this.comboStep % 3) + 1;
    this.comboResetTimer = 0.85;
    this.attackHitIds.clear();

    const cadenceMult = this.tranceTimer > 0 ? 0.72 : 1;

    if (this.beastFormTimer > 0) {
      // Crucible Beast Ultimate Form: Sweeping primal beast claws + shockwave!
      const isFinisher = this.comboStep === 3;
      this.attackDuration = 0.22;
      this.attackTimer = 0.22;
      this.attackCooldown = 0.24;
      soundEngine.playSwing(true);
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach: isFinisher ? 118 : 102,
        arc: 2.35,
        color: isFinisher ? '#f97316' : '#f59e0b',
        life: 0.22,
        maxLife: 0.22,
        lineWidth: 9,
        powerstance: true,
      });
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: this.playerX + Math.cos(this.aimAngle) * 20,
        y: this.playerY + Math.sin(this.aimAngle) * 20,
        vx: Math.cos(this.aimAngle) * 460,
        vy: Math.sin(this.aimAngle) * 460,
        radius: 14,
        damage: Math.round(effectiveAtk * (isFinisher ? 1.3 : 0.95)),
        life: 0.55,
        maxLife: 0.55,
        color: '#f59e0b',
        kind: 'beast_wave',
        statusKind: 'bleed',
        statusBuildup: 28,
        pierce: 3,
      });
      this.squashX = 1.25;
      this.squashY = 0.8;
      this.maybeSpawnEchoBlade();
      return;
    }

    if (wep.rangedBolt) {
      const isBow = wep.weaponType === 'bow';
      const isGreatbow = wep.id === 'lion_greatbow';
      this.attackDuration = 0.22 * cadenceMult;
      this.attackTimer = this.attackDuration;
      this.attackCooldown = 0.28 * wep.cooldownMult * cadenceMult;
      if (isBow) {
        soundEngine.playBowLoose(sameClass || this.comboStep === 3 || isGreatbow);
      } else {
        soundEngine.playCast();
      }
      const speed = isBow ? (isGreatbow ? 740 : sameClass ? 690 : 640) : sameClass ? 540 : 490;
      const spread = sameClass
        ? this.comboStep === 3
          ? [-0.21, -0.07, 0.07, 0.21]
          : [-0.1, 0.1]
        : this.comboStep === 3
        ? [-0.11, 0, 0.11]
        : [0];
      for (const offset of spread) {
        const ang = this.aimAngle + offset;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: this.playerX + Math.cos(ang) * 18,
          y: this.playerY + Math.sin(ang) * 18,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: isBow ? (isGreatbow ? 10 : 6) : sameClass ? 10 : wep.rarity === 'epic' || wep.rarity === 'legendary' ? 9 : 7,
          damage: Math.round(effectiveAtk * (sameClass ? 0.94 : this.comboStep === 3 ? 0.92 : 1.0)),
          life: isBow ? 1.15 : 0.95,
          maxLife: isBow ? 1.15 : 0.95,
          color: wep.accentColor,
          kind: isBow ? 'arrow' : 'glintstone',
          statusKind: wep.statusKind,
          statusBuildup: wep.statusBuildup,
          pierce: isGreatbow ? 3 : isBow || sameClass || wep.id === 'lusats_staff' ? 2 : 1,
        });
      }
      if (!isBow && sameClass) {
        this.spawnBurst(this.playerX, this.playerY, wep.accentColor, 12, 130);
      }
      this.squashX = 0.88;
      this.squashY = 1.14;
      this.recordDuchessAttack(isBow ? 165 : 145, 0.9, wep, true);
      this.maybeSpawnEchoBlade();
      return;
    }

    const isFinisher = this.comboStep === 3;
    this.attackDuration = (isFinisher ? 0.28 : 0.2) * wep.cooldownMult * cadenceMult;
    this.attackTimer = this.attackDuration;
    this.attackCooldown = (isFinisher ? 0.34 : 0.22) * wep.cooldownMult * cadenceMult;
    soundEngine.playSwing(isFinisher || sameClass);

    const baseReach = cfg.attackReach * wep.reachMult + (isFinisher ? 12 : 0);
    const baseArc = cfg.attackArcRad * wep.arcMult;
    const reach = sameClass ? baseReach * 1.38 : baseReach;
    const arc = sameClass ? baseArc * 1.42 : baseArc;

    if (sameClass && right) {
      // Colossal / Same-Class Mega Powerstance Animation: twin huge crossed arcs + golden outer shockwave
      this.slashes.push(
        {
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle - 0.22,
          reach,
          arc,
          color: isFinisher ? '#facc15' : wep.accentColor,
          life: 0.25,
          maxLife: 0.25,
          lineWidth: 10,
          powerstance: true,
        },
        {
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle + 0.22,
          reach: reach * 0.96,
          arc: arc * 1.05,
          color: right.def.accentColor,
          life: 0.23,
          maxLife: 0.23,
          lineWidth: 9,
          powerstance: true,
        },
        {
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle,
          reach: reach * 1.12,
          arc: arc * 1.1,
          color: '#fef08a',
          life: 0.2,
          maxLife: 0.2,
          lineWidth: 5,
          powerstance: true,
        }
      );
      this.spawnBurst(
        this.playerX + Math.cos(this.aimAngle) * (reach * 0.55),
        this.playerY + Math.sin(this.aimAngle) * (reach * 0.55),
        wep.accentColor,
        14,
        165
      );
      this.trauma = Math.min(1, this.trauma + 0.22);
      this.squashX = 1.28;
      this.squashY = 0.78;
    } else {
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach,
        arc,
        color: isFinisher ? '#facc15' : wep.accentColor,
        life: 0.16,
        maxLife: 0.16,
      });
      if (this.isPowerstancingNow() && right) {
        this.slashes.push({
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle + 0.16,
          reach: reach * 0.88,
          arc: arc * 0.9,
          color: right.def.accentColor,
          life: 0.14,
          maxLife: 0.14,
        });
      }
      this.squashX = 1.18;
      this.squashY = 0.86;
    }

    this.recordDuchessAttack(reach, arc, wep, false);
    this.maybeSpawnEchoBlade();

    if (
      (isFinisher || (sameClass && (wep.weaponType === 'colossal' || wep.weaponType === 'greatsword' || wep.weaponType === 'katana'))) &&
      (sameClass ||
        wep.id === 'moonveil' ||
        wep.id === 'golden_order_blade' ||
        wep.id === 'dark_moon_greatsword' ||
        wep.id === 'sacred_relic_sword' ||
        wep.id === 'blasphemous_blade' ||
        wep.id === 'maliketh_black_blade' ||
        wep.id === 'ruins_greatsword' ||
        wep.id === 'starscourge_greatsword' ||
        wep.id === 'reduvia' ||
        wep.id === 'frozen_needle')
    ) {
      const ang = this.aimAngle;
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: this.playerX + Math.cos(ang) * 24,
        y: this.playerY + Math.sin(ang) * 24,
        vx: Math.cos(ang) * 440,
        vy: Math.sin(ang) * 440,
        radius: sameClass ? 15 : 12,
        damage: Math.round(effectiveAtk * (sameClass ? 1.05 : 0.92)),
        life: 0.78,
        maxLife: 0.78,
        color: wep.accentColor,
        kind: 'holy_wave',
        statusKind: wep.statusKind,
        statusBuildup: wep.statusBuildup,
        pierce: 3,
      });
    }
  }

  private maybeSpawnEchoBlade() {
    if (!this.stats.bladeEcho) return;
    const ang = this.aimAngle;
    this.projectiles.push({
      id: this.nextEntityId++,
      fromPlayer: true,
      x: this.playerX + Math.cos(ang) * 20,
      y: this.playerY + Math.sin(ang) * 20,
      vx: Math.cos(ang) * 390,
      vy: Math.sin(ang) * 390,
      radius: 9,
      damage: Math.round(this.getEffectiveAttackPower() * 0.55),
      life: 0.65,
      maxLife: 0.65,
      color: '#93c5fd',
      kind: 'echo_blade',
      pierce: 2,
    });
  }

  private resolveMeleeSwingHits() {
    const cfg = NIGHTFARERS[this.classId];
    const left = this.getActiveLeftPair();
    const wep = left.def;
    const inBeastForm = this.beastFormTimer > 0;
    if (!inBeastForm && (wep.rangedBolt || wep.isShield)) return;
    const isFinisher = this.comboStep === 3;
    const sameClass = this.isSameClassPowerstanceNow();
    const baseReach = inBeastForm ? 104 + (isFinisher ? 18 : 0) : cfg.attackReach * wep.reachMult + (isFinisher ? 12 : 0);
    const reach = sameClass && !inBeastForm ? baseReach * 1.38 : baseReach;
    const halfArc = inBeastForm ? 1.18 : cfg.attackArcRad * wep.arcMult * (sameClass ? 0.8 : 0.58);
    const baseMult = isFinisher ? 1.42 : this.comboStep === 2 ? 1.12 : 1.0;
    const comboMult = (sameClass && !inBeastForm ? baseMult * 1.28 : baseMult) * (inBeastForm ? 1.25 : 1);
    const effectiveAtk = this.getEffectiveAttackPower();
    const powerstanceRight = !inBeastForm && this.isPowerstancingNow() ? this.getActiveRightPair() : null;

    for (const e of this.enemies) {
      if (e.state === 'dying' || this.attackHitIds.has(e.id)) continue;
      if (Math.abs(e.x - this.playerX) > reach + e.radius + 14 || Math.abs(e.y - this.playerY) > reach + e.radius + 14) {
        continue;
      }
      if (checkArcHit(this.playerX, this.playerY, this.aimAngle, reach, halfArc, e.x, e.y, e.radius)) {
        this.attackHitIds.add(e.id);
        this.damageEnemy(
          e,
          comboMult,
          !isFinisher && !sameClass && !inBeastForm,
          inBeastForm || sameClass ? 210 : 145,
          inBeastForm ? 'bleed' : wep.statusKind,
          inBeastForm ? 30 : sameClass ? Math.round(wep.statusBuildup * 1.25) : wep.statusBuildup,
          effectiveAtk
        );
        if (powerstanceRight && powerstanceRight.def.statusKind !== 'none' && e.hp > 0) {
          this.damageEnemy(
            e,
            sameClass ? 0.24 : 0.16,
            false,
            0,
            powerstanceRight.def.statusKind,
            Math.round(powerstanceRight.def.statusBuildup * (sameClass ? 0.9 : 0.65)),
            effectiveAtk
          );
        }
      }
    }
  }

  private performSkill() {
    const cfg = NIGHTFARERS[this.classId];
    const wep = this.getActiveWeapon();
    const effectiveAtk = this.getEffectiveAttackPower();
    if (this.skillCooldown > 0 || this.stats.fp < cfg.skillFpCost) return;

    this.stats.fp -= cfg.skillFpCost;
    this.skillCooldown = cfg.skillCooldown * this.stats.skillCooldownMult;
    soundEngine.playSkill();

    if (this.classId === 'wylder') {
      // Claw Shot: Fires grappling hook that pulls light enemies in or dashes Wylder toward heavy targets
      const ang = this.aimAngle;
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: this.playerX + Math.cos(ang) * 18,
        y: this.playerY + Math.sin(ang) * 18,
        vx: Math.cos(ang) * 780,
        vy: Math.sin(ang) * 780,
        radius: 12,
        damage: Math.round(effectiveAtk * 1.15),
        life: 0.44,
        maxLife: 0.44,
        color: '#f97316',
        kind: 'grapple_hook',
        statusKind: wep.statusKind,
        statusBuildup: wep.statusBuildup,
        pierce: 1,
      });
      this.slashes.push({
        x: this.playerX + Math.cos(ang) * 28,
        y: this.playerY + Math.sin(ang) * 28,
        angle: ang,
        reach: 82,
        arc: 1.4,
        color: '#f97316',
        life: 0.2,
        maxLife: 0.2,
      });
      this.spawnBurst(this.playerX, this.playerY, '#f97316', 14, 130);
    } else if (this.classId === 'guardian') {
      // Whirlwind: Sweeping wind AoE knocking back & disrupting enemies + deflecting projectiles
      this.hazards.push({
        id: this.nextEntityId++,
        x: this.playerX,
        y: this.playerY,
        radius: 118,
        timer: 0.18,
        maxTimer: 0.18,
        damage: Math.round(effectiveAtk * 1.45),
        fromPlayer: true,
        kind: 'whirlwind',
        triggered: false,
      });
      for (const proj of this.projectiles) {
        if (!proj.fromPlayer && Math.hypot(proj.x - this.playerX, proj.y - this.playerY) < 130) {
          proj.fromPlayer = true;
          proj.vx *= -1.35;
          proj.vy *= -1.35;
          proj.color = '#facc15';
        }
      }
      for (const e of this.enemies) {
        if (e.state !== 'dying' && !e.isBoss && checkCircleOverlap(this.playerX, this.playerY, 122, e.x, e.y, e.radius)) {
          e.state = 'staggered';
          e.stateTimer = 0.65;
        }
      }
      this.spawnBurst(this.playerX, this.playerY, '#e0a958', 24, 175);
    } else if (this.classId === 'ironeye') {
      // Marking: Quick dash with dagger strike marking enemies to take +25% bonus damage
      this.iframeTimer = Math.max(this.iframeTimer, 0.26);
      this.rollTimer = 0.2;
      this.rollDirX = Math.cos(this.aimAngle);
      this.rollDirY = Math.sin(this.aimAngle);
      this.slashes.push({
        x: this.playerX + this.rollDirX * 28,
        y: this.playerY + this.rollDirY * 28,
        angle: this.aimAngle,
        reach: 96,
        arc: 1.9,
        color: '#4ade80',
        life: 0.2,
        maxLife: 0.2,
        lineWidth: 7,
      });
      this.spawnBurst(this.playerX, this.playerY, '#4ade80', 16, 140);
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        if (checkCircleOverlap(this.playerX + this.rollDirX * 36, this.playerY + this.rollDirY * 36, 95, e.x, e.y, e.radius)) {
          e.markedTimer = 8.0;
          this.damageEnemy(e, 1.25, false, 120, 'bleed', 22, effectiveAtk);
          this.spawnFloatingText(e.x, e.y - e.radius - 26, 'MARKED!', '#4ade80', true);
        }
      }
    } else if (this.classId === 'duchess') {
      // Restage: Summons a spectral phantom echo replaying Duchess's recent movement & strikes, re-triggering 55% recent damage
      const now = this.elapsedSeconds;
      const cutoff = now - 3.0;
      this.recordDuchessFrame();
      let frames = this.duchessHistory
        .filter((f) => f.t >= cutoff)
        .map((f) => ({ ...f }));
      let attacks = this.duchessAttackHistory
        .filter((a) => a.t >= cutoff)
        .map((a) => ({ ...a, fired: false }));

      let pathDist = 0;
      for (let i = 1; i < frames.length; i++) {
        pathDist += Math.hypot(frames[i].x - frames[i - 1].x, frames[i].y - frames[i - 1].y);
      }

      if (frames.length < 2 || pathDist < 24) {
        // If triggered from idle/close stance, synthesize a quick ghostly step-in lunge so the phantom visibly steps out and strikes
        let strikeAngle = this.aimAngle;
        let bestEnemyDist = 230;
        for (const e of this.enemies) {
          if (e.state === 'dying') continue;
          const d = Math.hypot(e.x - this.playerX, e.y - this.playerY);
          if (d < bestEnemyDist) {
            bestEnemyDist = d;
            strikeAngle = Math.atan2(e.y - this.playerY, e.x - this.playerX);
          }
        }
        const cos = Math.cos(strikeAngle);
        const sin = Math.sin(strikeAngle);
        const startT = now - 0.52;
        frames = [
          {
            t: startT,
            x: this.playerX - cos * 42 - sin * 14,
            y: this.playerY - sin * 42 + cos * 14,
            aimAngle: strikeAngle,
            facingLeft: cos < 0,
            walkStep: false,
            rolling: true,
            weaponType: wep.weaponType,
            accentColor: wep.accentColor,
          },
          {
            t: now - 0.24,
            x: this.playerX - cos * 10 + sin * 16,
            y: this.playerY - sin * 10 - cos * 16,
            aimAngle: strikeAngle,
            facingLeft: cos < 0,
            walkStep: true,
            rolling: true,
            weaponType: wep.weaponType,
            accentColor: wep.accentColor,
          },
          {
            t: now,
            x: this.playerX + cos * 22,
            y: this.playerY + sin * 22,
            aimAngle: strikeAngle,
            facingLeft: cos < 0,
            walkStep: false,
            rolling: false,
            weaponType: wep.weaponType,
            accentColor: wep.accentColor,
          },
        ];
        if (attacks.length === 0) {
          attacks = [
            {
              t: now - 0.08,
              x: this.playerX + cos * 14,
              y: this.playerY + sin * 14,
              angle: strikeAngle,
              reach: Math.max(88, NIGHTFARERS.duchess.attackReach * wep.reachMult * 1.15),
              arc: 2.25,
              weaponType: wep.weaponType,
              accentColor: wep.accentColor,
              isRanged: !!wep.rangedBolt,
              comboStep: 3,
              fired: false,
            },
          ];
        }
      }

      const startT = frames[0].t;
      const endT = frames[frames.length - 1].t;
      for (const a of attacks) {
        a.t = Math.max(startT, Math.min(endT, a.t));
      }

      const pendingHits: RestagePendingHit[] = [];
      let hasEchoDamage = false;
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        let nearReplay = checkCircleOverlap(this.playerX, this.playerY, 225, e.x, e.y, e.radius);
        if (!nearReplay) {
          for (const f of frames) {
            if (checkCircleOverlap(f.x, f.y, 135, e.x, e.y, e.radius)) {
              nearReplay = true;
              break;
            }
          }
        }
        if (!nearReplay) continue;
        const recent = (e.recentDamageTimer ?? 0) > 0 ? (e.recentDamageTaken ?? 0) : 0;
        const echoDmg = computeRestageEchoDamage(recent);
        if (echoDmg > 0) {
          hasEchoDamage = true;
          e.recentDamageTaken = 0;
          e.recentDamageTimer = 0;
          pendingHits.push({
            enemyId: e.id,
            echoDmg,
            fallbackAtk: effectiveAtk,
            statusKind: 'none',
            statusBuildup: 0,
            applied: false,
          });
        }
      }

      if (pendingHits.length === 0) {
        const finalFrame = frames[frames.length - 1];
        for (const e of this.enemies) {
          if (e.state === 'dying') continue;
          if (
            checkCircleOverlap(finalFrame.x, finalFrame.y, 155, e.x, e.y, e.radius) ||
            checkCircleOverlap(this.playerX, this.playerY, 155, e.x, e.y, e.radius)
          ) {
            pendingHits.push({
              enemyId: e.id,
              echoDmg: 0,
              fallbackAtk: effectiveAtk,
              statusKind: wep.statusKind,
              statusBuildup: wep.statusBuildup,
              applied: false,
            });
          }
        }
      }

      this.restageReplays.push({
        triggerX: this.playerX,
        triggerY: this.playerY,
        frames,
        attacks,
        startT,
        endT,
        elapsed: 0,
        duration: 0.62,
        pendingHits,
        synthSlashFired: false,
      });

      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach: 44,
        arc: Math.PI * 2,
        color: '#ddd6fe',
        life: 0.24,
        maxLife: 0.24,
        lineWidth: 3,
      });
      this.spawnBurst(this.playerX, this.playerY, '#c4b5fd', 18, 155);
      if (hasEchoDamage) {
        this.spawnFloatingText(this.playerX, this.playerY - 30, 'RESTAGE!', '#ddd6fe', true);
      }
    } else if (this.classId === 'raider') {
      // Retaliate: Heavy unstoppable stagger punch scaling up with absorbed Resolve hits
      const stacks = this.resolveStacks;
      this.resolveStacks = 0;
      this.resolveTimer = 0;
      this.iframeTimer = Math.max(this.iframeTimer, 0.45);
      this.rollTimer = 0.14;
      this.rollDirX = Math.cos(this.aimAngle);
      this.rollDirY = Math.sin(this.aimAngle);
      const radius = 108 + stacks * 10;
      const mult = 1.45 + stacks * 0.36;
      this.slashes.push({
        x: this.playerX + this.rollDirX * 26,
        y: this.playerY + this.rollDirY * 26,
        angle: this.aimAngle,
        reach: radius,
        arc: 2.2,
        color: stacks > 0 ? '#facc15' : '#fb923c',
        life: 0.25,
        maxLife: 0.25,
        lineWidth: 10,
        powerstance: stacks > 0,
      });
      this.spawnBurst(this.playerX + this.rollDirX * 32, this.playerY + this.rollDirY * 32, '#fb923c', 24, 180);
      this.trauma = Math.min(1, this.trauma + 0.35 + stacks * 0.06);
      if (stacks > 0) {
        this.spawnFloatingText(this.playerX, this.playerY - 32, `RETALIATE x${stacks}!`, '#fb923c', true);
      }
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        if (checkCircleOverlap(this.playerX + this.rollDirX * 36, this.playerY + this.rollDirY * 36, radius, e.x, e.y, e.radius)) {
          this.damageEnemy(e, mult, false, 320, wep.statusKind, wep.statusBuildup, effectiveAtk);
          if (!e.isBoss) {
            e.state = 'staggered';
            e.stateTimer = 0.9;
          }
        }
      }
    } else if (this.classId === 'recluse') {
      // Magic Cocktail: Combines collected elemental residues to unleash distinct spells
      const cocktail = resolveElementalCocktail(this.recluseResidues);
      this.recluseResidues = [];
      this.spawnFloatingText(this.playerX, this.playerY - 30, cocktail.name.toUpperCase(), cocktail.color, true);
      this.spawnBurst(this.playerX, this.playerY, cocktail.color, 20, 155);

      if (cocktail.kind === 'tri') {
        const offsets = [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45];
        offsets.forEach((off) => {
          const ang = this.aimAngle + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 480,
            vy: Math.sin(ang) * 480,
            radius: 11,
            damage: Math.round(effectiveAtk * cocktail.damageMult * 0.72),
            life: 1.05,
            maxLife: 1.05,
            color: cocktail.color,
            kind: 'holy_wave',
            statusKind: 'lightning',
            statusBuildup: 36,
            pierce: 3,
          });
        });
      } else if (cocktail.kind === 'meteor') {
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: this.playerX + Math.cos(this.aimAngle) * 18,
          y: this.playerY + Math.sin(this.aimAngle) * 18,
          vx: Math.cos(this.aimAngle) * 410,
          vy: Math.sin(this.aimAngle) * 410,
          radius: 16,
          damage: Math.round(effectiveAtk * cocktail.damageMult),
          life: 1.0,
          maxLife: 1.0,
          color: cocktail.color,
          kind: 'nightflame_orb',
          statusKind: 'bleed',
          statusBuildup: 44,
          pierce: 3,
        });
      } else if (cocktail.kind === 'storm') {
        [-0.22, 0, 0.22].forEach((off) => {
          const ang = this.aimAngle + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 530,
            vy: Math.sin(ang) * 530,
            radius: 10,
            damage: Math.round(effectiveAtk * cocktail.damageMult * 0.78),
            life: 0.95,
            maxLife: 0.95,
            color: cocktail.color,
            kind: 'glintstone',
            statusKind: 'lightning',
            statusBuildup: 40,
            pierce: 2,
          });
        });
      } else {
        const offsets = [-0.36, -0.18, 0, 0.18, 0.36];
        offsets.forEach((off, idx) => {
          const ang = this.aimAngle + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 440,
            vy: Math.sin(ang) * 440,
            radius: 9,
            damage: Math.round(effectiveAtk * cocktail.damageMult * 0.68),
            life: 0.95,
            maxLife: 0.95,
            color: cocktail.kind === 'default' ? (idx % 2 === 0 ? '#60a5fa' : '#c084fc') : cocktail.color,
            kind: cocktail.kind === 'holy' ? 'holy_wave' : 'glintstone',
            statusKind: cocktail.statusKind !== 'none' ? cocktail.statusKind : wep.statusKind,
            statusBuildup: cocktail.statusKind !== 'none' ? 34 : wep.statusBuildup,
            pierce: cocktail.kind === 'holy' ? 3 : 1,
          });
        });
      }
    } else if (this.classId === 'executor') {
      // Cursed Sword: Draws deflect stance (parries attacks & builds charges) OR unleashes charged golden draw-slash
      if (this.cursedSwordTimer > 0 && this.cursedSwordCharges > 0) {
        const charges = this.cursedSwordCharges;
        this.cursedSwordCharges = 0;
        this.cursedSwordTimer = 0;
        this.tenacityTimer = 8.0;
        const mult = 1.45 + charges * 0.42;
        this.slashes.push({
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle,
          reach: 132,
          arc: 2.35,
          color: '#fde047',
          life: 0.26,
          maxLife: 0.26,
          lineWidth: 10,
          powerstance: true,
        });
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: this.playerX + Math.cos(this.aimAngle) * 22,
          y: this.playerY + Math.sin(this.aimAngle) * 22,
          vx: Math.cos(this.aimAngle) * 520,
          vy: Math.sin(this.aimAngle) * 520,
          radius: 14,
          damage: Math.round(effectiveAtk * mult * 0.85),
          life: 0.72,
          maxLife: 0.72,
          color: '#facc15',
          kind: 'holy_wave',
          statusKind: 'bleed',
          statusBuildup: 44,
          pierce: 4,
        });
        this.spawnBurst(this.playerX, this.playerY, '#facc15', 22, 175);
        this.spawnFloatingText(this.playerX, this.playerY - 30, `CURSED DRAW x${charges}!`, '#fde047', true);
        for (const e of this.enemies) {
          if (e.state !== 'dying' && checkArcHit(this.playerX, this.playerY, this.aimAngle, 136, 1.15, e.x, e.y, e.radius)) {
            this.damageEnemy(e, mult, false, 200, 'bleed', 46, effectiveAtk);
          }
        }
      } else {
        this.cursedSwordTimer = 4.8;
        this.iframeTimer = Math.max(this.iframeTimer, 0.36);
        this.skillCooldown = 1.0; // Short lock so player can immediately fire charged slash after parrying
        this.spawnBurst(this.playerX, this.playerY, '#f59e0b', 16, 120);
        this.spawnFloatingText(this.playerX, this.playerY - 28, 'CURSED STANCE', '#fde047', false);
      }
    } else if (this.classId === 'revenant') {
      // Summon Spirit: Cycles Helen, Frederick, Sebastian spectral allies
      const kinds: AllySpiritKind[] = ['helen', 'frederick', 'sebastian'];
      const kind = kinds[this.nextSpiritKindIdx % kinds.length];
      this.nextSpiritKindIdx += 1;
      const sx = this.playerX + Math.cos(this.aimAngle) * 44;
      const sy = this.playerY + Math.sin(this.aimAngle) * 44;
      this.spawnAllySpirit(kind, sx, sy, 28);
      const label = kind === 'helen' ? 'HELEN' : kind === 'frederick' ? 'FREDERICK' : 'SEBASTIAN';
      this.spawnFloatingText(sx, sy - 26, `SUMMON ${label}`, '#7dd3fc', true);
    } else if (this.classId === 'scholar') {
      // Analyze: Scans enemies to weaken their attack by 30%, raise damage taken, and buff Scholar
      this.analyzeBuffTimer = 8.0;
      this.hazards.push({
        id: this.nextEntityId++,
        x: this.playerX,
        y: this.playerY,
        radius: 220,
        timer: 0.32,
        maxTimer: 0.32,
        damage: Math.round(effectiveAtk * 0.9),
        fromPlayer: true,
        kind: 'analyze_scan',
        triggered: true,
      });
      this.spawnBurst(this.playerX, this.playerY, '#2dd4bf', 24, 175);
      this.spawnFloatingText(this.playerX, this.playerY - 30, 'ANALYZED!', '#2dd4bf', true);
      for (const e of this.enemies) {
        if (e.state !== 'dying' && checkCircleOverlap(this.playerX, this.playerY, 220, e.x, e.y, e.radius)) {
          e.analyzedTimer = 8.0;
          this.damageEnemy(e, 0.9, false, 60, 'frost', 22, effectiveAtk);
          this.spawnFloatingText(e.x, e.y - e.radius - 26, 'WEAKENED', '#2dd4bf', false);
        }
      }
    } else if (this.classId === 'undertaker') {
      // Trance: Relentless dark-grace speed, attack cadence & damage negation + burst
      this.tranceTimer = 7.0;
      this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + 30);
      this.spawnBurst(this.playerX, this.playerY, '#a855f7', 22, 165);
      this.spawnFloatingText(this.playerX, this.playerY - 30, 'TRANCE!', '#c084fc', true);
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach: 96,
        arc: Math.PI * 2,
        color: '#a855f7',
        life: 0.22,
        maxLife: 0.22,
        lineWidth: 6,
      });
      for (const e of this.enemies) {
        if (e.state !== 'dying' && checkCircleOverlap(this.playerX, this.playerY, 102, e.x, e.y, e.radius)) {
          this.damageEnemy(e, 1.1, false, 160, 'holy', 26, effectiveAtk);
        }
      }
    }
  }

  private performUltimate() {
    if (this.ultimateCharge < 100) return;
    this.ultimateCharge = 0;
    this.iframeTimer = 0.45;
    this.trauma = Math.min(1, this.trauma + 0.65);
    this.hitstopTimer = 0.055;
    soundEngine.playUltimate();
    const wep = this.getActiveWeapon();
    const effectiveAtk = this.getEffectiveAttackPower();

    if (this.classId === 'wylder') {
      // Onslaught Stake: Fires an explosive iron stake + shockwave
      const ang = this.aimAngle;
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: this.playerX + Math.cos(ang) * 20,
        y: this.playerY + Math.sin(ang) * 20,
        vx: Math.cos(ang) * 640,
        vy: Math.sin(ang) * 640,
        radius: 14,
        damage: Math.round(effectiveAtk * 2.55),
        life: 0.85,
        maxLife: 0.85,
        color: '#f97316',
        kind: 'stake',
        statusKind: wep.statusKind,
        statusBuildup: wep.statusBuildup * 1.5,
        pierce: 1,
      });
      this.spawnBurst(this.playerX, this.playerY, '#f97316', 32, 220);
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach: 135,
        arc: Math.PI * 2,
        color: '#fb923c',
        life: 0.3,
        maxLife: 0.3,
      });
      for (const e of this.enemies) {
        if (e.state !== 'dying' && checkCircleOverlap(this.playerX, this.playerY, 145, e.x, e.y, e.radius)) {
          this.damageEnemy(e, 2.25, false, 290, wep.statusKind, wep.statusBuildup * 1.5, effectiveAtk);
          if (!e.isBoss) e.state = 'staggered';
          e.stateTimer = 0.8;
        }
      }
    } else if (this.classId === 'guardian') {
      // Wings of Salvation: Leaps/slams, heals, and creates protective guardian_ward zone
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.35));
      this.hazards.push({
        id: this.nextEntityId++,
        x: this.playerX,
        y: this.playerY,
        radius: 168,
        timer: 7.0,
        maxTimer: 7.0,
        damage: 0,
        fromPlayer: true,
        kind: 'guardian_ward',
        triggered: true,
      });
      this.spawnBurst(this.playerX, this.playerY, '#fde047', 30, 210);
      this.spawnFloatingText(this.playerX, this.playerY - 32, 'WINGS OF SALVATION', '#fde047', true);
      for (const e of this.enemies) {
        if (e.state !== 'dying' && checkCircleOverlap(this.playerX, this.playerY, 160, e.x, e.y, e.radius)) {
          this.damageEnemy(e, 2.25, false, 320, wep.statusKind, wep.statusBuildup * 1.5, effectiveAtk);
          e.state = 'staggered';
          e.stateTimer = 1.0;
        }
      }
    } else if (this.classId === 'ironeye') {
      // Single Shot: Fires a piercing supersonic greatarrow through obstacles and all enemies
      const ang = this.aimAngle;
      soundEngine.playBowLoose(true);
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: this.playerX + Math.cos(ang) * 20,
        y: this.playerY + Math.sin(ang) * 20,
        vx: Math.cos(ang) * 980,
        vy: Math.sin(ang) * 980,
        radius: 14,
        damage: Math.round(effectiveAtk * 3.1),
        life: 1.4,
        maxLife: 1.4,
        color: wep.weaponType === 'bow' ? wep.accentColor : '#fde047',
        kind: 'arrow',
        statusKind: 'bleed',
        statusBuildup: 55,
        pierce: 99,
        ignoresObstacles: true,
      });
      this.spawnBurst(this.playerX + Math.cos(ang) * 18, this.playerY + Math.sin(ang) * 18, '#f8fafc', 14, 150);
      this.spawnFloatingText(this.playerX, this.playerY - 30, 'SINGLE SHOT!', '#fde047', true);
    } else if (this.classId === 'duchess') {
      // Finale: Turns invisible for stealth repositioning, drops aggro, guaranteed crits
      this.stealthTimer = 6.0;
      this.iframeTimer = Math.max(this.iframeTimer, 0.7);
      this.spawnBurst(this.playerX, this.playerY, '#c4b5fd', 28, 175);
      this.spawnFloatingText(this.playerX, this.playerY - 30, 'FINALE · STEALTH', '#c4b5fd', true);
      for (const e of this.enemies) {
        if (e.state === 'dying') continue;
        if (Math.hypot(e.x - this.playerX, e.y - this.playerY) < 520) {
          if (!e.isBoss) {
            e.state = 'returning';
            e.hasAttackToken = false;
          }
          if (Math.hypot(e.x - this.playerX, e.y - this.playerY) < 130) {
            this.damageEnemy(e, 1.5, false, 140, 'bleed', 36, effectiveAtk);
          }
        }
      }
    } else if (this.classId === 'raider') {
      // Totem Stela: Summons giant stone pillar blocking projectiles & boosting nearby attack power
      const tx = this.playerX + Math.cos(this.aimAngle) * 44;
      const ty = this.playerY + Math.sin(this.aimAngle) * 44;
      this.hazards.push({
        id: this.nextEntityId++,
        x: tx,
        y: ty,
        radius: 175,
        timer: 10.0,
        maxTimer: 10.0,
        damage: 0,
        fromPlayer: true,
        kind: 'totem_stela',
        triggered: true,
      });
      this.spawnBurst(tx, ty, '#fb923c', 32, 210);
      this.spawnFloatingText(tx, ty - 34, 'TOTEM STELA!', '#fb923c', true);
      for (const e of this.enemies) {
        if (e.state !== 'dying' && checkCircleOverlap(tx, ty, 155, e.x, e.y, e.radius)) {
          this.damageEnemy(e, 2.35, false, 300, wep.statusKind, wep.statusBuildup * 1.4, effectiveAtk);
          if (!e.isBoss) e.state = 'staggered';
          e.stateTimer = 1.0;
        }
      }
    } else if (this.classId === 'recluse') {
      // Soulblood Song: Marks enemies so attacking them restores HP & FP + blood sigil
      this.hazards.push({
        id: this.nextEntityId++,
        x: this.playerX,
        y: this.playerY,
        radius: 195,
        timer: 2.6,
        maxTimer: 2.6,
        damage: Math.round(effectiveAtk * 2.2),
        fromPlayer: true,
        kind: 'soulblood_sigil',
        triggered: false,
      });
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 28);
      this.stats.fp = Math.min(this.stats.maxFp, this.stats.fp + 35);
      this.spawnBurst(this.playerX, this.playerY, '#c084fc', 30, 190);
      this.spawnFloatingText(this.playerX, this.playerY - 30, 'SOULBLOOD SONG!', '#c084fc', true);
      for (const e of this.enemies) {
        if (e.state !== 'dying' && checkCircleOverlap(this.playerX, this.playerY, 220, e.x, e.y, e.radius)) {
          e.soulbloodTimer = 8.0;
        }
      }
    } else if (this.classId === 'executor') {
      // Aspects of the Crucible: Beast: Transforms into Crucible Beast with heavy melee & wave attacks
      this.beastFormTimer = 9.0;
      this.tenacityTimer = 9.0;
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.25));
      this.spawnBurst(this.playerX, this.playerY, '#f59e0b', 34, 220);
      this.spawnFloatingText(this.playerX, this.playerY - 32, 'CRUCIBLE BEAST!', '#f59e0b', true);
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach: 140,
        arc: Math.PI * 2,
        color: '#f59e0b',
        life: 0.3,
        maxLife: 0.3,
        lineWidth: 9,
      });
      for (const e of this.enemies) {
        if (e.state !== 'dying' && checkCircleOverlap(this.playerX, this.playerY, 148, e.x, e.y, e.radius)) {
          this.damageEnemy(e, 1.9, false, 260, 'bleed', 45, effectiveAtk);
        }
      }
    } else if (this.classId === 'revenant') {
      // Immortal March: Prevents lethal death for 6s & heals/enrages/revives spectral allies
      this.immortalTimer = 6.0;
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.25));
      for (const s of this.allySpirits) {
        s.hp = s.maxHp;
        s.life = Math.max(s.life, 20);
        s.enragedTimer = 7.0;
      }
      if (this.allySpirits.filter((s) => s.kind !== 'ghost').length < 2) {
        const kinds: AllySpiritKind[] = ['helen', 'frederick', 'sebastian'];
        const missing = kinds.find((k) => !this.allySpirits.some((s) => s.kind === k)) ?? 'frederick';
        this.spawnAllySpirit(missing, this.playerX + 42, this.playerY + 18, 28);
      }
      this.spawnBurst(this.playerX, this.playerY, '#38bdf8', 32, 200);
      this.spawnFloatingText(this.playerX, this.playerY - 32, 'IMMORTAL MARCH!', '#7dd3fc', true);
    } else if (this.classId === 'scholar') {
      // Communion: Links nearby enemies so damage dealt to one hurts all linked targets
      this.spawnBurst(this.playerX, this.playerY, '#2dd4bf', 32, 210);
      this.spawnFloatingText(this.playerX, this.playerY - 32, 'COMMUNION!', '#2dd4bf', true);
      this.slashes.push({
        x: this.playerX,
        y: this.playerY,
        angle: this.aimAngle,
        reach: 245,
        arc: Math.PI * 2,
        color: '#2dd4bf',
        life: 0.32,
        maxLife: 0.32,
        lineWidth: 5,
      });
      for (const e of this.enemies) {
        if (e.state !== 'dying' && checkCircleOverlap(this.playerX, this.playerY, 260, e.x, e.y, e.radius)) {
          e.communionTimer = 8.0;
          this.damageEnemy(e, 1.45, false, 110, 'frost', 30, effectiveAtk);
        }
      }
    } else if (this.classId === 'undertaker') {
      // Loathsome Hex: High-speed shadow-holy lunge + piercing hex lance + graveflame shockwave
      const ang = this.aimAngle;
      this.rollTimer = 0.24;
      this.rollDirX = Math.cos(ang);
      this.rollDirY = Math.sin(ang);
      this.iframeTimer = Math.max(this.iframeTimer, 0.52);
      this.projectiles.push({
        id: this.nextEntityId++,
        fromPlayer: true,
        x: this.playerX + Math.cos(ang) * 20,
        y: this.playerY + Math.sin(ang) * 20,
        vx: Math.cos(ang) * 760,
        vy: Math.sin(ang) * 760,
        radius: 14,
        damage: Math.round(effectiveAtk * 2.45),
        life: 0.9,
        maxLife: 0.9,
        color: '#c084fc',
        kind: 'hex_lance',
        statusKind: 'holy',
        statusBuildup: 50,
        pierce: 8,
      });
      this.hazards.push({
        id: this.nextEntityId++,
        x: this.playerX + Math.cos(ang) * 60,
        y: this.playerY + Math.sin(ang) * 60,
        radius: 155,
        timer: 0.2,
        maxTimer: 0.2,
        damage: Math.round(effectiveAtk * 2.15),
        fromPlayer: true,
        kind: 'loathsome_hex',
        triggered: false,
      });
      this.spawnBurst(this.playerX, this.playerY, '#a855f7', 30, 210);
      this.spawnFloatingText(this.playerX, this.playerY - 32, 'LOATHSOME HEX!', '#c084fc', true);
    }
  }

  private drinkFlask() {
    if (this.stats.flasks <= 0 || this.flaskAnimTimer > 0) return;
    const isScholar = this.classId === 'scholar';
    const isUndertaker = this.classId === 'undertaker';
    if (!isScholar && !isUndertaker && this.stats.hp >= this.stats.maxHp) return;

    this.stats.flasks -= 1;
    this.flaskAnimTimer = 0.55;
    this.squashX = 0.88;
    this.squashY = 1.15;

    let healAmt = this.stats.flaskHeal;
    if (isScholar) {
      this.bagcraftTier = Math.min(3, this.bagcraftTier + 1);
      const bc = computeBagcraftBonus(this.bagcraftTier, this.stats.flaskHeal);
      healAmt = bc.flaskHeal;
      this.stats.fp = Math.min(this.stats.maxFp, this.stats.fp + bc.fpRestore);
      this.spawnFloatingText(this.playerX, this.playerY - 36, `BAGCRAFT LV ${this.bagcraftTier}`, '#2dd4bf', true);
    }
    if (isUndertaker) {
      this.ultimateCharge = Math.min(100, this.ultimateCharge + 18);
      this.spawnFloatingText(this.playerX, this.playerY - 36, '+18% ULT', '#c084fc', true);
    }

    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + healAmt);
    soundEngine.playFlask();
    this.spawnBurst(this.playerX, this.playerY, '#ef4444', 14, 95);
    this.spawnBurst(this.playerX, this.playerY - 6, '#fde047', 12, 85);
    this.spawnFloatingText(this.playerX, this.playerY - 22, `+${healAmt}`, '#4ade80', false);
    this.emitHud();
  }

  private useActiveQuickItem() {
    if (this.quickItemCooldown > 0) return;
    const res = consumeQuickItemAtSlot(this.quickItemSlots, this.activeQuickItemIndex);
    if (!res.consumedItemId) {
      this.quickItemUseSeq += 1;
      soundEngine.playEmptyPouch();
      this.spawnFloatingText(this.playerX, this.playerY - 24, 'POUCH EMPTY', '#9ca3af', false);
      this.emitHud();
      return;
    }

    this.quickItemSlots = res.slots;
    this.quickItemCooldown = 0.42;
    this.quickItemUseSeq += 1;
    this.squashX = 0.92;
    this.squashY = 1.1;

    const itemId: QuickItemId = res.consumedItemId;
    const effAtk = this.getEffectiveAttackPower();

    switch (itemId) {
      case 'kukri': {
        soundEngine.playItemUse('tool');
        const spread = [-0.12, 0, 0.12];
        for (const offset of spread) {
          const ang = this.aimAngle + offset;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: true,
            x: this.playerX + Math.cos(ang) * 18,
            y: this.playerY + Math.sin(ang) * 18,
            vx: Math.cos(ang) * 680,
            vy: Math.sin(ang) * 680,
            radius: 7,
            damage: Math.max(12, Math.round(effAtk * 0.72)),
            life: 0.72,
            maxLife: 0.72,
            color: '#e2e8f0',
            kind: 'kukri',
            statusKind: 'bleed',
            statusBuildup: 28,
            pierce: 2,
          });
        }
        this.spawnBurst(this.playerX + Math.cos(this.aimAngle) * 16, this.playerY + Math.sin(this.aimAngle) * 16, '#e2e8f0', 8, 95);
        break;
      }
      case 'fire_pot': {
        soundEngine.playItemUse('tool');
        const ang = this.aimAngle;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: this.playerX + Math.cos(ang) * 18,
          y: this.playerY + Math.sin(ang) * 18,
          vx: Math.cos(ang) * 440,
          vy: Math.sin(ang) * 440,
          radius: 10,
          damage: Math.max(22, Math.round(effAtk * 1.65)),
          life: 0.7,
          maxLife: 0.7,
          color: '#f97316',
          kind: 'fire_pot',
          elementTag: 'flame',
        });
        this.spawnBurst(this.playerX + Math.cos(ang) * 16, this.playerY + Math.sin(ang) * 16, '#fb923c', 10, 105);
        break;
      }
      case 'starlight_shard': {
        soundEngine.playItemUse('restore');
        const fpGain = 28;
        this.stats.fp = Math.min(this.stats.maxFp, this.stats.fp + fpGain);
        this.starlightRegenTimer = 8.0;
        this.spawnBurst(this.playerX, this.playerY - 6, '#60a5fa', 18, 110);
        this.spawnFloatingText(this.playerX, this.playerY - 26, `+${fpGain} FP · STARLIGHT`, '#93c5fd', true);
        break;
      }
      case 'warming_stone': {
        soundEngine.playItemUse('restore');
        this.hazards.push({
          id: this.nextEntityId++,
          x: this.playerX,
          y: this.playerY,
          radius: 105,
          timer: 10.0,
          maxTimer: 10.0,
          damage: 10,
          fromPlayer: true,
          kind: 'warming_stone',
          triggered: false,
          tickTimer: 0.15,
        });
        this.spawnBurst(this.playerX, this.playerY, '#fde047', 16, 95);
        this.spawnFloatingText(this.playerX, this.playerY - 26, 'WARMING STONE', '#fde047', true);
        break;
      }
      case 'exalted_flesh': {
        soundEngine.playItemUse('buff');
        this.fleshBuffTimer = 18.0;
        this.spawnBurst(this.playerX, this.playerY, '#f97316', 18, 125);
        this.spawnFloatingText(this.playerX, this.playerY - 26, 'EXALTED FLESH +25% ATK', '#fb923c', true);
        break;
      }
      case 'boiled_crab': {
        soundEngine.playItemUse('buff');
        this.crabBuffTimer = 20.0;
        this.spawnBurst(this.playerX, this.playerY, '#38bdf8', 18, 120);
        this.spawnFloatingText(this.playerX, this.playerY - 26, 'BOILED CRAB +22% DR', '#7dd3fc', true);
        break;
      }
    }

    this.emitHud();
  }

  private collectConsumableCache(node: WorldLootNode) {
    if (!node.quickItemId) return;
    const def = QUICK_ITEMS[node.quickItemId];
    if (!def) return;
    node.collected = true;
    const res = addQuickItemToSlots(
      this.quickItemSlots,
      node.quickItemId,
      node.quickItemCount ?? def.starterCount,
      this.activeQuickItemIndex
    );
    this.quickItemSlots = res.slots;
    this.activeQuickItemIndex = res.targetSlotIndex;
    soundEngine.playRunePickup();
    this.spawnBurst(node.x, node.y, def.accentColor, 16, 115);
    this.spawnFloatingText(node.x, node.y - 24, `+${node.label.toUpperCase()}`, def.accentColor, true);
    this.showBanner('QUICK-ITEM ACQUIRED', `${def.name} placed in Slot ${res.targetSlotIndex + 1} (${def.effectSummary})`, 2.6);
    this.emitHud();
  }

  private tryInteract() {
    if (this.sceneMode === 'roundtable_hold') {
      for (const node of this.lootNodes) {
        if (node.collected || node.kind !== 'consumable_cache') continue;
        if (Math.hypot(node.x - this.playerX, node.y - this.playerY) < 92) {
          this.collectConsumableCache(node);
          return;
        }
      }
      for (const station of this.hubStations) {
        if (Math.hypot(station.x - this.playerX, station.y - this.playerY) <= station.radius + 58) {
          if (
            station.kind === 'expedition_table' ||
            station.kind === 'class_select' ||
            station.kind === 'relic_altar' ||
            station.kind === 'sparring_arsenal'
          ) {
            this.screenState = station.kind;
            soundEngine.playRunePickup();
            this.clearInputs();
            this.syncBodyState();
            this.emitHud();
            return;
          }
          if (station.kind === 'hub_duchess') {
            const targetExp =
              NIGHTLORD_EXPEDITIONS.find((e) => e.id === this.selectedNightlordId) ?? NIGHTLORD_EXPEDITIONS[0];
            soundEngine.playGraceRest();
            this.spawnBurst(station.x, station.y, '#818cf8', 12, 70);
            this.showBanner(
              'PRIESTESS OF THE HOLD',
              `Target: ${targetExp.bossName} (${targetExp.weakness}) · Relics Equipped: ${this.equippedRelicIds.length}/${MAX_EQUIPPED_RELICS}`,
              3.8
            );
            this.emitHud();
            return;
          }
          if (station.kind === 'hub_smith') {
            soundEngine.playRunePickup();
            this.screenState = 'paused';
            this.clearInputs();
            this.syncBodyState();
            this.emitHud();
            return;
          }
        }
      }

      for (const g of this.graces) {
        if (Math.hypot(g.x - this.playerX, g.y - this.playerY) < 105) {
          this.stats.hp = this.stats.maxHp;
          this.stats.ghostHp = this.stats.maxHp;
          this.stats.fp = this.stats.maxFp;
          this.stats.stamina = this.stats.maxStamina;
          this.stats.flasks = this.stats.maxFlasks;
          this.skillCooldown = 0;
          this.ultimateCharge = 100;
          const restocked = restockQuickItemSlots(this.quickItemSlots);
          this.quickItemSlots = restocked.slots;
          if (this.classId === 'wylder') this.sixthSenseReady = true;
          soundEngine.playGraceRest();
          this.spawnBurst(g.x, g.y, '#fde047', 20, 100);
          this.showBanner(
            'HEARTH OF THE HOLD',
            restocked.restockedAny
              ? 'Vitals, Flasks, Arts & Quick-Item Pouch restocked'
              : 'Vitals, Flasks, Skill [E] & Ultimate [R] restored',
            2.4
          );
          this.emitHud();
          return;
        }
      }
      return;
    }

    if (this.nightPortalActive && Math.hypot(this.nightPortalX - this.playerX, this.nightPortalY - this.playerY) < 110) {
      this.enterNightlordArenaScene();
      return;
    }

    for (const drop of this.bossRewardDrops) {
      if (Math.hypot(drop.x - this.playerX, drop.y - this.playerY) < 95) {
        this.pendingBossDropId = drop.id;
        this.bossRewardChoices = drop.cards;
        this.bossRewardSourceName = drop.bossName;
        this.screenState = 'boss_reward_draft';
        this.clearInputs();
        this.syncBodyState();
        this.emitHud();
        return;
      }
    }

    if (this.lostRunes && Math.hypot(this.lostRunes.x - this.playerX, this.lostRunes.y - this.playerY) < 95) {
      const recovered = this.lostRunes.amount;
      this.stats.runes += recovered;
      this.lostRunes = null;
      soundEngine.playGraceRest();
      this.spawnBurst(this.playerX, this.playerY, '#fde047', 24, 150);
      this.spawnFloatingText(this.playerX, this.playerY - 28, `+${recovered} RUNES RECOVERED`, '#fde047', true);
      this.showBanner('RUNES RECOVERED', `Reclaimed ${recovered} Lost Runes`, 2.6);
      this.emitHud();
      return;
    }

    // Check closest ground prop or drop (weapon pedestal, dropped weapon, Sacred Flask Seed, or Consumable Cache)
    let closestLootNode: WorldLootNode | null = null;
    let closestLootDist = 96;
    for (const node of this.lootNodes) {
      if (node.collected) continue;
      if (
        node.kind !== 'weapon_pedestal' &&
        node.kind !== 'dropped_weapon' &&
        node.kind !== 'flask_seed' &&
        node.kind !== 'consumable_cache'
      ) {
        continue;
      }
      const d = Math.hypot(node.x - this.playerX, node.y - this.playerY);
      if (d < closestLootDist) {
        closestLootDist = d;
        closestLootNode = node;
      }
    }
    if (closestLootNode) {
      if (closestLootNode.kind === 'consumable_cache') {
        this.collectConsumableCache(closestLootNode);
        return;
      }
      if (closestLootNode.kind === 'flask_seed') {
        closestLootNode.collected = true;
        this.stats.maxFlasks += 1;
        this.stats.flasks = Math.min(this.stats.maxFlasks, this.stats.flasks + 2);
        soundEngine.playGraceRest();
        this.spawnBurst(closestLootNode.x, closestLootNode.y, '#ef4444', 18, 120);
        this.showBanner('SACRED FLASK ENHANCED', `${closestLootNode.label} · Max Flasks: ${this.stats.maxFlasks}`, 2.6);
        this.emitHud();
        return;
      }
      if (closestLootNode.weaponId) {
        closestLootNode.collected = true;
        this.grantWeapon(
          closestLootNode.weaponId,
          closestLootNode.upgradeLevel ?? 0,
          true
        );
        return;
      }
    }

    for (const c of this.camps) {
      if (c.cleared && !c.boonClaimed && Math.hypot(c.x - this.playerX, c.y - this.playerY) < 95) {
        this.pendingCampId = c.id;
        this.boonChoices = rollBoonChoices([
          ...this.ownedBoons.map((b) => b.id),
          ...this.equippedRelicIds,
        ]);
        this.screenState = 'boon_draft';
        this.clearInputs();
        this.syncBodyState();
        this.emitHud();
        return;
      }
    }

    for (const h of this.hawkPerches) {
      if (Math.hypot(h.x - this.playerX, h.y - this.playerY) < 105) {
        this.screenState = 'map_overlay';
        this.clearInputs();
        this.syncBodyState();
        this.emitHud();
        return;
      }
    }

    for (const g of this.graces) {
      if (Math.hypot(g.x - this.playerX, g.y - this.playerY) < 110) {
        g.discovered = true;
        this.stats.hp = this.stats.maxHp;
        this.stats.ghostHp = this.stats.maxHp;
        this.stats.fp = this.stats.maxFp;
        this.stats.flasks = this.stats.maxFlasks;
        this.quickItemSlots = restockQuickItemSlots(this.quickItemSlots).slots;
        this.screenState = 'grace_menu';
        soundEngine.playGraceRest();
        this.spawnBurst(g.x, g.y, '#fde047', 18, 95);
        this.clearInputs();
        this.syncBodyState();
        this.emitHud();
        return;
      }
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    multiplier: number,
    allowShieldBlock: boolean,
    knockbackForce: number,
    statusKind: StatusKind = 'none',
    statusBuildup = 0,
    overrideBaseAttack?: number
  ) {
    if ((e.phaseTransitionTimer ?? 0) > 0) {
      this.spawnFloatingText(e.x, e.y - e.radius - 10, 'PHASE SHIFT', '#fde047', false);
      return;
    }
    if (e.isShadowJump) {
      return;
    }

    if (e.kind !== 'training_dummy' && (e.state === 'idle' || e.state === 'returning')) {
      e.state = 'chase';
    }

    const angleFromPlayer = Math.atan2(e.y - this.playerY, e.x - this.playerX);
    const angleToPlayer = Math.atan2(this.playerY - e.y, this.playerX - e.x);
    const hitFromFront = normalizeAngleDiff(angleToPlayer, e.facingAngle) < 1.15;
    const shieldBlocked = allowShieldBlock && e.hasShield && hitFromFront && e.state !== 'staggered';

    const isCrit = !shieldBlocked && Math.random() < this.getTotalCritChance();
    const atkBase = overrideBaseAttack ?? this.stats.baseDamage;
    let dmg = computeDamage(atkBase, multiplier, isCrit, shieldBlocked);
    if (!shieldBlocked) {
      if ((e.markedTimer ?? 0) > 0) dmg = Math.round(dmg * 1.25);
      if ((e.analyzedTimer ?? 0) > 0) dmg = Math.round(dmg * 1.2);
    }

    e.hp -= dmg;
    e.hitFlashTimer = 0.08;
    e.recentDamageTaken = ((e.recentDamageTimer ?? 0) > 0 ? (e.recentDamageTaken ?? 0) : 0) + dmg;
    e.recentDamageTimer = 4.0;

    // Maris Sleep Lullaby interrupt check (heavy/ranged damage breaks the channel)
    if (e.kind === 'maris' && e.state === 'windup' && e.telegraphType === 'sleep_lullaby') {
      e.lullabyInterruptDmg = (e.lullabyInterruptDmg ?? 0) + dmg;
      if (e.lullabyInterruptDmg >= 110) {
        e.lullabyInterruptDmg = 0;
        e.state = 'staggered';
        e.stateTimer = 2.0;
        e.hasAttackToken = false;
        this.hazards = this.hazards.filter((hz) => hz.kind !== 'sleep_lullaby');
        this.spawnBurst(e.x, e.y, '#38bdf8', 26, 175);
        this.spawnFloatingText(e.x, e.y - e.radius - 26, 'LULLABY BROKEN!', '#7dd3fc', true);
      }
    }

    const hitHeal = this.getTotalLifestealOnHit();
    if (!shieldBlocked && hitHeal > 0) {
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + hitHeal);
    }

    // Soulblood Song mark: attacking marked enemies restores HP & FP
    if (!shieldBlocked && (e.soulbloodTimer ?? 0) > 0) {
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 6);
      this.stats.fp = Math.min(this.stats.maxFp, this.stats.fp + 6);
    }

    // Recluse Elemental Defense passive: collect residues and restore FP
    if (!shieldBlocked && this.classId === 'recluse') {
      const cycle: Array<'flame' | 'lightning' | 'frost' | 'holy'> = ['flame', 'lightning', 'frost', 'holy'];
      const residue: 'flame' | 'lightning' | 'frost' | 'holy' =
        statusKind === 'lightning'
          ? 'lightning'
          : statusKind === 'frost'
          ? 'frost'
          : statusKind === 'holy'
          ? 'holy'
          : statusKind === 'bleed' || statusKind === 'rot'
          ? 'flame'
          : cycle[this.recluseResidues.length % cycle.length];
      if (this.recluseResidues.length >= 3) this.recluseResidues.shift();
      this.recluseResidues.push(residue);
      if (this.recluseFpGainCooldown <= 0) {
        this.recluseFpGainCooldown = 0.65;
        this.stats.fp = Math.min(this.stats.maxFp, this.stats.fp + 5);
      }
    }

    if (!shieldBlocked) {
      const bleedAmt = (statusKind === 'bleed' ? statusBuildup : 0) + this.stats.bleedBuild;
      if (bleedAmt > 0) {
        const res = applyStatusBuildup(e.bleedMeter, bleedAmt, 100);
        e.bleedMeter = res.newMeter;
        if (res.triggered) {
          const burst = computeBleedBurst(e.maxHp, e.isBoss);
          e.hp -= burst;
          this.trauma = Math.min(1, this.trauma + 0.36);
          this.spawnBurst(e.x, e.y, '#dc2626', 22, 180);
          this.spawnFloatingText(e.x, e.y - e.radius - 22, `HEMORRHAGE -${burst}`, '#ef4444', true);
        }
      }

      const frostAmt = (statusKind === 'frost' ? statusBuildup : 0) + this.stats.frostBuild;
      if (frostAmt > 0) {
        const res = applyStatusBuildup(e.frostMeter, frostAmt, 100);
        e.frostMeter = res.newMeter;
        if (res.triggered) {
          const burst = Math.round(computeBleedBurst(e.maxHp, e.isBoss) * 0.78);
          e.hp -= burst;
          e.frostTimer = 5.0;
          this.spawnBurst(e.x, e.y, '#93c5fd', 18, 155);
          this.spawnFloatingText(e.x, e.y - e.radius - 22, `FROSTBITE -${burst}`, '#93c5fd', true);
        }
      }

      const rotAmt = (statusKind === 'rot' ? statusBuildup : 0) + this.stats.rotBuild;
      if (rotAmt > 0) {
        const res = applyStatusBuildup(e.rotMeter, rotAmt, 100);
        e.rotMeter = res.newMeter;
        if (res.triggered) {
          e.rotTimer = 8.0;
          e.rotTickTimer = 0.2;
          this.spawnBurst(e.x, e.y, '#fb7185', 16, 130);
          this.spawnFloatingText(e.x, e.y - e.radius - 22, 'SCARLET ROT!', '#fb7185', true);
        }
      }

      if (this.stats.blackflameBurn && (multiplier >= 1.25 || this.comboStep === 3)) {
        e.blackflameTimer = 3.2;
        e.blackflameTickTimer = Math.min(e.blackflameTickTimer ?? 0.35, 0.35);
        this.spawnBurst(e.x, e.y, '#e2e8f0', 6, 85);
      }

      if (statusKind === 'lightning' && statusBuildup > 0) {
        const chainTarget = this.enemies.find(
          (other) => other.id !== e.id && other.state !== 'dying' && Math.hypot(other.x - e.x, other.y - e.y) < 180
        );
        if (chainTarget) {
          const shock = Math.round(dmg * 0.48);
          chainTarget.hp -= shock;
          chainTarget.hitFlashTimer = 0.08;
          this.spawnBurst(chainTarget.x, chainTarget.y, '#facc15', 8, 110);
          this.spawnFloatingText(chainTarget.x, chainTarget.y - 18, `${shock}`, '#facc15', false);
          if (chainTarget.hp <= 0 && chainTarget.state !== 'dying') {
            this.handleEnemyKilled(chainTarget);
          }
        }
      }
    }

    const kb =
      e.kind === 'training_dummy'
        ? 0
        : e.isBoss
        ? knockbackForce * 0.14
        : shieldBlocked
        ? knockbackForce * 0.35
        : knockbackForce;
    e.vx += Math.cos(angleFromPlayer) * kb;
    e.vy += Math.sin(angleFromPlayer) * kb;

    const ultGainBase = shieldBlocked ? 4 : 10;
    const ultGain = this.classId === 'undertaker' ? Math.round(ultGainBase * 1.3) : ultGainBase;
    this.ultimateCharge = Math.min(100, this.ultimateCharge + ultGain);
    soundEngine.playHit(isCrit, shieldBlocked);

    // Scholar Communion link: propagate 35% of damage dealt to all other linked targets
    if (!this.isCommunionSync && !shieldBlocked && (e.communionTimer ?? 0) > 0 && dmg > 0) {
      const sharedDmg = Math.max(1, Math.round(dmg * 0.35));
      this.isCommunionSync = true;
      try {
        for (const other of this.enemies) {
          if (other.id !== e.id && other.state !== 'dying' && (other.communionTimer ?? 0) > 0) {
            other.hp -= sharedDmg;
            other.hitFlashTimer = 0.08;
            this.spawnBurst(other.x, other.y, '#2dd4bf', 5, 70);
            this.spawnFloatingText(other.x, other.y - other.radius - 14, `${sharedDmg}`, '#2dd4bf', false);
            if (other.hp <= 0 && other.kind !== 'training_dummy') {
              this.handleEnemyKilled(other);
            }
          }
        }
      } finally {
        this.isCommunionSync = false;
      }
    }

    if (isCrit || multiplier >= 1.4) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.042);
      this.trauma = Math.min(1, this.trauma + 0.28);
    } else {
      this.trauma = Math.min(1, this.trauma + 0.12);
    }

    this.spawnBurst(e.x, e.y, shieldBlocked ? '#fde047' : isCrit ? '#facc15' : '#ef4444', isCrit ? 14 : 8, 120);
    this.spawnFloatingText(
      e.x + (Math.random() - 0.5) * 14,
      e.y - e.radius - 6,
      shieldBlocked ? `${dmg} BLOCK` : isCrit ? `${dmg}!` : `${dmg}`,
      shieldBlocked ? '#cbd5e1' : isCrit ? '#facc15' : '#f8fafc',
      isCrit
    );

    if (e.kind === 'training_dummy') {
      if (e.hp <= 0) {
        e.hp = e.maxHp;
        e.bleedMeter = 0;
        e.frostMeter = 0;
        e.rotMeter = 0;
        e.rotTimer = 0;
        e.frostTimer = 0;
        e.blackflameTimer = 0;
        this.spawnBurst(e.x, e.y, '#fde047', 16, 110);
        this.spawnFloatingText(e.x, e.y - e.radius - 26, 'TARGET RESET', '#fde047', true);
      }
      return;
    }

    if (e.sharedPoolGroup && !this.isSharedPoolSync) {
      this.isSharedPoolSync = true;
      try {
        for (const partner of this.enemies) {
          if (partner.id !== e.id && partner.sharedPoolGroup === e.sharedPoolGroup && partner.state !== 'dying') {
            partner.hp = e.hp;
          }
        }
      } finally {
        this.isSharedPoolSync = false;
      }
    }

    if (e.isSuperBoss && e.state !== 'dying') {
      if (!e.phase2Triggered && e.hp <= e.maxHp * 0.5) {
        this.triggerSuperBossPhase2(e);
      }
    } else if (e.kind === 'morgott' && !e.phase2Triggered && e.hp <= e.maxHp * 0.55) {
      e.phase2Triggered = true;
      e.speed *= 1.2;
      e.telegraphType = 'holy_halo';
      this.executeEnemyAttack(e);
      this.showBanner('OMEN CURSE', 'Morgott unleashes bloodflame blades!', 2.8);
    } else if (e.kind === 'margit' && !e.phase2Triggered && e.hp <= e.maxHp * 0.55) {
      e.phase2Triggered = true;
      e.speed *= 1.16;
      e.telegraphType = 'holy_halo';
      this.executeEnemyAttack(e);
      this.showBanner('GOLDEN HAMMER DRAWN', 'Margit intensifies his assault!', 2.6);
    }

    if (e.hp <= 0 && e.state !== 'dying') {
      if (e.sharedPoolGroup) {
        for (const partner of this.enemies) {
          if (partner.id !== e.id && partner.sharedPoolGroup === e.sharedPoolGroup) {
            partner.hp = 0;
            partner.state = 'dying';
            partner.koTimer = 0.34;
          }
        }
      }
      this.handleEnemyKilled(e);
    }
  }

  private triggerSuperBossPhase2(e: EnemyEntity) {
    e.phase2Triggered = true;
    e.phaseTransitionTimer = 1.1;
    e.state = 'recover';
    e.stateTimer = 1.1;
    e.vx = 0;
    e.vy = 0;
    e.hasAttackToken = false;
    e.speed *= 1.18;
    e.attackCooldown = 0.4;
    e.telegraphDuration = Math.max(0.46, e.telegraphDuration * 0.85);

    if (e.sharedPoolGroup) {
      for (const partner of this.enemies) {
        if (partner.id !== e.id && partner.sharedPoolGroup === e.sharedPoolGroup) {
          partner.phase2Triggered = true;
          partner.phaseTransitionTimer = 1.1;
          partner.state = 'recover';
          partner.stateTimer = 1.1;
          partner.speed *= 1.16;
          partner.telegraphDuration = Math.max(0.46, partner.telegraphDuration * 0.85);
        }
      }
    }

    // Safe knockback wave during boss phase transition roar
    const distToPlayer = Math.hypot(this.playerX - e.x, this.playerY - e.y);
    if (distToPlayer < 190) {
      const pushAng = Math.atan2(this.playerY - e.y, this.playerX - e.x);
      this.playerX += Math.cos(pushAng) * (190 - distToPlayer);
      this.playerY += Math.sin(pushAng) * (190 - distToPlayer);
      this.iframeTimer = Math.max(this.iframeTimer, 0.5);
      this.resolveObstacleCollisions(true);
    }

    const phaseColors: Record<string, string> = {
      gladius: '#f97316',
      adel: '#c084fc',
      gnoster: '#2dd4bf',
      gnoster_moth: '#2dd4bf',
      maris: '#38bdf8',
      libra: '#facc15',
      fulghor: '#fde047',
      caligo: '#bae6fd',
      heolstor: '#818cf8',
      balancers: '#fef08a',
      dreglord: '#e11d48',
    };
    const roarCol = phaseColors[e.kind] ?? '#fde047';
    this.slashes.push({
      x: e.x,
      y: e.y,
      angle: 0,
      reach: 195,
      arc: Math.PI * 2,
      color: roarCol,
      life: 0.4,
      maxLife: 0.4,
      lineWidth: 7,
    });
    this.spawnBurst(e.x, e.y, roarCol, 34, 210);
    soundEngine.playBossAwaken();
    this.trauma = 0.88;

    switch (e.kind) {
      case 'gladius': {
        e.abilityPool = ['fire_sweep', 'triple_breath', 'pounce_slam', 'pack_split'];
        e.telegraphType = 'pack_split';
        this.executeEnemyAttack(e);
        this.showBanner('TRICEPHALOS · PHASE II', 'Gladius splits into three spectral hounds of Night!', 3.6);
        break;
      }
      case 'adel': {
        e.abilityPool = ['jaw_lunge', 'lightning_eruption', 'tail_whip', 'lightning_tornado'];
        e.telegraphType = 'lightning_tornado';
        this.executeEnemyAttack(e);
        this.showBanner('GAPING JAW · PHASE II', 'Adel roars & summons a violet Lightning Tornado!', 3.6);
        break;
      }
      case 'gnoster':
      case 'gnoster_moth': {
        for (const p of this.enemies) {
          if (p.sharedPoolGroup === 'sentient_pest') {
            p.symbioticMerged = true;
            if (p.kind === 'gnoster') {
              p.abilityPool = ['charge', 'slam', 'burrow_ambush', 'laser_barrage'];
            } else {
              p.abilityPool = ['poison_spores', 'laser_barrage'];
            }
          }
        }
        this.showBanner('SENTIENT PEST · PHASE II', 'Gnoster mounts Fortis for Symbiotic Cosmic Barrage!', 3.6);
        break;
      }
      case 'maris': {
        e.abilityPool = ['tidal_wave', 'summon_jellies', 'water_orbs', 'sleep_lullaby'];
        this.showBanner('AUGUR · PHASE II', 'Maris chants an abyssal Sleep Lullaby — strike to interrupt!', 3.8);
        break;
      }
      case 'libra': {
        e.abilityPool = ['sigil_teleport', 'madness_turrets', 'madness_pillars', 'frenzy_overload'];
        e.telegraphType = 'frenzy_overload';
        this.executeEnemyAttack(e);
        this.showBanner('EQUILIBRIOUS BEAST · PHASE II', 'Libra triggers False Blessing & Frenzy Overload!', 3.6);
        break;
      }
      case 'fulghor': {
        e.abilityPool = ['twinblade_gallop', 'spear_rain', 'comet_dive', 'shadow_arm'];
        e.telegraphType = 'shadow_arm';
        this.executeEnemyAttack(e);
        this.showBanner('DARKDRIFT KNIGHT · PHASE II', 'Fulghor’s corrupted limb erupts as the Darkdrift Shadow Arm!', 3.6);
        break;
      }
      case 'caligo': {
        this.blizzardFogTimer = 14.0;
        e.abilityPool = ['frost_breath', 'wing_ice_shards', 'frost_storm', 'blizzard_icefall'];
        e.telegraphType = 'blizzard_icefall';
        this.executeEnemyAttack(e);
        this.showBanner('FISSURE IN THE FOG · PHASE II', 'Caligo blankets the arena in Blizzard Fog & Ceiling Icefall!', 3.8);
        break;
      }
      case 'heolstor': {
        this.skyTearPhase2 = true;
        e.abilityPool = ['rift_slash', 'moonlight_combo', 'void_meteor', 'sky_tear'];
        e.telegraphType = 'sky_tear';
        this.executeEnemyAttack(e);
        this.showBanner('NIGHT ASPECT · PHASE II', 'Heolstor cleaves the heavens — Sky Tear Elemental Infusion!', 3.8);
        break;
      }
      case 'balancers': {
        for (const p of this.enemies) {
          if (p.sharedPoolGroup === 'balancers_twins') {
            p.abilityPool = ['mirror_lunge', 'harmonic_beams', 'ascendant_choir'];
          }
        }
        e.telegraphType = 'ascendant_choir';
        this.executeEnemyAttack(e);
        this.showBanner('HARMONIA · PHASE II', 'Balancers merge halos for Ascendant Choir dive waves!', 3.6);
        break;
      }
      case 'dreglord': {
        e.abilityPool = ['cleaver_slam', 'ash_swarm', 'rot_burst', 'abyssal_maelstrom'];
        e.telegraphType = 'abyssal_maelstrom';
        this.executeEnemyAttack(e);
        this.showBanner('STRAGHESS · PHASE II', 'Dreglord rips open its chest — Abyssal Maelstrom unleashed!', 3.6);
        break;
      }
    }
  }

  private handleEnemyKilled(e: EnemyEntity) {
    e.state = 'dying';
    e.koTimer = 0.34;
    e.hasAttackToken = false;
    this.kills += 1;
    if (e.isBoss) this.bossesSlain += 1;
    this.hitstopTimer = Math.max(this.hitstopTimer, e.isBoss ? 0.075 : 0.032);
    this.trauma = Math.min(1, this.trauma + (e.isBoss ? 0.8 : 0.22));
    this.spawnBurst(e.x, e.y, e.isBoss ? '#facc15' : '#fde047', e.isBoss ? 36 : 14, 165);

    const runeMult = this.classId === 'ironeye' ? 1.35 : 1;
    const finalRuneReward = Math.max(1, Math.round(e.runeReward * runeMult));
    const moteCount = e.isBoss ? 6 : this.classId === 'ironeye' && Math.random() < 0.35 ? 4 : 3;
    const perMote = Math.max(1, Math.round(finalRuneReward / moteCount));
    for (let m = 0; m < moteCount; m++) {
      const ang = (m / moteCount) * Math.PI * 2 + Math.random() * 0.6;
      const spd = 85 + Math.random() * 90;
      this.pickups.push({
        id: this.nextEntityId++,
        x: e.x,
        y: e.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        amount: m === moteCount - 1 ? Math.max(1, finalRuneReward - perMote * (moteCount - 1)) : perMote,
        life: 16,
        delay: 0.24,
      });
    }

    if (this.stats.lifestealOnKill > 0) {
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + this.stats.lifestealOnKill);
      this.stats.fp = Math.min(this.stats.maxFp, this.stats.fp + 5);
    }

    // Revenant Necromancy passive: defeated non-boss enemies have a 45% chance to rise as allied ghosts
    if (this.classId === 'revenant' && !e.isBoss && e.kind !== 'training_dummy' && Math.random() < 0.45) {
      this.spawnAllySpirit('ghost', e.x, e.y, 14);
      this.spawnFloatingText(e.x, e.y - 20, 'RISEN SHADE', '#a5b4fc', false);
    }

    // Undertaker Confluence passive: burst Ultimate gauge on kills/finishers
    if (this.classId === 'undertaker') {
      this.ultimateCharge = Math.min(100, this.ultimateCharge + (e.isBoss ? 22 : 8));
    }

    if (this.stats.rotExplosionOnKill) {
      const sporeCount = 6;
      const sporeDmg = Math.max(12, Math.round(this.getEffectiveAttackPower() * 0.55));
      this.spawnBurst(e.x, e.y, '#fb7185', 16, 145);
      for (let s = 0; s < sporeCount; s++) {
        const ang = (s / sporeCount) * Math.PI * 2 + Math.random() * 0.3;
        this.projectiles.push({
          id: this.nextEntityId++,
          fromPlayer: true,
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 265,
          vy: Math.sin(ang) * 265,
          radius: 7,
          damage: sporeDmg,
          life: 1.05,
          maxLife: 1.05,
          color: '#fb7185',
          kind: 'rot_spore',
          statusKind: 'rot',
          statusBuildup: 34,
          pierce: 1,
        });
      }
    }

    if (e.isBoss) {
      this.smithingStones += 1;
      if (this.classId === 'ironeye' && Math.random() < 0.25) {
        this.smithingStones += 1;
        this.spawnFloatingText(e.x, e.y - 28, 'EAGLE EYE +STONE', '#4ade80', true);
      }
    }

    // Spawn a glowing Dormant Power Boss Reward Orb (3-Card Picker) when any boss falls!
    if (e.isBoss && !e.isSuperBoss) {
      const carriedIds = [...this.rightHandSlots, ...this.leftHandSlots]
        .filter((s): s is WeaponInstance => s !== null)
        .map((s) => s.defId);
      const cards = rollBossRewardCards(
        [...this.ownedBoons.map((b) => b.id), ...this.equippedRelicIds],
        carriedIds,
        e.dropsWeaponId
      );
      const dropX = e.kind === 'morgott' ? e.x - 95 : e.x;
      const dropY = e.kind === 'morgott' ? e.y + 45 : e.y;
      this.bossRewardDrops.push({
        id: `drop_${this.nextEntityId++}`,
        x: dropX,
        y: dropY,
        bossName: e.name,
        cards,
      });
    }

    if (e.kind === 'margit' && this.dayPhase === 'night1') {
      this.dayPhase = 'day2';
      this.phaseElapsed = 0;
      this.ring = computeRingState('day2', 0, this.night2Region.x, this.night2Region.y);
      this.stats.flasks = this.stats.maxFlasks;
      soundEngine.playGraceRest();
      this.showBanner(
        'NIGHT I CLEARED',
        `Claim Margit's Dormant Power Orb [F] · Day II Ring shifts toward ${this.night2Region.name}`,
        4.6
      );
      this.emitHud();
    } else if (e.kind === 'morgott' && this.dayPhase === 'night2') {
      this.dayPhase = 'nightlord_gate';
      this.phaseElapsed = 0;
      this.nightPortalActive = true;
      this.nightPortalX = this.night2Region.x;
      this.nightPortalY = this.night2Region.y;
      this.ring = computeRingState('nightlord_gate', 0, this.night2Region.x, this.night2Region.y);
      this.stats.flasks = this.stats.maxFlasks;
      soundEngine.playBossAwaken();
      const targetExp =
        NIGHTLORD_EXPEDITIONS.find((ex) => ex.id === this.selectedNightlordId) ?? NIGHTLORD_EXPEDITIONS[1];
      this.showBanner(
        'DARK WINDOW OPENED',
        `Claim Morgott’s Orb [F], then step into the Dark Window to face ${targetExp.bossName}!`,
        5.2
      );
      this.emitHud();
    } else if (e.isSuperBoss) {
      soundEngine.playVictory();
      this.finalizeOutcome(true);
    } else if (e.isBoss) {
      this.showBanner('DORMANT POWER DROPPED', `Approach ${e.name}'s Orb & press [F] to pick 1 of 3 Rewards`, 3.4);
    }
  }

  private updateEnemies(dt: number) {
    const worldSize = this.getActiveWorldSize();
    const px = this.playerX;
    const py = this.playerY;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      if (e.frostTimer > 0) e.frostTimer = Math.max(0, e.frostTimer - dt);
      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      if (e.markedTimer && e.markedTimer > 0) e.markedTimer = Math.max(0, e.markedTimer - dt);
      if (e.soulbloodTimer && e.soulbloodTimer > 0) e.soulbloodTimer = Math.max(0, e.soulbloodTimer - dt);
      if (e.analyzedTimer && e.analyzedTimer > 0) e.analyzedTimer = Math.max(0, e.analyzedTimer - dt);
      if (e.communionTimer && e.communionTimer > 0) e.communionTimer = Math.max(0, e.communionTimer - dt);
      if (e.recentDamageTimer && e.recentDamageTimer > 0) {
        e.recentDamageTimer = Math.max(0, e.recentDamageTimer - dt);
        if (e.recentDamageTimer <= 0) e.recentDamageTaken = 0;
      }

      if (e.rotTimer > 0 && e.state !== 'dying') {
        e.rotTimer -= dt;
        e.rotTickTimer -= dt;
        if (e.rotTickTimer <= 0) {
          e.rotTickTimer = 0.8;
          const rotDmg = Math.max(6, Math.round(e.maxHp * 0.032));
          e.hp -= rotDmg;
          this.spawnBurst(e.x, e.y, '#fb7185', 4, 55);
          this.spawnFloatingText(e.x, e.y - e.radius - 8, `${rotDmg}`, '#fb7185', false);
          if (e.hp <= 0) {
            if (e.kind === 'training_dummy') {
              e.hp = e.maxHp;
              e.rotTimer = 0;
              e.rotMeter = 0;
              this.spawnFloatingText(e.x, e.y - e.radius - 26, 'TARGET RESET', '#fde047', true);
            } else {
              this.handleEnemyKilled(e);
              continue;
            }
          }
        }
      }

      if (e.blackflameTimer && e.blackflameTimer > 0 && e.state !== 'dying') {
        e.blackflameTimer -= dt;
        e.blackflameTickTimer = (e.blackflameTickTimer ?? 0.6) - dt;
        if (e.blackflameTickTimer <= 0) {
          e.blackflameTickTimer = 0.6;
          const bfDmg = Math.max(8, Math.min(180, Math.round(e.maxHp * (e.isBoss ? 0.018 : 0.045))));
          e.hp -= bfDmg;
          this.spawnBurst(e.x, e.y, '#e2e8f0', 4, 65);
          this.spawnFloatingText(e.x, e.y - e.radius - 14, `${bfDmg}`, '#e2e8f0', false);
          if (e.hp <= 0) {
            if (e.kind === 'training_dummy') {
              e.hp = e.maxHp;
              e.blackflameTimer = 0;
              this.spawnFloatingText(e.x, e.y - e.radius - 26, 'TARGET RESET', '#fde047', true);
            } else {
              this.handleEnemyKilled(e);
              continue;
            }
          }
        }
      }

      if (e.kind === 'training_dummy') {
        e.vx = 0;
        e.vy = 0;
        e.state = 'idle';
        continue;
      }

      if (e.state === 'dying') {
        e.koTimer -= dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vx *= 0.88;
        e.vy *= 0.88;
        if (e.koTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      if (e.phaseTransitionTimer && e.phaseTransitionTimer > 0) {
        e.phaseTransitionTimer = Math.max(0, e.phaseTransitionTimer - dt);
        e.vx = 0;
        e.vy = 0;
        continue;
      }

      const dx = px - e.x;
      const dy = py - e.y;
      const distSq = dx * dx + dy * dy;

      // Fast-path for distant stationed idle enemies (keeps 680+ enemies ultra smooth at 60fps!)
      if (e.state === 'idle') {
        const aggroSq = e.aggroRadius * e.aggroRadius;
        if (distSq > aggroSq || this.flight.active || (this.stealthTimer > 0 && !e.isBoss)) {
          continue;
        }
        if (shouldEnemyAggro(Math.sqrt(distSq), e.aggroRadius)) {
          e.state = 'chase';
          if (e.isBoss && !e.isNightBoss) {
            soundEngine.playBossAwaken();
          }
        }
        continue;
      }

      const dist = Math.sqrt(distSq);
      const distFromHome = Math.hypot(e.x - e.homeX, e.y - e.homeY);
      const angleToPlayer = Math.atan2(dy, dx);
      const frostMult = e.frostTimer > 0 ? 0.68 : 1;

      if (e.state === 'staggered') {
        e.stateTimer -= dt;
        e.vx *= 0.88;
        e.vy *= 0.88;
        if (e.stateTimer <= 0) e.state = 'chase';
      } else if (e.state === 'returning') {
        const hdx = e.homeX - e.x;
        const hdy = e.homeY - e.y;
        const hdist = Math.hypot(hdx, hdy);
        if (!this.flight.active && !(this.stealthTimer > 0 && !e.isBoss) && shouldEnemyAggro(dist, e.aggroRadius * 0.85)) {
          e.state = 'chase';
        } else if (hdist < 24) {
          e.state = 'idle';
          e.vx = 0;
          e.vy = 0;
          continue;
        } else {
          e.facingAngle = Math.atan2(hdy, hdx);
          e.vx = (hdx / hdist) * e.speed * 0.9;
          e.vy = (hdy / hdist) * e.speed * 0.9;
        }
      } else if (e.state === 'chase') {
        if (
          (!e.isNightBoss && shouldEnemyLeash(distFromHome, e.leashRadius) && dist > e.aggroRadius * 1.45) ||
          this.flight.active ||
          (this.stealthTimer > 0 && !e.isBoss)
        ) {
          if (!e.isNightBoss) {
            e.state = 'returning';
            e.hasAttackToken = false;
            continue;
          }
        }

        e.facingAngle = angleToPlayer;
        const moveSpd = e.speed * frostMult;
        const isMothMerged = e.kind === 'gnoster_moth' && e.symbioticMerged;
        const isRangedKind =
          e.kind === 'scholar' ||
          e.kind === 'albinauric' ||
          e.kind === 'loretta' ||
          (e.kind === 'gnoster_moth' && !isMothMerged) ||
          e.kind === 'maris';

        if (isMothMerged) {
          const beetle = this.enemies.find((b) => b.kind === 'gnoster' && b.state !== 'dying');
          if (beetle) {
            e.x = beetle.x;
            e.y = beetle.y - 18;
            e.vx = 0;
            e.vy = 0;
            e.facingAngle = angleToPlayer;
            if (e.attackCooldown <= 0) {
              e.state = 'windup';
              e.telegraphType = 'laser_barrage';
              e.stateTimer = e.telegraphDuration;
              e.targetX = px;
              e.targetY = py;
              soundEngine.playEnemyTelegraph();
            }
          }
        } else if (isRangedKind) {
          const minR = e.isSuperBoss ? 190 : 145;
          const maxR = e.isSuperBoss ? 340 : 275;
          if (dist < minR) {
            e.vx = -Math.cos(angleToPlayer) * moveSpd;
            e.vy = -Math.sin(angleToPlayer) * moveSpd;
          } else if (dist > maxR) {
            e.vx = Math.cos(angleToPlayer) * moveSpd;
            e.vy = Math.sin(angleToPlayer) * moveSpd;
          } else {
            e.vx = -Math.sin(angleToPlayer) * moveSpd * 0.72;
            e.vy = Math.cos(angleToPlayer) * moveSpd * 0.72;
          }
          if (dist < (e.isSuperBoss ? 480 : 340) && e.attackCooldown <= 0 && (e.isBoss || canClaimAttackToken(this.enemies, 4))) {
            e.hasAttackToken = true;
            e.state = 'windup';
            e.telegraphType = e.abilityPool[Math.floor(Math.random() * e.abilityPool.length)] || 'ranged';
            e.stateTimer = e.telegraphType === 'sleep_lullaby' ? 1.35 : e.telegraphDuration;
            e.lullabyInterruptDmg = 0;
            e.targetX = px;
            e.targetY = py;
            soundEngine.playEnemyTelegraph();
          }
        } else {
          const triggerRange = e.isSuperBoss ? 310 : e.isBoss ? 225 : e.kind === 'crucible' || e.kind === 'banished_knight' ? 105 : 80;
          e.vx = Math.cos(angleToPlayer) * moveSpd;
          e.vy = Math.sin(angleToPlayer) * moveSpd;

          if (dist <= triggerRange && e.attackCooldown <= 0 && (e.isBoss || canClaimAttackToken(this.enemies, 4))) {
            e.hasAttackToken = true;
            e.state = 'windup';
            e.targetX = px;
            e.targetY = py;
            const pool = e.abilityPool.length > 0 ? e.abilityPool : ['slash' as const];
            e.telegraphType = pool[Math.floor(Math.random() * pool.length)];
            e.stateTimer = e.telegraphType === 'sleep_lullaby' ? 1.35 : e.telegraphDuration;
            e.lullabyInterruptDmg = 0;
            soundEngine.playEnemyTelegraph();
          }
        }
      } else if (e.state === 'windup') {
        e.vx *= 0.8;
        e.vy *= 0.8;
        e.stateTimer -= dt;
        if (
          e.telegraphType !== 'charge' &&
          e.telegraphType !== 'jaw_lunge' &&
          e.telegraphType !== 'twinblade_gallop' &&
          e.telegraphType !== 'mirror_lunge'
        ) {
          e.facingAngle = Math.atan2(e.targetY - e.y, e.targetX - e.x);
        }
        if (e.telegraphType === 'sleep_lullaby' && Math.random() < 0.25) {
          this.spawnBurst(e.x, e.y, '#c4b5fd', 2, 110);
        }
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          const isDashAttack =
            e.telegraphType === 'charge' ||
            e.telegraphType === 'jaw_lunge' ||
            e.telegraphType === 'twinblade_gallop' ||
            e.telegraphType === 'mirror_lunge' ||
            e.telegraphType === 'pounce_slam';
          e.stateTimer = e.telegraphType === 'comet_dive' ? 0.65 : isDashAttack ? 0.34 : 0.16;
          if (e.telegraphType === 'comet_dive') {
            e.isShadowJump = true;
          }
          this.executeEnemyAttack(e);
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        const isDashAttack =
          e.telegraphType === 'charge' ||
          e.telegraphType === 'jaw_lunge' ||
          e.telegraphType === 'twinblade_gallop' ||
          e.telegraphType === 'mirror_lunge' ||
          e.telegraphType === 'pounce_slam';
        if (isDashAttack) {
          const ang = e.facingAngle;
          const dashSpd = e.telegraphType === 'twinblade_gallop' || e.telegraphType === 'mirror_lunge' ? 480 : e.isBoss ? 425 : 320;
          e.vx = Math.cos(ang) * dashSpd;
          e.vy = Math.sin(ang) * dashSpd;
          if (checkCircleOverlap(e.x, e.y, e.radius + 10, px, py, this.playerRadius)) {
            const chargeDmg = (e.analyzedTimer ?? 0) > 0 ? Math.round(e.damage * 0.7) : e.damage;
            this.applyPlayerDamage(chargeDmg, false);
            e.state = 'recover';
            e.stateTimer = 0.45;
            e.hasAttackToken = false;
          }
        } else if (e.telegraphType === 'comet_dive' && e.isShadowJump) {
          e.vx = (px - e.x) * 2.4;
          e.vy = (py - e.y) * 2.4;
        }
        if (e.stateTimer <= 0) {
          if (e.telegraphType === 'comet_dive' && e.isShadowJump) {
            e.isShadowJump = false;
            const crashDmg = (e.analyzedTimer ?? 0) > 0 ? Math.round(e.damage * 0.7) : e.damage;
            this.spawnBurst(e.x, e.y, '#fde047', 28, 210);
            this.trauma = Math.min(1, this.trauma + 0.52);
            this.slashes.push({ x: e.x, y: e.y, angle: 0, reach: 145, arc: Math.PI * 2, color: '#fde047', life: 0.25, maxLife: 0.25, lineWidth: 8 });
            if (checkCircleOverlap(e.x, e.y, 145, px, py, this.playerRadius)) {
              this.applyPlayerDamage(Math.round(crashDmg * 1.25), false);
            }
          }
          e.state = 'recover';
          e.stateTimer = e.isSuperBoss ? 0.24 : e.isBoss ? 0.34 : 0.52;
          e.attackCooldown = e.isSuperBoss ? (e.phase2Triggered ? 0.38 : 0.52) : e.isBoss ? 0.64 : 0.96;
          e.hasAttackToken = false;
        }
      } else if (e.state === 'recover') {
        e.vx *= 0.85;
        e.vy *= 0.85;
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'chase';
      }

      const prevEx = e.x;
      const prevEy = e.y;
      e.x = Math.max(40, Math.min(worldSize - 40, e.x + e.vx * dt));
      e.y = Math.max(40, Math.min(worldSize - 40, e.y + e.vy * dt));
      e.walkDist += Math.hypot(e.x - prevEx, e.y - prevEy);

      for (const obs of this.obstacles) {
        if (Math.abs(e.x - obs.x) > 80 || Math.abs(e.y - obs.y) > 80) continue;
        const odx = e.x - obs.x;
        const ody = e.y - obs.y;
        const odist = Math.hypot(odx, ody);
        const minD = e.radius + obs.radius;
        if (odist < minD && odist > 0.001) {
          e.x = obs.x + (odx / odist) * minD;
          e.y = obs.y + (ody / odist) * minD;
        }
      }
    }
  }

  private executeEnemyAttack(e: EnemyEntity) {
    const ang = Math.atan2(this.playerY - e.y, this.playerX - e.x);
    const atkDmg = (e.analyzedTimer ?? 0) > 0 ? Math.round(e.damage * 0.7) : e.damage;

    switch (e.telegraphType) {
      case 'ranged': {
        const count = e.isSuperBoss ? 5 : e.isBoss ? 3 : e.kind === 'albinauric' ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const spread = count > 1 ? (i - (count - 1) / 2) * 0.22 : 0;
          const a = ang + spread;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x + Math.cos(a) * e.radius,
            y: e.y + Math.sin(a) * e.radius,
            vx: Math.cos(a) * (e.isSuperBoss ? 395 : e.isBoss ? 360 : 280),
            vy: Math.sin(a) * (e.isSuperBoss ? 395 : e.isBoss ? 360 : 280),
            radius: 7,
            damage: atkDmg,
            life: 1.8,
            maxLife: 1.8,
            color: e.kind === 'margit' || e.kind === 'morgott' ? '#fde047' : '#38bdf8',
            kind: e.kind === 'margit' || e.kind === 'morgott' ? 'omen_dagger' : 'enemy_bolt',
          });
        }
        return;
      }
      case 'slam': {
        const slamRadius = e.isSuperBoss ? 145 : e.isBoss ? 115 : 80;
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.targetX,
          y: e.targetY,
          radius: slamRadius,
          timer: 0.22,
          maxTimer: 0.22,
          damage: atkDmg,
          fromPlayer: false,
          kind: 'slam_telegraph',
          triggered: false,
        });
        return;
      }
      case 'fire_sweep': {
        const reach = e.isBoss ? 145 : 95;
        this.slashes.push({ x: e.x, y: e.y, angle: e.facingAngle, reach, arc: 2.2, color: '#f97316', life: 0.25, maxLife: 0.25 });
        if (checkArcHit(e.x, e.y, e.facingAngle, reach, 1.15, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(atkDmg, false);
        }
        [-0.35, 0, 0.35].forEach((off) => {
          const a = e.facingAngle + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 275,
            vy: Math.sin(a) * 275,
            radius: 9,
            damage: Math.round(atkDmg * 0.72),
            life: 1.5,
            maxLife: 1.5,
            color: '#fb923c',
            kind: 'nightflame_orb',
          });
        });
        return;
      }
      case 'nova_aoe': {
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.x,
          y: e.y,
          radius: e.isSuperBoss ? 185 : 140,
          timer: 0.28,
          maxTimer: 0.28,
          damage: Math.round(atkDmg * 1.1),
          fromPlayer: false,
          kind: 'nightflame_burst',
          triggered: false,
        });
        return;
      }
      case 'frost_storm': {
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.targetX,
          y: e.targetY,
          radius: 130,
          timer: 0.3,
          maxTimer: 0.3,
          damage: atkDmg,
          fromPlayer: false,
          kind: 'frost_nova',
          triggered: false,
        });
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + e.facingAngle;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 245,
            vy: Math.sin(a) * 245,
            radius: 8,
            damage: Math.round(atkDmg * 0.68),
            life: 1.6,
            maxLife: 1.6,
            color: '#7dd3fc',
            kind: 'enemy_bolt',
          });
        }
        return;
      }
      case 'bleed_flurry': {
        this.slashes.push({ x: e.x, y: e.y, angle: e.facingAngle, reach: 120, arc: 2.0, color: '#dc2626', life: 0.24, maxLife: 0.24 });
        if (checkArcHit(e.x, e.y, e.facingAngle, 120, 1.05, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(Math.round(atkDmg * 1.12), false);
        }
        [-0.25, 0.25].forEach((off) => {
          const a = ang + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 325,
            vy: Math.sin(a) * 325,
            radius: 8,
            damage: Math.round(atkDmg * 0.72),
            life: 1.4,
            maxLife: 1.4,
            color: '#ef4444',
            kind: 'omen_dagger',
          });
        });
        return;
      }
      case 'lightning_call': {
        for (let l = 0; l < 3; l++) {
          const ox = l === 0 ? 0 : (Math.random() - 0.5) * 160;
          const oy = l === 0 ? 0 : (Math.random() - 0.5) * 160;
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + ox,
            y: this.playerY + oy,
            radius: 75,
            timer: 0.36 + l * 0.14,
            maxTimer: 0.36 + l * 0.14,
            damage: Math.round(atkDmg * 0.95),
            fromPlayer: false,
            kind: 'lightning_strike',
            triggered: false,
          });
        }
        return;
      }
      case 'holy_halo': {
        const count = e.isBoss ? 8 : 5;
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + e.facingAngle;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 260,
            vy: Math.sin(a) * 260,
            radius: 9,
            damage: Math.round(atkDmg * 0.75),
            life: 1.75,
            maxLife: 1.75,
            color: '#fde047',
            kind: 'holy_wave',
          });
        }
        return;
      }
      case 'rot_burst': {
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.targetX,
          y: e.targetY,
          radius: 105,
          timer: 0.32,
          maxTimer: 0.32,
          damage: atkDmg,
          fromPlayer: false,
          kind: 'rot_pool',
          triggered: false,
        });
        return;
      }
      case 'void_meteor': {
        const count = e.isSuperBoss ? 5 : 3;
        for (let m = 0; m < count; m++) {
          const ox = m === 0 ? 0 : (Math.random() - 0.5) * 240;
          const oy = m === 0 ? 0 : (Math.random() - 0.5) * 240;
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + ox,
            y: this.playerY + oy,
            radius: 88,
            timer: 0.42 + m * 0.16,
            maxTimer: 0.42 + m * 0.16,
            damage: Math.round(atkDmg * 1.1),
            fromPlayer: false,
            kind: 'void_meteor',
            triggered: false,
          });
        }
        return;
      }
      // 1. Gladius (Tricephalos) Signatures
      case 'triple_breath': {
        [-0.42, 0, 0.42].forEach((coneOff) => {
          const baseA = e.facingAngle + coneOff;
          for (let j = -1; j <= 1; j++) {
            const a = baseA + j * 0.08;
            this.projectiles.push({
              id: this.nextEntityId++,
              fromPlayer: false,
              x: e.x + Math.cos(a) * e.radius,
              y: e.y + Math.sin(a) * e.radius,
              vx: Math.cos(a) * 320,
              vy: Math.sin(a) * 320,
              radius: 9,
              damage: Math.round(atkDmg * 0.72),
              life: 1.45,
              maxLife: 1.45,
              color: '#f97316',
              kind: 'nightflame_orb',
            });
          }
        });
        return;
      }
      case 'pounce_slam': {
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.targetX,
          y: e.targetY,
          radius: 135,
          timer: 0.34,
          maxTimer: 0.34,
          damage: Math.round(atkDmg * 1.12),
          fromPlayer: false,
          kind: 'nightflame_burst',
          triggered: false,
        });
        return;
      }
      case 'pack_split': {
        const aliveWolves = this.enemies.filter((w) => w.kind === 'gladius_echo' && w.state !== 'dying').length;
        if (aliveWolves < 2) {
          const wolfA = makeEnemy('gladius_echo', e.x - 135, e.y - 60);
          const wolfB = makeEnemy('gladius_echo', e.x + 135, e.y - 60);
          this.enemies.push(wolfA, wolfB);
        }
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 290,
            vy: Math.sin(a) * 290,
            radius: 9,
            damage: Math.round(atkDmg * 0.7),
            life: 1.4,
            maxLife: 1.4,
            color: '#fb923c',
            kind: 'nightflame_orb',
          });
        }
        return;
      }
      // 2. Adel (Gaping Jaw) Signatures
      case 'jaw_lunge': {
        this.slashes.push({ x: e.x, y: e.y, angle: e.facingAngle, reach: 135, arc: 1.5, color: '#c084fc', life: 0.24, maxLife: 0.24, lineWidth: 9 });
        this.spawnBurst(e.x + Math.cos(e.facingAngle) * 45, e.y + Math.sin(e.facingAngle) * 45, '#a855f7', 16, 150);
        return;
      }
      case 'lightning_eruption': {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + e.facingAngle;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 340,
            vy: Math.sin(a) * 340,
            radius: 9,
            damage: Math.round(atkDmg * 0.8),
            life: 1.5,
            maxLife: 1.5,
            color: '#c084fc',
            kind: 'enemy_bolt',
          });
          this.hazards.push({
            id: this.nextEntityId++,
            x: e.x + Math.cos(a) * 145,
            y: e.y + Math.sin(a) * 145,
            radius: 64,
            timer: 0.44,
            maxTimer: 0.44,
            damage: Math.round(atkDmg * 0.85),
            fromPlayer: false,
            kind: 'lightning_strike',
            triggered: false,
          });
        }
        return;
      }
      case 'lightning_tornado': {
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.targetX,
          y: e.targetY,
          radius: 145,
          timer: 5.5,
          maxTimer: 5.5,
          damage: Math.round(atkDmg * 0.45),
          fromPlayer: false,
          kind: 'lightning_tornado',
          triggered: false,
          tickTimer: 0.55,
          vx: Math.cos(ang) * 75,
          vy: Math.sin(ang) * 75,
        });
        return;
      }
      case 'tail_whip': {
        this.slashes.push({ x: e.x, y: e.y, angle: 0, reach: 155, arc: Math.PI * 2, color: '#a855f7', life: 0.24, maxLife: 0.24, lineWidth: 8 });
        if (checkCircleOverlap(e.x, e.y, 155, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(atkDmg, false);
        }
        return;
      }
      // 3. Gnoster (Sentient Pest) Signatures
      case 'poison_spores': {
        for (let s = 0; s < 2; s++) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + (s === 0 ? -45 : 45),
            y: this.playerY + (Math.random() - 0.5) * 80,
            radius: 92,
            timer: 4.5,
            maxTimer: 4.5,
            damage: Math.round(atkDmg * 0.38),
            fromPlayer: false,
            kind: 'rot_pool',
            triggered: false,
            tickTimer: 0.5,
          });
        }
        [-0.25, 0, 0.25].forEach((off) => {
          const a = ang + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 280,
            vy: Math.sin(a) * 280,
            radius: 8,
            damage: Math.round(atkDmg * 0.7),
            life: 1.7,
            maxLife: 1.7,
            color: '#2dd4bf',
            kind: 'rot_spore',
            homing: true,
          });
        });
        return;
      }
      case 'burrow_ambush': {
        this.hazards.push({
          id: this.nextEntityId++,
          x: this.playerX,
          y: this.playerY,
          radius: 120,
          timer: 0.72,
          maxTimer: 0.72,
          damage: Math.round(atkDmg * 1.15),
          fromPlayer: false,
          kind: 'burrow_ambush',
          triggered: false,
          ownerEnemyId: e.id,
        });
        return;
      }
      case 'laser_barrage': {
        for (let b = -2; b <= 2; b++) {
          const a = ang + b * 0.16;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 430,
            vy: Math.sin(a) * 430,
            radius: 10,
            damage: Math.round(atkDmg * 0.78),
            life: 1.5,
            maxLife: 1.5,
            color: '#2dd4bf',
            kind: 'cosmic_beam',
          });
        }
        return;
      }
      // 4. Maris (Augur) Signatures
      case 'tidal_wave': {
        [-0.3, 0, 0.3].forEach((off) => {
          const a = ang + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 240,
            vy: Math.sin(a) * 240,
            radius: 15,
            damage: Math.round(atkDmg * 0.88),
            life: 2.1,
            maxLife: 2.1,
            color: '#38bdf8',
            kind: 'tidal_wave',
          });
        });
        return;
      }
      case 'summon_jellies': {
        const existing = this.enemies.filter((m) => m.kind === 'maris_jelly' && m.state !== 'dying').length;
        const toSpawn = Math.max(0, Math.min(3, 5 - existing));
        for (let j = 0; j < toSpawn; j++) {
          const a = (j / 3) * Math.PI * 2 + e.facingAngle;
          const jelly = makeEnemy('maris_jelly', e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 90);
          this.enemies.push(jelly);
        }
        return;
      }
      case 'water_orbs': {
        for (let w = 0; w < 3; w++) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + (Math.random() - 0.5) * 180,
            y: this.playerY + (Math.random() - 0.5) * 180,
            radius: 95,
            timer: 0.78 + w * 0.14,
            maxTimer: 0.78 + w * 0.14,
            damage: Math.round(atkDmg * 0.9),
            fromPlayer: false,
            kind: 'water_puddle',
            triggered: false,
          });
        }
        return;
      }
      case 'sleep_lullaby': {
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.x,
          y: e.y,
          radius: 420,
          timer: 0.45,
          maxTimer: 0.45,
          damage: Math.round(atkDmg * 1.25),
          fromPlayer: false,
          kind: 'sleep_lullaby',
          triggered: false,
        });
        return;
      }
      // 5. Libra (Equilibrious Beast) Signatures
      case 'sigil_teleport': {
        this.spawnBurst(e.x, e.y, '#facc15', 20, 140);
        const teleAng = ang + Math.PI + (Math.random() - 0.5) * 1.2;
        e.x = Math.max(80, Math.min(this.getActiveWorldSize() - 80, this.playerX + Math.cos(teleAng) * 95));
        e.y = Math.max(80, Math.min(this.getActiveWorldSize() - 80, this.playerY + Math.sin(teleAng) * 95));
        this.spawnBurst(e.x, e.y, '#fde047', 20, 155);
        this.hazards.push({
          id: this.nextEntityId++,
          x: this.playerX,
          y: this.playerY,
          radius: 125,
          timer: 0.35,
          maxTimer: 0.35,
          damage: atkDmg,
          fromPlayer: false,
          kind: 'slam_telegraph',
          triggered: false,
        });
        return;
      }
      case 'madness_turrets': {
        for (let t = 0; t < 3; t++) {
          const ta = (t / 3) * Math.PI * 2 + this.elapsedSeconds;
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + Math.cos(ta) * 210,
            y: this.playerY + Math.sin(ta) * 210,
            radius: 28,
            timer: 3.6,
            maxTimer: 3.6,
            damage: Math.round(atkDmg * 0.65),
            fromPlayer: false,
            kind: 'madness_turret',
            triggered: false,
            tickTimer: 0.9,
          });
        }
        return;
      }
      case 'madness_pillars': {
        for (let p = 0; p < 3; p++) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + (p === 0 ? 0 : (Math.random() - 0.5) * 165),
            y: this.playerY + (p === 0 ? 0 : (Math.random() - 0.5) * 165),
            radius: 78,
            timer: 0.55 + p * 0.16,
            maxTimer: 0.55 + p * 0.16,
            damage: atkDmg,
            fromPlayer: false,
            kind: 'madness_pillar',
            triggered: false,
          });
        }
        return;
      }
      case 'frenzy_overload': {
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + e.facingAngle;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 310,
            vy: Math.sin(a) * 310,
            radius: 9,
            damage: Math.round(atkDmg * 0.78),
            life: 1.65,
            maxLife: 1.65,
            color: '#facc15',
            kind: 'madness_bolt',
          });
        }
        this.slashes.push({ x: e.x, y: e.y, angle: ang, reach: 145, arc: 2.3, color: '#fde047', life: 0.25, maxLife: 0.25, lineWidth: 8 });
        if (checkArcHit(e.x, e.y, ang, 145, 1.2, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(Math.round(atkDmg * 1.1), false);
        }
        return;
      }
      // 6. Fulghor (Darkdrift Knight) Signatures
      case 'twinblade_gallop': {
        this.slashes.push({ x: e.x, y: e.y, angle: 0, reach: 145, arc: Math.PI * 2, color: '#fde047', life: 0.28, maxLife: 0.28, lineWidth: 7 });
        return;
      }
      case 'spear_rain': {
        for (let s = 0; s < 5; s++) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + (s === 0 ? 0 : (Math.random() - 0.5) * 230),
            y: this.playerY + (s === 0 ? 0 : (Math.random() - 0.5) * 230),
            radius: 74,
            timer: 0.65 + s * 0.14,
            maxTimer: 0.65 + s * 0.14,
            damage: Math.round(atkDmg * 0.92),
            fromPlayer: false,
            kind: 'spear_rain',
            triggered: false,
          });
        }
        return;
      }
      case 'comet_dive': {
        this.hazards.push({
          id: this.nextEntityId++,
          x: this.playerX,
          y: this.playerY,
          radius: 145,
          timer: 0.65,
          maxTimer: 0.65,
          damage: 0,
          fromPlayer: false,
          kind: 'comet_reticle',
          triggered: false,
        });
        return;
      }
      case 'shadow_arm': {
        this.slashes.push({ x: e.x, y: e.y, angle: ang, reach: 175, arc: 2.6, color: '#4c1d95', life: 0.28, maxLife: 0.28, lineWidth: 11 });
        if (checkArcHit(e.x, e.y, ang, 175, 1.3, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(Math.round(atkDmg * 1.18), false);
        }
        [-0.35, 0, 0.35].forEach((off) => {
          const a = ang + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 355,
            vy: Math.sin(a) * 355,
            radius: 11,
            damage: Math.round(atkDmg * 0.8),
            life: 1.5,
            maxLife: 1.5,
            color: '#9333ea',
            kind: 'void_lance',
          });
        });
        return;
      }
      // 7. Caligo (Fissure in the Fog) Signatures
      case 'frost_breath': {
        for (let j = -2; j <= 2; j++) {
          const a = e.facingAngle + j * 0.16;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 305,
            vy: Math.sin(a) * 305,
            radius: 10,
            damage: Math.round(atkDmg * 0.72),
            life: 1.4,
            maxLife: 1.4,
            color: '#7dd3fc',
            kind: 'icicle',
          });
        }
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.x + Math.cos(e.facingAngle) * 145,
          y: e.y + Math.sin(e.facingAngle) * 145,
          radius: 95,
          timer: 4.5,
          maxTimer: 4.5,
          damage: Math.round(atkDmg * 0.32),
          fromPlayer: false,
          kind: 'frost_ice',
          triggered: false,
          tickTimer: 0.55,
        });
        return;
      }
      case 'wing_ice_shards': {
        if (Math.hypot(this.playerX - e.x, this.playerY - e.y) < 190) {
          this.playerX += Math.cos(ang) * 58;
          this.playerY += Math.sin(ang) * 58;
          this.resolveObstacleCollisions(true);
        }
        for (let k = -3; k <= 3; k++) {
          const a = ang + k * 0.18;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 365,
            vy: Math.sin(a) * 365,
            radius: 8,
            damage: Math.round(atkDmg * 0.7),
            life: 1.5,
            maxLife: 1.5,
            color: '#bae6fd',
            kind: 'icicle',
          });
        }
        return;
      }
      case 'blizzard_icefall': {
        this.blizzardFogTimer = 11.0;
        for (let b = 0; b < 6; b++) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + (b === 0 ? 0 : (Math.random() - 0.5) * 320),
            y: this.playerY + (b === 0 ? 0 : (Math.random() - 0.5) * 320),
            radius: 95,
            timer: 0.72 + b * 0.16,
            maxTimer: 0.72 + b * 0.16,
            damage: Math.round(atkDmg * 1.15),
            fromPlayer: false,
            kind: 'icefall_boulder',
            triggered: false,
          });
        }
        return;
      }
      // 8. Heolstor (Night Aspect) Signatures
      case 'rift_slash': {
        const rx2 = e.x + Math.cos(ang) * 310;
        const ry2 = e.y + Math.sin(ang) * 310;
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.x,
          y: e.y,
          x2: rx2,
          y2: ry2,
          radius: 42,
          timer: 0.65,
          maxTimer: 0.65,
          damage: Math.round(atkDmg * 1.12),
          fromPlayer: false,
          kind: 'rift_line',
          triggered: false,
        });
        return;
      }
      case 'moonlight_combo': {
        this.slashes.push({ x: e.x, y: e.y, angle: ang, reach: 150, arc: 2.3, color: '#38bdf8', life: 0.25, maxLife: 0.25, lineWidth: 9 });
        if (checkArcHit(e.x, e.y, ang, 150, 1.15, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(atkDmg, false);
        }
        [-0.22, 0, 0.22].forEach((off) => {
          const a = ang + off;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 390,
            vy: Math.sin(a) * 390,
            radius: 10,
            damage: Math.round(atkDmg * 0.76),
            life: 1.5,
            maxLife: 1.5,
            color: '#60a5fa',
            kind: 'void_lance',
            isSword: true,
          });
        });
        return;
      }
      case 'sky_tear': {
        const elems: Array<{ col: string; kind: HazardZone['kind'] }> = [
          { col: '#f97316', kind: 'nightflame_burst' },
          { col: '#7dd3fc', kind: 'frost_nova' },
          { col: '#facc15', kind: 'lightning_strike' },
          { col: '#a855f7', kind: 'void_meteor' },
        ];
        const chosen = elems[this.skyTearElementIdx % elems.length];
        this.skyTearElementIdx++;
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + ang;
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + Math.cos(a) * 90,
            y: this.playerY + Math.sin(a) * 90,
            radius: 95,
            timer: 0.5 + k * 0.12,
            maxTimer: 0.5 + k * 0.12,
            damage: Math.round(atkDmg * 1.05),
            fromPlayer: false,
            kind: chosen.kind,
            triggered: false,
          });
        }
        this.spawnBurst(e.x, e.y, chosen.col, 24, 180);
        return;
      }
      // 9. Balancers (DLC: Harmonia Twin Seraphs) Signatures
      case 'mirror_lunge': {
        this.slashes.push({ x: e.x, y: e.y, angle: e.facingAngle, reach: 130, arc: 1.7, color: '#fef08a', life: 0.24, maxLife: 0.24, lineWidth: 7 });
        return;
      }
      case 'harmonic_beams': {
        const bx2 = e.x + Math.cos(ang) * 440;
        const by2 = e.y + Math.sin(ang) * 440;
        this.hazards.push({
          id: this.nextEntityId++,
          x: e.x,
          y: e.y,
          x2: bx2,
          y2: by2,
          radius: 34,
          timer: 0.58,
          maxTimer: 0.58,
          damage: Math.round(atkDmg * 1.08),
          fromPlayer: false,
          kind: 'harmonic_beam',
          triggered: false,
        });
        return;
      }
      case 'ascendant_choir': {
        for (let d = 0; d < 5; d++) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + (d === 0 ? 0 : (Math.random() - 0.5) * 260),
            y: this.playerY + (d === 0 ? 0 : (Math.random() - 0.5) * 260),
            radius: 85,
            timer: 0.55 + d * 0.18,
            maxTimer: 0.55 + d * 0.18,
            damage: atkDmg,
            fromPlayer: false,
            kind: 'valkyrie_dive',
            triggered: false,
          });
        }
        return;
      }
      // 10. Dreglord (DLC: Straghess) Signatures
      case 'cleaver_slam': {
        this.slashes.push({ x: e.x, y: e.y, angle: e.facingAngle, reach: 150, arc: 1.8, color: '#e11d48', life: 0.28, maxLife: 0.28, lineWidth: 11 });
        if (checkArcHit(e.x, e.y, e.facingAngle, 150, 0.95, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(Math.round(atkDmg * 1.18), false);
        }
        for (let seg = 1; seg <= 3; seg++) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: e.x + Math.cos(e.facingAngle) * (seg * 72),
            y: e.y + Math.sin(e.facingAngle) * (seg * 72),
            radius: 62,
            timer: 4.5,
            maxTimer: 4.5,
            damage: Math.round(atkDmg * 0.36),
            fromPlayer: false,
            kind: 'abyssal_sludge',
            triggered: false,
            tickTimer: 0.55,
          });
        }
        return;
      }
      case 'ash_swarm': {
        for (let aIdx = -2; aIdx <= 2; aIdx++) {
          const a = ang + aIdx * 0.24;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 225,
            vy: Math.sin(a) * 225,
            radius: 9,
            damage: Math.round(atkDmg * 0.74),
            life: 2.3,
            maxLife: 2.3,
            color: '#f43f5e',
            kind: 'ash_spirit',
            homing: true,
          });
        }
        return;
      }
      case 'abyssal_maelstrom': {
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + e.facingAngle;
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 320,
            vy: Math.sin(a) * 320,
            radius: 10,
            damage: Math.round(atkDmg * 0.78),
            life: 1.65,
            maxLife: 1.65,
            color: '#e11d48',
            kind: 'nightflame_orb',
          });
        }
        for (let g = 0; g < 3; g++) {
          this.hazards.push({
            id: this.nextEntityId++,
            x: this.playerX + (Math.random() - 0.5) * 220,
            y: this.playerY + (Math.random() - 0.5) * 220,
            radius: 85,
            timer: 0.6 + g * 0.15,
            maxTimer: 0.6 + g * 0.15,
            damage: Math.round(atkDmg * 0.95),
            fromPlayer: false,
            kind: 'rot_pool',
            triggered: false,
          });
        }
        return;
      }
      default: {
        const reach = 62;
        this.slashes.push({ x: e.x, y: e.y, angle: e.facingAngle, reach, arc: 1.4, color: '#ef4444', life: 0.15, maxLife: 0.15 });
        if (checkArcHit(e.x, e.y, e.facingAngle, reach, 0.8, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(atkDmg, false);
        }
      }
    }
  }

  private applyPlayerDamage(rawDmg: number, bypassIframes: boolean) {
    if (this.flight.active) return;
    if (!bypassIframes && this.iframeTimer > 0) return;
    if (this.defeatDelayTimer > 0 || this.screenState !== 'playing') return;

    // Executor Cursed Sword Deflect Stance: parries incoming attacks and builds draw charges
    if (!bypassIframes && this.cursedSwordTimer > 0) {
      this.iframeTimer = 0.28;
      this.cursedSwordCharges = Math.min(3, this.cursedSwordCharges + 1);
      this.tenacityTimer = 8.0;
      this.ultimateCharge = Math.min(100, this.ultimateCharge + 10);
      soundEngine.playSkill();
      this.spawnBurst(this.playerX, this.playerY, '#fde047', 16, 155);
      this.spawnFloatingText(this.playerX, this.playerY - 28, 'DEFLECT!', '#fde047', true);
      return;
    }

    const guardPct = this.getTotalGuardReductionPct();
    let mitigated = Math.max(1, Math.round(rawDmg * (1 - guardPct)));
    if (!bypassIframes && this.stats.goldenVow && this.goldenVowCooldown <= 0) {
      mitigated = Math.max(1, Math.round(mitigated * 0.5));
      this.goldenVowCooldown = 12.0;
      this.spawnBurst(this.playerX, this.playerY, '#fde047', 16, 130);
      this.spawnFloatingText(this.playerX, this.playerY - 34, 'SACRED WARD', '#fde047', true);
    }

    // Raider Fighter's Resolve & Executor Tenacity passives
    if (!bypassIframes && this.classId === 'raider') {
      this.resolveStacks = Math.min(5, this.resolveStacks + 1);
      this.resolveTimer = 10.0;
    }
    if (!bypassIframes && this.classId === 'executor') {
      this.tenacityTimer = 8.0;
    }

    this.stats.hp = Math.max(0, this.stats.hp - mitigated);
    this.playerHitFlash = 0.14;
    if (!bypassIframes) {
      this.iframeTimer = 0.36;
      this.trauma = Math.min(1, this.trauma + 0.38);
      soundEngine.playPlayerHurt();
      if (this.stats.thornsOnHit) {
        const thornDmg = Math.max(14, Math.round(this.getEffectiveAttackPower() * 0.85));
        this.slashes.push({
          x: this.playerX,
          y: this.playerY,
          angle: this.aimAngle,
          reach: 120,
          arc: Math.PI * 2,
          color: '#ef4444',
          life: 0.2,
          maxLife: 0.2,
          lineWidth: 5,
        });
        this.spawnBurst(this.playerX, this.playerY, '#dc2626', 18, 160);
        for (const e of this.enemies) {
          if (e.state === 'dying') continue;
          if (Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 130 + e.radius) {
            this.damageEnemy(e, 1.0, false, 150, 'bleed', 42, thornDmg);
          }
        }
      }
    }
    this.spawnFloatingText(this.playerX, this.playerY - 22, `-${mitigated}`, '#ef4444', false);

    if (this.sceneMode === 'roundtable_hold') {
      this.stats.hp = Math.max(1, this.stats.hp);
      return;
    }

    // Revenant Immortal March: prevents lethal death while active
    if (this.immortalTimer > 0 && this.stats.hp <= 0) {
      this.stats.hp = 1;
      this.stats.ghostHp = 1;
      this.iframeTimer = Math.max(this.iframeTimer, 0.45);
      this.spawnFloatingText(this.playerX, this.playerY - 34, 'IMMORTAL!', '#7dd3fc', true);
      return;
    }

    // Wylder Sixth Sense passive: survives a lethal hit once per Grace rest at 45% HP
    if (this.classId === 'wylder' && this.sixthSenseReady && this.stats.hp <= 0) {
      this.sixthSenseReady = false;
      const reviveHp = Math.max(1, Math.round(this.stats.maxHp * 0.45));
      this.stats.hp = reviveHp;
      this.stats.ghostHp = reviveHp;
      this.iframeTimer = 1.6;
      this.trauma = Math.min(1, this.trauma + 0.65);
      soundEngine.playUltimate();
      this.spawnBurst(this.playerX, this.playerY, '#f97316', 28, 195);
      this.spawnFloatingText(this.playerX, this.playerY - 36, 'SIXTH SENSE!', '#fb923c', true);
      const shockDmg = Math.max(18, Math.round(this.getEffectiveAttackPower() * 1.6));
      for (const e of this.enemies) {
        if (e.state !== 'dying' && Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 130 + e.radius) {
          this.damageEnemy(e, 1.0, false, 240, 'none', 0, shockDmg);
        }
      }
      return;
    }

    if (this.stats.hp <= 0) {
      this.defeatDelayTimer = 0.52;
      this.pendingDeathIsReal = isPermadeathPhase(this.dayPhase);
      this.trauma = 0.75;
      soundEngine.playDefeat();
      this.spawnBurst(this.playerX, this.playerY, '#dc2626', 28, 150);
    }
  }

  private respawnNearDeath() {
    const deathX = this.playerX;
    const deathY = this.playerY;
    let droppedAmount = 0;

    if (this.stats.runes > 0) {
      droppedAmount = this.stats.runes;
      this.lostRunes = {
        x: deathX,
        y: deathY,
        amount: droppedAmount,
      };
      this.stats.runes = 0;
    }

    const activeFoes = this.enemies
      .filter((e) => e.state !== 'dying' && Math.hypot(e.x - deathX, e.y - deathY) < 700)
      .map((e) => ({ x: e.x, y: e.y, radius: e.radius }));

    const spawn = findSafeRespawnNearDeath(
      deathX,
      deathY,
      this.ring,
      this.obstacles,
      this.getActiveWorldSize(),
      activeFoes
    );

    this.playerX = spawn.x;
    this.playerY = spawn.y;
    this.playerVx = 0;
    this.playerVy = 0;
    this.attackTimer = 0;
    this.rollTimer = 0;
    this.playerHitFlash = 0;
    this.nightflameTickTimer = 0;
    this.iframeTimer = 2.2;

    this.stats.hp = this.stats.maxHp;
    this.stats.ghostHp = this.stats.maxHp;
    this.stats.fp = this.stats.maxFp;
    this.stats.stamina = this.stats.maxStamina;
    this.stats.flasks = this.stats.maxFlasks;

    // Clear enemy projectiles right around the respawn spot and briefly stagger close mobs
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.fromPlayer && Math.hypot(p.x - spawn.x, p.y - spawn.y) < 220) {
        this.projectiles.splice(i, 1);
      }
    }
    for (const e of this.enemies) {
      if (e.state !== 'dying' && !e.isBoss && Math.hypot(e.x - spawn.x, e.y - spawn.y) < 160) {
        e.state = 'staggered';
        e.stateTimer = 0.9;
        e.hasAttackToken = false;
      }
    }

    soundEngine.playGraceRest();
    this.spawnBurst(spawn.x, spawn.y, '#fde047', 22, 130);
    if (droppedAmount > 0) {
      this.spawnBurst(deathX, deathY, '#facc15', 22, 110);
      this.showBanner(
        'YOU FELL · RUNES DROPPED',
        `Respawned nearby · Return to your golden beacon & press [F] to reclaim ${droppedAmount} Runes`,
        4.2
      );
    } else {
      this.showBanner(
        'YOU FELL',
        'Respawned near your place of death · Only Night Bosses end the expedition',
        3.2
      );
    }
    this.clearInputs();
    this.emitHud();
  }

  private updateProjectiles(dt: number) {
    const worldSize = this.getActiveWorldSize();
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.fromPlayer && p.kind === 'rot_spore') {
        let target: EnemyEntity | null = null;
        let bestSq = 280 * 280;
        for (const e of this.enemies) {
          if (e.state === 'dying') continue;
          const dSq = (e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y);
          if (dSq < bestSq) {
            bestSq = dSq;
            target = e;
          }
        }
        if (target) {
          const desired = Math.atan2(target.y - p.y, target.x - p.x);
          const spd = Math.max(180, Math.hypot(p.vx, p.vy));
          p.vx += (Math.cos(desired) * spd - p.vx) * Math.min(1, dt * 6);
          p.vy += (Math.sin(desired) * spd - p.vy) * Math.min(1, dt * 6);
        }
      } else if (!p.fromPlayer && p.homing) {
        const desired = Math.atan2(this.playerY - p.y, this.playerX - p.x);
        const spd = Math.max(180, Math.hypot(p.vx, p.vy));
        p.vx += (Math.cos(desired) * spd - p.vx) * Math.min(1, dt * 2.8);
        p.vy += (Math.sin(desired) * spd - p.vy) * Math.min(1, dt * 2.8);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      let remove = p.life <= 0 || p.x < 0 || p.x > worldSize || p.y < 0 || p.y > worldSize;

      if (!remove && !p.ignoresObstacles) {
        for (const obs of this.obstacles) {
          if (Math.abs(p.x - obs.x) > 55 || Math.abs(p.y - obs.y) > 55) continue;
          if (checkCircleOverlap(p.x, p.y, p.radius, obs.x, obs.y, obs.radius)) {
            this.spawnBurst(p.x, p.y, p.color, 5, 65);
            remove = true;
            break;
          }
        }
      }

      // Enemy projectiles blocked by Raider's Totem Stela stone pillar
      if (!remove && !p.fromPlayer) {
        for (const h of this.hazards) {
          if (h.kind === 'totem_stela' && Math.hypot(p.x - h.x, p.y - h.y) <= 44) {
            this.spawnBurst(p.x, p.y, '#fb923c', 6, 75);
            remove = true;
            break;
          }
        }
      }

      if (!remove && p.fromPlayer) {
        for (const e of this.enemies) {
          if (e.state === 'dying') continue;
          if (Math.abs(p.x - e.x) > 65 || Math.abs(p.y - e.y) > 65) continue;
          if (checkCircleOverlap(p.x, p.y, p.radius, e.x, e.y, e.radius)) {
            this.damageEnemy(
              e,
              p.damage / Math.max(1, this.stats.baseDamage),
              true,
              90,
              p.statusKind ?? 'none',
              p.statusBuildup ?? 0
            );

            // Wylder Claw Shot: pulls light enemies to Wylder OR dashes Wylder toward heavy/boss targets
            if (p.kind === 'grapple_hook') {
              const ang = Math.atan2(e.y - this.playerY, e.x - this.playerX);
              if (!e.isBoss && e.kind !== 'training_dummy') {
                e.x = this.playerX + Math.cos(ang) * 48;
                e.y = this.playerY + Math.sin(ang) * 48;
                e.state = 'staggered';
                e.stateTimer = 0.55;
                this.spawnBurst(e.x, e.y, '#f97316', 12, 130);
                this.spawnFloatingText(e.x, e.y - e.radius - 20, 'PULLED!', '#f97316', false);
              } else {
                this.grappleDash = {
                  targetX: e.x - Math.cos(ang) * 42,
                  targetY: e.y - Math.sin(ang) * 42,
                  timer: 0.3,
                };
              }
            } else if (p.kind === 'hex_lance') {
              this.spawnBurst(e.x, e.y, '#c084fc', 16, 155);
            }

            if (p.pierce && p.pierce > 1) {
              p.pierce -= 1;
            } else {
              remove = true;
            }
            break;
          }
        }
      } else if (!remove && !p.fromPlayer) {
        if (this.cursedSwordTimer > 0 && Math.hypot(p.x - this.playerX, p.y - this.playerY) <= 36) {
          p.fromPlayer = true;
          p.vx *= -1.35;
          p.vy *= -1.35;
          p.color = '#fde047';
          this.cursedSwordCharges = Math.min(3, this.cursedSwordCharges + 1);
          this.tenacityTimer = 8.0;
          soundEngine.playSkill();
          this.spawnBurst(p.x, p.y, '#fde047', 12, 140);
          this.spawnFloatingText(this.playerX, this.playerY - 28, 'PARRY!', '#fde047', true);
          continue;
        }
        if (checkCircleOverlap(p.x, p.y, p.radius, this.playerX, this.playerY, this.playerRadius)) {
          this.applyPlayerDamage(p.damage, false);
          remove = true;
        }
      }

      if (remove && p.kind === 'stake') {
        // Onslaught Stake molten AoE detonation
        this.spawnBurst(p.x, p.y, '#f97316', 28, 210);
        this.trauma = Math.min(1, this.trauma + 0.38);
        this.slashes.push({
          x: p.x,
          y: p.y,
          angle: 0,
          reach: 125,
          arc: Math.PI * 2,
          color: '#fb923c',
          life: 0.25,
          maxLife: 0.25,
          lineWidth: 8,
        });
            for (const e of this.enemies) {
          if (e.state !== 'dying' && checkCircleOverlap(p.x, p.y, 130, e.x, e.y, e.radius)) {
            this.damageEnemy(e, (p.damage * 0.65) / Math.max(1, this.stats.baseDamage), false, 240, p.statusKind ?? 'none', 25);
            if (!e.isBoss) {
              e.state = 'staggered';
              e.stateTimer = 0.7;
            }
          }
        }
      }

      if (remove && p.kind === 'fire_pot') {
        soundEngine.playHit(false, false);
        this.spawnBurst(p.x, p.y, '#f97316', 24, 185);
        this.spawnBurst(p.x, p.y, '#fde047', 12, 120);
        this.trauma = Math.min(1, this.trauma + 0.28);
        this.slashes.push({
          x: p.x,
          y: p.y,
          angle: 0,
          reach: 94,
          arc: Math.PI * 2,
          color: '#fb923c',
          life: 0.22,
          maxLife: 0.22,
          lineWidth: 6,
        });
        for (const e of this.enemies) {
          if (e.state !== 'dying' && checkCircleOverlap(p.x, p.y, 96, e.x, e.y, e.radius)) {
            this.damageEnemy(e, 1.0, false, 180, 'none', 0, p.damage);
            e.blackflameTimer = Math.max(e.blackflameTimer ?? 0, 3.0);
            e.blackflameTickTimer = 0.25;
          }
        }
      }

      if (remove) this.projectiles.splice(i, 1);
    }
  }

  private updateHazards(dt: number) {
    const worldSize = this.getActiveWorldSize();
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.timer -= dt;

      if (h.kind === 'soulblood_sigil') {
        if (Math.random() < 0.35) {
          const ang = Math.random() * Math.PI * 2;
          const r = Math.random() * h.radius;
          this.spawnBurst(h.x + Math.cos(ang) * r, h.y + Math.sin(ang) * r, '#c084fc', 1, 35);
        }
        if (!h.triggered) {
          h.triggered = true;
          for (const e of this.enemies) {
            if (e.state !== 'dying' && checkCircleOverlap(h.x, h.y, h.radius, e.x, e.y, e.radius)) {
              this.damageEnemy(e, h.damage / Math.max(1, this.stats.baseDamage), false, 120);
            }
          }
        }
      } else if (h.kind === 'lightning_tornado') {
        h.x += (h.vx ?? 0) * dt;
        h.y += (h.vy ?? 0) * dt;
        if (h.x < 120 || h.x > worldSize - 120) h.vx = -(h.vx ?? 0);
        if (h.y < 120 || h.y > worldSize - 120) h.vy = -(h.vy ?? 0);
        const dx = h.x - this.playerX;
        const dy = h.y - this.playerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 14 && dist < h.radius * 1.6) {
          this.playerX += (dx / dist) * 68 * dt;
          this.playerY += (dy / dist) * 68 * dt;
          this.resolveObstacleCollisions(true);
        }
        h.tickTimer = (h.tickTimer ?? 0.55) - dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.55;
          this.spawnBurst(h.x, h.y, '#c084fc', 8, 120);
          if (checkCircleOverlap(h.x, h.y, h.radius, this.playerX, this.playerY, this.playerRadius)) {
            this.applyPlayerDamage(h.damage, false);
          }
        }
      } else if (h.kind === 'madness_turret') {
        h.tickTimer = (h.tickTimer ?? 0.85) - dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.85;
          const a = Math.atan2(this.playerY - h.y, this.playerX - h.x);
          this.projectiles.push({
            id: this.nextEntityId++,
            fromPlayer: false,
            x: h.x,
            y: h.y,
            vx: Math.cos(a) * 320,
            vy: Math.sin(a) * 320,
            radius: 7,
            damage: h.damage,
            life: 1.5,
            maxLife: 1.5,
            color: '#facc15',
            kind: 'madness_bolt',
          });
          this.spawnBurst(h.x, h.y, '#fde047', 4, 80);
        }
      } else if (h.kind === 'frost_ice' || h.kind === 'abyssal_sludge' || (h.kind === 'rot_pool' && h.tickTimer !== undefined)) {
        h.tickTimer = (h.tickTimer ?? 0.55) - dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.55;
          if (checkCircleOverlap(h.x, h.y, h.radius, this.playerX, this.playerY, this.playerRadius)) {
            this.applyPlayerDamage(h.damage, false);
            if (h.kind === 'frost_ice') {
              this.sleepSlowTimer = Math.max(this.sleepSlowTimer, 0.85);
            }
          }
        }
      } else if (h.kind === 'comet_reticle') {
        h.x += (this.playerX - h.x) * Math.min(1, dt * 3.5);
        h.y += (this.playerY - h.y) * Math.min(1, dt * 3.5);
      } else if (h.kind === 'warming_stone') {
        h.tickTimer = (h.tickTimer ?? 1.5) - dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 1.5;
          this.spawnBurst(h.x, h.y, '#fde047', 8, 55);
          if (checkCircleOverlap(h.x, h.y, h.radius, this.playerX, this.playerY, this.playerRadius)) {
            const healAmt = Math.max(1, Math.round(h.damage));
            const before = this.stats.hp;
            this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + healAmt);
            const gained = Math.round(this.stats.hp - before);
            if (gained > 0) {
              this.spawnFloatingText(this.playerX, this.playerY - 22, `+${gained}`, '#fde047', false);
            }
          }
          for (const s of this.allySpirits) {
            if (checkCircleOverlap(h.x, h.y, h.radius, s.x, s.y, s.radius)) {
              s.hp = Math.min(s.maxHp, s.hp + Math.round(h.damage * 1.4));
            }
          }
        }
      } else if (h.timer <= 0 && !h.triggered) {
        h.triggered = true;
        if (h.fromPlayer) {
          if (h.kind === 'loathsome_hex') {
            this.spawnBurst(h.x, h.y, '#c084fc', 26, 180);
            this.trauma = Math.min(1, this.trauma + 0.32);
          }
          for (const e of this.enemies) {
            if (e.state !== 'dying' && checkCircleOverlap(h.x, h.y, h.radius, e.x, e.y, e.radius)) {
              this.damageEnemy(
                e,
                h.damage / Math.max(1, this.stats.baseDamage),
                false,
                220,
                h.kind === 'loathsome_hex' ? 'holy' : 'none',
                h.kind === 'loathsome_hex' ? 35 : 0
              );
            }
          }
        } else if (h.kind === 'burrow_ambush') {
          if (h.ownerEnemyId !== undefined) {
            const owner = this.enemies.find((en) => en.id === h.ownerEnemyId && en.state !== 'dying');
            if (owner) {
              owner.x = Math.max(60, Math.min(worldSize - 60, h.x));
              owner.y = Math.max(60, Math.min(worldSize - 60, h.y));
            }
          }
          this.spawnBurst(h.x, h.y, '#2dd4bf', 28, 195);
          this.trauma = Math.min(1, this.trauma + 0.42);
          if (checkCircleOverlap(h.x, h.y, h.radius, this.playerX, this.playerY, this.playerRadius)) {
            this.applyPlayerDamage(h.damage, false);
          }
        } else if (h.kind === 'sleep_lullaby') {
          this.sleepSlowTimer = 3.2;
          this.spawnBurst(h.x, h.y, '#a78bfa', 32, 220);
          this.trauma = Math.min(1, this.trauma + 0.38);
          this.spawnFloatingText(this.playerX, this.playerY - 36, 'SLEEP LULLABY!', '#c4b5fd', true);
          if (checkCircleOverlap(h.x, h.y, h.radius, this.playerX, this.playerY, this.playerRadius)) {
            this.applyPlayerDamage(h.damage, false);
          }
        } else if (h.kind === 'rift_line' || h.kind === 'harmonic_beam') {
          const x1 = h.x;
          const y1 = h.y;
          const x2 = h.x2 ?? h.x;
          const y2 = h.y2 ?? h.y;
          const segDx = x2 - x1;
          const segDy = y2 - y1;
          const lenSq = segDx * segDx + segDy * segDy;
          const t = lenSq > 0 ? Math.max(0, Math.min(1, ((this.playerX - x1) * segDx + (this.playerY - y1) * segDy) / lenSq)) : 0;
          const cx = x1 + t * segDx;
          const cy = y1 + t * segDy;
          const col = h.kind === 'rift_line' ? '#a855f7' : '#fef08a';
          for (let s = 0; s <= 5; s++) {
            const frac = s / 5;
            this.spawnBurst(x1 + segDx * frac, y1 + segDy * frac, col, 6, 130);
          }
          this.trauma = Math.min(1, this.trauma + 0.36);
          if (Math.hypot(this.playerX - cx, this.playerY - cy) <= h.radius + this.playerRadius) {
            this.applyPlayerDamage(h.damage, false);
          }
        } else {
          const burstColor =
            h.kind === 'frost_nova'
              ? '#7dd3fc'
              : h.kind === 'icefall_boulder'
              ? '#bae6fd'
              : h.kind === 'water_puddle'
              ? '#38bdf8'
              : h.kind === 'lightning_strike' || h.kind === 'madness_pillar'
              ? '#facc15'
              : h.kind === 'spear_rain'
              ? '#fde047'
              : h.kind === 'valkyrie_dive'
              ? '#fef08a'
              : h.kind === 'rot_pool'
              ? '#fb7185'
              : h.kind === 'void_meteor'
              ? '#a855f7'
              : '#f59e0b';
          this.spawnBurst(h.x, h.y, burstColor, 22, 160);
          this.trauma = Math.min(1, this.trauma + 0.3);
          if (checkCircleOverlap(h.x, h.y, h.radius, this.playerX, this.playerY, this.playerRadius)) {
            this.applyPlayerDamage(h.damage, false);
          }
        }
      }

      if (h.timer <= 0) this.hazards.splice(i, 1);
    }
  }

  private updatePickups(dt: number) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      if (pk.delay > 0) {
        pk.delay -= dt;
        pk.x += pk.vx * dt;
        pk.y += pk.vy * dt;
        pk.vx *= 0.9;
        pk.vy *= 0.9;
      } else {
        // Magnetic Rune absorption straight into character from across the screen!
        const dx = this.playerX - pk.x;
        const dy = this.playerY - pk.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1100) {
          const pullSpeed = Math.min(760, 290 + Math.max(0, 600 - dist) * 0.8);
          pk.x += (dx / Math.max(1, dist)) * pullSpeed * dt;
          pk.y += (dy / Math.max(1, dist)) * pullSpeed * dt;
        }
        if (dist < 28) {
          this.stats.runes += pk.amount;
          soundEngine.playRunePickup();
          this.spawnBurst(this.playerX, this.playerY - 8, '#fde047', 4, 65);
          this.spawnFloatingText(this.playerX, this.playerY - 26, `+${pk.amount} Runes`, '#fde047', false);
          this.pickups.splice(i, 1);
          continue;
        }
      }
      if (pk.life <= 0) this.pickups.splice(i, 1);
    }
  }

  private checkCampClears() {
    for (const c of this.camps) {
      if (c.cleared) continue;
      const remaining = this.enemies.some((e) => e.campId === c.id && e.state !== 'dying');
      if (!remaining) {
        c.cleared = true;
        this.smithingStones += 1;
        soundEngine.playGraceRest();
        this.showBanner('ENCAMPMENT CLEARED', `Claim Relic Chest at ${c.name} [F] · +1 Smithing Stone`, 3.2);
      }
    }
  }

  private clampToRoundtableWalkable() {
    const px = this.playerX;
    const py = this.playerY;
    const hallCx = 700;
    const hallCy = 520;
    const hallR = 252;

    const rects = [
      { minX: 356, maxX: 525, minY: 460, maxY: 580 }, // West Armory Wing
      { minX: 875, maxX: 1044, minY: 460, maxY: 580 }, // East Relic Wing
      { minX: 625, maxX: 775, minY: 278, maxY: 390 }, // North Hearth Alcove
      { minX: 625, maxX: 775, minY: 690, maxY: 815 }, // South Corridor
      { minX: 452, maxX: 948, minY: 800, maxY: 1142 }, // Sparring Grounds Courtyard
    ];

    if (Math.hypot(px - hallCx, py - hallCy) <= hallR) return;
    for (const r of rects) {
      if (px >= r.minX && px <= r.maxX && py >= r.minY && py <= r.maxY) return;
    }

    // Clamp to nearest walkable shape
    const hdx = px - hallCx;
    const hdy = py - hallCy;
    const hd = Math.max(0.001, Math.hypot(hdx, hdy));
    let bestX = hallCx + (hdx / hd) * hallR;
    let bestY = hallCy + (hdy / hd) * hallR;
    let bestDistSq = (px - bestX) ** 2 + (py - bestY) ** 2;

    for (const r of rects) {
      const cx = Math.max(r.minX, Math.min(r.maxX, px));
      const cy = Math.max(r.minY, Math.min(r.maxY, py));
      const dSq = (px - cx) ** 2 + (py - cy) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestX = cx;
        bestY = cy;
      }
    }

    this.playerX = bestX;
    this.playerY = bestY;
  }

  private resolveObstacleCollisions(clampWorld: boolean) {
    const worldSize = this.getActiveWorldSize();
    if (clampWorld) {
      if (this.sceneMode === 'roundtable_hold') {
        this.clampToRoundtableWalkable();
      } else {
        this.playerX = Math.max(36, Math.min(worldSize - 36, this.playerX));
        this.playerY = Math.max(36, Math.min(worldSize - 36, this.playerY));
      }
    }
    for (const obs of this.obstacles) {
      if (Math.abs(this.playerX - obs.x) > 70 || Math.abs(this.playerY - obs.y) > 70) continue;
      const dx = this.playerX - obs.x;
      const dy = this.playerY - obs.y;
      const dist = Math.hypot(dx, dy);
      const minD = this.playerRadius + obs.radius;
      if (dist < minD && dist > 0.001) {
        this.playerX = obs.x + (dx / dist) * minD;
        this.playerY = obs.y + (dy / dist) * minD;
      }
    }
  }

  private finalizeOutcome(victory: boolean) {
    const activeBoss = this.enemies.find((e) => e.isNightBoss && e.isBoss && e.state !== 'dying');
    const bossPct = activeBoss ? Math.round((activeBoss.hp / activeBoss.maxHp) * 100) : victory ? 0 : 100;
    const campsCleared = this.camps.filter((c) => c.cleared).length;
    const score = this.kills * 100 + this.bossesSlain * 500 + campsCleared * 450 + this.stats.level * 250 + (victory ? 5000 : 0);

    this.runSnapshot = {
      victory,
      phaseReached: this.ring.phaseLabel,
      level: this.stats.level,
      kills: this.kills,
      bossesSlain: this.bossesSlain,
      campsCleared,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      bossHpRemainingPct: bossPct,
      score,
    };
    this.screenState = victory ? 'victory' : 'defeat';
    this.clearInputs();
    this.syncBodyState();
    this.emitHud();
  }

  private showBanner(title: string, subtitle: string, duration = 3.0) {
    this.bannerText = title;
    this.bannerSubtext = subtitle;
    this.bannerTimer = duration;
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleIdx];
      this.particleIdx = (this.particleIdx + 1) % MAX_PARTICLES;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.maxLife = 0.25 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.size = 2 + Math.floor(Math.random() * 3);
      p.color = color;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, isCrit: boolean) {
    const f = this.floatingTexts[this.textIdx];
    this.textIdx = (this.textIdx + 1) % MAX_FLOATING_TEXTS;
    f.active = true;
    f.x = x;
    f.y = y;
    f.vy = -34;
    f.text = text;
    f.color = color;
    f.maxLife = 0.72;
    f.life = 0.72;
    f.isCrit = isCrit;
  }

  // ==================== RENDERER ====================
  private render() {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    ctx.imageSmoothingEnabled = false;

    const shakeMag = this.trauma * this.trauma * 12;
    const shakeX = shakeMag > 0.2 ? Math.round((Math.random() * 2 - 1) * shakeMag) : 0;
    const shakeY = shakeMag > 0.2 ? Math.round((Math.random() * 2 - 1) * shakeMag) : 0;
    const camLeft = Math.round(this.camX - w / 2) + shakeX;
    const camTop = Math.round(this.camY - h / 2) + shakeY;

    ctx.fillStyle =
      this.sceneMode === 'nightlord_arena'
        ? '#07060f'
        : this.sceneMode === 'roundtable_hold'
        ? '#09090d'
        : '#12181d';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-camLeft, -camTop);

    if (this.sceneMode === 'roundtable_hold') {
      this.renderRoundtableHoldTerrain(ctx);
      this.renderHazards(ctx);
      this.renderGracesChestsAndLoot(ctx, camLeft, camTop, w, h);
      this.renderRoundtableStations(ctx);
    } else {
      this.renderTerrain(ctx, camLeft, camTop, w, h);
      if (this.sceneMode === 'limveld') {
        this.renderSanctuaryAndCamps(ctx, camLeft, camTop, w, h);
      }
      this.renderHazards(ctx);
      this.renderGracesChestsAndLoot(ctx, camLeft, camTop, w, h);
      if (this.nightPortalActive) {
        this.renderDarkWindowPortal(ctx);
      }
    }

    for (const pk of this.pickups) {
      if (pk.x < camLeft - 24 || pk.x > camLeft + w + 24 || pk.y < camTop - 24 || pk.y > camTop + h + 24) continue;
      const bob = Math.round(Math.sin(this.elapsedSeconds * 6 + pk.id) * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.fillRect(Math.round(pk.x - 6), Math.round(pk.y - 6 + bob), 12, 12);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(Math.round(pk.x - 4), Math.round(pk.y - 4 + bob), 8, 8);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(Math.round(pk.x - 2), Math.round(pk.y - 2 + bob), 4, 4);
    }

    this.renderObstacles(ctx, camLeft, camTop, w, h);
    this.renderEnemies(ctx, camLeft, camTop, w, h);
    this.renderAllySpirits(ctx);
    this.renderRestagePhantoms(ctx);
    this.renderPlayer(ctx);
    this.renderGroundWeaponLabels(ctx, camLeft, camTop, w, h);
    this.renderSlashesAndProjectiles(ctx);
    this.renderParticlesAndTexts(ctx);
    if (this.sceneMode !== 'roundtable_hold') {
      this.renderNightflameRing(ctx, camLeft, camTop, w, h);
    }

    ctx.restore();

    if (this.sceneMode !== 'roundtable_hold') {
      this.renderVignette(ctx, w, h);
    }
    this.minimapFrame++;
    if (this.minimapFrame % 2 === 0 || this.needsStaticRender) {
      this.renderMinimap();
    }
  }

  private renderRoundtableHoldTerrain(ctx: CanvasRenderingContext2D) {
    const mid = ROUNDTABLE_HOLD_SIZE / 2;
    const hallY = 520;

    // Outer heavy stone wall trim
    ctx.fillStyle = '#1b1d24';
    ctx.beginPath();
    ctx.arc(mid, hallY, 276, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(340, 444, 195, 152); // West Armory Wing outer
    ctx.fillRect(865, 444, 195, 152); // East Relic Wing outer
    ctx.fillRect(608, 260, 184, 145); // North Hearth Alcove outer
    ctx.fillRect(608, 680, 184, 140); // South Corridor outer
    ctx.fillRect(435, 785, 530, 380); // Sparring Courtyard outer

    // Interior stone floor
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.arc(mid, hallY, 264, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(350, 454, 175, 132); // West Armory floor
    ctx.fillRect(875, 454, 175, 132); // East Relic floor
    ctx.fillRect(620, 274, 160, 120); // North Hearth floor
    ctx.fillRect(620, 690, 160, 125); // South Corridor floor

    // Subtle stone flagstones inside main hall
    ctx.fillStyle = '#262b38';
    for (let gx = 460; gx <= 920; gx += 32) {
      for (let gy = 300; gy <= 740; gy += 32) {
        if (Math.hypot(gx + 16 - mid, gy + 16 - hallY) <= 245 && ((gx / 32 + gy / 32) & 1) === 0) {
          ctx.fillRect(gx, gy, 30, 30);
        }
      }
    }

    // Gilded inlaid ring around the Roundtable
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mid, hallY, 152, 0, Math.PI * 2);
    ctx.stroke();

    // Warm Hearth fireglow at North alcove
    const hearthPulse = 0.78 + Math.sin(this.elapsedSeconds * 5) * 0.14;
    ctx.fillStyle = `rgba(249, 115, 22, ${0.14 * hearthPulse})`;
    ctx.beginPath();
    ctx.arc(mid, 315, 92, 0, Math.PI * 2);
    ctx.fill();

    // Sparring Grounds sandy courtyard floor
    ctx.fillStyle = '#2b241d';
    ctx.fillRect(445, 795, 510, 355);
    ctx.fillStyle = '#362c22';
    for (let sx = 460; sx < 940; sx += 40) {
      for (let sy = 810; sy < 1130; sy += 40) {
        if (((sx / 40 + sy / 40) & 1) === 0) {
          ctx.fillRect(sx, sy, 36, 36);
        }
      }
    }
    ctx.strokeStyle = '#6e5d3b';
    ctx.lineWidth = 2;
    ctx.strokeRect(445, 795, 510, 355);

    // Sparring target rings under the 2 dummies
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.lineWidth = 1.5;
    for (const dx of [620, 780]) {
      ctx.beginPath();
      ctx.arc(dx, 975, 34, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Flickering wall sconces / braziers
    const torchCoords: Array<[number, number]> = [
      [525, 360],
      [875, 360],
      [525, 680],
      [875, 680],
      [375, 470],
      [375, 570],
      [1025, 470],
      [1025, 570],
      [475, 815],
      [925, 815],
    ];
    for (const [tx, ty] of torchCoords) {
      const flicker = 0.75 + Math.sin(this.elapsedSeconds * 8 + tx) * 0.2;
      ctx.fillStyle = `rgba(251, 146, 60, ${0.14 * flicker})`;
      ctx.beginPath();
      ctx.arc(tx, ty - 6, 32, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle zone title painted on stone floor
    ctx.font = 'bold 10px "Cinzel", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.fillText('SPARRING GROUNDS', mid, 835);
  }

  private renderRoundtableStations(ctx: CanvasRenderingContext2D) {
    const targetExp =
      NIGHTLORD_EXPEDITIONS.find((e) => e.id === this.selectedNightlordId) ?? NIGHTLORD_EXPEDITIONS[0];

    for (const st of this.hubStations) {
      if (st.kind === 'expedition_table') {
        const pulse = 0.8 + Math.sin(this.elapsedSeconds * 3.5) * 0.16;
        // Shadow & stone dais
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.beginPath();
        ctx.arc(st.x, st.y + 6, 48, 0, Math.PI * 2);
        ctx.fill();

        // Heavy oak/gilded Roundtable
        ctx.fillStyle = '#4a2e19';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#2d1c10';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 30, 0, Math.PI * 2);
        ctx.fill();

        // Embedded swords around the Roundtable rim
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.25;
          const sx = Math.round(st.x + Math.cos(ang) * 34);
          const sy = Math.round(st.y + Math.sin(ang) * 34);
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(ang + Math.PI / 2);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(-1, -10, 2, 12);
          ctx.fillStyle = '#d4af37';
          ctx.fillRect(-3, 0, 6, 2);
          ctx.restore();
        }

        // Center Expedition Chalice glow colored by selected Nightlord
        ctx.fillStyle = `rgba(250, 204, 21, ${0.22 * pulse})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = targetExp.accentColor;
        ctx.fillRect(st.x - 5, st.y - 5, 10, 10);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(st.x - 2, st.y - 2, 4, 4);
      } else if (st.kind === 'class_select') {
        const spr = getHubStationSprite('mirror');
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(spr, Math.round(st.x - 22), Math.round(st.y - 26), 44, 44);
      } else if (st.kind === 'relic_altar') {
        const spr = getHubStationSprite('altar');
        ctx.fillStyle = 'rgba(129, 140, 248, 0.18)';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(spr, Math.round(st.x - 22), Math.round(st.y - 24), 44, 44);
        // Show small colored pips for currently equipped starting Relics
        this.equippedRelicIds.forEach((rid, idx) => {
          const boon = RELIC_BOONS.find((b) => b.id === rid);
          ctx.fillStyle = boon?.accentColor ?? '#fde047';
          ctx.fillRect(Math.round(st.x - 10 + idx * 9), Math.round(st.y - 22), 5, 5);
        });
      } else if (st.kind === 'sparring_arsenal') {
        const spr = getHubStationSprite('rack');
        ctx.fillStyle = 'rgba(251, 146, 60, 0.14)';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(spr, Math.round(st.x - 20), Math.round(st.y - 20), 40, 40);
      } else if (st.kind === 'hub_duchess') {
        const spr = getHubStationSprite('duchess');
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(Math.round(st.x - 12), Math.round(st.y + 10), 24, 6);
        ctx.drawImage(spr, Math.round(st.x - 16), Math.round(st.y - 20), 32, 36);
      } else if (st.kind === 'hub_smith') {
        const spr = getHubStationSprite('smith');
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(Math.round(st.x - 12), Math.round(st.y + 10), 24, 6);
        ctx.drawImage(spr, Math.round(st.x - 16), Math.round(st.y - 20), 32, 36);
      }

      // Floating nameplate when nearby
      if (Math.hypot(st.x - this.playerX, st.y - this.playerY) < 150) {
        const tag = st.label.toUpperCase();
        ctx.font = 'bold 10px "Cinzel", serif';
        const tw = ctx.measureText(tag).width;
        const bx = Math.round(st.x - tw / 2 - 8);
        const by = Math.round(st.y - st.radius - 24);
        ctx.fillStyle = 'rgba(9, 11, 16, 0.92)';
        ctx.fillRect(bx, by, tw + 16, 17);
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, tw + 16, 17);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(tag, Math.round(st.x), by + 12);
      }
    }
  }

  private ensureTerrainPattern(ctx: CanvasRenderingContext2D, abyss: boolean): CanvasPattern | null {
    if (abyss && this.abyssPattern) return this.abyssPattern;
    if (!abyss && this.terrainPattern) return this.terrainPattern;

    const tile = document.createElement('canvas');
    tile.width = 192;
    tile.height = 192;
    const tctx = tile.getContext('2d');
    if (!tctx) return null;

    const cell = 48;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const tx = c * cell;
        const ty = r * cell;
        const hash = ((c * 73856093) ^ (r * 19349663)) >>> 0;
        if (abyss) {
          tctx.fillStyle = (c + r) % 2 === 0 ? '#0b0916' : '#080611';
          tctx.fillRect(tx, ty, cell, cell);
          if (hash % 3 === 0) {
            tctx.fillStyle = '#2e1065';
            tctx.fillRect(tx + (hash % 34), ty + ((hash >> 3) % 34), 3, 3);
          } else if (hash % 5 === 0) {
            tctx.fillStyle = '#38bdf8';
            tctx.fillRect(tx + 20, ty + 14, 2, 2);
          }
        } else {
          tctx.fillStyle = (c + r) % 2 === 0 ? '#141c1a' : '#111817';
          tctx.fillRect(tx, ty, cell, cell);
          if (hash % 3 === 0) {
            tctx.fillStyle = '#1f2e28';
            tctx.fillRect(tx + (hash % 28), ty + ((hash >> 4) % 28), 4, 6);
            tctx.fillRect(tx + (hash % 28) + 4, ty + ((hash >> 4) % 28) + 2, 2, 4);
          } else if (hash % 2 === 0) {
            tctx.fillStyle = '#252a32';
            tctx.fillRect(tx + 12, ty + 18, 6, 4);
          }
        }
      }
    }
    const pat = ctx.createPattern(tile, 'repeat');
    if (abyss) this.abyssPattern = pat;
    else this.terrainPattern = pat;
    return pat;
  }

  private renderTerrain(ctx: CanvasRenderingContext2D, camLeft: number, camTop: number, w: number, h: number) {
    const abyss = this.sceneMode === 'nightlord_arena';
    const pattern = this.ensureTerrainPattern(ctx, abyss);
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(camLeft, camTop, w, h);
    }

    if (abyss) {
      const mid = NIGHTLORD_ARENA_SIZE / 2;
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(mid, mid, 620, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mid, mid, 280, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    // Subtle regional atmosphere tint
    const reg = getRegionName(this.camX, this.camY);
    if (reg === 'Caelid Scarlet Wastes') {
      ctx.fillStyle = 'rgba(127, 29, 29, 0.14)';
      ctx.fillRect(camLeft, camTop, w, h);
    } else if (reg === 'Carian Mist Lake') {
      ctx.fillStyle = 'rgba(30, 58, 138, 0.14)';
      ctx.fillRect(camLeft, camTop, w, h);
    } else if (reg === 'Consecrated Frostfield') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.08)';
      ctx.fillRect(camLeft, camTop, w, h);
    } else if (reg === 'Leyndell Golden Plateau') {
      ctx.fillStyle = 'rgba(161, 98, 7, 0.09)';
      ctx.fillRect(camLeft, camTop, w, h);
    }

    // Sanctuary cobbled stone plaza
    if (Math.hypot(this.camX - SANCTUARY_X, this.camY - SANCTUARY_Y) < 1200) {
      ctx.fillStyle = '#191e27';
      ctx.beginPath();
      ctx.arc(SANCTUARY_X, SANCTUARY_Y, SANCTUARY_RING_RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stone King's Roads radiating North/South/East/West from Sanctuary
    ctx.fillStyle = 'rgba(40, 44, 54, 0.45)';
    ctx.fillRect(SANCTUARY_X - 32, 600, 64, WORLD_SIZE - 1200);
    ctx.fillRect(600, SANCTUARY_Y - 32, WORLD_SIZE - 1200, 64);
  }

  private renderSanctuaryAndCamps(ctx: CanvasRenderingContext2D, camLeft: number, camTop: number, w: number, h: number) {
    // Active Night Ring Arena Circle Highlight
    const activeTarget =
      this.dayPhase === 'day1' || this.dayPhase === 'night1' ? this.night1Region : this.night2Region;
    if (Math.abs(activeTarget.x - this.camX) < 1200 && Math.abs(activeTarget.y - this.camY) < 1200) {
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(activeTarget.x, activeTarget.y, SANCTUARY_RING_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
    }

    const nearestCamp = this.camps.find((c) => !c.cleared);
    if (nearestCamp) {
      for (const g of this.graces) {
        if (g.x < camLeft - 140 || g.x > camLeft + w + 140 || g.y < camTop - 140 || g.y > camTop + h + 140) continue;
        const ang = Math.atan2(nearestCamp.y - g.y, nearestCamp.x - g.x);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 10]);
        ctx.lineDashOffset = -this.elapsedSeconds * 24;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.lineTo(g.x + Math.cos(ang) * 110, g.y + Math.sin(ang) * 110);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    for (const camp of this.camps) {
      if (camp.x + camp.radius < camLeft || camp.x - camp.radius > camLeft + w || camp.y + camp.radius < camTop || camp.y - camp.radius > camTop + h) continue;
      ctx.fillStyle = camp.cleared ? 'rgba(30, 41, 59, 0.45)' : 'rgba(42, 34, 28, 0.55)';
      ctx.beginPath();
      ctx.arc(camp.x, camp.y, camp.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = camp.cleared ? 'rgba(96, 165, 250, 0.28)' : 'rgba(180, 83, 9, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private renderDarkWindowPortal(ctx: CanvasRenderingContext2D) {
    const x = this.nightPortalX;
    const y = this.nightPortalY;
    const pulse = 1 + Math.sin(this.elapsedSeconds * 4.5) * 0.1;

    ctx.fillStyle = 'rgba(79, 70, 229, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, 74 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Tall dark window / Nightlord rift monolith
    ctx.fillStyle = '#030208';
    ctx.fillRect(Math.round(x - 24), Math.round(y - 44), 48, 84);
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.round(x - 24), Math.round(y - 44), 48, 84);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y - 4, 18 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#c4b5fd';
    ctx.font = 'bold 10px "Cinzel", serif';
    ctx.textAlign = 'center';
    ctx.fillText('DARK WINDOW', x, y - 54);
  }

  private renderGracesChestsAndLoot(ctx: CanvasRenderingContext2D, camLeft: number, camTop: number, w: number, h: number) {
    const graceSprite = getGraceSprite();
    for (const g of this.graces) {
      if (g.x < camLeft - 80 || g.x > camLeft + w + 80 || g.y < camTop - 80 || g.y > camTop + h + 80) continue;
      const pulse = 0.7 + Math.sin(this.elapsedSeconds * 4 + g.x) * 0.2;
      ctx.fillStyle = `rgba(250, 204, 21, ${0.15 * pulse})`;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(graceSprite, Math.round(g.x - 18), Math.round(g.y - 22), 36, 36);
    }

    const hawkTree = getHawkTreeSprite();
    const hawkBird = getSpiritHawkSprite(Math.floor(this.elapsedSeconds * 5) % 2 === 0);
    for (const hp of this.hawkPerches) {
      if (hp.x < camLeft - 80 || hp.x > camLeft + w + 80 || hp.y < camTop - 80 || hp.y > camTop + h + 80) continue;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(hawkTree, Math.round(hp.x - 20), Math.round(hp.y - 28), 40, 40);
      ctx.drawImage(hawkBird, Math.round(hp.x - 14), Math.round(hp.y - 36), 28, 18);
    }

    for (const c of this.camps) {
      if (!c.cleared) continue;
      if (c.x < camLeft - 60 || c.x > camLeft + w + 60 || c.y < camTop - 60 || c.y > camTop + h + 60) continue;
      const chest = getShrineChestSprite(c.boonClaimed);
      if (!c.boonClaimed) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 32, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(chest, Math.round(c.x - 16), Math.round(c.y - 12), 32, 24);
    }

    const flaskSprite = getFlaskPickupSprite();
    for (const node of this.lootNodes) {
      if (node.collected) continue;
      if (node.x < camLeft - 60 || node.x > camLeft + w + 60 || node.y < camTop - 60 || node.y > camTop + h + 60) continue;
      const bob = Math.round(Math.sin(this.elapsedSeconds * 3.5 + node.x) * 2);
      if (node.kind === 'flask_seed') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
        ctx.beginPath();
        ctx.arc(node.x, node.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(flaskSprite, Math.round(node.x - 14), Math.round(node.y - 14 + bob), 28, 28);
      } else if (node.kind === 'consumable_cache' && node.quickItemId) {
        const qDef = QUICK_ITEMS[node.quickItemId];
        const accent = qDef ? qDef.accentColor : '#fde047';
        const pouchSprite = getConsumablePouchSprite(accent);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.beginPath();
        ctx.arc(node.x, node.y, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.drawImage(pouchSprite, Math.round(node.x - 13), Math.round(node.y - 12 + bob), 26, 22);
      } else if (node.weaponId) {
        const wep = WEAPONS[node.weaponId];
        const rarityStyle = wep ? RARITY_COLORS[wep.rarity] : RARITY_COLORS.rare;
        const accent = wep ? wep.accentColor : '#60a5fa';
        const radius = node.kind === 'dropped_weapon' ? 26 : 30;
        ctx.fillStyle = rarityStyle.glow;
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rarityStyle.border;
        ctx.lineWidth = node.kind === 'dropped_weapon' ? 2 : 1.5;
        ctx.stroke();

        if (node.kind === 'weapon_pedestal') {
          const plinth = getPedestalPlinthSprite();
          ctx.drawImage(plinth, Math.round(node.x - 16), Math.round(node.y - 8), 32, 32);
        }
        const wepSprite = wep
          ? getWeaponSprite(wep.weaponType, accent)
          : getWeaponPedestalSprite(accent);
        const drawSz = wep?.weaponType === 'colossal' ? 30 : 26;
        const yOffset = node.kind === 'weapon_pedestal' ? -8 : 0;
        ctx.drawImage(
          wepSprite,
          Math.round(node.x - drawSz / 2),
          Math.round(node.y - drawSz / 2 + bob + yOffset),
          drawSz,
          drawSz
        );
      }
    }

    // Render Dropped Boss Dormant Power Orbs
    for (const drop of this.bossRewardDrops) {
      if (drop.x < camLeft - 80 || drop.x > camLeft + w + 80 || drop.y < camTop - 80 || drop.y > camTop + h + 80) continue;
      const pulse = 1 + Math.sin(this.elapsedSeconds * 5) * 0.14;
      const bob = Math.round(Math.sin(this.elapsedSeconds * 4) * 4);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.beginPath();
      ctx.arc(drop.x, drop.y, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(168, 85, 247, 0.34)';
      ctx.beginPath();
      ctx.arc(drop.x, drop.y - 4 + bob, 18 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(Math.round(drop.x), Math.round(drop.y - 4 + bob));
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }

    if (this.lostRunes) {
      const lr = this.lostRunes;
      if (lr.x >= camLeft - 80 && lr.x <= camLeft + w + 80 && lr.y >= camTop - 120 && lr.y <= camTop + h + 80) {
        const pulse = 1 + Math.sin(this.elapsedSeconds * 5.5) * 0.16;
        const bob = Math.round(Math.sin(this.elapsedSeconds * 4.5) * 3);

        // Tall golden beacon beam
        ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
        ctx.fillRect(Math.round(lr.x - 5), Math.round(lr.y - 78), 10, 78);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.48)';
        ctx.fillRect(Math.round(lr.x - 2), Math.round(lr.y - 72), 4, 72);

        // Ground rune ring
        ctx.fillStyle = 'rgba(250, 204, 21, 0.26)';
        ctx.beginPath();
        ctx.arc(lr.x, lr.y, 26 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Floating golden Elden Rune diamond
        ctx.save();
        ctx.translate(Math.round(lr.x), Math.round(lr.y - 8 + bob));
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-9, -9, 18, 18);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-6, -6, 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -2, 4, 4);
        ctx.restore();
      }
    }
  }

  private renderGroundWeaponLabels(ctx: CanvasRenderingContext2D, camLeft: number, camTop: number, w: number, h: number) {
    for (const node of this.lootNodes) {
      if (node.collected) continue;
      if (node.x < camLeft - 120 || node.x > camLeft + w + 120 || node.y < camTop - 80 || node.y > camTop + h + 80) continue;
      if (Math.hypot(node.x - this.playerX, node.y - this.playerY) >= 150) continue;

      const bob = Math.round(Math.sin(this.elapsedSeconds * 3.5 + node.x) * 2);
      if (node.kind === 'flask_seed') {
        const tag = node.label;
        ctx.font = 'bold 11px "Cinzel", serif';
        const tw = ctx.measureText(tag).width;
        const bx = Math.round(node.x - tw / 2 - 8);
        const by = Math.round(node.y - 38 + bob);
        ctx.fillStyle = 'rgba(9, 11, 16, 0.94)';
        ctx.fillRect(bx, by, tw + 16, 18);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, tw + 16, 18);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fca5a5';
        ctx.fillText(tag, Math.round(node.x), by + 13);
        continue;
      }

      if (node.kind === 'consumable_cache' && node.quickItemId) {
        const qDef = QUICK_ITEMS[node.quickItemId];
        const accent = qDef ? qDef.accentColor : '#fde047';
        const tag = node.label;
        ctx.font = 'bold 11px "Cinzel", serif';
        const tw = ctx.measureText(tag).width;
        const bx = Math.round(node.x - tw / 2 - 8);
        const by = Math.round(node.y - 38 + bob);
        ctx.fillStyle = 'rgba(9, 11, 16, 0.94)';
        ctx.fillRect(bx, by, tw + 16, 18);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, tw + 16, 18);
        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.fillText(tag, Math.round(node.x), by + 13);
        continue;
      }

      if (!node.weaponId) continue;
      const wep = WEAPONS[node.weaponId];
      if (!wep) continue;
      const rarityStyle = RARITY_COLORS[wep.rarity];
      const upg = (node.upgradeLevel ?? 0) > 0 ? ` +${node.upgradeLevel}` : '';
      const tag = `${wep.name}${upg}`;
      ctx.font = 'bold 11px "Cinzel", serif';
      const tw = ctx.measureText(tag).width;
      const bx = Math.round(node.x - tw / 2 - 8);
      const by = Math.round(node.y - 42 + bob);
      ctx.fillStyle = 'rgba(9, 11, 16, 0.94)';
      ctx.fillRect(bx, by, tw + 16, 18);
      ctx.strokeStyle = rarityStyle.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw + 16, 18);
      ctx.textAlign = 'center';
      ctx.fillStyle = rarityStyle.text;
      ctx.fillText(tag, Math.round(node.x), by + 13);
    }

    if (this.lostRunes && Math.hypot(this.lostRunes.x - this.playerX, this.lostRunes.y - this.playerY) < 260) {
      const lr = this.lostRunes;
      const bob = Math.round(Math.sin(this.elapsedSeconds * 4.5) * 3);
      const tag = `LOST RUNES (${lr.amount})`;
      ctx.font = 'bold 11px "Cinzel", serif';
      const tw = ctx.measureText(tag).width;
      const bx = Math.round(lr.x - tw / 2 - 8);
      const by = Math.round(lr.y - 44 + bob);
      ctx.fillStyle = 'rgba(9, 11, 16, 0.94)';
      ctx.fillRect(bx, by, tw + 16, 18);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, tw + 16, 18);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText(tag, Math.round(lr.x), by + 13);
    }
  }

  private renderObstacles(ctx: CanvasRenderingContext2D, camLeft: number, camTop: number, w: number, h: number) {
    for (const obs of this.obstacles) {
      if (obs.id === 'hold_table_core' || obs.id.endsWith('_col')) continue;
      if (
        obs.x + obs.radius < camLeft - 40 ||
        obs.x - obs.radius > camLeft + w + 40 ||
        obs.y + obs.radius < camTop - 40 ||
        obs.y - obs.radius > camTop + h + 40
      ) {
        continue;
      }

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(Math.round(obs.x - obs.radius), Math.round(obs.y + obs.radius * 0.35), obs.radius * 2, Math.round(obs.radius * 0.7));

      if (obs.kind === 'crystal') {
        const s = obs.radius;
        ctx.fillStyle = '#312e81';
        ctx.fillRect(Math.round(obs.x - s * 0.7), Math.round(obs.y - s - 10), Math.round(s * 1.4), s * 2);
        ctx.fillStyle = '#6366f1';
        ctx.fillRect(Math.round(obs.x - s * 0.4), Math.round(obs.y - s - 14), Math.round(s * 0.8), s * 1.4);
      } else if (obs.kind === 'pillar' || obs.kind === 'ruin_wall') {
        const s = obs.radius;
        ctx.fillStyle = '#3f4451';
        ctx.fillRect(Math.round(obs.x - s), Math.round(obs.y - s - 8), s * 2, s * 2);
        ctx.fillStyle = '#525969';
        ctx.fillRect(Math.round(obs.x - s + 3), Math.round(obs.y - s - 8), s * 2 - 6, 8);
        ctx.fillStyle = '#272b34';
        ctx.fillRect(Math.round(obs.x - s), Math.round(obs.y + s - 10), s * 2, 6);
      } else if (obs.kind === 'boulder') {
        const s = obs.radius;
        ctx.fillStyle = '#333842';
        ctx.fillRect(Math.round(obs.x - s), Math.round(obs.y - s * 0.7), s * 2, Math.round(s * 1.5));
        ctx.fillStyle = '#474e5c';
        ctx.fillRect(Math.round(obs.x - s + 4), Math.round(obs.y - s * 0.7 + 2), s * 1.4, 8);
      } else {
        ctx.fillStyle = '#2c221e';
        ctx.fillRect(Math.round(obs.x - 5), Math.round(obs.y - 16), 10, 26);
        ctx.fillStyle = '#1b2b24';
        ctx.fillRect(Math.round(obs.x - 18), Math.round(obs.y - 34), 36, 22);
        ctx.fillStyle = '#243a30';
        ctx.fillRect(Math.round(obs.x - 12), Math.round(obs.y - 44), 24, 14);
      }
    }
  }

  private renderHazards(ctx: CanvasRenderingContext2D) {
    for (const h of this.hazards) {
      const progress = 1 - Math.max(0, h.timer / Math.max(0.01, h.maxTimer));
      if (h.kind === 'slam_telegraph' || h.kind === 'nightflame_burst') {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'frost_nova' || h.kind === 'icefall_boulder') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.kind === 'icefall_boulder' ? '#bae6fd' : '#7dd3fc';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        if (h.kind === 'icefall_boulder') {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (h.kind === 'frost_ice') {
        ctx.fillStyle = 'rgba(125, 211, 252, 0.2)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (h.kind === 'lightning_strike' || h.kind === 'madness_pillar' || h.kind === 'spear_rain') {
        const stroke = h.kind === 'spear_rain' ? '#fde047' : '#facc15';
        ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'lightning_tornado') {
        ctx.save();
        ctx.fillStyle = 'rgba(139, 92, 246, 0.2)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        for (let r = 0; r < 3; r++) {
          const rad = h.radius * (0.35 + r * 0.3);
          const rot = this.elapsedSeconds * (6 - r) + r;
          ctx.strokeStyle = r === 1 ? '#fde047' : '#c084fc';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(h.x, h.y, rad, rot, rot + Math.PI * 1.4);
          ctx.stroke();
        }
        ctx.restore();
      } else if (h.kind === 'burrow_ambush') {
        ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(45, 212, 191, 0.3)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'water_puddle') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = 'rgba(125, 211, 252, 0.26)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'sleep_lullaby') {
        ctx.fillStyle = 'rgba(167, 139, 250, 0.14)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c4b5fd';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (h.kind === 'madness_turret') {
        const pulse = 0.75 + Math.sin(this.elapsedSeconds * 10 + h.id) * 0.25;
        ctx.fillStyle = `rgba(250, 204, 21, ${0.28 * pulse})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(h.x - 5), Math.round(h.y - 5), 10, 10);
      } else if (h.kind === 'comet_reticle') {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * (1 - progress * 0.35), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.fill();
      } else if (h.kind === 'rift_line' || h.kind === 'harmonic_beam') {
        const x2 = h.x2 ?? h.x;
        const y2 = h.y2 ?? h.y;
        const isRift = h.kind === 'rift_line';
        ctx.save();
        ctx.strokeStyle = isRift ? 'rgba(168, 85, 247, 0.35)' : 'rgba(254, 240, 138, 0.35)';
        ctx.lineWidth = h.radius * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = isRift ? '#e879f9' : '#fef08a';
        ctx.lineWidth = Math.max(3, progress * 14);
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      } else if (h.kind === 'valkyrie_dive') {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'abyssal_sludge') {
        ctx.fillStyle = 'rgba(225, 29, 72, 0.24)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#be123c';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (h.kind === 'rot_pool') {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.24)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (h.kind === 'void_meteor') {
        ctx.fillStyle = 'rgba(139, 92, 246, 0.2)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(216, 180, 254, 0.35)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'whirlwind') {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * (0.4 + 0.6 * progress), 0, Math.PI * 2);
        ctx.stroke();
      } else if (h.kind === 'soulblood_sigil') {
        ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (h.kind === 'guardian_ward') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (h.kind === 'totem_stela') {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.11)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Stone monolith pillar in center
        ctx.fillStyle = '#44403c';
        ctx.fillRect(Math.round(h.x - 14), Math.round(h.y - 36), 28, 44);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(h.x - 14), Math.round(h.y - 36), 28, 44);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(Math.round(h.x - 4), Math.round(h.y - 24), 8, 8);
      } else if (h.kind === 'analyze_scan') {
        ctx.strokeStyle = `rgba(45, 212, 191, ${Math.max(0.15, 1 - progress)})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * (0.25 + 0.75 * progress), 0, Math.PI * 2);
        ctx.stroke();
      } else if (h.kind === 'loathsome_hex') {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (h.kind === 'warming_stone') {
        const pulse = 0.8 + Math.sin(this.elapsedSeconds * 5 + h.id) * 0.2;
        ctx.fillStyle = `rgba(250, 204, 21, ${0.13 * pulse})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.62)';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Glowing golden stone at center
        ctx.fillStyle = '#78350f';
        ctx.fillRect(Math.round(h.x - 7), Math.round(h.y - 5), 14, 10);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(Math.round(h.x - 5), Math.round(h.y - 4), 10, 7);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(Math.round(h.x - 2), Math.round(h.y - 2), 4, 3);
      }
    }
  }

  private renderEnemies(ctx: CanvasRenderingContext2D, camLeft: number, camTop: number, w: number, h: number) {
    for (const e of this.enemies) {
      if (e.x < camLeft - 110 || e.x > camLeft + w + 110 || e.y < camTop - 110 || e.y > camTop + h + 110) continue;

      const sprite = getEnemySprite(e.kind);
      const scale =
        e.kind === 'dreglord'
          ? 4.0
          : e.kind === 'caligo'
          ? 3.9
          : e.kind === 'heolstor' || e.kind === 'adel'
          ? 3.8
          : e.kind === 'fulghor' || e.kind === 'maris'
          ? 3.7
          : e.kind === 'libra'
          ? 3.6
          : e.kind === 'gnoster'
          ? 3.5
          : e.kind === 'balancers'
          ? 3.4
          : e.kind === 'gladius' || e.kind === 'magma_wyrm'
          ? 3.2
          : e.kind === 'gnoster_moth'
          ? 3.0
          : e.kind === 'training_dummy'
          ? 2.3
          : e.kind === 'maris_jelly'
          ? 2.0
          : e.isBoss
          ? 3.0
          : e.isElite
          ? 2.4
          : 2.0;
      const drawW = Math.round(sprite.width * scale);
      const drawH = Math.round(sprite.height * scale);
      const bob = e.state === 'chase' || e.state === 'returning' ? Math.round(Math.sin(e.walkDist * 0.12) * 2) : 0;

      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.fillRect(Math.round(e.x - e.radius), Math.round(e.y + e.radius * 0.4), e.radius * 2, 8);

      if (e.isShadowJump) {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }

      if ((e.phaseTransitionTimer ?? 0) > 0) {
        const tProg = 1 - Math.max(0, (e.phaseTransitionTimer ?? 0) / 1.1);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + tProg * 140, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.phase2Triggered && e.isSuperBoss) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.48)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 10 + Math.sin(this.elapsedSeconds * 7) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (e.state === 'windup') {
        const pct = 1 - Math.max(0, e.stateTimer / Math.max(0.1, e.telegraphDuration));
        const tType = e.telegraphType;
        if (
          tType === 'ranged' ||
          tType === 'holy_halo' ||
          tType === 'laser_barrage' ||
          tType === 'tidal_wave' ||
          tType === 'ash_swarm' ||
          tType === 'poison_spores' ||
          tType === 'wing_ice_shards'
        ) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.targetX, e.targetY);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (
          tType === 'charge' ||
          tType === 'jaw_lunge' ||
          tType === 'twinblade_gallop' ||
          tType === 'mirror_lunge' ||
          tType === 'rift_slash' ||
          tType === 'harmonic_beams'
        ) {
          const lineLen = tType === 'harmonic_beams' ? 380 : tType === 'rift_slash' ? 300 : 185;
          ctx.strokeStyle = tType === 'harmonic_beams' ? 'rgba(254, 240, 138, 0.85)' : tType === 'rift_slash' ? 'rgba(168, 85, 247, 0.85)' : 'rgba(239, 68, 68, 0.78)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + Math.cos(e.facingAngle) * lineLen, e.y + Math.sin(e.facingAngle) * lineLen);
          ctx.stroke();
        } else if (tType === 'sleep_lullaby') {
          ctx.fillStyle = `rgba(167, 139, 250, ${0.1 + pct * 0.16})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 420, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#c4b5fd';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (tType === 'triple_breath' || tType === 'frost_breath') {
          ctx.fillStyle = tType === 'frost_breath' ? `rgba(125, 211, 252, ${0.18 + pct * 0.22})` : `rgba(249, 115, 22, ${0.18 + pct * 0.22})`;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.arc(e.x, e.y, 175, e.facingAngle - 0.65, e.facingAngle + 0.65);
          ctx.closePath();
          ctx.fill();
        } else if (
          tType === 'pounce_slam' ||
          tType === 'lightning_eruption' ||
          tType === 'tail_whip' ||
          tType === 'frenzy_overload' ||
          tType === 'abyssal_maelstrom' ||
          tType === 'pack_split' ||
          tType === 'nova_aoe' ||
          tType === 'sky_tear'
        ) {
          ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + pct * 0.22})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 155, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + pct * 0.25})`;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.arc(e.x, e.y, e.isBoss ? 130 : 62, e.facingAngle - 0.9, e.facingAngle + 0.9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = tType === 'sleep_lullaby' ? '#c4b5fd' : '#fde047';
        ctx.fillRect(Math.round(e.x - 2), Math.round(e.y - drawH / 2 - 14), 4, 8);
      }

      ctx.save();
      ctx.translate(Math.round(e.x), Math.round(e.y + bob));
      if (e.state === 'dying') {
        ctx.globalAlpha = Math.max(0, e.koTimer / 0.34);
        ctx.rotate(0.6);
      }
      if (Math.cos(e.facingAngle) < 0) ctx.scale(-1, 1);

      ctx.drawImage(sprite, Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);

      if (e.hitFlashTimer > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.fillRect(Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
      } else if (e.rotTimer > 0) {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.26)';
        ctx.fillRect(Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
      } else if (e.frostTimer > 0) {
        ctx.fillStyle = 'rgba(147, 197, 253, 0.28)';
        ctx.fillRect(Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
      } else if (e.phase2Triggered && e.isSuperBoss) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.14)';
        ctx.fillRect(Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
      }
      ctx.restore();

      if (e.hasShield && e.state !== 'dying' && e.state !== 'staggered') {
        const sx = e.x + Math.cos(e.facingAngle) * (e.radius - 2);
        const sy = e.y + Math.sin(e.facingAngle) * (e.radius - 2);
        ctx.fillStyle = '#d4af37';
        ctx.fillRect(Math.round(sx - 5), Math.round(sy - 8), 10, 16);
      }

      if (e.hp < e.maxHp && e.state !== 'dying') {
        const bw = e.isBoss ? 50 : 34;
        const bh = e.isBoss ? 5 : 4;
        const bx = Math.round(e.x - bw / 2);
        const by = Math.round(e.y - drawH / 2 - 8);
        ctx.fillStyle = e.isBoss ? '#9f8652' : '#090b10';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(bx, by, Math.max(2, Math.round(bw * (e.hp / e.maxHp))), bh);
      }

      const activeMeter = Math.max(e.bleedMeter, e.frostMeter, e.rotMeter);
      if (activeMeter > 0 && e.state !== 'dying') {
        const bw = e.isBoss ? 52 : 34;
        const bx = Math.round(e.x - bw / 2);
        const by = Math.round(e.y - drawH / 2 - 14);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
        ctx.fillStyle =
          e.bleedMeter >= e.frostMeter && e.bleedMeter >= e.rotMeter
            ? '#ef4444'
            : e.frostMeter >= e.rotMeter
            ? '#38bdf8'
            : '#fb7185';
        ctx.fillRect(bx, by, Math.round(bw * Math.min(1, activeMeter / 100)), 2);
      }

      // Nightfarer Debuff Pips (Marked, Soulblood, Analyzed, Communion)
      if (e.state !== 'dying') {
        const debuffColors: string[] = [];
        if ((e.markedTimer ?? 0) > 0) debuffColors.push('#4ade80');
        if ((e.soulbloodTimer ?? 0) > 0) debuffColors.push('#c084fc');
        if ((e.analyzedTimer ?? 0) > 0) debuffColors.push('#2dd4bf');
        if ((e.communionTimer ?? 0) > 0) debuffColors.push('#38bdf8');
        if (debuffColors.length > 0) {
          const startX = Math.round(e.x - (debuffColors.length * 6) / 2);
          const pipY = Math.round(e.y - drawH / 2 - 19);
          debuffColors.forEach((col, idx) => {
            ctx.fillStyle = '#090b10';
            ctx.fillRect(startX + idx * 6 - 1, pipY - 1, 6, 6);
            ctx.fillStyle = col;
            ctx.fillRect(startX + idx * 6, pipY, 4, 4);
          });
        }
      }
    }

    // Scholar Communion links connecting marked targets
    const linked = this.enemies.filter((e) => e.state !== 'dying' && (e.communionTimer ?? 0) > 0);
    if (linked.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.52)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      for (let i = 0; i < linked.length - 1; i++) {
        ctx.beginPath();
        ctx.moveTo(linked[i].x, linked[i].y);
        ctx.lineTo(linked[i + 1].x, linked[i + 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderAllySpirits(ctx: CanvasRenderingContext2D) {
    for (const s of this.allySpirits) {
      const sprite = getSpiritSprite(s.kind);
      const drawW = sprite.width * 2;
      const drawH = sprite.height * 2;
      const bob = Math.round(Math.sin(this.elapsedSeconds * 5 + s.id) * 2);

      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      ctx.arc(s.x, s.y + 4, s.radius + 4, 0, Math.PI * 2);
      ctx.fill();

      if (s.enragedTimer > 0) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(Math.round(s.x), Math.round(s.y + bob));
      if (s.facingLeft) ctx.scale(-1, 1);
      ctx.globalAlpha = 0.88;
      ctx.drawImage(sprite, Math.round(-drawW / 2), Math.round(-drawH / 2), drawW, drawH);
      ctx.restore();

      const bw = 28;
      const bx = Math.round(s.x - bw / 2);
      const by = Math.round(s.y - drawH / 2 - 7);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
      ctx.fillStyle = s.enragedTimer > 0 ? '#fde047' : '#38bdf8';
      ctx.fillRect(bx, by, Math.max(2, Math.round(bw * (s.hp / Math.max(1, s.maxHp)))), 2);
    }
  }

  private getDuchessSpectralSprite(step: boolean): HTMLCanvasElement {
    const idx = step ? 1 : 0;
    const cached = this.duchessSpectralSprites[idx];
    if (cached) return cached;

    const base = getPlayerSprite('duchess', step);
    const canvas = document.createElement('canvas');
    canvas.width = base.width;
    canvas.height = base.height;
    const c = canvas.getContext('2d');
    if (c) {
      c.imageSmoothingEnabled = false;
      c.drawImage(base, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(196, 181, 253, 0.72)';
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = 'rgba(224, 231, 255, 0.25)';
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.globalCompositeOperation = 'source-over';
    }
    this.duchessSpectralSprites[idx] = canvas;
    return canvas;
  }

  private sampleRestageFrame(replay: RestagePhantomReplay, simT: number): DuchessHistoryFrame {
    const frames = replay.frames;
    if (frames.length === 0) {
      const wep = this.getActiveWeapon();
      return {
        t: simT,
        x: this.playerX,
        y: this.playerY,
        aimAngle: this.aimAngle,
        facingLeft: this.facingLeft,
        walkStep: false,
        rolling: false,
        weaponType: wep.weaponType,
        accentColor: wep.accentColor,
      };
    }
    if (simT <= frames[0].t || frames.length === 1) return frames[0];
    const last = frames[frames.length - 1];
    if (simT >= last.t) return last;

    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1];
      const b = frames[i];
      if (simT <= b.t) {
        const span = Math.max(0.0001, b.t - a.t);
        const u = Math.max(0, Math.min(1, (simT - a.t) / span));
        let angleDiff = b.aimAngle - a.aimAngle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        const interpAngle = a.aimAngle + angleDiff * u;
        return {
          t: simT,
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u,
          aimAngle: interpAngle,
          facingLeft: u < 0.5 ? a.facingLeft : b.facingLeft,
          walkStep: u < 0.5 ? a.walkStep : b.walkStep,
          rolling: a.rolling || b.rolling,
          weaponType: u < 0.5 ? a.weaponType : b.weaponType,
          accentColor: u < 0.5 ? a.accentColor : b.accentColor,
        };
      }
    }
    return last;
  }

  private applyRestagePendingHits(replay: RestagePhantomReplay, hx: number, hy: number, radius: number, applyAllRemaining: boolean) {
    let triggeredEcho = false;
    for (const hit of replay.pendingHits) {
      if (hit.applied) continue;
      const e = this.enemies.find((en) => en.id === hit.enemyId && en.state !== 'dying');
      if (!e) {
        hit.applied = true;
        continue;
      }
      if (applyAllRemaining || checkCircleOverlap(hx, hy, radius, e.x, e.y, e.radius)) {
        hit.applied = true;
        if (hit.echoDmg > 0) {
          triggeredEcho = true;
          this.damageEnemy(e, 1.0, false, 45, 'none', 0, hit.echoDmg);
          this.spawnFloatingText(e.x, e.y - e.radius - 26, `RESTAGE -${hit.echoDmg}`, '#c4b5fd', true);
          this.spawnBurst(e.x, e.y, '#ddd6fe', 14, 140);
        } else {
          this.damageEnemy(e, 0.85, false, 60, hit.statusKind, hit.statusBuildup, hit.fallbackAtk);
          this.spawnBurst(e.x, e.y, '#a78bfa', 10, 115);
        }
      }
    }
    if (triggeredEcho) {
      this.trauma = Math.min(1, this.trauma + 0.14);
    }
  }

  private updateRestageReplays(dt: number) {
    for (let i = this.restageReplays.length - 1; i >= 0; i--) {
      const replay = this.restageReplays[i];
      replay.elapsed += dt;
      const prog = Math.min(1, replay.elapsed / Math.max(0.01, replay.duration));
      const simT = replay.startT + (replay.endT - replay.startT) * prog;

      for (const atk of replay.attacks) {
        if (!atk.fired && simT >= atk.t) {
          atk.fired = true;
          soundEngine.playSwing(atk.comboStep === 3);
          this.slashes.push({
            x: atk.x,
            y: atk.y,
            angle: atk.angle,
            reach: atk.isRanged ? 120 : Math.max(72, atk.reach * 1.05),
            arc: atk.isRanged ? 0.55 : Math.max(1.5, atk.arc),
            color: '#ddd6fe',
            life: 0.24,
            maxLife: 0.24,
            lineWidth: 7,
            powerstance: true,
          });
          if (atk.isRanged) {
            for (let s = 1; s <= 4; s++) {
              this.spawnBurst(
                atk.x + Math.cos(atk.angle) * (s * 34),
                atk.y + Math.sin(atk.angle) * (s * 34),
                '#c4b5fd',
                4,
                95
              );
            }
          } else {
            this.spawnBurst(
              atk.x + Math.cos(atk.angle) * Math.min(48, atk.reach * 0.5),
              atk.y + Math.sin(atk.angle) * Math.min(48, atk.reach * 0.5),
              '#c4b5fd',
              10,
              140
            );
          }
          this.applyRestagePendingHits(replay, atk.x, atk.y, atk.reach + 110, false);
        }
      }

      if (replay.attacks.length === 0 && !replay.synthSlashFired && prog >= 0.72) {
        replay.synthSlashFired = true;
        const cur = this.sampleRestageFrame(replay, simT);
        let slashAngle = cur.aimAngle;
        let closestD = 220;
        for (const hit of replay.pendingHits) {
          if (hit.applied) continue;
          const e = this.enemies.find((en) => en.id === hit.enemyId && en.state !== 'dying');
          if (e) {
            const d = Math.hypot(e.x - cur.x, e.y - cur.y);
            if (d < closestD) {
              closestD = d;
              slashAngle = Math.atan2(e.y - cur.y, e.x - cur.x);
            }
          }
        }
        soundEngine.playSwing(true);
        this.slashes.push({
          x: cur.x,
          y: cur.y,
          angle: slashAngle,
          reach: 96,
          arc: 2.3,
          color: '#ddd6fe',
          life: 0.24,
          maxLife: 0.24,
          lineWidth: 7,
          powerstance: true,
        });
        this.spawnBurst(cur.x + Math.cos(slashAngle) * 32, cur.y + Math.sin(slashAngle) * 32, '#c4b5fd', 12, 145);
        this.applyRestagePendingHits(replay, cur.x, cur.y, 195, true);
      }

      if (prog >= 1) {
        const lastFrame = replay.frames[replay.frames.length - 1];
        this.applyRestagePendingHits(replay, lastFrame ? lastFrame.x : this.playerX, lastFrame ? lastFrame.y : this.playerY, 9999, true);
        this.restageReplays.splice(i, 1);
      }
    }
  }

  private renderRestagePhantoms(ctx: CanvasRenderingContext2D) {
    if (this.restageReplays.length === 0) return;

    for (const replay of this.restageReplays) {
      const prog = Math.min(1, replay.elapsed / Math.max(0.01, replay.duration));
      const simT = replay.startT + (replay.endT - replay.startT) * prog;
      const fadeOut = prog > 0.85 ? Math.max(0, (1 - prog) / 0.15) : 1;

      // 1. Temporal pocket-watch ripple at trigger point
      if (replay.elapsed < 0.45) {
        const rp = replay.elapsed / 0.45;
        const ringAlpha = (1 - rp) * 0.72;
        const rad = 18 + rp * 64;
        ctx.save();
        ctx.globalAlpha = ringAlpha;
        ctx.strokeStyle = '#ddd6fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(replay.triggerX, replay.triggerY, rad, 0, Math.PI * 2);
        ctx.stroke();
        // 12 subtle clock dial tick marks
        for (let tick = 0; tick < 12; tick++) {
          const ang = (tick / 12) * Math.PI * 2 + rp * 0.8;
          ctx.beginPath();
          ctx.moveTo(replay.triggerX + Math.cos(ang) * (rad - 5), replay.triggerY + Math.sin(ang) * (rad - 5));
          ctx.lineTo(replay.triggerX + Math.cos(ang) * (rad + 3), replay.triggerY + Math.sin(ang) * (rad + 3));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Spectral timeline trail connecting past frames up to current phantom position
      const cur = this.sampleRestageFrame(replay, simT);
      if (replay.frames.length >= 2) {
        ctx.save();
        ctx.globalAlpha = 0.42 * fadeOut;
        ctx.strokeStyle = '#c4b5fd';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        let started = false;
        for (const f of replay.frames) {
          if (f.t > simT) break;
          if (!started) {
            ctx.moveTo(f.x, f.y);
            started = true;
          } else {
            ctx.lineTo(f.x, f.y);
          }
        }
        if (started) {
          ctx.lineTo(cur.x, cur.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Trailing echo silhouettes behind the active phantom
      const trailOffsets = [0.16, 0.1, 0.05];
      for (let tIdx = 0; tIdx < trailOffsets.length; tIdx++) {
        const trailProg = Math.max(0, prog - trailOffsets[tIdx]);
        if (trailProg <= 0 && prog < 0.05) continue;
        const trailT = replay.startT + (replay.endT - replay.startT) * trailProg;
        const tf = this.sampleRestageFrame(replay, trailT);
        const tSprite = this.getDuchessSpectralSprite(tf.walkStep);
        const tw = Math.round(tSprite.width * 1.65);
        const th = Math.round(tSprite.height * 1.65);
        ctx.save();
        ctx.globalAlpha = (0.16 + tIdx * 0.09) * fadeOut;
        ctx.translate(Math.round(tf.x), Math.round(tf.y));
        if (tf.facingLeft) ctx.scale(-1, 1);
        ctx.drawImage(tSprite, -tw / 2, -th / 2, tw, th);
        ctx.restore();
      }

      // 4. Main spectral Duchess phantom + spectral weapon swing
      const pSprite = this.getDuchessSpectralSprite(cur.walkStep);
      const pw = Math.round(pSprite.width * 1.65);
      const ph = Math.round(pSprite.height * 1.65);

      ctx.save();
      ctx.globalAlpha = 0.28 * fadeOut;
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(Math.round(cur.x), Math.round(cur.y), 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.84 * fadeOut;
      ctx.translate(Math.round(cur.x), Math.round(cur.y));
      ctx.scale((cur.facingLeft ? -1 : 1) * (cur.rolling ? 1.12 : 1), cur.rolling ? 0.92 : 1);
      ctx.drawImage(pSprite, -pw / 2, -ph / 2, pw, ph);
      ctx.restore();

      // Render spectral weapon (swinging sharply when near an attack timestamp)
      let handAngle = cur.aimAngle;
      let handDist = 19;
      let activeAtkWeapon = cur.weaponType;
      const spanT = Math.max(0.05, replay.endT - replay.startT);
      const swingWindow = spanT * 0.16;

      for (const atk of replay.attacks) {
        if (simT >= atk.t - swingWindow * 0.4 && simT <= atk.t + swingWindow) {
          const swingProg = Math.max(0, Math.min(1, (simT - (atk.t - swingWindow * 0.4)) / (swingWindow * 1.4)));
          const dirSign = atk.comboStep === 2 ? -1 : 1;
          handAngle = atk.angle + dirSign * (-1.1 + swingProg * 2.2);
          handDist = 24;
          activeAtkWeapon = atk.weaponType;
          break;
        }
      }

      if (replay.attacks.length === 0 && prog >= 0.64 && prog <= 0.92) {
        const swingProg = (prog - 0.64) / 0.28;
        handAngle = cur.aimAngle + (-1.1 + swingProg * 2.2);
        handDist = 24;
      }

      const specWepSprite = getWeaponSprite(activeAtkWeapon, '#ddd6fe');
      const wepSize =
        activeAtkWeapon === 'colossal'
          ? 26
          : activeAtkWeapon === 'greatsword' || activeAtkWeapon === 'halberd'
          ? 22
          : 18;
      const wx = Math.round(cur.x + Math.cos(handAngle) * handDist);
      const wy = Math.round(cur.y + Math.sin(handAngle) * handDist);
      ctx.save();
      ctx.globalAlpha = 0.85 * fadeOut;
      ctx.translate(wx, wy);
      ctx.rotate(handAngle + Math.PI / 4);
      ctx.drawImage(specWepSprite, Math.round(-wepSize / 2), Math.round(-wepSize / 2), wepSize, wepSize);
      ctx.restore();
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const inBeastForm = this.beastFormTimer > 0;
    const sprite = inBeastForm
      ? getBeastFormSprite()
      : getPlayerSprite(this.classId, Math.floor(this.walkDist / 20) % 2 === 1);
    const drawW = inBeastForm ? Math.round(sprite.width * 2.5) : Math.round(sprite.width * 1.65);
    const drawH = inBeastForm ? Math.round(sprite.height * 2.5) : Math.round(sprite.height * 1.65);
    const wep = this.getActiveWeapon();

    if (this.flight.active) {
      // Ground shadow far below while soaring on the Spectral Hawk!
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fillRect(Math.round(this.playerX - 18), Math.round(this.playerY + 46), 36, 10);

      const flap = Math.floor(this.elapsedSeconds * 11) % 2 === 0;
      const hawk = getSpiritHawkSprite(flap);
      ctx.save();
      ctx.translate(Math.round(this.playerX), Math.round(this.playerY - 26));
      if (this.facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(hawk, -27, -15, 54, 30);
      ctx.restore();

      ctx.save();
      ctx.translate(Math.round(this.playerX), Math.round(this.playerY - 4));
      if (this.facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      this.renderPlayerLevelBadge(ctx, Math.round(this.playerX), Math.round(this.playerY - 4 - drawH / 2 - 22));
      return;
    }

    for (const ai of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = (ai.life / ai.maxLife) * 0.45;
      ctx.translate(Math.round(ai.x), Math.round(ai.y));
      if (ai.facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(Math.round(this.playerX - 13), Math.round(this.playerY + 10), 26, 7);

    const bob = Math.abs(this.playerVx) + Math.abs(this.playerVy) > 20 ? Math.round(Math.sin(this.walkDist * 0.14) * 2) : 0;

    if (this.flaskAnimTimer > 0) {
      const progress = 1 - Math.min(1, this.flaskAnimTimer / 0.55);
      const fade = Math.min(1, this.flaskAnimTimer / 0.25);
      const auraRadius = 15 + progress * 28;
      ctx.save();
      ctx.globalAlpha = 0.45 * fade;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.85 * fade;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, auraRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, Math.max(8, auraRadius * 0.65), 0, Math.PI * 2);
      ctx.stroke();

      // Rising golden/crimson heal motes around character
      for (let m = 0; m < 4; m++) {
        const ang = (m / 4) * Math.PI * 2 + progress * 2.4;
        const mx = Math.round(this.playerX + Math.cos(ang) * 14);
        const my = Math.round(this.playerY + 10 - progress * 34 - m * 3);
        ctx.fillStyle = m % 2 === 0 ? '#fde047' : '#f87171';
        ctx.fillRect(mx - 1, my - 3, 2, 6);
        ctx.fillRect(mx - 3, my - 1, 6, 2);
      }
      ctx.restore();
    }

    // Class-specific active aura cues
    if (this.cursedSwordTimer > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.tranceTimer > 0) {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, 25 + Math.sin(this.elapsedSeconds * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.immortalTimer > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.resolveStacks > 0) {
      for (let k = 0; k < this.resolveStacks; k++) {
        const ang = this.elapsedSeconds * 3 + (k / this.resolveStacks) * Math.PI * 2;
        const rx = Math.round(this.playerX + Math.cos(ang) * 22);
        const ry = Math.round(this.playerY + Math.sin(ang) * 22);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
      }
    }
    if (this.fleshBuffTimer > 0) {
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.crabBuffTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, 25, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.starlightRegenTimer > 0) {
      const sang = this.elapsedSeconds * 4;
      const sx = Math.round(this.playerX + Math.cos(sang) * 18);
      const sy = Math.round(this.playerY - 6 + Math.sin(sang) * 10);
      ctx.fillStyle = '#93c5fd';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }

    ctx.save();
    ctx.translate(Math.round(this.playerX), Math.round(this.playerY + bob));
    ctx.scale((this.facingLeft ? -1 : 1) * this.squashX, this.squashY);
    if (this.stealthTimer > 0) {
      ctx.globalAlpha = 0.36;
    } else if (this.iframeTimer > 0 && this.rollTimer > 0) {
      ctx.globalAlpha = 0.7;
    }
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);

    if (this.playerHitFlash > 0) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.65)';
      ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
    } else if (this.flaskAnimTimer > 0) {
      const fade = Math.min(1, this.flaskAnimTimer / 0.25);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.32 * fade})`;
      ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();

    if (this.flaskAnimTimer > 0) {
      const progress = 1 - Math.min(1, this.flaskAnimTimer / 0.55);
      const flaskSprite = getFlaskPickupSprite();
      const fx = Math.round(this.playerX + (this.facingLeft ? -12 : 12));
      const fy = Math.round(this.playerY - 12 - Math.sin(progress * Math.PI) * 6);
      ctx.drawImage(flaskSprite, fx - 7, fy - 7, 14, 14);
    }

    this.renderPlayerLevelBadge(ctx, Math.round(this.playerX), Math.round(this.playerY + bob - drawH / 2 - 11));

    const activeRight = this.getActiveRightPair();
    const activeLeft = this.getActiveLeftPair();

    const faceSign = this.facingLeft ? -1 : 1;
    const bodyY = Math.round(this.playerY + bob);

    const drawHeldWeaponAt = (
      def: typeof wep,
      wx: number,
      wy: number,
      handAngle: number,
      isOffhand: boolean
    ) => {
      if (def.weaponType === 'bow') {
        ctx.save();
        ctx.translate(Math.round(wx), Math.round(wy));
        ctx.rotate(handAngle);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, -10, 3, 20);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(-3, -12, 3, 4);
        ctx.fillRect(-3, 8, 3, 4);
        ctx.fillStyle = def.accentColor;
        ctx.fillRect(1, -6, 2, 12);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-4, -10, 1, 20);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-5, -1, 12, 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(6, -2, 3, 4);
        ctx.fillRect(9, -1, 2, 2);
        ctx.restore();
        return;
      }

      const wSprite = getWeaponSprite(def.weaponType, def.accentColor);
      const size =
        def.weaponType === 'colossal'
          ? 28
          : def.weaponType === 'halberd' || def.weaponType === 'greatsword'
          ? 24
          : def.weaponType === 'katana' ||
            def.weaponType === 'curved_sword' ||
            def.weaponType === 'hammer' ||
            def.weaponType === 'staff'
          ? 22
          : def.weaponType === 'shield'
          ? 17
          : def.weaponType === 'seal'
          ? 14
          : 18;

      ctx.save();
      ctx.translate(Math.round(wx), Math.round(wy));
      if (def.weaponType === 'shield' || def.weaponType === 'seal') {
        ctx.rotate(isOffhand ? -faceSign * 0.08 : faceSign * 0.08);
      } else {
        ctx.rotate(handAngle + Math.PI / 4);
      }
      ctx.drawImage(wSprite, Math.round(-size / 2), Math.round(-size / 2), size, size);
      ctx.restore();
    };

    if (!inBeastForm) {
      if (this.leftHandSlots[this.activeLeftIndex]) {
        let mainAngle = this.aimAngle;
        let mainX = this.playerX + faceSign * 6 + Math.cos(mainAngle) * 14;
        let mainY = bodyY + Math.sin(mainAngle) * 14;

        if (wep.weaponType === 'bow') {
          mainX = this.playerX + faceSign * 3 + Math.cos(mainAngle) * 14;
          mainY = bodyY + Math.sin(mainAngle) * 14;
        } else if (this.attackTimer > 0 && !wep.rangedBolt && !wep.isShield) {
          const swingProg = 1 - Math.min(1, this.attackTimer / Math.max(0.01, this.attackDuration));
          const dirSign = this.comboStep === 2 ? -1 : 1;
          mainAngle = this.aimAngle + dirSign * (-1.05 + swingProg * 2.1);
          mainX = this.playerX + Math.cos(mainAngle) * 23;
          mainY = bodyY + Math.sin(mainAngle) * 23;
        } else if (wep.isShield) {
          mainX = this.playerX + faceSign * 15;
          mainY = bodyY + 2;
        }

        drawHeldWeaponAt(wep, mainX, mainY, mainAngle, false);
      }

      if (activeRight && !(wep.weaponType === 'bow' && activeRight.def.weaponType !== 'bow')) {
        const offDef = activeRight.def;
        const restX = this.playerX - faceSign * (offDef.isShield || offDef.weaponType === 'seal' ? 15 : 16);
        const restY = bodyY + (offDef.isShield || offDef.weaponType === 'seal' ? 2 : -1);

        if (offDef.isShield || offDef.weaponType === 'seal') {
          const bashProg = this.offhandCooldown > 0.45 ? Math.min(1, (this.offhandCooldown - 0.45) / 0.25) : 0;
          const offX = restX * (1 - bashProg) + (this.playerX + Math.cos(this.aimAngle) * 18) * bashProg;
          const offY = restY * (1 - bashProg) + (bodyY + Math.sin(this.aimAngle) * 18) * bashProg;
          drawHeldWeaponAt(offDef, offX, offY, 0, true);
        } else if (offDef.weaponType === 'bow') {
          const firing = this.offhandCooldown > 0.16;
          const offAngle = firing ? this.aimAngle : faceSign > 0 ? Math.PI : 0;
          const offX = firing ? this.playerX + Math.cos(this.aimAngle) * 15 : this.playerX - faceSign * 14;
          const offY = firing ? bodyY + Math.sin(this.aimAngle) * 15 : bodyY + 1;
          drawHeldWeaponAt(offDef, offX, offY, offAngle, true);
        } else {
          const swinging = this.offhandCooldown > 0.22;
          const restOffAngle = faceSign > 0 ? Math.PI + 0.42 : -0.42;
          const offAngle = swinging ? this.aimAngle : restOffAngle;
          const offX = swinging ? this.playerX + Math.cos(this.aimAngle) * 20 : restX;
          const offY = swinging ? bodyY + Math.sin(this.aimAngle) * 20 : restY;
          drawHeldWeaponAt(offDef, offX, offY, offAngle, true);
        }
      }
    }

    // Passive Relic Auras & Orbiting Carian Glintstone Swords
    if (this.stats.frostAura) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, 122, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.stats.goldenVow && this.goldenVowCooldown <= 0) {
      const wardPulse = 24 + Math.sin(this.elapsedSeconds * 4) * 2;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, wardPulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.stats.carianPhalanx) {
      const spawnScale =
        this.phalanxWarmupTimer > 1.0
          ? 0.5 + ((1.25 - this.phalanxWarmupTimer) / 0.25) * 0.5
          : 1;
      for (let i = 0; i < this.phalanxSlots.length; i++) {
        if (!this.phalanxSlots[i]) continue;
        const ang = this.phalanxAngle + (i * Math.PI) / 2;
        const sx = Math.round(this.playerX + Math.cos(ang) * 34);
        const sy = Math.round(this.playerY + Math.sin(ang) * 34);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang + Math.PI / 2);
        if (spawnScale < 1) {
          ctx.scale(spawnScale, spawnScale);
        }
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(-2, -10, 4, 16);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(-1, -12, 2, 14);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(-4, 2, 8, 2);
        ctx.restore();
      }
    }
  }

  private renderPlayerLevelBadge(ctx: CanvasRenderingContext2D, centerX: number, bottomY: number) {
    const label = `LV ${this.stats.level}`;
    ctx.save();
    ctx.font = 'bold 9px "JetBrains Mono", monospace';
    const tw = ctx.measureText(label).width;
    const bw = Math.round(tw + 8);
    const bh = 12;
    const bx = Math.round(centerX - bw / 2);
    const by = Math.round(bottomY - bh);
    ctx.fillStyle = 'rgba(9, 11, 16, 0.86)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.75)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.fillText(label, centerX, by + 9);
    ctx.restore();
  }

  private renderSlashesAndProjectiles(ctx: CanvasRenderingContext2D) {
    for (const s of this.slashes) {
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (s.powerstance) {
        ctx.fillStyle = s.color;
        ctx.globalAlpha = alpha * 0.22;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.arc(s.x, s.y, s.reach * 0.92, s.angle - s.arc / 2, s.angle + s.arc / 2);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = alpha;
      }
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth ?? 6;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.reach * 0.78, s.angle - s.arc / 2, s.angle + s.arc / 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = s.powerstance ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.reach * 0.88, s.angle - s.arc / 2.2, s.angle + s.arc / 2.2);
      ctx.stroke();
      ctx.restore();
    }

    for (const arc of this.lightningArcs) {
      const alpha = Math.max(0, arc.life / arc.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      arc.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.projectiles) {
      const ang = Math.atan2(p.vy, p.vx);
      if (p.kind === 'arrow') {
        const isGreatarrow = Boolean(p.ignoresObstacles) || p.radius >= 10;
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        if (isGreatarrow) {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.35)';
          ctx.fillRect(-26, -1, 14, 2);
          ctx.fillStyle = p.color;
          ctx.fillRect(-15, -4, 4, 2);
          ctx.fillRect(-15, 2, 4, 2);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-13, -3, 3, 6);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(-13, -2, 20, 4);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(-12, -1, 19, 2);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(5, -2, 2, 4);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(7, -4, 3, 8);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(10, -3, 3, 6);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(13, -2, 3, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(16, -1, 3, 2);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-11, -3, 3, 2);
          ctx.fillRect(-11, 1, 3, 2);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-9, -2, 2, 4);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(-10, -1, 16, 2);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(-8, -1, 12, 1);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(5, -2, 2, 4);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(7, -3, 2, 6);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(9, -2, 3, 4);
          ctx.fillStyle = p.color;
          ctx.fillRect(12, -1, 2, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(13, -1, 2, 1);
        }
        ctx.restore();
      } else if (p.kind === 'grapple_hook') {
        ctx.save();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(Math.round(this.playerX), Math.round(this.playerY));
        ctx.lineTo(Math.round(p.x), Math.round(p.y));
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-6, -2, 10, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(2, -5, 4, 10);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(5, -6, 4, 3);
        ctx.fillRect(5, 3, 4, 3);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(6, -1, 4, 2);
        ctx.restore();
      } else if (p.kind === 'stake') {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(-16, -2, 8, 4);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-10, -4, 14, 8);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-8, -2, 14, 4);
        ctx.fillStyle = p.color;
        ctx.fillRect(5, -4, 5, 8);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(10, -3, 4, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(13, -1, 4, 2);
        ctx.restore();
      } else if (p.kind === 'omen_dagger' || p.kind === 'kukri') {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = p.kind === 'kukri' ? '#78350f' : '#78350f';
        ctx.fillRect(-9, -1, 4, 2);
        ctx.fillStyle = p.kind === 'kukri' ? '#94a3b8' : '#d4af37';
        ctx.fillRect(-5, -3, 2, 6);
        ctx.fillStyle = p.color;
        ctx.fillRect(-3, -2, 9, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -1, 10, 2);
        if (p.kind === 'kukri') {
          ctx.fillRect(5, 0, 5, 2);
        }
        ctx.restore();
      } else if (p.kind === 'fire_pot') {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(this.elapsedSeconds * 12);
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(-6, -6, 12, 12);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(-4, -4, 8, 8);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-2, -8, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -7, 2, 2);
        ctx.restore();
      } else if (p.isSword || p.kind === 'echo_blade') {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-11, -1, 4, 2);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(-7, -5, 3, 10);
        ctx.fillStyle = p.color;
        ctx.fillRect(-4, -3, 14, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-3, -1, 16, 2);
        ctx.restore();
      } else if (p.kind === 'beast_wave' || p.kind === 'holy_wave') {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = p.color;
        ctx.fillRect(-4, -12, 6, 24);
        ctx.fillRect(2, -9, 4, 18);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(0, -8, 4, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(4, -5, 3, 10);
        ctx.restore();
      } else if (
        p.kind === 'cosmic_beam' ||
        p.kind === 'void_lance' ||
        p.kind === 'hex_lance' ||
        p.kind === 'spirit_beam' ||
        p.kind === 'icicle'
      ) {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = p.color;
        ctx.fillRect(-12, -2, 18, 4);
        ctx.fillRect(4, -4, 4, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-8, -1, 18, 2);
        ctx.fillRect(8, -2, 4, 4);
        ctx.restore();
      } else if (p.kind === 'glintstone') {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = p.color;
        ctx.fillRect(-9, -1, 6, 2);
        ctx.fillRect(-4, -3, 9, 6);
        ctx.fillRect(5, -2, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -1, 9, 2);
        ctx.restore();
      } else if (p.kind === 'ash_spirit') {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = p.color;
        ctx.fillRect(-10, -3, 8, 6);
        ctx.fillRect(-2, -5, 8, 10);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, -3, 6, 6);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(3, -2, 2, 2);
        ctx.fillRect(3, 1, 2, 2);
        ctx.restore();
      } else if (p.kind === 'tidal_wave') {
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y));
        ctx.rotate(ang);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-8, -16, 16, 32);
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(-3, -12, 8, 24);
        ctx.fillStyle = '#f0f9ff';
        ctx.fillRect(3, -9, 3, 18);
        ctx.restore();
      } else {
        const px = Math.round(p.x);
        const py = Math.round(p.y);
        const r = Math.max(4, Math.round(p.radius));
        ctx.fillStyle = '#090b10';
        ctx.fillRect(px - r, py - r + 2, r * 2, r * 2 - 4);
        ctx.fillRect(px - r + 2, py - r, r * 2 - 4, r * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(px - r + 1, py - r + 2, r * 2 - 2, r * 2 - 4);
        ctx.fillRect(px - r + 2, py - r + 1, r * 2 - 4, r * 2 - 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }
    }
  }

  private renderParticlesAndTexts(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    for (const f of this.floatingTexts) {
      if (!f.active) continue;
      ctx.globalAlpha = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.font = f.isCrit ? 'bold 15px "JetBrains Mono", monospace' : 'bold 12px "JetBrains Mono", monospace';
      ctx.fillStyle = '#090b10';
      ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    }
    ctx.globalAlpha = 1;
  }

  private renderNightflameRing(ctx: CanvasRenderingContext2D, camLeft: number, camTop: number, w: number, h: number) {
    const r = this.ring.currentRadius;
    const maxDistInView = Math.max(
      Math.hypot(camLeft - this.ring.centerX, camTop - this.ring.centerY),
      Math.hypot(camLeft + w - this.ring.centerX, camTop - this.ring.centerY),
      Math.hypot(camLeft - this.ring.centerX, camTop + h - this.ring.centerY),
      Math.hypot(camLeft + w - this.ring.centerX, camTop + h - this.ring.centerY)
    );
    if (maxDistInView < r - 12) return;

    ctx.save();
    ctx.fillStyle = 'rgba(18, 16, 48, 0.56)';
    ctx.beginPath();
    ctx.rect(camLeft - 4, camTop - 4, w + 8, h + 8);
    ctx.arc(this.ring.centerX, this.ring.centerY, r, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(this.ring.centerX, this.ring.centerY, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -this.elapsedSeconds * 36;
    ctx.beginPath();
    ctx.arc(this.ring.centerX, this.ring.centerY, r - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private renderVignette(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Caligo Phase 2 Blizzard Fog + Snow Streaks
    if (this.sceneMode === 'nightlord_arena' && this.blizzardFogTimer > 0) {
      const fogAlpha = Math.min(0.28, (this.blizzardFogTimer / 11) * 0.28 + 0.08);
      ctx.fillStyle = `rgba(186, 230, 253, ${fogAlpha})`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      for (let s = 0; s < 22; s++) {
        const sx = ((s * 97 + this.elapsedSeconds * 210) % (w + 40)) - 20;
        const sy = ((s * 61 + this.elapsedSeconds * 165) % (h + 40)) - 20;
        ctx.fillRect(Math.round(sx), Math.round(sy), 6, 2);
      }
    }

    // Heolstor Phase 2 Sky Tear Nebula Border Glow
    if (this.sceneMode === 'nightlord_arena' && this.skyTearPhase2) {
      const neb = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
      neb.addColorStop(0, 'rgba(0,0,0,0)');
      neb.addColorStop(1, `rgba(109, 40, 217, ${0.22 + Math.sin(this.elapsedSeconds * 3.5) * 0.06})`);
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, w, h);
    }

    const hpRatio = this.stats.hp / Math.max(1, this.stats.maxHp);
    const outRing = !isPointInsideSafeRing(this.playerX, this.playerY, this.ring);
    if (hpRatio > 0.35 && !outRing) return;

    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, outRing ? 'rgba(67, 56, 202, 0.42)' : 'rgba(153, 27, 27, 0.38)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  private renderMinimap() {
    const mm = this.minimapCanvas;
    if (!mm) return;
    const mctx = mm.getContext('2d');
    if (!mctx) return;
    const s = mm.width;
    const worldSize = this.getActiveWorldSize();
    const scale = s / worldSize;

    mctx.fillStyle = this.sceneMode === 'nightlord_arena' ? '#0b0817' : '#0c0f16';
    mctx.fillRect(0, 0, s, s);

    if (this.sceneMode === 'roundtable_hold') {
      mctx.fillStyle = '#20242e';
      mctx.beginPath();
      mctx.arc(700 * scale, 520 * scale, 264 * scale, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillRect(350 * scale, 454 * scale, 175 * scale, 132 * scale);
      mctx.fillRect(875 * scale, 454 * scale, 175 * scale, 132 * scale);
      mctx.fillRect(620 * scale, 274 * scale, 160 * scale, 120 * scale);
      mctx.fillRect(620 * scale, 690 * scale, 160 * scale, 125 * scale);
      mctx.fillStyle = '#2b241d';
      mctx.fillRect(445 * scale, 795 * scale, 510 * scale, 355 * scale);

      for (const st of this.hubStations) {
        mctx.fillStyle =
          st.kind === 'expedition_table'
            ? '#fde047'
            : st.kind === 'class_select'
            ? '#38bdf8'
            : st.kind === 'relic_altar'
            ? '#818cf8'
            : st.kind === 'sparring_arsenal'
            ? '#fb923c'
            : '#cbd5e1';
        mctx.fillRect(Math.round(st.x * scale - 2), Math.round(st.y * scale - 2), 5, 5);
      }
      for (const g of this.graces) {
        mctx.fillStyle = '#fde047';
        mctx.fillRect(Math.round(g.x * scale - 2), Math.round(g.y * scale - 2), 4, 4);
      }
      for (const e of this.enemies) {
        mctx.fillStyle = '#ef4444';
        mctx.fillRect(Math.round(e.x * scale - 2), Math.round(e.y * scale - 2), 4, 4);
      }
      mctx.fillStyle = '#ffffff';
      mctx.fillRect(Math.round(this.playerX * scale - 2), Math.round(this.playerY * scale - 2), 5, 5);
      return;
    }

    if (this.sceneMode === 'limveld') {
      const paintMiniBiome = (cx: number, cy: number, r: number, color: string) => {
        const g = mctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(12, 15, 22, 0)');
        mctx.fillStyle = g;
        mctx.fillRect(0, 0, s, s);
      };
      paintMiniBiome(s * 0.18, s * 0.18, s * 0.36, 'rgba(30, 58, 138, 0.42)');
      paintMiniBiome(s * 0.82, s * 0.82, s * 0.38, 'rgba(127, 29, 29, 0.42)');
      paintMiniBiome(s * 0.5, s * 0.88, s * 0.28, 'rgba(186, 230, 253, 0.22)');
      paintMiniBiome(s * 0.84, s * 0.48, s * 0.3, 'rgba(161, 98, 7, 0.28)');
      paintMiniBiome(s * 0.82, s * 0.18, s * 0.3, 'rgba(154, 52, 18, 0.3)');

      mctx.fillStyle = '#262b36';
      mctx.fillRect(Math.round(SANCTUARY_X * scale - 1), 4, 2, s - 8);
      mctx.fillRect(4, Math.round(SANCTUARY_Y * scale - 1), s - 8, 2);
    }

    mctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    mctx.lineWidth = 1;
    mctx.beginPath();
    mctx.arc(this.ring.centerX * scale, this.ring.centerY * scale, this.ring.targetRadius * scale, 0, Math.PI * 2);
    mctx.stroke();

    mctx.strokeStyle = '#6366f1';
    mctx.lineWidth = 2;
    mctx.beginPath();
    mctx.arc(this.ring.centerX * scale, this.ring.centerY * scale, Math.min(s, this.ring.currentRadius * scale), 0, Math.PI * 2);
    mctx.stroke();

    // Nearby / All enemies on minimap (mobs faint orange, bosses crimson)
    mctx.fillStyle = 'rgba(251, 146, 60, 0.55)';
    for (const e of this.enemies) {
      if (e.isBoss || e.state === 'dying') continue;
      mctx.fillRect(Math.round(e.x * scale), Math.round(e.y * scale), 1, 1);
    }

    for (const c of this.camps) {
      mctx.fillStyle = c.cleared ? (c.boonClaimed ? '#475569' : '#38bdf8') : '#d97706';
      mctx.fillRect(Math.round(c.x * scale - 1), Math.round(c.y * scale - 1), 3, 3);
    }

    for (const hp of this.hawkPerches) {
      mctx.fillStyle = '#38bdf8';
      mctx.fillRect(Math.round(hp.x * scale - 1), Math.round(hp.y * scale - 1), 3, 3);
    }

    for (const g of this.graces) {
      mctx.fillStyle = g.discovered ? '#fde047' : '#a16207';
      mctx.fillRect(Math.round(g.x * scale - 1), Math.round(g.y * scale - 1), 3, 3);
    }

    mctx.fillStyle = '#ef4444';
    for (const e of this.enemies) {
      if (e.isBoss && e.state !== 'dying') {
        mctx.fillRect(Math.round(e.x * scale - 1), Math.round(e.y * scale - 1), 3, 3);
      }
    }

    if (this.nightPortalActive) {
      mctx.fillStyle = '#c084fc';
      mctx.fillRect(Math.round(this.nightPortalX * scale - 3), Math.round(this.nightPortalY * scale - 3), 6, 6);
    }

    for (const drop of this.bossRewardDrops) {
      mctx.fillStyle = '#fde047';
      mctx.fillRect(Math.round(drop.x * scale - 2), Math.round(drop.y * scale - 2), 4, 4);
    }

    if (this.lostRunes) {
      mctx.fillStyle = '#f97316';
      mctx.fillRect(Math.round(this.lostRunes.x * scale - 3), Math.round(this.lostRunes.y * scale - 3), 6, 6);
      mctx.fillStyle = '#fde047';
      mctx.fillRect(Math.round(this.lostRunes.x * scale - 2), Math.round(this.lostRunes.y * scale - 2), 4, 4);
    }

    const ppx = Math.round(this.playerX * scale);
    const ppy = Math.round(this.playerY * scale);
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(ppx - 2, ppy - 2, 5, 5);
    mctx.strokeStyle = '#d4af37';
    mctx.lineWidth = 1;
    mctx.strokeRect(ppx - 3, ppy - 3, 7, 7);
  }

  private getNearbyInteract(): {
    prompt: string | null;
    kind: HudSnapshot['nearbyInteractKind'];
    groundWeapon: GroundWeaponPreview | null;
  } {
    if (this.sceneMode === 'roundtable_hold') {
      for (const st of this.hubStations) {
        if (Math.hypot(st.x - this.playerX, st.y - this.playerY) <= st.radius + 58) {
          if (st.kind === 'expedition_table') {
            return { prompt: '[F] Expedition Table · Embark on Run', kind: 'expedition_table', groundWeapon: null };
          }
          if (st.kind === 'class_select') {
            return { prompt: '[F] Nightfarer Mirror · Switch Class', kind: 'class_select', groundWeapon: null };
          }
          if (st.kind === 'relic_altar') {
            return {
              prompt: `[F] Relic Altar · Manage Relics (${this.equippedRelicIds.length}/${MAX_EQUIPPED_RELICS})`,
              kind: 'relic_altar',
              groundWeapon: null,
            };
          }
          if (st.kind === 'sparring_arsenal') {
            return { prompt: '[F] Sparring Arsenal · Equip Test Weapons', kind: 'sparring_arsenal', groundWeapon: null };
          }
          if (st.kind === 'hub_duchess') {
            return { prompt: '[F] Speak · Priestess of the Hold', kind: 'hub_npc', groundWeapon: null };
          }
          if (st.kind === 'hub_smith') {
            return { prompt: '[F] Speak · Smithing Master (Gear & Anvil)', kind: 'hub_npc', groundWeapon: null };
          }
        }
      }
      for (const node of this.lootNodes) {
        if (node.collected || node.kind !== 'consumable_cache') continue;
        if (Math.hypot(node.x - this.playerX, node.y - this.playerY) < 92) {
          return {
            prompt: `[F] Pick Up ${node.label}`,
            kind: 'loot',
            groundWeapon: null,
          };
        }
      }
      for (const g of this.graces) {
        if (Math.hypot(g.x - this.playerX, g.y - this.playerY) < 105) {
          return { prompt: '[F] Rest at Hearth · Restore Vitals & Pouch', kind: 'grace', groundWeapon: null };
        }
      }
      return { prompt: null, kind: null, groundWeapon: null };
    }

    if (this.nightPortalActive && Math.hypot(this.nightPortalX - this.playerX, this.nightPortalY - this.playerY) < 110) {
      return { prompt: '[F] Enter Dark Window · Confront Nightlord', kind: 'portal', groundWeapon: null };
    }
    for (const drop of this.bossRewardDrops) {
      if (Math.hypot(drop.x - this.playerX, drop.y - this.playerY) < 95) {
        return { prompt: `[F] Claim Dormant Power · ${drop.bossName}`, kind: 'boss_drop', groundWeapon: null };
      }
    }
    if (this.lostRunes && Math.hypot(this.lostRunes.x - this.playerX, this.lostRunes.y - this.playerY) < 95) {
      return {
        prompt: `[F] Recover Lost Runes (${this.lostRunes.amount} Runes)`,
        kind: 'lost_runes',
        groundWeapon: null,
      };
    }

    let nearestLoot: WorldLootNode | null = null;
    let nearestDist = 96;
    for (const node of this.lootNodes) {
      if (node.collected) continue;
      if (
        node.kind !== 'weapon_pedestal' &&
        node.kind !== 'dropped_weapon' &&
        node.kind !== 'flask_seed' &&
        node.kind !== 'consumable_cache'
      ) {
        continue;
      }
      const d = Math.hypot(node.x - this.playerX, node.y - this.playerY);
      if (d < nearestDist) {
        nearestDist = d;
        nearestLoot = node;
      }
    }
    if (nearestLoot) {
      if (nearestLoot.kind === 'flask_seed' || nearestLoot.kind === 'consumable_cache') {
        return {
          prompt: `[F] Pick Up ${nearestLoot.label}`,
          kind: 'loot',
          groundWeapon: null,
        };
      }
      if (nearestLoot.weaponId) {
        const wep = WEAPONS[nearestLoot.weaponId];
        if (wep) {
          const upg = nearestLoot.upgradeLevel ?? 0;
          const upgText = upg > 0 ? ` +${upg}` : '';
          const effAtk = computeWeaponEffectiveAttack(this.stats.baseDamage, wep, upg);
          const preview: GroundWeaponPreview = {
            nodeId: nearestLoot.id,
            name: wep.name,
            weaponType: wep.weaponType,
            rarity: wep.rarity,
            upgradeLevel: upg,
            effectiveAttack: effAtk,
            statusKind: wep.statusKind,
            statusBuildup: wep.statusBuildup,
            passiveBonus: wep.passiveBonus,
            accentColor: wep.accentColor,
            isShield: Boolean(wep.isShield),
            guardBonusPct: Math.round((wep.guardBonus ?? 0) * 100),
          };
          return {
            prompt: `[F] Pick Up ${wep.name}${upgText} · ${RARITY_COLORS[wep.rarity].label}`,
            kind: 'loot',
            groundWeapon: preview,
          };
        }
      }
    }

    for (const c of this.camps) {
      if (c.cleared && !c.boonClaimed && Math.hypot(c.x - this.playerX, c.y - this.playerY) < 95) {
        return { prompt: `[F] Claim Relic Boon · ${c.name}`, kind: 'boon', groundWeapon: null };
      }
    }
    for (const hp of this.hawkPerches) {
      if (Math.hypot(hp.x - this.playerX, hp.y - this.playerY) < 105) {
        return { prompt: `[F] Summon Spirit Hawk · ${hp.name}`, kind: 'hawk', groundWeapon: null };
      }
    }
    for (const g of this.graces) {
      if (Math.hypot(g.x - this.playerX, g.y - this.playerY) < 110) {
        return { prompt: `[F] Open Grace · ${g.name}`, kind: 'grace', groundWeapon: null };
      }
    }
    return { prompt: null, kind: null, groundWeapon: null };
  }

  private buildMapMarkers(): MapMarkerSummary[] {
    const markers: MapMarkerSummary[] = [];
    for (const g of this.graces) {
      markers.push({ id: g.id, x: g.x, y: g.y, kind: 'grace', label: g.name, discovered: g.discovered, region: g.region });
    }
    for (const hp of this.hawkPerches) {
      markers.push({ id: hp.id, x: hp.x, y: hp.y, kind: 'hawk', label: hp.name, region: hp.region });
    }
    for (const c of this.camps) {
      markers.push({ x: c.x, y: c.y, kind: c.cleared ? 'camp_cleared' : 'camp_active', label: c.name });
    }
    for (const n of this.lootNodes) {
      if (n.collected) continue;
      markers.push({
        x: n.x,
        y: n.y,
        kind: n.kind === 'flask_seed' || n.kind === 'consumable_cache' ? 'flask' : 'weapon',
        label: n.label,
      });
    }
    for (const d of this.bossRewardDrops) {
      markers.push({ x: d.x, y: d.y, kind: 'reward_orb', label: `Dormant Power · ${d.bossName}` });
    }
    for (const e of this.enemies) {
      if (e.state === 'dying') continue;
      if (e.isBoss) {
        markers.push({ x: e.x, y: e.y, kind: 'boss', label: e.name });
      } else {
        markers.push({ x: e.x, y: e.y, kind: 'mob', label: e.name });
      }
    }
    if (this.nightPortalActive) {
      markers.push({ x: this.nightPortalX, y: this.nightPortalY, kind: 'portal', label: 'Dark Window (Nightlord Portal)' });
    }
    if (this.lostRunes) {
      markers.push({
        x: this.lostRunes.x,
        y: this.lostRunes.y,
        kind: 'lost_runes',
        label: `Lost Runes (${this.lostRunes.amount})`,
      });
    }
    return markers;
  }

  private buildFastTravelTargets(): FastTravelTarget[] {
    if (this.sceneMode !== 'limveld') return [];
    const list: FastTravelTarget[] = [];
    for (const hp of this.hawkPerches) {
      list.push({ id: hp.id, name: hp.name, region: hp.region, x: hp.x, y: hp.y, kind: 'hawk' });
    }
    for (const g of this.graces) {
      if (g.discovered) {
        list.push({ id: g.id, name: g.name, region: g.region, x: g.x, y: g.y, kind: 'grace' });
      }
    }
    return list;
  }

  private emitHud() {
    const cfg = NIGHTFARERS[this.classId];
    const rawEngagedBosses = this.enemies
      .filter(
        (e) =>
          e.isBoss &&
          e.state !== 'dying' &&
          (e.isNightBoss || (e.state !== 'idle' && e.state !== 'returning' && Math.hypot(e.x - this.playerX, e.y - this.playerY) < 920))
      )
      .sort(
        (a, b) =>
          Math.hypot(a.x - this.playerX, a.y - this.playerY) -
          Math.hypot(b.x - this.playerX, b.y - this.playerY)
      );

    // Deduplicate dual Nightlords sharing a single HP pool (e.g. Sentient Pest, Balancers Twin Seraphs)
    const seenGroups = new Set<string>();
    const engagedBosses: EnemyEntity[] = [];
    for (const b of rawEngagedBosses) {
      if (b.sharedPoolGroup) {
        if (seenGroups.has(b.sharedPoolGroup)) continue;
        seenGroups.add(b.sharedPoolGroup);
      }
      engagedBosses.push(b);
      if (engagedBosses.length >= 4) break;
    }

    const activeBosses: ActiveBossHud[] = engagedBosses.map((b) => ({
      id: b.id,
      name: b.name,
      subtitle: b.subtitle || 'Guardian of Limveld',
      hp: Math.max(0, Math.round(b.hp)),
      maxHp: Math.round(b.maxHp),
      phase2: !!b.phase2Triggered,
    }));

    const desiredMood: MusicMood =
      this.screenState === 'victory' || this.screenState === 'defeat'
        ? 'outcome'
        : this.screenState === 'title'
        ? 'title'
        : this.sceneMode === 'roundtable_hold'
        ? 'hold'
        : this.sceneMode === 'nightlord_arena' || activeBosses.length > 0
        ? 'boss'
        : 'limveld';
    soundEngine.setMusicMood(desiredMood);

    const interact = this.getNearbyInteract();

    const hp = Math.round(this.stats.hp);
    const ghostHp = Math.round(this.stats.ghostHp);
    const fp = Math.round(this.stats.fp);
    const stamina = Math.round(this.stats.stamina);
    const skillCd = Number(this.skillCooldown.toFixed(1));
    const ult = Math.round(this.ultimateCharge);
    const timeLeft = Math.ceil(this.ring.phaseTimeLeft);
    const outRing = !isPointInsideSafeRing(this.playerX, this.playerY, this.ring);
    const bossesSig = activeBosses.map((b) => `${b.id}:${b.hp}:${b.phase2 ? 1 : 0}`).join(',');

    let totalMobsAlive = 0;
    for (const e of this.enemies) {
      if (!e.isBoss && e.state !== 'dying') totalMobsAlive++;
    }

    const rightViewSlots: (WeaponViewItem | null)[] = this.rightHandSlots.map((inst) =>
      inst ? buildWeaponViewItem(inst, this.stats.baseDamage) : null
    );
    const leftViewSlots: (WeaponViewItem | null)[] = this.leftHandSlots.map((inst) =>
      inst ? buildWeaponViewItem(inst, this.stats.baseDamage) : null
    );
    const slotSig = [...this.rightHandSlots, ...this.leftHandSlots]
      .map((s) => (s ? `${s.uid}:${s.defId}+${s.upgradeLevel}` : '_'))
      .join(',');
    const isPowerstancing = this.isPowerstancingNow();
    const isSameClassPowerstance = this.isSameClassPowerstanceNow();
    const totalGuardPct = Math.round(this.getTotalGuardReductionPct() * 100);

    const quickSig = this.quickItemSlots.map((q) => `${q.itemId ?? '_'}:${q.count}`).join(',');
    const activeBuffs: ActiveBuffHud[] = [];
    if (this.fleshBuffTimer > 0) {
      activeBuffs.push({
        id: 'exalted_flesh',
        label: 'ATK +25%',
        secondsLeft: Math.ceil(this.fleshBuffTimer),
        accentColor: '#f97316',
      });
    }
    if (this.crabBuffTimer > 0) {
      activeBuffs.push({
        id: 'boiled_crab',
        label: 'DEF +22%',
        secondsLeft: Math.ceil(this.crabBuffTimer),
        accentColor: '#38bdf8',
      });
    }
    if (this.starlightRegenTimer > 0) {
      activeBuffs.push({
        id: 'starlight_regen',
        label: 'FP Regen',
        secondsLeft: Math.ceil(this.starlightRegenTimer),
        accentColor: '#60a5fa',
      });
    }
    const buffsSig = activeBuffs.map((b) => `${b.id}:${b.secondsLeft}`).join(',');
    const quickCd = Number(this.quickItemCooldown.toFixed(1));

    const passiveStatusText = this.getPassiveStatusText();
    const lostRunesSig = this.lostRunes ? `${Math.round(this.lostRunes.x)},${Math.round(this.lostRunes.y)}:${this.lostRunes.amount}` : '';
    const relicsSig = this.equippedRelicIds.join(',');
    const hudKey = `${this.screenState}|${this.sceneMode}|${this.classId}|${this.selectedNightlordId}|${relicsSig}|${this.stats.level}|${this.stats.runes}|${hp}|${ghostHp}|${fp}|${stamina}|${this.stats.flasks}/${this.stats.maxFlasks}|${slotSig}|${this.activeRightIndex}/${this.activeLeftIndex}|${quickSig}|${this.activeQuickItemIndex}|${this.quickItemUseSeq}|${quickCd}|${buffsSig}|${this.isRunning}|${isSameClassPowerstance}|${this.smithingStones}|${totalGuardPct}|${skillCd}|${ult}|${this.ring.phase}|${timeLeft}|${outRing}|${this.kills}|${this.bossesSlain}|${interact.prompt ?? ''}|${interact.groundWeapon?.nodeId ?? ''}|${lostRunesSig}|${this.nearGraceRestored}|${this.flight.active}|${this.nightPortalActive}|${bossesSig}|${this.bannerText ?? ''}|${passiveStatusText ?? ''}|${soundEngine.isMuted()}`;
    if (hudKey === this.lastHudKey && this.screenState !== 'map_overlay') return;
    this.lastHudKey = hudKey;

    const worldSize = this.getActiveWorldSize();
    const regionName =
      this.sceneMode === 'roundtable_hold'
        ? this.playerY > 760
          ? 'Sparring Grounds'
          : this.playerY < 410 && this.playerX >= 600 && this.playerX <= 800
          ? 'Hearth of the Hold'
          : this.playerX < 540
          ? 'West Armory Wing'
          : this.playerX > 860
          ? 'Sacred Relic Wing'
          : 'Roundtable Hall'
        : this.sceneMode === 'nightlord_arena'
        ? 'Astral Abyss'
        : getRegionName(this.playerX, this.playerY);

    this.onHudUpdate({
      screenState: this.screenState,
      sceneMode: this.sceneMode,
      classId: this.classId,
      level: this.stats.level,
      runes: this.stats.runes,
      nextLevelCost: computeLevelUpCost(this.stats.level),
      hp,
      maxHp: Math.round(this.stats.maxHp),
      ghostHp,
      fp,
      maxFp: Math.round(this.stats.maxFp),
      stamina,
      maxStamina: Math.round(this.stats.maxStamina),
      flasks: this.stats.flasks,
      maxFlasks: this.stats.maxFlasks,
      rightHandSlots: rightViewSlots,
      leftHandSlots: leftViewSlots,
      activeRightIndex: this.activeRightIndex,
      activeLeftIndex: this.activeLeftIndex,
      quickItemSlots: this.quickItemSlots.map((q) => ({ ...q })),
      activeQuickItemIndex: this.activeQuickItemIndex,
      quickItemUseSeq: this.quickItemUseSeq,
      quickItemCooldown: quickCd,
      activeBuffs,
      isPowerstancing,
      isSameClassPowerstance,
      isRunning: this.isRunning,
      totalGuardReductionPct: totalGuardPct,
      smithingStones: this.smithingStones,
      skillCooldown: skillCd,
      skillMaxCooldown: Number((cfg.skillCooldown * this.stats.skillCooldownMult).toFixed(1)),
      skillFpCost: cfg.skillFpCost,
      ultimateCharge: ult,
      phase: this.ring.phase,
      phaseLabel: this.ring.phaseLabel,
      phaseTimeLeft: timeLeft,
      isOutsideRing: this.sceneMode === 'roundtable_hold' ? false : outRing,
      ringRadius: Math.round(this.ring.currentRadius),
      ringCenterX: this.ring.centerX,
      ringCenterY: this.ring.centerY,
      ringTargetX: this.ring.centerX,
      ringTargetY: this.ring.centerY,
      worldSize,
      playerX: Math.round(this.playerX),
      playerY: Math.round(this.playerY),
      playerFacingAngle: this.aimAngle,
      regionName,
      kills: this.kills,
      bossesSlain: this.bossesSlain,
      totalBosses: this.totalWorldBosses,
      totalMobsAlive,
      campsCleared: this.camps.filter((c) => c.cleared).length,
      totalCamps: this.camps.length,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      ownedBoons: this.ownedBoons,
      boonChoices: this.boonChoices,
      bossRewardChoices: this.bossRewardChoices,
      bossRewardSourceName: this.bossRewardSourceName,
      nearbyInteractPrompt: interact.prompt,
      nearbyInteractKind: interact.kind,
      nearbyGroundWeapon: interact.groundWeapon,
      lostRunes: this.lostRunes,
      selectedNightlordId: this.selectedNightlordId,
      equippedRelicIds: this.equippedRelicIds,
      nearGraceRestored: this.nearGraceRestored,
      isFlyingHawk: this.flight.active,
      flightDestName: this.flight.active ? this.flight.destName : null,
      nightPortalActive: this.nightPortalActive,
      nightPortalX: this.nightPortalX,
      nightPortalY: this.nightPortalY,
      activeBoss: activeBosses[0] ?? null,
      activeBosses,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      passiveStatusText,
      muted: soundEngine.isMuted(),
      mapMarkers: this.screenState === 'map_overlay' ? this.buildMapMarkers() : [],
      fastTravelTargets: this.screenState === 'map_overlay' ? this.buildFastTravelTargets() : [],
      runSnapshot: this.runSnapshot,
    });
  }

  private getPassiveStatusText(): string {
    switch (this.classId) {
      case 'wylder':
        return this.sixthSenseReady ? 'Sixth Sense Ready' : 'Sixth Sense Spent';
      case 'guardian':
        return 'Steel Guard (-35% Stam · +15% DR)';
      case 'ironeye':
        return 'Eagle Eye (+35% Runes & Drops)';
      case 'duchess':
        return this.stealthTimer > 0
          ? `Finale Stealth (${this.stealthTimer.toFixed(1)}s)`
          : 'Magnificent Poise (9-Stam Dodge)';
      case 'raider':
        return this.resolveStacks > 0
          ? `Resolve x${this.resolveStacks} (+${this.resolveStacks * 10}% ATK)`
          : "Fighter's Resolve Ready";
      case 'recluse':
        return this.recluseResidues.length > 0
          ? `Residues: ${this.recluseResidues.map((r) => r[0].toUpperCase()).join(' · ')}`
          : 'Elemental Defense (Hit to Gather)';
      case 'executor':
        return this.beastFormTimer > 0
          ? `Crucible Beast (${this.beastFormTimer.toFixed(1)}s)`
          : this.cursedSwordTimer > 0
          ? `Cursed Stance (${this.cursedSwordCharges}/3)`
          : this.tenacityTimer > 0
          ? `Tenacity (${this.tenacityTimer.toFixed(1)}s)`
          : 'Tenacity Ready';
      case 'revenant':
        return this.immortalTimer > 0
          ? `Immortal March (${this.immortalTimer.toFixed(1)}s)`
          : `Spirits Active: ${this.allySpirits.length}`;
      case 'scholar':
        return `Bagcraft LV ${this.bagcraftTier}${this.analyzeBuffTimer > 0 ? ' · Analyze Active' : ''}`;
      case 'undertaker':
        return this.tranceTimer > 0
          ? `Trance (${this.tranceTimer.toFixed(1)}s)`
          : 'Confluence (+30% Ult Charge)';
    }
  }
}
