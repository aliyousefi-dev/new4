export type NightfarerId =
  | 'wylder'
  | 'guardian'
  | 'ironeye'
  | 'duchess'
  | 'raider'
  | 'recluse'
  | 'executor'
  | 'revenant'
  | 'scholar'
  | 'undertaker';

export type NightlordId =
  | 'gladius'
  | 'adel'
  | 'gnoster'
  | 'maris'
  | 'libra'
  | 'fulghor'
  | 'caligo'
  | 'heolstor'
  | 'balancers'
  | 'dreglord';

export type GamePhase = 'day1' | 'night1' | 'day2' | 'night2' | 'nightlord_gate' | 'nightlord';

export type SceneMode = 'roundtable_hold' | 'limveld' | 'nightlord_arena';

export type GameScreenState =
  | 'title'
  | 'playing'
  | 'paused'
  | 'boon_draft'
  | 'boss_reward_draft'
  | 'grace_menu'
  | 'map_overlay'
  | 'expedition_table'
  | 'class_select'
  | 'relic_altar'
  | 'sparring_arsenal'
  | 'victory'
  | 'defeat';

export type StatusKind = 'none' | 'bleed' | 'frost' | 'rot' | 'lightning' | 'holy';

export type WeaponRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface WeaponDef {
  id: string;
  name: string;
  weaponType:
    | 'greatsword'
    | 'colossal'
    | 'katana'
    | 'halberd'
    | 'rapier'
    | 'staff'
    | 'curved_sword'
    | 'dagger'
    | 'shield'
    | 'bow'
    | 'claws'
    | 'seal'
    | 'hammer';
  rarity: WeaponRarity;
  baseAttack: number;
  statusKind: StatusKind;
  statusBuildup: number;
  damageMult: number;
  reachMult: number;
  arcMult: number;
  cooldownMult: number;
  accentColor: string;
  description: string;
  passiveBonus: string;
  rangedBolt?: boolean;
  isShield?: boolean;
  critBonus?: number;
  guardBonus?: number;
  lifestealHit?: number;
  fpRegenBonus?: number;
}

export interface WeaponInstance {
  uid: string;
  defId: string;
  upgradeLevel: number;
}

export interface WeaponViewItem {
  uid: string;
  def: WeaponDef;
  upgradeLevel: number;
  effectiveAttack: number;
  upgradeCost: number;
}

export type EnemyKind =
  | 'footman'
  | 'scholar'
  | 'raider'
  | 'crucible'
  | 'cleanrot'
  | 'banished_knight'
  | 'fire_monk'
  | 'frost_wolf'
  | 'albinauric'
  | 'omen_brute'
  | 'misbegotten'
  | 'tree_sentinel'
  | 'draconic_sentinel'
  | 'bloodhound'
  | 'loretta'
  | 'magma_wyrm'
  | 'black_knife'
  | 'bell_hunter'
  | 'erdtree_avatar'
  | 'fallingstar'
  | 'death_bird'
  | 'nights_cavalry'
  | 'godskin'
  | 'margit'
  | 'morgott'
  | 'gladius'
  | 'gladius_echo'
  | 'adel'
  | 'gnoster'
  | 'gnoster_moth'
  | 'maris'
  | 'maris_jelly'
  | 'libra'
  | 'fulghor'
  | 'caligo'
  | 'heolstor'
  | 'balancers'
  | 'dreglord'
  | 'training_dummy';

export type BossAbilityPattern =
  | 'slash'
  | 'charge'
  | 'ranged'
  | 'slam'
  | 'fire_sweep'
  | 'nova_aoe'
  | 'frost_storm'
  | 'bleed_flurry'
  | 'lightning_call'
  | 'holy_halo'
  | 'rot_burst'
  | 'void_meteor'
  | 'triple_breath'
  | 'pounce_slam'
  | 'pack_split'
  | 'jaw_lunge'
  | 'lightning_eruption'
  | 'lightning_tornado'
  | 'tail_whip'
  | 'poison_spores'
  | 'burrow_ambush'
  | 'laser_barrage'
  | 'tidal_wave'
  | 'summon_jellies'
  | 'water_orbs'
  | 'sleep_lullaby'
  | 'sigil_teleport'
  | 'madness_turrets'
  | 'madness_pillars'
  | 'frenzy_overload'
  | 'twinblade_gallop'
  | 'spear_rain'
  | 'comet_dive'
  | 'shadow_arm'
  | 'frost_breath'
  | 'wing_ice_shards'
  | 'blizzard_icefall'
  | 'rift_slash'
  | 'moonlight_combo'
  | 'sky_tear'
  | 'mirror_lunge'
  | 'harmonic_beams'
  | 'ascendant_choir'
  | 'cleaver_slam'
  | 'ash_swarm'
  | 'abyssal_maelstrom';

