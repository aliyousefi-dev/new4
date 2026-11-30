import test from 'node:test';
import assert from 'node:assert/strict';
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
  pickDistinctBossRegions,
  resolveElementalCocktail,
  restockQuickItemSlots,
  rollBoonChoices,
  rollBossRewardCards,
  shouldEnemyAggro,
  shouldEnemyLeash,
} from './rules';
import {
  DAY1_DURATION,
  DAY2_DURATION,
  NIGHTFARER_ORDER,
  NIGHTFARERS,
  NIGHTLORD_ARENA_SIZE,
  NIGHTLORD_EXPEDITIONS,
  NIGHTLORD_ORDER,
  WEAPONS,
} from './constants';
import { generateLimveldWorld, generateRoundtableHold, makeEnemy } from './worldGen';

test('level 1 starts low and leveling up grows HP, FP, and damage significantly', () => {
  const c1 = computeLevelUpCost(1);
  const c2 = computeLevelUpCost(2);
  assert.ok(c2 > c1);

  const stats = createInitialPlayerStats('wylder');
  assert.ok(stats.maxHp <= 70);
  assert.ok(stats.maxFp <= 30);
  assert.equal(applyLevelUp(stats), null);

  stats.runes = c1 + 50;
  const leveled = applyLevelUp(stats);
  assert.ok(leveled !== null);
  assert.equal(leveled.level, 2);
  assert.equal(leveled.runes, 50);
  assert.ok(leveled.maxHp >= stats.maxHp + 20);
  assert.ok(leveled.maxFp >= stats.maxFp + 10);
  assert.ok(leveled.baseDamage > stats.baseDamage);
});

test('boons modify stats and avoid duplicate choices when pool allows', () => {
  const stats = createInitialPlayerStats('guardian');
  const upgraded = applyBoonToStats(stats, 'erdtree_blessing');
  assert.equal(upgraded.maxHp, stats.maxHp + 35);
  assert.ok(upgraded.damageReduction > 0);

  const phalanx = applyBoonToStats(stats, 'carian_phalanx');
  assert.equal(phalanx.carianPhalanx, true);

  const storm = applyBoonToStats(stats, 'storm_tempest');
  assert.equal(storm.lightningAura, true);

  const rot = applyBoonToStats(stats, 'rot_bloom');
  assert.equal(rot.rotBuild, 26);
  assert.equal(rot.rotExplosionOnKill, true);

  const blackflame = applyBoonToStats(stats, 'black_flame_blade');
  assert.equal(blackflame.blackflameBurn, true);

  const frost = applyBoonToStats(stats, 'frost_aura');
  assert.equal(frost.frostAura, true);

  const thorns = applyBoonToStats(stats, 'thorns_retaliation');
  assert.equal(thorns.thornsOnHit, true);
  assert.ok(thorns.damageReduction >= 0.1);

  const vow = applyBoonToStats(stats, 'golden_vow');
  assert.equal(vow.goldenVow, true);
  assert.ok(vow.baseDamage > stats.baseDamage);

  const swift = applyBoonToStats(stats, 'bloodhound_step');
  assert.equal(swift.astralRollSlash, true);
  assert.ok(swift.skillCooldownMult < 1);
  assert.ok(swift.moveSpeed > stats.moveSpeed);

  const choices = rollBoonChoices(['erdtree_blessing', 'carian_echo']);
  assert.equal(choices.length, 3);
  assert.ok(choices.every((c) => c.id !== 'erdtree_blessing' && c.id !== 'carian_echo'));
});

test('Nightflame ring targets distinct regions and Nightlord locks to Astral Abyss arena', () => {
  assert.ok(DAY1_DURATION >= 120 && DAY1_DURATION <= 240);
  assert.ok(DAY2_DURATION >= 120 && DAY2_DURATION <= 240);
  const early = computeRingState('day1', 0, 3400, 3400);
  const late = computeRingState('day1', Math.round(DAY1_DURATION * 0.85), 3400, 3400);
  assert.equal(early.phaseTimeLeft, DAY1_DURATION);
  assert.ok(late.currentRadius < early.currentRadius);
  assert.equal(late.centerX, 3400);
  assert.equal(late.isShrinking, true);

  const { night1Region, night2Region } = pickDistinctBossRegions();
  assert.notEqual(night1Region.id, night2Region.id);

  const bossRing = computeRingState('nightlord', 30);
  const arenaMid = NIGHTLORD_ARENA_SIZE / 2;
  assert.equal(bossRing.centerX, arenaMid);
  assert.equal(isPointInsideSafeRing(arenaMid, arenaMid, bossRing), true);
  assert.equal(isPointInsideSafeRing(arenaMid + 1050, arenaMid, bossRing), false);
});

