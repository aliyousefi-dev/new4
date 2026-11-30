import {
  getRegionName,
  ROUNDTABLE_HOLD_SIZE,
  SANCTUARY_X,
  SANCTUARY_Y,
  STARTING_DROP_SITES,
  WORLD_SIZE,
} from './constants';
import { pickDistinctBossRegions } from './rules';
import {
  BossAbilityPattern,
  EnemyEntity,
  EnemyKind,
  HubStation,
  RuinCamp,
  SiteOfGrace,
  SpiritHawkPerch,
  StatusKind,
  WorldLootNode,
  WorldObstacle,
} from './types';

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface GeneratedWorld {
  graces: SiteOfGrace[];
  hawkPerches: SpiritHawkPerch[];
  camps: RuinCamp[];
  lootNodes: WorldLootNode[];
  obstacles: WorldObstacle[];
  enemies: EnemyEntity[];
  playerSpawnX: number;
  playerSpawnY: number;
  dropSiteName: string;
  night1Region: { id: string; name: string; x: number; y: number };
  night2Region: { id: string; name: string; x: number; y: number };
  totalWorldBosses: number;
  totalMobs: number;
}

let nextEnemyId = 1;

export function makeEnemy(
  kind: EnemyKind,
  x: number,
  y: number,
  campId?: string,
  tierMultiplier = 1,
  dropsWeaponId?: string,
  customName?: string,
  customSubtitle?: string
): EnemyEntity {
  const id = nextEnemyId++;
  const baseFields = {
    id,
    kind,
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    campId,
    dropsWeaponId,
    facingAngle: Math.PI / 2,
    state: 'idle' as const,
    stateTimer: 0,
    hitFlashTimer: 0,
    koTimer: 0,
    frostTimer: 0,
    bleedMeter: 0,
    frostMeter: 0,
    rotMeter: 0,
    rotTimer: 0,
    rotTickTimer: 0,
    walkDist: 0,
    hasAttackToken: false,
  };

  switch (kind) {
    case 'footman':
      return {
        ...baseFields,
        name: customName || 'Hollow Footman',
        aggroRadius: 245,
        leashRadius: 560,
        radius: 15,
        hp: Math.round(84 * tierMultiplier),
        maxHp: Math.round(84 * tierMultiplier),
        damage: Math.round(21 * tierMultiplier),
        speed: 110,
        runeReward: Math.round(52 * tierMultiplier),
        isBoss: false,
        isElite: false,
        abilityPool: ['slash'],
        attackCooldown: 0.42,
        telegraphDuration: 0.32,
        telegraphType: 'slash',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'scholar':
      return {
        ...baseFields,
        name: customName || 'Glintstone Scholar',
        aggroRadius: 280,
        leashRadius: 580,
        radius: 15,
        hp: Math.round(68 * tierMultiplier),
        maxHp: Math.round(68 * tierMultiplier),
        damage: Math.round(24 * tierMultiplier),
        speed: 96,
        runeReward: Math.round(70 * tierMultiplier),
        isBoss: false,
        isElite: false,
        abilityPool: ['ranged'],
        attackCooldown: 0.84,
        telegraphDuration: 0.44,
        telegraphType: 'ranged',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'albinauric':
      return {
        ...baseFields,
        name: customName || 'Albinauric Frost Archer',
        aggroRadius: 305,
        leashRadius: 600,
        radius: 14,
        hp: Math.round(76 * tierMultiplier),
        maxHp: Math.round(76 * tierMultiplier),
        damage: Math.round(26 * tierMultiplier),
        speed: 102,
        runeReward: Math.round(78 * tierMultiplier),
        isBoss: false,
        isElite: false,
        abilityPool: ['ranged'],
        statusInflict: 'frost',
        attackCooldown: 0.8,
        telegraphDuration: 0.4,
        telegraphType: 'ranged',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'frost_wolf':
      return {
        ...baseFields,
        name: customName || 'Rimefang Direwolf',
        aggroRadius: 285,
        leashRadius: 640,
        radius: 16,
        hp: Math.round(92 * tierMultiplier),
        maxHp: Math.round(92 * tierMultiplier),
        damage: Math.round(24 * tierMultiplier),
        speed: 154,
        runeReward: Math.round(76 * tierMultiplier),
        isBoss: false,
        isElite: false,
        abilityPool: ['charge', 'slash'],
        statusInflict: 'frost',
        attackCooldown: 0.58,
        telegraphDuration: 0.34,
        telegraphType: 'charge',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'fire_monk':
      return {
        ...baseFields,
        name: customName || 'Flame Prelate Acolyte',
        aggroRadius: 265,
        leashRadius: 580,
        radius: 17,
        hp: Math.round(124 * tierMultiplier),
        maxHp: Math.round(124 * tierMultiplier),
        damage: Math.round(28 * tierMultiplier),
        speed: 104,
        runeReward: Math.round(105 * tierMultiplier),
        isBoss: false,
        isElite: true,
        abilityPool: ['fire_sweep', 'slam'],
        attackCooldown: 0.76,
        telegraphDuration: 0.44,
        telegraphType: 'fire_sweep',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'raider':
      return {
        ...baseFields,
        name: customName || 'Kaiden Raider',
        aggroRadius: 265,
        leashRadius: 620,
        radius: 19,
        hp: Math.round(168 * tierMultiplier),
        maxHp: Math.round(168 * tierMultiplier),
        damage: Math.round(31 * tierMultiplier),
        speed: 120,
        runeReward: Math.round(135 * tierMultiplier),
        isBoss: false,
        isElite: true,
        abilityPool: ['charge', 'slam'],
        attackCooldown: 0.68,
        telegraphDuration: 0.44,
        telegraphType: 'charge',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'cleanrot':
      return {
        ...baseFields,
        name: customName || 'Cleanrot Knight',
        aggroRadius: 275,
        leashRadius: 640,
        radius: 19,
        hp: Math.round(205 * tierMultiplier),
        maxHp: Math.round(205 * tierMultiplier),
        damage: Math.round(33 * tierMultiplier),
        speed: 126,
        runeReward: Math.round(170 * tierMultiplier),
        isBoss: false,
        isElite: true,
        abilityPool: ['rot_burst', 'charge'],
        statusInflict: 'rot',
        attackCooldown: 0.76,
        telegraphDuration: 0.44,
        telegraphType: 'charge',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'banished_knight':
      return {
        ...baseFields,
        name: customName || 'Banished Halberdier',
        aggroRadius: 275,
        leashRadius: 640,
        radius: 20,
        hp: Math.round(235 * tierMultiplier),
        maxHp: Math.round(235 * tierMultiplier),
        damage: Math.round(35 * tierMultiplier),
        speed: 112,
        runeReward: Math.round(195 * tierMultiplier),
        isBoss: false,
        isElite: true,
        abilityPool: ['frost_storm', 'slam'],
        attackCooldown: 0.8,
        telegraphDuration: 0.46,
        telegraphType: 'slam',
        targetX: x,
        targetY: y,
        hasShield: true,
      };
    case 'omen_brute':
      return {
        ...baseFields,
        name: customName || 'Fell Omen Cleaver',
        aggroRadius: 275,
        leashRadius: 660,
        radius: 23,
        hp: Math.round(285 * tierMultiplier),
        maxHp: Math.round(285 * tierMultiplier),
        damage: Math.round(38 * tierMultiplier),
        speed: 102,
        runeReward: Math.round(225 * tierMultiplier),
        isBoss: false,
        isElite: true,
        abilityPool: ['slam', 'charge'],
        attackCooldown: 0.84,
        telegraphDuration: 0.48,
        telegraphType: 'slam',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'misbegotten':
      return {
        ...baseFields,
        name: customName || 'Frenzied Misbegotten',
        aggroRadius: 275,
        leashRadius: 620,
        radius: 18,
        hp: Math.round(138 * tierMultiplier),
        maxHp: Math.round(138 * tierMultiplier),
        damage: Math.round(30 * tierMultiplier),
        speed: 142,
        runeReward: Math.round(112 * tierMultiplier),
        isBoss: false,
        isElite: true,
        abilityPool: ['bleed_flurry', 'charge'],
        statusInflict: 'bleed',
        attackCooldown: 0.58,
        telegraphDuration: 0.36,
        telegraphType: 'bleed_flurry',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'crucible':
      return {
        ...baseFields,
        name: customName || 'Crucible Sentinel',
        subtitle: customSubtitle || 'Ordovis Vanguard',
        aggroRadius: 280,
        leashRadius: 680,
        radius: 22,
        hp: Math.round(320 * tierMultiplier),
        maxHp: Math.round(320 * tierMultiplier),
        damage: Math.round(40 * tierMultiplier),
        speed: 98,
        runeReward: Math.round(275 * tierMultiplier),
        isBoss: false,
        isElite: true,
        abilityPool: ['slam', 'holy_halo'],
        attackCooldown: 0.85,
        telegraphDuration: 0.5,
        telegraphType: 'slam',
        targetX: x,
        targetY: y,
        hasShield: true,
      };

    // ==================== WORLD BOSSES (120+) ====================
    case 'tree_sentinel':
      return {
        ...baseFields,
        name: customName || 'Tree Sentinel',
        subtitle: customSubtitle || 'Golden Order Rider',
        aggroRadius: 330,
        leashRadius: 840,
        radius: 28,
        hp: Math.round(1080 * tierMultiplier),
        maxHp: Math.round(1080 * tierMultiplier),
        damage: Math.round(38 * tierMultiplier),
        speed: 134,
        runeReward: Math.round(620 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['charge', 'slam', 'holy_halo'],
        attackCooldown: 0.72,
        telegraphDuration: 0.45,
        telegraphType: 'charge',
        targetX: x,
        targetY: y,
        hasShield: true,
      };
    case 'draconic_sentinel':
      return {
        ...baseFields,
        name: customName || 'Draconic Tree Sentinel',
        subtitle: customSubtitle || 'Malformed Dragon Guard',
        aggroRadius: 345,
        leashRadius: 860,
        radius: 29,
        hp: Math.round(1260 * tierMultiplier),
        maxHp: Math.round(1260 * tierMultiplier),
        damage: Math.round(42 * tierMultiplier),
        speed: 132,
        runeReward: Math.round(740 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['lightning_call', 'fire_sweep', 'charge'],
        statusInflict: 'lightning',
        attackCooldown: 0.72,
        telegraphDuration: 0.45,
        telegraphType: 'lightning_call',
        targetX: x,
        targetY: y,
        hasShield: true,
      };
    case 'bloodhound':
      return {
        ...baseFields,
        name: customName || 'Bloodhound Knight',
        subtitle: customSubtitle || 'Forlorn Fang Stalker',
        aggroRadius: 325,
        leashRadius: 820,
        radius: 24,
        hp: Math.round(940 * tierMultiplier),
        maxHp: Math.round(940 * tierMultiplier),
        damage: Math.round(36 * tierMultiplier),
        speed: 160,
        runeReward: Math.round(590 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['bleed_flurry', 'charge', 'slash'],
        statusInflict: 'bleed',
        attackCooldown: 0.64,
        telegraphDuration: 0.38,
        telegraphType: 'charge',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'black_knife':
      return {
        ...baseFields,
        name: customName || 'Black Knife Assassin',
        subtitle: customSubtitle || 'Destined Death Blade',
        aggroRadius: 335,
        leashRadius: 820,
        radius: 22,
        hp: Math.round(880 * tierMultiplier),
        maxHp: Math.round(880 * tierMultiplier),
        damage: Math.round(40 * tierMultiplier),
        speed: 170,
        runeReward: Math.round(640 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['bleed_flurry', 'charge', 'ranged'],
        statusInflict: 'bleed',
        attackCooldown: 0.62,
        telegraphDuration: 0.36,
        telegraphType: 'bleed_flurry',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'bell_hunter':
      return {
        ...baseFields,
        name: customName || 'Bell Bearing Hunter',
        subtitle: customSubtitle || 'Elemer of the Briar',
        aggroRadius: 330,
        leashRadius: 840,
        radius: 26,
        hp: Math.round(1150 * tierMultiplier),
        maxHp: Math.round(1150 * tierMultiplier),
        damage: Math.round(41 * tierMultiplier),
        speed: 124,
        runeReward: Math.round(680 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['bleed_flurry', 'ranged', 'slam'],
        statusInflict: 'bleed',
        attackCooldown: 0.7,
        telegraphDuration: 0.44,
        telegraphType: 'slam',
        targetX: x,
        targetY: y,
        hasShield: true,
      };
    case 'loretta':
      return {
        ...baseFields,
        name: customName || 'Royal Knight Loretta',
        subtitle: customSubtitle || 'Carian Manor Guardian',
        aggroRadius: 350,
        leashRadius: 860,
        radius: 26,
        hp: Math.round(1100 * tierMultiplier),
        maxHp: Math.round(1100 * tierMultiplier),
        damage: Math.round(39 * tierMultiplier),
        speed: 126,
        runeReward: Math.round(690 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['ranged', 'frost_storm', 'slam'],
        statusInflict: 'frost',
        attackCooldown: 0.68,
        telegraphDuration: 0.44,
        telegraphType: 'ranged',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'magma_wyrm':
      return {
        ...baseFields,
        name: customName || 'Magma Wyrm',
        subtitle: customSubtitle || 'Cinder Drake of Limveld',
        aggroRadius: 335,
        leashRadius: 840,
        radius: 30,
        hp: Math.round(1380 * tierMultiplier),
        maxHp: Math.round(1380 * tierMultiplier),
        damage: Math.round(45 * tierMultiplier),
        speed: 116,
        runeReward: Math.round(780 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['fire_sweep', 'charge', 'nova_aoe'],
        attackCooldown: 0.76,
        telegraphDuration: 0.48,
        telegraphType: 'fire_sweep',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'erdtree_avatar':
      return {
        ...baseFields,
        name: customName || 'Erdtree Avatar',
        subtitle: customSubtitle || 'Minor Erdtree Sentinel',
        aggroRadius: 335,
        leashRadius: 820,
        radius: 30,
        hp: Math.round(1240 * tierMultiplier),
        maxHp: Math.round(1240 * tierMultiplier),
        damage: Math.round(41 * tierMultiplier),
        speed: 108,
        runeReward: Math.round(690 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['holy_halo', 'slam', 'rot_burst'],
        statusInflict: 'rot',
        attackCooldown: 0.74,
        telegraphDuration: 0.48,
        telegraphType: 'holy_halo',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'fallingstar':
      return {
        ...baseFields,
        name: customName || 'Fallingstar Beast',
        subtitle: customSubtitle || 'Void Gravity Terror',
        aggroRadius: 340,
        leashRadius: 860,
        radius: 29,
        hp: Math.round(1280 * tierMultiplier),
        maxHp: Math.round(1280 * tierMultiplier),
        damage: Math.round(43 * tierMultiplier),
        speed: 144,
        runeReward: Math.round(740 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['charge', 'void_meteor', 'nova_aoe'],
        attackCooldown: 0.72,
        telegraphDuration: 0.46,
        telegraphType: 'void_meteor',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'death_bird':
      return {
        ...baseFields,
        name: customName || 'Death Rite Bird',
        subtitle: customSubtitle || 'Ghostflame Harbinger',
        aggroRadius: 350,
        leashRadius: 880,
        radius: 28,
        hp: Math.round(1120 * tierMultiplier),
        maxHp: Math.round(1120 * tierMultiplier),
        damage: Math.round(40 * tierMultiplier),
        speed: 140,
        runeReward: Math.round(710 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['frost_storm', 'nova_aoe', 'charge'],
        statusInflict: 'frost',
        attackCooldown: 0.7,
        telegraphDuration: 0.44,
        telegraphType: 'frost_storm',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'nights_cavalry':
      return {
        ...baseFields,
        name: customName || "Night's Cavalry",
        subtitle: customSubtitle || 'Dread Rider of Dusk',
        aggroRadius: 340,
        leashRadius: 880,
        radius: 27,
        hp: Math.round(1020 * tierMultiplier),
        maxHp: Math.round(1020 * tierMultiplier),
        damage: Math.round(38 * tierMultiplier),
        speed: 156,
        runeReward: Math.round(640 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['charge', 'bleed_flurry', 'slam'],
        statusInflict: 'bleed',
        attackCooldown: 0.68,
        telegraphDuration: 0.42,
        telegraphType: 'charge',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'godskin':
      return {
        ...baseFields,
        name: customName || 'Godskin Apostle',
        subtitle: customSubtitle || 'Blackflame Celebrant',
        aggroRadius: 340,
        leashRadius: 840,
        radius: 25,
        hp: Math.round(1140 * tierMultiplier),
        maxHp: Math.round(1140 * tierMultiplier),
        damage: Math.round(42 * tierMultiplier),
        speed: 138,
        runeReward: Math.round(720 * tierMultiplier),
        isBoss: true,
        isElite: true,
        abilityPool: ['fire_sweep', 'nova_aoe', 'ranged'],
        attackCooldown: 0.68,
        telegraphDuration: 0.42,
        telegraphType: 'nova_aoe',
        targetX: x,
        targetY: y,
        hasShield: false,
      };

    // ==================== NIGHT BOSSES & SUPER BOSS ====================
    case 'margit':
      return {
        ...baseFields,
        name: 'Margit, Fell Omen Shade',
        subtitle: 'Night I Guardian',
        aggroRadius: 1600,
        leashRadius: 3200,
        radius: 29,
        hp: 2200,
        maxHp: 2200,
        damage: 44,
        speed: 138,
        runeReward: 1100,
        isBoss: true,
        isNightBoss: true,
        isElite: true,
        abilityPool: ['slam', 'ranged', 'holy_halo', 'charge'],
        state: 'chase',
        attackCooldown: 0.72,
        telegraphDuration: 0.46,
        telegraphType: 'slam',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
      };
    case 'morgott':
      return {
        ...baseFields,
        name: 'Morgott, Grace-Given Shade',
        subtitle: 'Night II Sovereign',
        aggroRadius: 1600,
        leashRadius: 3200,
        radius: 31,
        hp: 3600,
        maxHp: 3600,
        damage: 52,
        speed: 152,
        runeReward: 1800,
        isBoss: true,
        isNightBoss: true,
        isElite: true,
        abilityPool: ['bleed_flurry', 'holy_halo', 'slam', 'ranged', 'charge'],
        statusInflict: 'bleed',
        state: 'chase',
        attackCooldown: 0.64,
        telegraphDuration: 0.42,
        telegraphType: 'holy_halo',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
      };
    case 'gladius':
      return {
        ...baseFields,
        name: customName || 'Gladius, Beast of Night',
        subtitle: customSubtitle || 'Tricephalos · Three-Headed Hound',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 36,
        hp: 5800,
        maxHp: 5800,
        damage: 52,
        speed: 158,
        runeReward: 6500,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        abilityPool: ['fire_sweep', 'triple_breath', 'pounce_slam', 'charge'],
        state: 'chase',
        attackCooldown: 0.65,
        telegraphDuration: 0.62,
        telegraphType: 'fire_sweep',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'gladius_echo':
      return {
        ...baseFields,
        name: 'Spectral Hound of Night',
        aggroRadius: 2200,
        leashRadius: 4000,
        radius: 23,
        hp: 720,
        maxHp: 720,
        damage: 32,
        speed: 176,
        runeReward: 220,
        isBoss: false,
        isNightBoss: true,
        isElite: true,
        abilityPool: ['charge', 'fire_sweep'],
        state: 'chase',
        attackCooldown: 0.72,
        telegraphDuration: 0.52,
        telegraphType: 'charge',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'adel':
      return {
        ...baseFields,
        name: customName || 'Adel, Baron of Night',
        subtitle: customSubtitle || 'Gaping Jaw · Aberrant Dragon',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 39,
        hp: 6500,
        maxHp: 6500,
        damage: 58,
        speed: 154,
        runeReward: 7400,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        abilityPool: ['jaw_lunge', 'lightning_eruption', 'tail_whip', 'lightning_call'],
        statusInflict: 'lightning',
        state: 'chase',
        attackCooldown: 0.62,
        telegraphDuration: 0.64,
        telegraphType: 'jaw_lunge',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'gnoster':
      return {
        ...baseFields,
        name: customName || 'Fortis & Gnoster, Wisdom of Night',
        subtitle: customSubtitle || 'Sentient Pest · Shared Bond',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 36,
        hp: 6600,
        maxHp: 6600,
        damage: 54,
        speed: 146,
        runeReward: 7600,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        sharedPoolGroup: 'sentient_pest',
        abilityPool: ['charge', 'slam', 'burrow_ambush'],
        statusInflict: 'rot',
        state: 'chase',
        attackCooldown: 0.68,
        telegraphDuration: 0.65,
        telegraphType: 'charge',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'gnoster_moth':
      return {
        ...baseFields,
        name: 'Gnoster, Luminous Moth',
        subtitle: 'Sentient Pest · Skybound',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 28,
        hp: 6600,
        maxHp: 6600,
        damage: 42,
        speed: 160,
        runeReward: 0,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        sharedPoolGroup: 'sentient_pest',
        abilityPool: ['poison_spores', 'ranged'],
        statusInflict: 'rot',
        state: 'chase',
        attackCooldown: 0.85,
        telegraphDuration: 0.65,
        telegraphType: 'poison_spores',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'maris':
      return {
        ...baseFields,
        name: customName || 'Maris, Fathom of Night',
        subtitle: customSubtitle || 'Augur · Abyssal Leviathan',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 38,
        hp: 6400,
        maxHp: 6400,
        damage: 52,
        speed: 138,
        runeReward: 7200,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        abilityPool: ['tidal_wave', 'summon_jellies', 'water_orbs'],
        state: 'chase',
        attackCooldown: 0.72,
        telegraphDuration: 0.68,
        telegraphType: 'tidal_wave',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'maris_jelly':
      return {
        ...baseFields,
        name: 'Abyssal Jellyfish',
        aggroRadius: 2200,
        leashRadius: 4000,
        radius: 17,
        hp: 190,
        maxHp: 190,
        damage: 42,
        speed: 108,
        runeReward: 120,
        isBoss: false,
        isNightBoss: true,
        isElite: false,
        abilityPool: ['nova_aoe'],
        state: 'chase',
        attackCooldown: 0.5,
        telegraphDuration: 0.55,
        telegraphType: 'nova_aoe',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
    case 'libra':
      return {
        ...baseFields,
        name: customName || 'Libra, Creature of Night',
        subtitle: customSubtitle || 'Equilibrious Beast · Golden Frenzy',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 37,
        hp: 6900,
        maxHp: 6900,
        damage: 58,
        speed: 148,
        runeReward: 7900,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        abilityPool: ['sigil_teleport', 'madness_turrets', 'madness_pillars', 'holy_halo'],
        statusInflict: 'holy',
        state: 'chase',
        attackCooldown: 0.64,
        telegraphDuration: 0.66,
        telegraphType: 'sigil_teleport',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'fulghor':
      return {
        ...baseFields,
        name: customName || 'Fulghor, Champion of Nightglow',
        subtitle: customSubtitle || 'Darkdrift Knight · Centaur',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 38,
        hp: 7100,
        maxHp: 7100,
        damage: 60,
        speed: 172,
        runeReward: 8200,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        abilityPool: ['twinblade_gallop', 'spear_rain', 'comet_dive', 'holy_halo'],
        statusInflict: 'lightning',
        state: 'chase',
        attackCooldown: 0.58,
        telegraphDuration: 0.6,
        telegraphType: 'twinblade_gallop',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'caligo':
      return {
        ...baseFields,
        name: customName || 'Caligo, Miasma of Night',
        subtitle: customSubtitle || 'Fissure in the Fog · Frost Dragon',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 40,
        hp: 7300,
        maxHp: 7300,
        damage: 60,
        speed: 152,
        runeReward: 8400,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        abilityPool: ['frost_breath', 'wing_ice_shards', 'frost_storm'],
        statusInflict: 'frost',
        state: 'chase',
        attackCooldown: 0.64,
        telegraphDuration: 0.68,
        telegraphType: 'frost_breath',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'heolstor':
      return {
        ...baseFields,
        name: customName || 'Heolstor, the Nightlord',
        subtitle: customSubtitle || 'Night Aspect · Final Sovereign',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 38,
        hp: 7800,
        maxHp: 7800,
        damage: 64,
        speed: 162,
        runeReward: 9500,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        abilityPool: ['rift_slash', 'moonlight_combo', 'void_meteor', 'charge'],
        state: 'chase',
        attackCooldown: 0.56,
        telegraphDuration: 0.58,
        telegraphType: 'rift_slash',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'balancers':
      return {
        ...baseFields,
        name: customName || 'Balancers, Twin Seraphs',
        subtitle: customSubtitle || 'Harmonia · DLC Nightlord',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 32,
        hp: 7500,
        maxHp: 7500,
        damage: 54,
        speed: 164,
        runeReward: 8800,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        sharedPoolGroup: 'balancers_twins',
        abilityPool: ['mirror_lunge', 'harmonic_beams', 'holy_halo'],
        statusInflict: 'holy',
        state: 'chase',
        attackCooldown: 0.62,
        telegraphDuration: 0.62,
        telegraphType: 'mirror_lunge',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'dreglord':
      return {
        ...baseFields,
        name: customName || 'Dreglord, Amalgam of Ash',
        subtitle: customSubtitle || 'Straghess · DLC Nightlord',
        aggroRadius: 2400,
        leashRadius: 4200,
        radius: 41,
        hp: 8000,
        maxHp: 8000,
        damage: 66,
        speed: 136,
        runeReward: 9600,
        isBoss: true,
        isNightBoss: true,
        isSuperBoss: true,
        isElite: true,
        abilityPool: ['cleaver_slam', 'ash_swarm', 'rot_burst', 'charge'],
        statusInflict: 'rot',
        state: 'chase',
        attackCooldown: 0.66,
        telegraphDuration: 0.72,
        telegraphType: 'cleaver_slam',
        targetX: x,
        targetY: y,
        hasShield: false,
        phase2Triggered: false,
        phase3Triggered: false,
      };
    case 'training_dummy':
      return {
        ...baseFields,
        name: customName || 'Iron Manequin Dummy',
        subtitle: customSubtitle || 'Sparring Target',
        aggroRadius: 0,
        leashRadius: 0,
        radius: 20,
        hp: 1000,
        maxHp: 1000,
        damage: 0,
        speed: 0,
        runeReward: 0,
        isBoss: false,
        isElite: false,
        abilityPool: [],
        state: 'idle',
        attackCooldown: 99,
        telegraphDuration: 1,
        telegraphType: 'slash',
        targetX: x,
        targetY: y,
        hasShield: false,
      };
  }
}

interface BossTemplate {
  kind: EnemyKind;
  titlePrefix: string;
  subtitle: string;
  weaponDrop?: string;
}

const BOSS_TEMPLATES: BossTemplate[] = [
  { kind: 'tree_sentinel', titlePrefix: 'Tree Sentinel', subtitle: 'Golden Order Vanguard', weaponDrop: 'golden_order_blade' },
  { kind: 'draconic_sentinel', titlePrefix: 'Draconic Sentinel', subtitle: 'Thunderclad Outrider', weaponDrop: 'bolt_of_gransax' },
  { kind: 'bloodhound', titlePrefix: 'Bloodhound Knight', subtitle: 'Evergaol Hunter', weaponDrop: 'bloodhound_fang' },
  { kind: 'black_knife', titlePrefix: 'Black Knife Assassin', subtitle: 'Shadow of Destined Death', weaponDrop: 'maliketh_black_blade' },
  { kind: 'bell_hunter', titlePrefix: 'Bell Bearing Hunter', subtitle: 'Briar Executioner', weaponDrop: 'rivers_of_blood' },
  { kind: 'loretta', titlePrefix: 'Carian Knight Loretta', subtitle: 'Moonlit Halberdier', weaponDrop: 'carian_knight_shield' },
  { kind: 'magma_wyrm', titlePrefix: 'Magma Wyrm', subtitle: 'Crater Drake', weaponDrop: 'blasphemous_blade' },
  { kind: 'erdtree_avatar', titlePrefix: 'Putrid Avatar', subtitle: 'Scarlet Erdtree Watcher', weaponDrop: 'erdtree_greatshield' },
  { kind: 'fallingstar', titlePrefix: 'Fallingstar Beast', subtitle: 'Gravity Monolith', weaponDrop: 'dark_moon_greatsword' },
  { kind: 'death_bird', titlePrefix: 'Death Rite Bird', subtitle: 'Ghostflame Sovereign', weaponDrop: 'lusats_staff' },
  { kind: 'nights_cavalry', titlePrefix: "Night's Cavalry", subtitle: 'Glaive of Dusk', weaponDrop: 'sacred_relic_sword' },
  { kind: 'godskin', titlePrefix: 'Godskin Apostle', subtitle: 'Blackflame Prelate', weaponDrop: 'eleonora_poleblade' },
];

const REGION_EPITHETS = [
  'of Stormhill',
  'of Carian Mist',
  'of the Scarlet Mire',
  'of Mt. Gelmir',
  'of Weeping Crags',
  'of Leyndell Gate',
  'of the Frostpeaks',
  'of Agheel Basin',
  'of the Eclipse',
  'of Ashen Ruins',
];

export function generateLimveldWorld(seed: number = Date.now()): GeneratedWorld {
  const rng = createRng(seed);
  nextEnemyId = 1;

  // Pick one of 6 different Starting Drop Sites near a Site of Grace
  const dropIdx = Math.floor(rng() * STARTING_DROP_SITES.length);
  const dropSite = STARTING_DROP_SITES[dropIdx];
  const playerSpawnX = dropSite.x;
  const playerSpawnY = dropSite.y + 88;

  // Pick two distinct End-of-Day Boss Fight Regions
  const { night1Region, night2Region } = pickDistinctBossRegions(rng);

  // 20 Sites of Grace spread across the 12800x12800 Limveld map
  const graces: SiteOfGrace[] = [
    { id: 'grace_sanctuary', x: SANCTUARY_X, y: SANCTUARY_Y, name: "Night's Sanctuary Grace", region: "Night's Sanctuary", discovered: false },
    { id: 'grace_drop', x: dropSite.x, y: dropSite.y, name: dropSite.graceName, region: dropSite.region, discovered: true },
    { id: 'grace_n_gate', x: 6400, y: 4700, name: 'Stormgate Approach Grace', region: 'Stormhill Highlands', discovered: false },
    { id: 'grace_n_peak', x: 6400, y: 2100, name: 'Stormhill Summit Grace', region: 'Stormhill Highlands', discovered: false },
    { id: 'grace_nw_carian', x: 3400, y: 2600, name: 'Carian Manor Courtyard', region: 'Carian Mist Lake', discovered: false },
    { id: 'grace_nw_belfry', x: 1500, y: 1500, name: 'Four Belfries Overlook', region: 'Carian Mist Lake', discovered: false },
    { id: 'grace_w_lake', x: 2200, y: 6400, name: 'Agheel Dragon Shore', region: 'Agheel Dragon Basin', discovered: false },
    { id: 'grace_sw_bridge', x: 3600, y: 9400, name: 'Weeping Morne Rampart', region: 'Weeping Marshlands', discovered: false },
    { id: 'grace_sw_corner', x: 1600, y: 11200, name: 'Isolated Peninsula Grace', region: 'Weeping Marshlands', discovered: false },
    { id: 'grace_s_frost', x: 6400, y: 10900, name: 'Consecrated Snowfield Grace', region: 'Consecrated Frostfield', discovered: false },
    { id: 'grace_s_bridge', x: 6400, y: 8800, name: 'Bridge of Sacrifice Grace', region: 'Limveld Crossroads', discovered: false },
    { id: 'grace_se_caelid', x: 9600, y: 9600, name: 'Smoldering Church Grace', region: 'Caelid Scarlet Wastes', discovered: false },
    { id: 'grace_se_redmane', x: 11200, y: 11000, name: 'Redmane Chamber Grace', region: 'Caelid Scarlet Wastes', discovered: false },
    { id: 'grace_e_marika', x: 10800, y: 6400, name: 'Leyndell Rampart Grace', region: 'Leyndell Golden Plateau', discovered: false },
    { id: 'grace_e_church', x: 8400, y: 6400, name: 'Third Church of Marika', region: 'Leyndell Golden Plateau', discovered: false },
    { id: 'grace_ne_altus', x: 9600, y: 3100, name: 'Altus Highway Grace', region: 'Mt. Gelmir & Altus', discovered: false },
    { id: 'grace_ne_gelmir', x: 11200, y: 1500, name: 'Volcano Crater Overlook', region: 'Mt. Gelmir & Altus', discovered: false },
    { id: 'grace_mid_nw', x: 4600, y: 4600, name: 'Raya Watchpost Grace', region: 'Carian Mist Lake', discovered: false },
    { id: 'grace_mid_ne', x: 8200, y: 4500, name: 'Windmill Village Grace', region: 'Mt. Gelmir & Altus', discovered: false },
    { id: 'grace_mid_sw', x: 4600, y: 8100, name: 'Forlorn Evergaol Grace', region: 'Weeping Marshlands', discovered: false },
  ];

  // Deduplicate if drop site coincided closely with an existing Grace
  const uniqueGraces: SiteOfGrace[] = [];
  for (const g of graces) {
    if (!uniqueGraces.some((ug) => Math.hypot(ug.x - g.x, ug.y - g.y) < 350)) {
      uniqueGraces.push(g);
    }
  }

  // 10 Spectral Hawk Perches (Bird Fast Travel Trees) across Limveld
  const hawkPerches: SpiritHawkPerch[] = [
    { id: 'hawk_start', x: dropSite.x + 150, y: dropSite.y - 30, name: 'Starter Spirit Hawk', region: dropSite.region },
    { id: 'hawk_sanctuary', x: SANCTUARY_X - 180, y: SANCTUARY_Y - 140, name: 'Sanctuary Spirit Hawk', region: "Night's Sanctuary" },
    { id: 'hawk_north', x: 6400, y: 2600, name: 'Stormhill Roost', region: 'Stormhill Highlands' },
    { id: 'hawk_nw', x: 2600, y: 2500, name: 'Carian Mist Roost', region: 'Carian Mist Lake' },
    { id: 'hawk_west', x: 1800, y: 6400, name: 'Agheel Cliff Roost', region: 'Agheel Dragon Basin' },
    { id: 'hawk_sw', x: 2800, y: 10200, name: 'Weeping Spire Roost', region: 'Weeping Marshlands' },
    { id: 'hawk_south', x: 6400, y: 10300, name: 'Frostpeak Roost', region: 'Consecrated Frostfield' },
    { id: 'hawk_se', x: 10200, y: 10100, name: 'Redmane Scarlet Roost', region: 'Caelid Scarlet Wastes' },
    { id: 'hawk_east', x: 10600, y: 6400, name: 'Auriza Golden Roost', region: 'Leyndell Golden Plateau' },
    { id: 'hawk_ne', x: 10100, y: 2500, name: 'Gelmir Crater Roost', region: 'Mt. Gelmir & Altus' },
  ];

  // 16 Ruin Camps / Forts across Limveld
  const campCoords: Array<{ name: string; x: number; y: number; tier: 1 | 2 | 3 }> = [
    { name: 'Gatefront Ruin Camp', x: 5400, y: 5400, tier: 1 },
    { name: 'Mistwood Ruins', x: 7600, y: 7600, tier: 1 },
    { name: 'Dragon-Burnt Ruins', x: 4200, y: 6900, tier: 1 },
    { name: 'Waypoint Cellar', x: 7900, y: 5100, tier: 1 },
    { name: 'Stormhill Garrison', x: 6350, y: 3100, tier: 2 },
    { name: 'Academy Watchtower', x: 2800, y: 3800, tier: 2 },
    { name: 'Kingsrealm Ruins', x: 1900, y: 1900, tier: 2 },
    { name: 'Castle Morne Rampart', x: 3400, y: 10500, tier: 2 },
    { name: 'Witchbane Ruins', x: 4600, y: 9200, tier: 2 },
    { name: 'Auriza Hero Fort', x: 9600, y: 6800, tier: 2 },
    { name: 'Leyndell Outer Wall', x: 11100, y: 5200, tier: 3 },
    { name: 'Bestial Sanctum Outpost', x: 9800, y: 2100, tier: 3 },
    { name: 'Sellia Crystal Ruins', x: 8900, y: 10200, tier: 3 },
    { name: 'Fort Gael Rampart', x: 10800, y: 8800, tier: 3 },
    { name: 'Ordina Liturgical Fort', x: 6400, y: 11400, tier: 3 },
    { name: 'Volcano Manor Outpost', x: 11300, y: 2900, tier: 3 },
  ];

  const camps: RuinCamp[] = campCoords.map((c, idx) => ({
    id: `camp_${idx}`,
    x: c.x,
    y: c.y,
    radius: 175,
    name: c.name,
    cleared: false,
    boonClaimed: false,
    tier: c.tier,
  }));

  // 12 Sacred Flask Seeds & 23 Weapon Pedestals across Limveld (including 2 near starter drop site for immediate build choices!)
  const starterWeapons = [
    'reduvia',
    'misericorde',
    'frozen_needle',
    'uchigatana',
    'scavenger_curved_sword',
    'meteorite_staff',
    'moonveil',
    'bloodhound_fang',
    'black_bow',
    'horn_bow',
  ];
  const starterWepA = starterWeapons[Math.floor(rng() * starterWeapons.length)];
  const starterWepB = starterWeapons[(starterWeapons.indexOf(starterWepA) + 2) % starterWeapons.length];

  const lootNodes: WorldLootNode[] = [
    { id: 'flask_near', x: dropSite.x - 165, y: dropSite.y + 40, kind: 'flask_seed', collected: false, label: 'Golden Seed (+1 Flask)' },
    { id: 'flask_1', x: 6400, y: 6560, kind: 'flask_seed', collected: false, label: 'Sanctuary Golden Seed (+1 Flask)' },
    { id: 'flask_2', x: 10900, y: 6250, kind: 'flask_seed', collected: false, label: 'Church Sacred Tear (+1 Flask)' },
    { id: 'flask_3', x: 3400, y: 2450, kind: 'flask_seed', collected: false, label: 'Carian Golden Seed (+1 Flask)' },
    { id: 'flask_4', x: 6400, y: 10750, kind: 'flask_seed', collected: false, label: 'Snowfield Sacred Tear (+1 Flask)' },
    { id: 'flask_5', x: 1500, y: 1650, kind: 'flask_seed', collected: false, label: 'Belfries Golden Seed (+1 Flask)' },
    { id: 'flask_6', x: 9600, y: 9750, kind: 'flask_seed', collected: false, label: 'Caelid Sacred Tear (+1 Flask)' },
    { id: 'flask_7', x: 2200, y: 6250, kind: 'flask_seed', collected: false, label: 'Agheel Golden Seed (+1 Flask)' },
    { id: 'flask_8', x: 3600, y: 9550, kind: 'flask_seed', collected: false, label: 'Weeping Sacred Tear (+1 Flask)' },
    { id: 'flask_9', x: 6400, y: 1950, kind: 'flask_seed', collected: false, label: 'Stormhill Golden Seed (+1 Flask)' },
    { id: 'flask_10', x: 9600, y: 2950, kind: 'flask_seed', collected: false, label: 'Altus Sacred Tear (+1 Flask)' },
    { id: 'flask_11', x: 11200, y: 11150, kind: 'flask_seed', collected: false, label: 'Redmane Golden Seed (+1 Flask)' },

    // Starter area discovery weapons with status buildups & rarity power!
    { id: 'wep_start_1', x: dropSite.x + 210, y: dropSite.y + 135, kind: 'weapon_pedestal', weaponId: starterWepA, collected: false, label: `Armament Cache (${starterWepA})` },
    { id: 'wep_start_2', x: dropSite.x - 210, y: dropSite.y - 125, kind: 'weapon_pedestal', weaponId: starterWepB, collected: false, label: `Armament Cache (${starterWepB})` },
    // Regional weapon pedestals across every rarity tier & dual-wield weapon classes
    { id: 'wep_rivers', x: 4800, y: 7400, kind: 'weapon_pedestal', weaponId: 'rivers_of_blood', collected: false, label: 'Rivers of Blood (Legendary)' },
    { id: 'wep_reduvia', x: 4300, y: 8200, kind: 'weapon_pedestal', weaponId: 'reduvia', collected: false, label: 'Reduvia (Rare)' },
    { id: 'wep_misericorde', x: 5200, y: 6200, kind: 'weapon_pedestal', weaponId: 'misericorde', collected: false, label: 'Misericorde (Rare)' },
    { id: 'wep_uchigatana', x: 5800, y: 4400, kind: 'weapon_pedestal', weaponId: 'uchigatana', collected: false, label: 'Uchigatana (Rare)' },
    { id: 'wep_scavenger', x: 7400, y: 8400, kind: 'weapon_pedestal', weaponId: 'scavenger_curved_sword', collected: false, label: "Scavenger's Curved Sword (Rare)" },
    { id: 'wep_meteorite', x: 8700, y: 9100, kind: 'weapon_pedestal', weaponId: 'meteorite_staff', collected: false, label: 'Meteorite Staff (Rare)' },
    { id: 'wep_black_bow', x: 4600, y: 4800, kind: 'weapon_pedestal', weaponId: 'black_bow', collected: false, label: 'Black Bow (Rare)' },
    { id: 'wep_horn_bow', x: 5400, y: 9800, kind: 'weapon_pedestal', weaponId: 'horn_bow', collected: false, label: 'Horn Bow (Rare)' },
    { id: 'wep_serpent_bow', x: 8400, y: 7800, kind: 'weapon_pedestal', weaponId: 'serpent_bow', collected: false, label: 'Serpent Bow (Epic)' },
    { id: 'wep_erdtree_bow', x: 7600, y: 2400, kind: 'weapon_pedestal', weaponId: 'erdtree_bow', collected: false, label: 'Erdtree Bow (Legendary)' },
    { id: 'wep_lion_greatbow', x: 10700, y: 8300, kind: 'weapon_pedestal', weaponId: 'lion_greatbow', collected: false, label: 'Lion Greatbow (Legendary)' },
    { id: 'wep_ruins', x: 7800, y: 3400, kind: 'weapon_pedestal', weaponId: 'ruins_greatsword', collected: false, label: 'Ruins Greatsword (Epic Colossal)' },
    { id: 'wep_starscourge', x: 10500, y: 9400, kind: 'weapon_pedestal', weaponId: 'starscourge_greatsword', collected: false, label: 'Starscourge Greatsword (Legendary Colossal)' },
    { id: 'wep_eleonora', x: 9800, y: 8800, kind: 'weapon_pedestal', weaponId: 'eleonora_poleblade', collected: false, label: "Eleonora's Poleblade (Epic)" },
    { id: 'wep_bloodhound', x: 3100, y: 9900, kind: 'weapon_pedestal', weaponId: 'bloodhound_fang', collected: false, label: "Bloodhound's Fang (Epic)" },
    { id: 'wep_moonveil', x: 3900, y: 3100, kind: 'weapon_pedestal', weaponId: 'moonveil', collected: false, label: 'Moonveil (Epic)' },
    { id: 'wep_darkmoon', x: 1700, y: 2400, kind: 'weapon_pedestal', weaponId: 'dark_moon_greatsword', collected: false, label: 'Dark Moon Greatsword (Legendary)' },
    { id: 'wep_frozen', x: 6200, y: 11100, kind: 'weapon_pedestal', weaponId: 'frozen_needle', collected: false, label: 'Frozen Needle (Rare)' },
    { id: 'wep_antspur', x: 9200, y: 10400, kind: 'weapon_pedestal', weaponId: 'antspur_rapier', collected: false, label: 'Antspur Rapier (Rare)' },
    { id: 'wep_scorpion', x: 10900, y: 9800, kind: 'weapon_pedestal', weaponId: 'scorpion_stinger', collected: false, label: "Scorpion's Stinger (Epic)" },
    { id: 'wep_gransax', x: 10200, y: 5900, kind: 'weapon_pedestal', weaponId: 'bolt_of_gransax', collected: false, label: 'Bolt of Gransax (Legendary)' },
    { id: 'wep_golden', x: 6400, y: 3600, kind: 'weapon_pedestal', weaponId: 'golden_order_blade', collected: false, label: 'Golden Order Greatsword (Legendary)' },
    { id: 'wep_sacred', x: 9400, y: 2200, kind: 'weapon_pedestal', weaponId: 'sacred_relic_sword', collected: false, label: 'Sacred Relic Sword (Legendary)' },
    { id: 'wep_blasphemous', x: 11100, y: 1900, kind: 'weapon_pedestal', weaponId: 'blasphemous_blade', collected: false, label: 'Blasphemous Blade (Legendary)' },
    { id: 'wep_maliketh', x: 10400, y: 10800, kind: 'weapon_pedestal', weaponId: 'maliketh_black_blade', collected: false, label: "Maliketh's Black Blade (Legendary Colossal)" },
    { id: 'wep_lusat', x: 2500, y: 3300, kind: 'weapon_pedestal', weaponId: 'lusats_staff', collected: false, label: "Lusat's Glintstone Staff (Epic)" },
    { id: 'wep_erdtree_shield', x: 8600, y: 6000, kind: 'weapon_pedestal', weaponId: 'erdtree_greatshield', collected: false, label: 'Erdtree Greatshield (Legendary)' },

    // Starter & regional Consumable Caches for Quick-Item restocking and slot switching
    { id: 'cache_start_fire_pot', x: dropSite.x + 150, y: dropSite.y - 75, kind: 'consumable_cache', quickItemId: 'fire_pot', quickItemCount: 3, collected: false, label: 'Fire Pot x3' },
    { id: 'cache_start_crab', x: dropSite.x - 140, y: dropSite.y - 95, kind: 'consumable_cache', quickItemId: 'boiled_crab', quickItemCount: 2, collected: false, label: 'Boiled Crab x2' },
    { id: 'cache_kukri_1', x: 5900, y: 6150, kind: 'consumable_cache', quickItemId: 'kukri', quickItemCount: 4, collected: false, label: 'Kukri Pouch x4' },
    { id: 'cache_starlight_1', x: 4650, y: 5500, kind: 'consumable_cache', quickItemId: 'starlight_shard', quickItemCount: 2, collected: false, label: 'Starlight Shard x2' },
    { id: 'cache_warming_1', x: 7300, y: 6850, kind: 'consumable_cache', quickItemId: 'warming_stone', quickItemCount: 2, collected: false, label: 'Warming Stone x2' },
    { id: 'cache_exalted_1', x: 6600, y: 4550, kind: 'consumable_cache', quickItemId: 'exalted_flesh', quickItemCount: 2, collected: false, label: 'Exalted Flesh x2' },
    { id: 'cache_fire_pot_2', x: 8950, y: 6900, kind: 'consumable_cache', quickItemId: 'fire_pot', quickItemCount: 3, collected: false, label: 'Fire Pot x3' },
    { id: 'cache_crab_2', x: 3850, y: 8450, kind: 'consumable_cache', quickItemId: 'boiled_crab', quickItemCount: 2, collected: false, label: 'Boiled Crab x2' },
    { id: 'cache_starlight_2', x: 3150, y: 3150, kind: 'consumable_cache', quickItemId: 'starlight_shard', quickItemCount: 3, collected: false, label: 'Starlight Shard x3' },
    { id: 'cache_exalted_2', x: 9650, y: 4100, kind: 'consumable_cache', quickItemId: 'exalted_flesh', quickItemCount: 2, collected: false, label: 'Exalted Flesh x2' },
  ];

  const enemies: EnemyEntity[] = [];
  let bossCount = 0;
  let mobCount = 0;

  const isNearSafeSpot = (px: number, py: number, minGraceDist = 300) => {
    if (Math.hypot(px - playerSpawnX, py - playerSpawnY) < 420) return true;
    if (uniqueGraces.some((g) => Math.hypot(g.x - px, g.y - py) < minGraceDist)) return true;
    if (hawkPerches.some((h) => Math.hypot(h.x - px, h.y - py) < 220)) return true;
    return false;
  };

  // 1) Populate 16 Ruin Camps with ~11 diverse mobs each (~176 camp mobs)
  const campMobPool: EnemyKind[] = [
    'footman', 'scholar', 'raider', 'misbegotten', 'fire_monk',
    'albinauric', 'frost_wolf', 'cleanrot', 'banished_knight', 'omen_brute', 'crucible',
  ];

  camps.forEach((camp, idx) => {
    const tierMult = camp.tier === 3 ? 1.55 : camp.tier === 2 ? 1.25 : 1.0;
    const countInCamp = camp.tier === 3 ? 13 : camp.tier === 2 ? 11 : 9;
    for (let m = 0; m < countInCamp; m++) {
      const ang = (m / countInCamp) * Math.PI * 2 + rng() * 0.4;
      const dist = 42 + rng() * (camp.radius - 30);
      const ex = camp.x + Math.cos(ang) * dist;
      const ey = camp.y + Math.sin(ang) * dist;
      let kind: EnemyKind = 'footman';
      if (m < 3) kind = 'footman';
      else if (m < 5) kind = camp.tier >= 2 ? 'albinauric' : 'scholar';
      else if (m === countInCamp - 1) kind = camp.tier === 3 ? 'crucible' : camp.tier === 2 ? 'banished_knight' : 'raider';
      else kind = campMobPool[(idx * 3 + m) % campMobPool.length];
      enemies.push(makeEnemy(kind, ex, ey, camp.id, tierMult));
      mobCount++;
    }
  });

  // 2) Spawn 120 Distinct Named World Bosses across the 12800x12800 Limveld Map!
  // Arranged on jittered golden-angle + grid sectors so every biome is richly populated with unique bosses
  const totalDesiredWorldBosses = 120;
  let attempts = 0;
  const placedBossCoords: Array<{ x: number; y: number }> = [];

  while (bossCount < totalDesiredWorldBosses && attempts < 2400) {
    attempts++;
    // Stratified 11x11 sector placement + jitter for clean full-map spread
    const sector = bossCount % 121;
    const gx = sector % 11;
    const gy = Math.floor(sector / 11);
    const cellW = (WORLD_SIZE - 800) / 11;
    const bx = Math.round(400 + gx * cellW + (0.15 + rng() * 0.7) * cellW);
    const by = Math.round(400 + gy * cellW + (0.15 + rng() * 0.7) * cellW);

    if (isNearSafeSpot(bx, by, 340)) continue;
    if (placedBossCoords.some((p) => Math.hypot(p.x - bx, p.y - by) < 520)) continue;

    placedBossCoords.push({ x: bx, y: by });
    const tpl = BOSS_TEMPLATES[bossCount % BOSS_TEMPLATES.length];
    const distFromCenter = Math.hypot(bx - SANCTUARY_X, by - SANCTUARY_Y);
    const regionScale = 0.85 + Math.min(0.95, (distFromCenter / 6400) * 0.9);
    const epithet = REGION_EPITHETS[(bossCount + Math.floor(rng() * 5)) % REGION_EPITHETS.length];
    const customName = `${tpl.titlePrefix} #${bossCount + 1}`;
    const customSub = `${getRegionName(bx, by)} · ${tpl.subtitle} ${epithet}`;
    const weaponReward = bossCount % 3 === 0 ? tpl.weaponDrop : undefined;

    enemies.push(makeEnemy(tpl.kind, bx, by, undefined, regionScale, weaponReward, customName, customSub));
    bossCount++;

    // Give ~45% of World Bosses a couple of loyal bodyguard mobs nearby
    if (bossCount % 2 === 0 && mobCount < 580) {
      const gAng = rng() * Math.PI * 2;
      enemies.push(makeEnemy('footman', bx + Math.cos(gAng) * 76, by + Math.sin(gAng) * 76, undefined, regionScale));
      enemies.push(makeEnemy(bossCount % 4 === 0 ? 'cleanrot' : 'raider', bx - Math.cos(gAng) * 76, by - Math.sin(gAng) * 76, undefined, regionScale));
      mobCount += 2;
    }
  }

  // 3) Spawn 360+ regional packs & wandering mobs so Total Mobs >= 550+
  const regionalMobs: Record<string, EnemyKind[]> = {
    'Carian Mist Lake': ['scholar', 'albinauric', 'frost_wolf', 'banished_knight'],
    'Mt. Gelmir & Altus': ['fire_monk', 'raider', 'crucible', 'omen_brute'],
    'Stormhill Highlands': ['footman', 'raider', 'misbegotten', 'banished_knight'],
    'Weeping Marshlands': ['misbegotten', 'footman', 'omen_brute', 'cleanrot'],
    'Caelid Scarlet Wastes': ['cleanrot', 'fire_monk', 'misbegotten', 'crucible'],
    'Consecrated Frostfield': ['frost_wolf', 'albinauric', 'banished_knight', 'scholar'],
    'Agheel Dragon Basin': ['footman', 'raider', 'fire_monk', 'scholar'],
    'Leyndell Golden Plateau': ['crucible', 'banished_knight', 'scholar', 'omen_brute'],
  };

  // Always include 6 gentle starter mobs ~360-520px from spawn so early leveling is engaging!
  for (let s = 0; s < 6; s++) {
    const ang = (s / 6) * Math.PI * 2 + 0.3;
    const dist = 370 + rng() * 110;
    const sx = Math.max(240, Math.min(WORLD_SIZE - 240, playerSpawnX + Math.cos(ang) * dist));
    const sy = Math.max(240, Math.min(WORLD_SIZE - 240, playerSpawnY + Math.sin(ang) * dist));
    enemies.push(makeEnemy(s % 3 === 0 ? 'scholar' : 'footman', sx, sy, undefined, 0.85));
    mobCount++;
  }

  let mobAttempts = 0;
  while (mobCount < 560 && mobAttempts < 3000) {
    mobAttempts++;
    const px = Math.round(280 + rng() * (WORLD_SIZE - 560));
    const py = Math.round(280 + rng() * (WORLD_SIZE - 560));
    if (isNearSafeSpot(px, py, 290)) continue;

    const region = getRegionName(px, py);
    const pool = regionalMobs[region] || ['footman', 'scholar', 'raider', 'misbegotten', 'frost_wolf'];
    const distFromCenter = Math.hypot(px - SANCTUARY_X, py - SANCTUARY_Y);
    const scale = 0.9 + Math.min(0.85, (distFromCenter / 6400) * 0.8);

    // Spawn a pack of 3-4 mobs per encounter cluster
    const packSize = 3 + Math.floor(rng() * 2);
    for (let k = 0; k < packSize && mobCount < 565; k++) {
      const ang = (k / packSize) * Math.PI * 2 + rng() * 0.5;
      const rad = 28 + rng() * 58;
      const kind = pool[(k + mobAttempts) % pool.length];
      enemies.push(
        makeEnemy(
          kind,
          Math.max(160, Math.min(WORLD_SIZE - 160, px + Math.cos(ang) * rad)),
          Math.max(160, Math.min(WORLD_SIZE - 160, py + Math.sin(ang) * rad)),
          undefined,
          scale
        )
      );
      mobCount++;
    }
  }

  // 4) Generate scattered terrain obstacles across the 12800x12800 map
  const obstacles: WorldObstacle[] = [];
  const kinds: WorldObstacle['kind'][] = ['pillar', 'boulder', 'tree', 'ruin_wall', 'crystal'];

  for (let i = 0; i < 620; i++) {
    const x = 180 + rng() * (WORLD_SIZE - 360);
    const y = 180 + rng() * (WORLD_SIZE - 360);
    const radius = 20 + Math.floor(rng() * 14);

    if (Math.hypot(x - SANCTUARY_X, y - SANCTUARY_Y) < 320) continue;
    if (Math.hypot(x - playerSpawnX, y - playerSpawnY) < 260) continue;
    if (uniqueGraces.some((g) => Math.hypot(x - g.x, y - g.y) < 140)) continue;
    if (hawkPerches.some((h) => Math.hypot(x - h.x, y - h.y) < 130)) continue;
    if (camps.some((c) => Math.hypot(x - c.x, y - c.y) < 150)) continue;
    if (lootNodes.some((l) => Math.hypot(x - l.x, y - l.y) < 110)) continue;
    if (obstacles.some((o) => Math.hypot(x - o.x, y - o.y) < o.radius + radius + 48)) continue;

    obstacles.push({
      id: `obs_${i}`,
      x: Math.round(x),
      y: Math.round(y),
      radius,
      kind: kinds[i % kinds.length],
    });
  }

  return {
    graces: uniqueGraces,
    hawkPerches,
    camps,
    lootNodes,
    obstacles,
    enemies,
    playerSpawnX,
    playerSpawnY,
    dropSiteName: dropSite.name,
    night1Region,
    night2Region,
    totalWorldBosses: bossCount,
    totalMobs: mobCount,
  };
}

export interface GeneratedRoundtableHold {
  playerSpawnX: number;
  playerSpawnY: number;
  graces: SiteOfGrace[];
  stations: HubStation[];
  obstacles: WorldObstacle[];
  dummies: EnemyEntity[];
  lootNodes: WorldLootNode[];
}

export function generateRoundtableHold(): GeneratedRoundtableHold {
  const mid = ROUNDTABLE_HOLD_SIZE / 2; // 700
  const hallY = 520;

  const graces: SiteOfGrace[] = [
    {
      id: 'hold_hearth_grace',
      x: mid,
      y: 315,
      name: 'Hearth of the Hold',
      region: 'Roundtable Hold',
      discovered: true,
    },
  ];

  const stations: HubStation[] = [
    {
      id: 'station_expedition_table',
      kind: 'expedition_table',
      x: mid,
      y: hallY,
      radius: 44,
      label: 'Expedition Table',
      sublabel: 'Choose Target Nightlord & Embark',
    },
    {
      id: 'station_class_mirror',
      kind: 'class_select',
      x: 410,
      y: hallY,
      radius: 26,
      label: 'Nightfarer Mirror',
      sublabel: 'Switch Class & Preview Arts',
    },
    {
      id: 'station_relic_altar',
      kind: 'relic_altar',
      x: 990,
      y: hallY,
      radius: 26,
      label: 'Sacred Relic Altar',
      sublabel: 'Equip Starting Relics (Max 3)',
    },
    {
      id: 'station_sparring_rack',
      kind: 'sparring_arsenal',
      x: 520,
      y: 855,
      radius: 24,
      label: 'Sparring Arsenal',
      sublabel: 'Test Any Armament on Dummies',
    },
    {
      id: 'station_duchess',
      kind: 'hub_duchess',
      x: 845,
      y: 385,
      radius: 18,
      label: 'Priestess of the Hold',
      sublabel: 'Seek Guidance',
    },
    {
      id: 'station_smith',
      kind: 'hub_smith',
      x: 555,
      y: 385,
      radius: 18,
      label: 'Smithing Master',
      sublabel: 'Inspect Armaments',
    },
  ];

  const obstacles: WorldObstacle[] = [
    // Central Roundtable physical collider
    { id: 'hold_table_core', x: mid, y: hallY, radius: 42, kind: 'pillar' },
    // Wing stations colliders
    { id: 'hold_mirror_col', x: 410, y: hallY - 12, radius: 22, kind: 'crystal' },
    { id: 'hold_altar_col', x: 990, y: hallY - 12, radius: 22, kind: 'crystal' },
    { id: 'hold_rack_col', x: 520, y: 845, radius: 20, kind: 'ruin_wall' },
    // Stone pillars framing the octagonal hall
    { id: 'hold_p_nw', x: 525, y: 360, radius: 22, kind: 'pillar' },
    { id: 'hold_p_ne', x: 875, y: 360, radius: 22, kind: 'pillar' },
    { id: 'hold_p_sw', x: 525, y: 680, radius: 22, kind: 'pillar' },
    { id: 'hold_p_se', x: 875, y: 680, radius: 22, kind: 'pillar' },
    // Sparring archway flanking walls
    { id: 'hold_arch_w', x: 575, y: 745, radius: 26, kind: 'ruin_wall' },
    { id: 'hold_arch_e', x: 825, y: 745, radius: 26, kind: 'ruin_wall' },
    // Sparring courtyard stone corner pillars
    { id: 'hold_sp_nw', x: 470, y: 815, radius: 20, kind: 'pillar' },
    { id: 'hold_sp_ne', x: 930, y: 815, radius: 20, kind: 'pillar' },
    { id: 'hold_sp_sw', x: 470, y: 1120, radius: 20, kind: 'pillar' },
    { id: 'hold_sp_se', x: 930, y: 1120, radius: 20, kind: 'pillar' },
  ];

  const dummyLight = makeEnemy(
    'training_dummy',
    620,
    975,
    undefined,
    1,
    undefined,
    'Iron Manequin Dummy',
    'Standard Sparring Target'
  );
  const dummyHeavy = makeEnemy(
    'training_dummy',
    780,
    975,
    undefined,
    1,
    undefined,
    'Crucible Target Dummy',
    'High-Poise Sparring Target'
  );
  dummyHeavy.hp = 2500;
  dummyHeavy.maxHp = 2500;
  dummyHeavy.hasShield = true;

  const lootNodes: WorldLootNode[] = [];

  return {
    playerSpawnX: mid,
    playerSpawnY: 625,
    graces,
    stations,
    obstacles,
    dummies: [dummyLight, dummyHeavy],
    lootNodes,
  };
}