export type RelicCategory = 'offense' | 'defense' | 'utility';

export interface RelicBoon {
  id: string;
  name: string;
  category: RelicCategory;
  effectText: string;
  accentColor: string;
}

export interface ExpeditionTarget {
  id: NightlordId;
  codename: string;
  bossName: string;
  subtitle: string;
  threatLabel: string;
  weakness: string;
  accentColor: string;
  description: string;
  hp: number;
  isDlc?: boolean;
}

export type HubStationKind =
  | 'expedition_table'
  | 'class_select'
  | 'relic_altar'
  | 'sparring_arsenal'
  | 'hub_duchess'
  | 'hub_smith';

export interface HubStation {
  id: string;
  kind: HubStationKind;
  x: number;
  y: number;
  radius: number;
  label: string;
  sublabel: string;
}

export interface BossRewardCard {
  id: string;
  kind: 'weapon' | 'boon' | 'blessing';
  title: string;
  subtitle: string;
  description: string;
  weaponId?: string;
  boonId?: string;
  blessingKind?: 'stones' | 'flask' | 'vitality';
  rarity?: WeaponRarity;
  weaponType?: WeaponDef['weaponType'];
  accentColor: string;
}

export interface BossRewardDrop {
  id: string;
  x: number;
  y: number;
  bossName: string;
  cards: BossRewardCard[];
}

export interface NightfarerConfig {
  id: NightfarerId;
  name: string;
  epithet: string;
  roleSummary: string;
  starterWeaponId: string;
  starterLeftWeaponId: string;
  maxHp: number;
  maxFp: number;
  maxStamina: number;
  moveSpeed: number;
  baseDamage: number;
  attackReach: number;
  attackArcRad: number;
  skillName: string;
  skillDesc: string;
  skillCooldown: number;
  skillFpCost: number;
  ultimateName: string;
  ultimateDesc: string;
  accentHex: string;
  isRangedPrimary?: boolean;
  isDlc?: boolean;
  passiveName: string;
  passiveDesc: string;
}

export interface PlayerStats {
  level: number;
  runes: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  fp: number;
  maxFp: number;
  stamina: number;
  maxStamina: number;
  flasks: number;
  maxFlasks: number;
  flaskHeal: number;
  baseDamage: number;
  moveSpeed: number;
  damageReduction: number;
  staminaRegenMult: number;
  critChance: number;
  frostBuild: number;
  bleedBuild: number;
  lightningRoll: boolean;
  bladeEcho: boolean;
  lifestealOnKill: number;
  carianPhalanx: boolean;
  lightningAura: boolean;
  rotBuild: number;
  rotExplosionOnKill: boolean;
  blackflameBurn: boolean;
  frostAura: boolean;
  thornsOnHit: boolean;
  goldenVow: boolean;
  skillCooldownMult: number;
  astralRollSlash: boolean;
}

export interface RingState {
  centerX: number;
  centerY: number;
  currentRadius: number;
  targetRadius: number;
  phase: GamePhase;
  phaseLabel: string;
  phaseTimeLeft: number;
  nightflameDps: number;
  isShrinking: boolean;
}

export interface SiteOfGrace {
  id: string;
  x: number;
  y: number;
  name: string;
  region: string;
  discovered: boolean;
}

export interface SpiritHawkPerch {
  id: string;
  x: number;
  y: number;
  name: string;
  region: string;
}

export interface RuinCamp {
  id: string;
  x: number;
  y: number;
  radius: number;
  name: string;
  cleared: boolean;
  boonClaimed: boolean;
  tier: 1 | 2 | 3;
}

export type QuickItemId =
  | 'kukri'
  | 'starlight_shard'
  | 'warming_stone'
  | 'exalted_flesh'
  | 'boiled_crab'
  | 'fire_pot';

export type QuickItemCategory = 'tool' | 'restore' | 'buff';

export interface QuickItemDef {
  id: QuickItemId;
  name: string;
  shortName: string;
  category: QuickItemCategory;
  maxStack: number;
  starterCount: number;
  accentColor: string;
  description: string;
  effectSummary: string;
}