test('status buildup triggers cleanly at threshold and bleed deals scaled burst', () => {
  const step1 = applyStatusBuildup(40, 38, 100);
  assert.equal(step1.triggered, false);
  assert.equal(step1.newMeter, 78);

  const step2 = applyStatusBuildup(step1.newMeter, 38, 100);
  assert.equal(step2.triggered, true);
  assert.equal(step2.newMeter, 0);

  assert.ok(computeBleedBurst(500, false) > computeBleedBurst(500, true));
});

test('territory aggro and leash keep distant enemies idle until approached', () => {
  assert.equal(shouldEnemyAggro(400, 245), false);
  assert.equal(shouldEnemyAggro(220, 245), true);
  assert.equal(shouldEnemyLeash(500, 650), false);
  assert.equal(shouldEnemyLeash(700, 650), true);
});

test('melee arc hit detection and shield damage mitigation', () => {
  assert.equal(checkArcHit(100, 100, 0, 64, 1.2, 150, 105, 16), true);
  assert.equal(checkArcHit(100, 100, 0, 64, 0.8, 50, 100, 16), false);
  assert.equal(checkCircleOverlap(0, 0, 10, 15, 0, 6), true);

  const normal = computeDamage(30, 1, false, false);
  const crit = computeDamage(30, 1, true, false);
  const blocked = computeDamage(30, 1, false, true);
  assert.ok(crit > normal);
  assert.ok(blocked < normal);
});

test('stamina gate and enemy attack token pool enforce fairness', () => {
  assert.equal(canSpendStamina(20, 18), true);
  assert.equal(canSpendStamina(0, 18), false);

  const mobs = [
    { isBoss: false, state: 'windup' as const, hasAttackToken: true },
    { isBoss: false, state: 'attack' as const, hasAttackToken: true },
    { isBoss: false, state: 'chase' as const, hasAttackToken: false },
  ];
  assert.equal(canClaimAttackToken(mobs, 3), true);
  mobs[2].hasAttackToken = true;
  assert.equal(canClaimAttackToken(mobs, 3), false);
});

test('weapon rarity scaling, upgrade costs, and Strengthen Armament view items', () => {
  const common = WEAPONS.wylder_longsword;
  const rare = WEAPONS.reduvia;
  const epic = WEAPONS.moonveil;
  const legendary = WEAPONS.maliketh_black_blade;

  const atkCommon = computeWeaponEffectiveAttack(14, common, 0);
  const atkRare = computeWeaponEffectiveAttack(14, rare, 0);
  const atkEpic = computeWeaponEffectiveAttack(14, epic, 0);
  const atkLeg0 = computeWeaponEffectiveAttack(14, legendary, 0);
  const atkLeg3 = computeWeaponEffectiveAttack(14, legendary, 3);

  assert.ok(atkEpic > atkCommon);
  assert.ok(atkLeg0 > atkEpic);
  assert.ok(atkLeg0 > atkRare);
  assert.ok(atkLeg3 > atkLeg0 * 1.6);

  assert.ok(computeWeaponUpgradeCost('legendary', 0) > computeWeaponUpgradeCost('common', 0));
  assert.ok(computeWeaponUpgradeCost('rare', 2) > computeWeaponUpgradeCost('rare', 0));

  const view = buildWeaponViewItem({ uid: 'test_1', defId: 'blasphemous_blade', upgradeLevel: 2 }, 18);
  assert.ok(view !== null);
  assert.equal(view.def.rarity, 'legendary');
  assert.equal(view.upgradeLevel, 2);
  assert.ok(view.effectiveAttack > 100);
});

