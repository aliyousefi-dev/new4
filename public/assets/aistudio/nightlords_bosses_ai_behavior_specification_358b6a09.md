# Elden Ring: Nightreign — Complete Nightlord Bosses & AI Specification (2D Pixel-Art Implementation)

This document defines all **10 Nightlord Bosses** from *Elden Ring: Nightreign* (8 Base Game Nightlords + 2 DLC Nightlords from *The Forsaken Hollows*). Each entry includes visual/sprite direction, movement patterns, phase transitions, core attack animations, and pixel-art VFX cues for 2D top-down/isometric implementation.

---

## General Boss AI Architecture (For All Nightlords)
- **State Machine:** `IDLE` -> `APPROACH / REPOSITION` -> `TELEGRAPH` (Clear visual/audio warning before attacks) -> `ATTACK_ACTIVE` -> `RECOVERY` -> `PHASE_TRANSITION` -> `STAGGERED` -> `DEFEAT`.
- **Telegraphing Rule:** Every heavy or AoE attack must have a distinct 0.5s–1.2s anticipation animation (glowing weapon, stance crouch, ground indicator circle/line) so the player can dodge or deflect.
- **2-Phase System:** At **50% HP**, each Nightlord enters Phase 2 with an invulnerable transition animation, arena-wide visual shift, faster combo chains, and upgraded signature attacks.

---

## 1. Gladius, Beast of Night (Tricephalos)
- **Archetype:** Three-headed demonic wolf wielding a massive chained greatsword.
- **Visual & Sprite Direction:** Huge dark-furred three-headed hound with glowing ember eyes, dragging a colossal jagged blade attached by chains.
- **Movement Behavior:** Aggressive rushing, leaping lunges, and flanking dashes.
- **Key Animations & Attacks:**
  1. **Chain-Sword Sweep:** Swings the greatsword in a wide 180-degree arc with a fiery trail, followed by a chain-pull slam.
  2. **Triple Fire Breath:** All three heads rear back (telegraph) and sweep three diverging cones of dark flame across the arena.
  3. **Pack Split (Phase 2 Signature):** Splits into **three separate spectral/physical wolves** that encircle the player, coordinating staggered dash-bites before merging back with a shockwave slam.
  4. **Pounce & Maul:** Crouches low, leaps across the screen, and slams down with an AoE dust/fire burst.

---

## 2. Adel, Baron of Night (Gaping Jaw)
- **Archetype:** Colossal aberrant dragon/serpent-jawed monstrosity infused with gravity and purple lightning.
- **Visual & Sprite Direction:** Massive distorted draconic beast with an oversized, vertically splitting maw crackling with violet lightning.
- **Movement Behavior:** Heavy stomps, erratic lunges, and short-range teleport/charge bursts.
- **Key Animations & Attacks:**
  1. **Crushing Jaw Lunge:** Opens its massive vertical mouth wide (purple glow telegraph) and lunges forward; deals heavy grab/bite damage.
  2. **Gravity Slam & Lightning Eruption:** Slams its head/body into the floor, sending out radiating lines of purple lightning bolts.
  3. **Lightning Tornado (Phase 2 Signature):** Roars to summon a roaming violet storm vortex in the arena that pulls the player inward while firing random lightning strikes.
  4. **Tail Whip & Ground Bite:** Sweeps its tail behind it to punish players hugging its back, then snaps forward.

---

## 3. Gnoster, Wisdom of Night (Sentient Pest)
- **Archetype:** Dual-boss encounter consisting of a giant armored scorpion/beetle and a flying luminescent moth.
- **Visual & Sprite Direction:** Two distinct entities sharing a health pool: **Fortis** (heavy ground beetle/scorpion) and **Gnoster** (ethereal glowing moth hovering overhead).
- **Movement Behavior:** Asymmetric coordination—the beetle pressures in melee while the moth circles at range and rains magic.
- **Key Animations & Attacks:**
  1. **Beetle Charge & Slam:** The ground insect curls its armored shell and bull-rushes across the arena, ending with a ground-shattering pincer slam.
  2. **Poison Spores & Magic Rain:** The moth flutters high and drops glowing dust clouds (poison buildup) and homing arcane projectiles.
  3. **Symbiotic Merge / Laser Barrage (Phase 2 Signature):** The moth lands onto the beetle's back; together they fire sweeping beams of cosmic light while charging across the arena.
  4. **Burrow Ambush:** The beetle digs underground (dust trail indicator) and erupts beneath the player.