export interface QuickItemSlotState {
  itemId: QuickItemId | null;
  count: number;
  maxStack: number;
}

export interface ActiveBuffHud {
  id: 'exalted_flesh' | 'boiled_crab' | 'starlight_regen';
  label: string;
  secondsLeft: number;
  accentColor: string;
}

export interface WorldLootNode {
  id: string;
  x: number;
  y: number;
  kind: 'flask_seed' | 'weapon_pedestal' | 'dropped_weapon' | 'consumable_cache';
  weaponId?: string;
  upgradeLevel?: number;
  quickItemId?: QuickItemId;
  quickItemCount?: number;
  collected: boolean;
  label: string;
}

export interface GroundWeaponPreview {
  nodeId: string;
  name: string;
  weaponType: WeaponDef['weaponType'];
  rarity: WeaponRarity;
  upgradeLevel: number;
  effectiveAttack: number;
  statusKind: StatusKind;
  statusBuildup: number;
  passiveBonus: string;
  accentColor: string;
  isShield: boolean;
  guardBonusPct: number;
}

export interface WorldObstacle {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: 'pillar' | 'boulder' | 'tree' | 'ruin_wall' | 'crystal';
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  name: string;
  subtitle?: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  aggroRadius: number;
  leashRadius: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  runeReward: number;
  isBoss: boolean;
  isNightBoss?: boolean;
  isSuperBoss?: boolean;
  isElite: boolean;
  campId?: string;
  dropsWeaponId?: string;
  abilityPool: BossAbilityPattern[];
  statusInflict?: StatusKind;
  facingAngle: number;
  state: 'idle' | 'chase' | 'windup' | 'attack' | 'recover' | 'staggered' | 'returning' | 'dying';
  stateTimer: number;
  attackCooldown: number;
  telegraphDuration: number;
  telegraphType: BossAbilityPattern;
  targetX: number;
  targetY: number;
  hitFlashTimer: number;
  koTimer: number;
  frostTimer: number;
  bleedMeter: number;
  frostMeter: number;
  rotMeter: number;
  rotTimer: number;
  rotTickTimer: number;
  blackflameTimer?: number;
  blackflameTickTimer?: number;
  hasShield: boolean;
  phase2Triggered?: boolean;
  phase3Triggered?: boolean;
  phaseTransitionTimer?: number;
  sharedPoolGroup?: string;
  symbioticMerged?: boolean;
  isShadowJump?: boolean;
  lullabyInterruptDmg?: number;
  walkDist: number;
  hasAttackToken: boolean;
  markedTimer?: number;
  soulbloodTimer?: number;
  analyzedTimer?: number;
  communionTimer?: number;
  recentDamageTaken?: number;
  recentDamageTimer?: number;
}

export type AllySpiritKind = 'helen' | 'frederick' | 'sebastian' | 'ghost';

export interface AllySpiritEntity {
  id: number;
  kind: AllySpiritKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  life: number;
  maxLife: number;
  attackCooldown: number;
  facingLeft: boolean;
  enragedTimer: number;
}

export interface ProjectileEntity {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  kind:
    | 'glintstone'
    | 'echo_blade'
    | 'enemy_bolt'
    | 'omen_dagger'
    | 'nightflame_orb'
    | 'holy_wave'
    | 'void_lance'
    | 'rot_spore'
    | 'arrow'
    | 'grapple_hook'
    | 'stake'
    | 'beast_wave'
    | 'hex_lance'
    | 'spirit_beam'
    | 'tidal_wave'
    | 'icicle'
    | 'ash_spirit'
    | 'cosmic_beam'
    | 'madness_bolt'
    | 'kukri'
    | 'fire_pot';
  statusKind?: StatusKind;
  statusBuildup?: number;
  pierce?: number;
  isSword?: boolean;
  ignoresObstacles?: boolean;
  elementTag?: 'flame' | 'lightning' | 'frost' | 'holy';
  homing?: boolean;
}