test('Limveld world spawns 119+ bosses, 500+ mobs, Spirit Hawks, and distinct boss regions', () => {
  const world = generateLimveldWorld(12345);
  const bosses = world.enemies.filter((e) => e.isBoss);
  const mobs = world.enemies.filter((e) => !e.isBoss);
  assert.ok(bosses.length >= 119, `Expected >= 119 bosses, got ${bosses.length}`);
  assert.ok(mobs.length >= 500, `Expected >= 500 mobs, got ${mobs.length}`);
  assert.ok(world.hawkPerches.length >= 8);
  assert.ok(world.graces.length >= 15);
  assert.notEqual(world.night1Region.id, world.night2Region.id);
  // Ensure enemies start idle until approached
  assert.ok(world.enemies.every((e) => e.state === 'idle'));
});

test('same-class dual wielding activates Powerstance and boss drop rolls 3 diverse reward cards', () => {
  assert.equal(isSameClassWeaponPair(WEAPONS.reduvia, WEAPONS.misericorde), true);
  assert.equal(isSameClassWeaponPair(WEAPONS.maliketh_black_blade, WEAPONS.ruins_greatsword), true);
  assert.equal(isSameClassWeaponPair(WEAPONS.moonveil, WEAPONS.uchigatana), true);
  assert.equal(isSameClassWeaponPair(WEAPONS.ironeye_bow, WEAPONS.black_bow), true);
  assert.equal(isSameClassWeaponPair(WEAPONS.reduvia, WEAPONS.moonveil), false);
  assert.equal(isSameClassWeaponPair(WEAPONS.wylder_longsword, WEAPONS.heater_shield), false);

  const bowWeapons = Object.values(WEAPONS).filter((w) => w.weaponType === 'bow');
  assert.ok(bowWeapons.some((w) => w.rarity === 'common'));
  assert.ok(bowWeapons.some((w) => w.rarity === 'rare'));
  assert.ok(bowWeapons.some((w) => w.rarity === 'epic'));
  assert.ok(bowWeapons.some((w) => w.rarity === 'legendary'));

  const cards = rollBossRewardCards([], ['wylder_longsword'], 'maliketh_black_blade');
  assert.equal(cards.length, 3);
  assert.equal(cards[0].kind, 'weapon');
  assert.equal(cards[0].weaponId, 'maliketh_black_blade');
  assert.equal(cards[1].kind, 'boon');
  assert.ok(cards[2].kind === 'weapon' || cards[2].kind === 'blessing');

  const cardsWithBlessing = rollBossRewardCards([], ['wylder_longsword'], 'maliketh_black_blade', () => 0.9);
  assert.equal(cardsWithBlessing[2].kind, 'blessing');
});

test('permadeath only triggers on Night 1, Night 2, and Nightlord boss phases; daytime respawns safely nearby', () => {
  assert.equal(isPermadeathPhase('day1'), false);
  assert.equal(isPermadeathPhase('day2'), false);
  assert.equal(isPermadeathPhase('nightlord_gate'), false);
  assert.equal(isPermadeathPhase('night1'), true);
  assert.equal(isPermadeathPhase('night2'), true);
  assert.equal(isPermadeathPhase('nightlord'), true);

  const ring = computeRingState('day1', 0, 6400, 6400);
  const spawn = findSafeRespawnNearDeath(6400, 6400, ring, [{ x: 6400, y: 6140, radius: 40 }], 12800);
  const dist = Math.hypot(spawn.x - 6400, spawn.y - 6400);
  assert.ok(dist >= 160 && dist <= 520, `Expected nearby respawn, got dist=${dist}`);
  assert.equal(isPointInsideSafeRing(spawn.x, spawn.y, ring), true);
  assert.equal(checkCircleOverlap(spawn.x, spawn.y, 24, 6400, 6140, 40), false);

  // If dying outside the ring, respawn pulls safely inside the ring
  const outsideSpawn = findSafeRespawnNearDeath(12500, 12500, ring, [], 12800);
  assert.equal(isPointInsideSafeRing(outsideSpawn.x, outsideSpawn.y, ring), true);
});