---

## 4. Maris, Fathom of Night (Augur)
- **Archetype:** Ethereal floating jellyfish/leviathan entity manipulating water, sleep mist, and floating projectiles.
- **Visual & Sprite Direction:** Translucent, bioluminescent deep-sea leviathan floating above the ground with trailing tentacles and pulsing core.
- **Movement Behavior:** Glides smoothly across the arena, keeping mid-range distance and summoning minions.
- **Key Animations & Attacks:**
  1. **Tentacle Lash & Tidal Wave:** Sweeps glowing tentacles horizontally, launching a slow-moving wave of water across the floor.
  2. **Jellyfish & Tentacle Summon:** Spawns smaller floating jellyfish bombs that drift toward the player and detonate on proximity.
  3. **Sleep Lullaby / Cosmic Tear (Phase 2 Signature):** Rises high and emits pulsing concentric rings that build up **Sleep** status; if not interrupted by ranged/heavy hits, triggers a massive arena-wide detonation.
  4. **Drop-Bomb Orbs:** Releases glowing water spheres that fall slowly and create expanding puddles.

---

## 5. Libra, Creature of Night (Equilibrious Beast)
- **Archetype:** Goat-headed demonic alchemist/demon wielding a golden staff and Madness (Frenzy) flames.
- **Visual & Sprite Direction:** Tall, horned satyr-like demon draped in tattered robes with golden scales/sigils and glowing yellow-orange Madness eyes.
- **Movement Behavior:** Calculated pacing, short teleports via golden sigils, alternating between staff melee and caster zoning.
- **Key Animations & Attacks:**
  1. **Sigil Teleport & Staff Smash:** Vanishes in a flash of golden light and reappears beside the player with an overhead staff slam.
  2. **Madness Sigil Turrets:** Summons floating golden glyphs around the arena that fire rapid yellow Madness beams after a brief charge.
  3. **False Blessing / Frenzy Overload (Phase 2 Signature):** Raises its scales and offers a "Deal" aura—periodically triggers Madness waves across the floor while entering a berserk melee combo state with explosive golden punches.
  4. **Ground Eruption Pillars:** Slams staff to summon delayed golden pillars beneath the player's position.

---

## 6. Fulghor, Champion of Nightglow (Darkdrift Knight)
- **Archetype:** Corrupted centaur knight wielding a twinblade/halberd and golden lightning/holy spears.
- **Visual & Sprite Direction:** Armored four-legged centaur warrior with a glowing golden-and-shadow left arm that morphs into a monstrous limb in Phase 2.
- **Movement Behavior:** High-speed galloping, sweeping drive-by slashes, and leaping spear dives.
- **Key Animations & Attacks:**
  1. **Galloping Twinblade Combo:** Charges past the player while spinning its twinblade in a multi-hit whirlwind.
  2. **Spear Rain Telegraph:** Thrusts its weapon skyward, spawning glowing ground circles where holy spears rain down after 1 second.
  3. **Darkdrift Shadow Arm (Phase 2 Signature):** Its severed/corrupted arm mutates into a giant shadow-tendril claw, performing wide sweeping slams and dark shockwaves.
  4. **Skyward Comet Dive:** Leaps out of frame, targets the player with a shrinking reticle, and crashes down in a golden-black explosion.

---

## 7. Caligo, Miasma of Night (Fissure in the Fog)
- **Archetype:** Colossal frost-breathing ancient dragon shrouded in freezing mist.
- **Visual & Sprite Direction:** Pale, crystalline ice dragon surrounded by swirling blizzard particles and frost armor plates.
- **Movement Behavior:** Sweeping wing-assisted dashes, aerial strafing runs, and heavy tail/claw sweeps.
- **Key Animations & Attacks:**
  1. **Frost Breath Cone:** Sweeps a freezing mist beam across the arena that leaves patches of **Frostbite** ice on the floor.
  2. **Wing Gust & Ice Shards:** Flaps massive wings to push the player back while launching a fan of razor-sharp icicles.
  3. **Blizzard Fog & Ceiling Icefall (Phase 2 Signature):** Covers the arena in thick white mist (reducing visibility), flies overhead, and drops massive exploding ice boulders across the map.
  4. **Tail Sweep & Frost Nova:** Spins 360 degrees with its tail, releasing a close-range frost explosion.

---