export interface HazardZone {
  id: number;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
  fromPlayer: boolean;
  kind:
    | 'slam_telegraph'
    | 'soulblood_sigil'
    | 'whirlwind'
    | 'nightflame_burst'
    | 'frost_nova'
    | 'lightning_strike'
    | 'rot_pool'
    | 'void_meteor'
    | 'guardian_ward'
    | 'totem_stela'
    | 'analyze_scan'
    | 'loathsome_hex'
    | 'lightning_tornado'
    | 'burrow_ambush'
    | 'sleep_lullaby'
    | 'water_puddle'
    | 'madness_turret'
    | 'madness_pillar'
    | 'spear_rain'
    | 'comet_reticle'
    | 'frost_ice'
    | 'icefall_boulder'
    | 'rift_line'
    | 'harmonic_beam'
    | 'valkyrie_dive'
    | 'abyssal_sludge'
    | 'warming_stone';
  triggered: boolean;
  tickTimer?: number;
  vx?: number;
  vy?: number;
  ownerEnemyId?: number;
}

export interface RunePickup {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  amount: number;
  life: number;
  delay: number;
}

export interface LostRunesDrop {
  x: number;
  y: number;
  amount: number;
}

export interface MapMarkerSummary {
  id?: string;
  x: number;
  y: number;
  kind: 'grace' | 'camp_active' | 'camp_cleared' | 'boss' | 'mob' | 'flask' | 'weapon' | 'hawk' | 'portal' | 'reward_orb' | 'lost_runes';
  label: string;
  discovered?: boolean;
  region?: string;
}

export interface ActiveBossHud {
  id: number;
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  phase2: boolean;
}

export interface FastTravelTarget {
  id: string;
  name: string;
  region: string;
  x: number;
  y: number;
  kind: 'grace' | 'hawk';
}

export interface HudSnapshot {
  screenState: GameScreenState;
  sceneMode: SceneMode;
  classId: NightfarerId;
  level: number;
  runes: number;
  nextLevelCost: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  fp: number;
  maxFp: number;
  stamina: number;
  maxStamina: number;
  flasks: number;
  maxFlasks: number;
  rightHandSlots: (WeaponViewItem | null)[];
  leftHandSlots: (WeaponViewItem | null)[];
  activeRightIndex: number;
  activeLeftIndex: number;
  quickItemSlots: QuickItemSlotState[];
  activeQuickItemIndex: number;
  quickItemUseSeq: number;
  quickItemCooldown: number;
  activeBuffs: ActiveBuffHud[];
  isPowerstancing: boolean;
  isSameClassPowerstance: boolean;
  isRunning: boolean;
  totalGuardReductionPct: number;
  smithingStones: number;
  skillCooldown: number;
  skillMaxCooldown: number;
  skillFpCost: number;
  ultimateCharge: number;
  phase: GamePhase;
  phaseLabel: string;
  phaseTimeLeft: number;
  isOutsideRing: boolean;
  ringRadius: number;
  ringCenterX: number;
  ringCenterY: number;
  ringTargetX: number;
  ringTargetY: number;
  worldSize: number;
  playerX: number;
  playerY: number;
  playerFacingAngle: number;
  regionName: string;
  kills: number;
  bossesSlain: number;
  totalBosses: number;
  totalMobsAlive: number;
  campsCleared: number;
  totalCamps: number;
  elapsedSeconds: number;
  ownedBoons: RelicBoon[];
  boonChoices: RelicBoon[];
  bossRewardChoices: BossRewardCard[];
  bossRewardSourceName: string | null;
  nearbyInteractPrompt: string | null;
  nearbyInteractKind:
    | 'grace'
    | 'boon'
    | 'loot'
    | 'hawk'
    | 'portal'
    | 'boss_drop'
    | 'lost_runes'
    | 'expedition_table'
    | 'class_select'
    | 'relic_altar'
    | 'sparring_arsenal'
    | 'hub_npc'
    | null;
  nearbyGroundWeapon: GroundWeaponPreview | null;
  lostRunes: LostRunesDrop | null;
  selectedNightlordId: NightlordId;
  equippedRelicIds: string[];
  nearGraceRestored: boolean;
  isFlyingHawk: boolean;
  flightDestName: string | null;
  nightPortalActive: boolean;
  nightPortalX: number;
  nightPortalY: number;
  activeBoss: ActiveBossHud | null;
  activeBosses: ActiveBossHud[];
  bannerText: string | null;
  bannerSubtext: string | null;
  passiveStatusText?: string | null;
  muted: boolean;
  mapMarkers: MapMarkerSummary[];
  fastTravelTargets: FastTravelTarget[];
  runSnapshot: {
    victory: boolean;
    phaseReached: string;
    level: number;
    kills: number;
    bossesSlain: number;
    campsCleared: number;
    elapsedSeconds: number;
    bossHpRemainingPct: number;
    score: number;
  } | null;
}