test('equipped relics cap at 3 unique modifiers and Roundtable Hold provides all stations and sparring dummies', () => {
  const base = createInitialPlayerStats('wylder');
  const applied = applyEquippedRelics(base, [
    'erdtree_blessing',
    'erdtree_blessing',
    'carian_phalanx',
    'storm_tempest',
    'golden_vow',
  ]);
  assert.deepEqual(applied.equippedIds, ['erdtree_blessing', 'carian_phalanx', 'storm_tempest']);
  assert.equal(applied.boons.length, 3);
  assert.equal(applied.stats.maxHp, base.maxHp + 35);
  assert.equal(applied.stats.carianPhalanx, true);
  assert.equal(applied.stats.lightningAura, true);
  assert.equal(applied.stats.goldenVow, false);

  const hold = generateRoundtableHold();
  const kinds = new Set(hold.stations.map((s) => s.kind));
  assert.ok(kinds.has('expedition_table'));
  assert.ok(kinds.has('class_select'));
  assert.ok(kinds.has('relic_altar'));
  assert.ok(kinds.has('sparring_arsenal'));
  assert.ok(hold.dummies.length >= 2);
  assert.ok(hold.dummies.every((d) => d.kind === 'training_dummy'));
});

test('all 10 Nightfarers (including 2 DLC) have valid configs, starter weapons, stats, and unique passive mechanics', () => {
  assert.equal(NIGHTFARER_ORDER.length, 10);
  const dlcIds = NIGHTFARER_ORDER.filter((id) => NIGHTFARERS[id].isDlc);
  assert.deepEqual(dlcIds, ['scholar', 'undertaker']);

  for (const id of NIGHTFARER_ORDER) {
    assert.equal(isValidNightfarerId(id), true);
    const cfg = NIGHTFARERS[id];
    assert.ok(WEAPONS[cfg.starterWeaponId], `Missing starterWeaponId for ${id}`);
    assert.ok(WEAPONS[cfg.starterLeftWeaponId], `Missing starterLeftWeaponId for ${id}`);
    assert.ok(cfg.passiveName.length > 0);
    assert.ok(cfg.passiveDesc.length > 0);
    assert.ok(cfg.attackReach >= 55 && cfg.attackReach <= 90, `Expected normal melee reach for ${id}, got ${cfg.attackReach}`);
    assert.ok(cfg.attackArcRad >= 1.2, `Expected normal melee arc for ${id}, got ${cfg.attackArcRad}`);

    const stats = createInitialPlayerStats(id);
    assert.equal(stats.maxHp, cfg.maxHp);
    assert.equal(stats.maxFp, cfg.maxFp);
    assert.equal(stats.maxStamina, cfg.maxStamina);
    assert.equal(stats.baseDamage, cfg.baseDamage);
  }
  assert.equal(isValidNightfarerId('unknown_class'), false);

  // Guardian Steel Guard reduces stamina spend; Duchess dodge cost stays 9
  assert.equal(applyGuardianSteelGuardToStamina(20, 'guardian', true), 13);
  assert.equal(applyGuardianSteelGuardToStamina(20, 'duchess', true), 9);
  assert.equal(applyGuardianSteelGuardToStamina(20, 'wylder', true), 20);

  // Duchess Restage echo scales recent damage cleanly
  assert.equal(computeRestageEchoDamage(0), 0);
  assert.equal(computeRestageEchoDamage(100), 55);

  // Recluse Magic Cocktail resolves mono, duo, and tri combinations
  assert.equal(resolveElementalCocktail([]).kind, 'default');
  assert.equal(resolveElementalCocktail(['flame']).kind, 'meteor');
  assert.equal(resolveElementalCocktail(['flame', 'holy']).kind, 'holy');
  assert.equal(resolveElementalCocktail(['lightning', 'frost']).kind, 'frost');
  assert.equal(resolveElementalCocktail(['flame', 'lightning']).kind, 'storm');
  assert.equal(resolveElementalCocktail(['flame', 'lightning', 'frost']).kind, 'tri');

  // Scholar Bagcraft levels 1-3 boost flask heal, FP restore, and attack bonus
  const bc1 = computeBagcraftBonus(1, 50);
  const bc3 = computeBagcraftBonus(3, 50);
  assert.ok(bc3.flaskHeal > bc1.flaskHeal);
  assert.ok(bc3.fpRestore > bc1.fpRestore);
  assert.ok(bc3.dmgBonusPct > bc1.dmgBonusPct);
});