## 8. Heolstor, the Nightlord (Night Aspect — Final Boss)
- **Archetype:** The supreme Lord of Night—a tall, spectral humanoid swordsman wielding dual blades and cosmic/elemental rift magic.
- **Visual & Sprite Direction:** Towering, regal armored figure cloaked in starry void energy, wielding a glowing Moonlight-style greatsword and a secondary dark dagger.
- **Movement Behavior:** Relentless, fluid swordsmanship mixed with dimensional slashes and elemental infusions.
- **Key Animations & Attacks:**
  1. **Dimensional Rift Slash:** Slices the air to tear open a glowing purple-blue spatial rift that explodes along a line a moment later.
  2. **Four-Hit Moonlight Combo:** Fluid, sweeping greatsword strikes interspersed with fast dagger thrusts and wave projectiles.
  3. **Sky Tear / Elemental Infusion (Phase 2 Signature):** Plunges its sword into the sky, splitting the background into a cosmic nebula and infusing its attacks with rotating elemental shockwaves (Fire, Frost, Lightning, or Magic).
  4. **Void Meteor & Dash Execution:** Teleports mid-air, fires homing star shards, and dives down with a massive arena-wide shockwave ring.

---

## 9. Balancers [DLC: The Forsaken Hollows]
- **Archetype:** Synchronized twin angelic/valkyrie constructs wielding golden halberds and harmonic light beams.
- **Visual & Sprite Direction:** Seven-winged or twin armored seraphic warriors (Harmonia) moving in mirror symmetry with blinding white-gold halos.
- **Movement Behavior:** Coordinated flanking—one engages in melee while the other mirrors attacks from the opposite angle.
- **Key Animations & Attacks:**
  1. **Mirror Lunge:** Both entities dash simultaneously from opposite sides of the player, crossing blades in the center.
  2. **Harmonic Beam Cross:** Hover on opposite edges of the arena and sweep converging golden laser beams across the floor.
  3. **Ascendant Choir (Phase 2 Signature):** Merge their halos overhead, summoning phantom valkyrie dive-bombs in rhythmic waves across the arena.

---

## 10. Dreglord [DLC: The Forsaken Hollows]
- **Archetype:** Grotesque amalgamation of accumulated ash, corpses, and abyssal rot wielding a colossal twisted bone-cleaver.
- **Visual & Sprite Direction:** Towering, asymmetric mass of dark ash, skulls, and glowing crimson-black abyssal sludge (Straghess).
- **Movement Behavior:** Lumbering yet explosive—slow heavy steps interrupted by sudden, violent lunges and sludge eruptions.
- **Key Animations & Attacks:**
  1. **Colossal Cleaver Slam:** Raises its massive bone-cleaver with both hands and slams it down, creating a lingering trail of damaging abyssal sludge.
  2. **Ash Swarm Wave:** Releases a surging wave of crawling ash-spirits that track the player slowly.
  3. **Abyssal Maelstrom (Phase 2 Signature):** Tears open its chest cavity, firing rapid barrages of dark projectiles while erupting geysers of rot/abyssal fire across the arena.

---

## Implementation Prompt Instructions for Game AI
When implementing these bosses in the 2D pixel-art engine:
1. **Boss Roster & Selection:** Connect all 10 Nightlords to the **Roundtable Hold Expedition Table** so the player can select their target Nightlord before starting a run.
2. **Telegraph & Fairness:** Render clear pixel-art ground indicators (red/purple/gold lines and circles) during `TELEGRAPH` states so players can react with dodges (`Space`/`Shift`) or deflections.
3. **Phase 2 Triggers:** At `hp <= maxHp * 0.5`, trigger a brief boss roar animation, knock back nearby players safely, shift the boss's sprite tint/aura, and unlock Phase 2 attack patterns.
4. **Boss HUD:** Display the active Nightlord's full title and segmented health bar at the bottom of the screen during the final Night 3 boss fight.
```

این فایل هم توضیح کامل رفتارها، انیمیشن‌ها و فاز دوم هر ۱۰ باس (۸ باس اصلی + ۲ باس DLC) را دارد و هم در انتهای آن دستورالعمل اتصال به میز انتخاب در **Roundtable Hold** و سیستم مبارزات بازی‌ات گنجانده شده است.

می‌خواهی در مرحله بعدی فایل **Relicها** و سیستم **چیدمان و افکت‌های آن‌ها** را هم آماده کنم تا بازی‌ات از نظر محتوا کاملاً تکمیل شود؟