test('all 10 Nightlord expeditions (8 base + 2 DLC) and enemy archetypes instantiate validly', () => {
  assert.equal(NIGHTLORD_ORDER.length, 10);
  assert.equal(NIGHTLORD_EXPEDITIONS.length, 10);
  const dlcBosses = NIGHTLORD_EXPEDITIONS.filter((e) => e.isDlc).map((e) => e.id);
  assert.deepEqual(dlcBosses, ['balancers', 'dreglord']);

  for (const id of NIGHTLORD_ORDER) {
    assert.equal(isValidNightlordId(id), true);
    const exp = NIGHTLORD_EXPEDITIONS.find((e) => e.id === id);
    assert.ok(exp, `Missing expedition definition for ${id}`);
    assert.ok(exp.hp >= 5800);
    const enemy = makeEnemy(id, 1100, 1100);
    assert.equal(enemy.isBoss, true);
    assert.equal(enemy.isSuperBoss, true);
    assert.ok(enemy.abilityPool.length >= 3, `Expected >= 3 abilities for ${id}`);
    assert.ok(enemy.telegraphDuration >= 0.55 && enemy.telegraphDuration <= 0.85);
  }
  assert.equal(isValidNightlordId('unknown_nightlord'), false);

  // Verify sub-entities & dual-encounter configs
  const moth = makeEnemy('gnoster_moth', 1000, 900);
  assert.equal(moth.isBoss, true);
  assert.equal(moth.isSuperBoss, true);
  const jelly = makeEnemy('maris_jelly', 900, 900);
  assert.equal(jelly.isBoss, false);
  const echoWolf = makeEnemy('gladius_echo', 900, 900);
  assert.equal(echoWolf.isBoss, false);
});

test('4-slot quick-item pouch supports cycling, consumption, depletion, loot stacking, and restocking', () => {
  const slots = createInitialQuickItemSlots();
  assert.equal(slots.length, 4);
  assert.equal(slots[0].itemId, 'kukri');
  assert.equal(slots[0].count, 5);
  assert.equal(slots[1].itemId, 'starlight_shard');
  assert.equal(slots[2].itemId, 'warming_stone');
  assert.equal(slots[3].itemId, 'exalted_flesh');

  // Wrap-around cycling forward and backward across 4 slots
  assert.equal(cycleQuickItemSlot(0, 1, 4), 1);
  assert.equal(cycleQuickItemSlot(3, 1, 4), 0);
  assert.equal(cycleQuickItemSlot(0, -1, 4), 3);

  // Depleting Warming Stone (slot 2 starts at 2) down to 0
  const use1 = consumeQuickItemAtSlot(slots, 2);
  assert.equal(use1.consumedItemId, 'warming_stone');
  assert.equal(use1.remainingCount, 1);
  const use2 = consumeQuickItemAtSlot(use1.slots, 2);
  assert.equal(use2.consumedItemId, 'warming_stone');
  assert.equal(use2.remainingCount, 0);
  const useEmpty = consumeQuickItemAtSlot(use2.slots, 2);
  assert.equal(useEmpty.consumedItemId, null);
  assert.equal(useEmpty.remainingCount, 0);

  // Looting a Boiled Crab replaces the depleted slot cleanly
  const lootedCrab = addQuickItemToSlots(useEmpty.slots, 'boiled_crab', 2, 0);
  assert.equal(lootedCrab.targetSlotIndex, 2);
  assert.equal(lootedCrab.slots[2].itemId, 'boiled_crab');
  assert.equal(lootedCrab.slots[2].count, 2);

  // Looting more Kukris stacks up to maxStack (8)
  const lootedKukri = addQuickItemToSlots(lootedCrab.slots, 'kukri', 6, 0);
  assert.equal(lootedKukri.targetSlotIndex, 0);
  assert.equal(lootedKukri.slots[0].count, 8);

  // Restocking at Grace refills depleted slots up to starterCount without reducing over-capped stacks
  const depletedAll = useEmpty.slots.map((s) => ({ ...s, count: 0 }));
  const restocked = restockQuickItemSlots(depletedAll);
  assert.equal(restocked.restockedAny, true);
  assert.equal(restocked.slots[0].count, 5);
  assert.equal(restocked.slots[2].count, 2);

  // Hand slot cycling (R1->R2->R3->R1 and L1->L2->L3->L1)
  assert.equal(cycleHandSlot(0, 1, 3), 1);
  assert.equal(cycleHandSlot(1, 1, 3), 2);
  assert.equal(cycleHandSlot(2, 1, 3), 0);
  assert.equal(cycleHandSlot(0, -1, 3), 2);
});






