# Let's Fish gameplay parity plan

This document is the implementation contract for bringing Рыбное место closer to the gameplay structure of Let's Fish while retaining original art, names, interface, economy balance, and code.

## Product boundary

Reproduce gameplay principles and player-facing systems, not proprietary source code, assets, exact text, or undocumented internal formulas. Where the original game's exact rule is not publicly documented, implement a clearly defined equivalent and tune it through playtests.

## Verified reference rules

The following are supported by the official Let's Fish Help Center and store listing:

- Float fishing requires a rod, line, hook, reel, and bait. A cast is unavailable if an essential piece is missing.
- Fisheries restrict which rod families can be used: float, spinning, or sea.
- Fish species have bait preferences; the Fish Summary is the in-game source for recommended bait.
- Tackle must be balanced. A weak hook, rod, or line can limit the catch or fail under a strong fish.
- The store separates float, spinning, and sea equipment, vehicles, bonuses, chests, and magazines.
- The main interface provides tackle/inventory, fish album, task journal, daily quests, map/fisheries, competitions, challenges, tournaments, rankings, clubs, and store access.
- Fish knowledge improves individual species and can grant passive fishing bonuses. Fishery knowledge can unlock fish-specific bonus-set slots.
- Tournaments can specify a fish species and rod family; results reward the biggest eligible fish.
- Automatic fishing is a later progression feature that requires an unlock, auto reels, a selected tackle setup, and optional filters/bonuses.

Official reference pages:
- Game interface: https://tensquaregames.helpshift.com/hc/en/4-let-s-fish/faq/134-game-interface-overview/
- Float fishing: https://tensquaregames.helpshift.com/hc/en/4-let-s-fish/faq/126-float-rod-fishing-%E2%80%93-how-it-works-1754056836/
- Equipment checks: https://tensquaregames.helpshift.com/hc/en/4-let-s-fish/faq/132-can-t-catch-the-fish-you-want-here-s-what-to-check/
- Store categories: https://tensquaregames.helpshift.com/hc/en/4-let-s-fish/faq/174-the-store-in-let-s-fish-1754055917/
- Fish knowledge: https://tensquaregames.helpshift.com/hc/en/4-let-s-fish/faq/124-knowledge-points-fish-training-1754990080/
- Fishery knowledge: https://tensquaregames.helpshift.com/hc/en/4-let-s-fish/faq/331-fishery-knowledge-sets-%E2%80%93-how-it-works-1754057452/
- Tournaments: https://tensquaregames.helpshift.com/hc/en/4-let-s-fish/faq/154-tournament-rules-1754057260/
- Automatic fishing: https://tensquaregames.helpshift.com/hc/en/4-let-s-fish/faq/125-automatic-fishing-%E2%80%93-your-hands-free-fishing-assistant-1754056768/

## Target player loop

1. Choose a fishery from the world map. Its water type, permitted rod families, fish population, level/access requirement, and environmental conditions are visible before travel.
2. Open tackle setup. Select a permitted rod family and balance rod, reel, line, hook, bait/lure, and optional groundbait. Show incompatibilities and weak links before casting.
3. Start a fishing session. The cast animation and landing behavior depend on the selected rod family and equipped rig.
4. Wait for a bite. Bite probability and wait time depend on species population, bait match, groundbait, time/weather modifiers, and equipment bonuses. Do not guarantee a catch merely because a timer ended; resolve a candidate bite from the fishery's valid species pool.
5. Respond to the bite using the correct action for the rod family (float strike, spinning hook/strike, sea fight start). A missed/late response can lose the opportunity.
6. Fight the fish. The fish has stamina, direction changes, runs, pauses, and surges. Player input and tackle quality influence line control. The display uses one clear fight gauge, not duplicate progress/tension bars. Rod bend, line angle, and fish movement respond to the same fight state.
7. Land the fish with a landing net when required/available, then show species, weight, rarity, XP, reward, records, and album/task progress.
8. Decide whether to keep/store or sell the catch. Stored fish count toward collection, records, contracts, and competitions.
9. Improve tackle, unlock fisheries, train fish knowledge, complete tasks, and repeat.

## Fishing families

### Float
- Rig: float rod, reel, line, hook, bait; optional float/weight/groundbait.
- Bite is shown through the float; player reacts to a bite window.
- Fight is controlled with timed pulls and line management. This is the first family to implement because the current game already has a float-rod scene.

### Spinning
- Rig: spinning rod, spinning reel, line, hook/leader, lure.
- Fishing is active: cast, retrieve/animate lure, vary retrieve rhythm, react to strike.
- Species are weighted by lure type, retrieve pattern, and fishery.

### Sea
- Rig: sea rod, sea reel, heavy line, hook/leader, bait or trolling lure.
- Longer/heavier fight profile, larger fish, greater importance of line/hook strength and landing equipment.

Do not expose a rod family at a fishery unless the fishery allows it. Do not silently use float mechanics for a spinning/sea rod.

## Tackle model

Each item has a family, tier, price, durability/condition where relevant, and meaningful stats:
- Rod: power, control, casting distance, permitted family.
- Reel: retrieve power/speed, drag/control.
- Line: breaking strength and stretch.
- Hook: size range and holding strength.
- Bait/lure: species attraction and family compatibility.
- Groundbait: attraction modifier for matching species, limited uses.
- Landing net: maximum fish weight / landing bonus.

The weakest relevant component constrains the setup. A premium rod must not erase a weak line or hook. Inventory ownership and currently equipped tackle are separate.

## Fish and fishery data

Every species record should eventually include:
- valid fisheries and rod families;
- preferred bait/lures and attraction weights;
- min/max weight by fishery, rarity, base value and XP;
- fight profile (stamina, run strength, surge frequency, direction-change behavior);
- tackle requirements (recommended rod power, line strength, hook strength);
- album/knowledge progression.

Every fishery should define:
- region, access level and travel/unlock requirement;
- water type and permitted rod families;
- available species with local weight ranges and encounter weights;
- environmental modifiers and optional fishery-specific tasks.

## Progression and meta systems

Build in this order:
1. Player XP/levels, coins, inventory, catch records, fish album.
2. Working equipment catalogue and loadout validation.
3. Fishery map, access rules, distinct local populations.
4. Daily tasks, contracts/market orders, achievements.
5. Fish knowledge and fishery knowledge/sets.
6. Bonuses, magazines, vehicles/travel and optional consumables.
7. Tournament scoring and asynchronous local leaderboards.
8. Clubs/duels only after persistent server-side player accounts exist.
9. Automatic fishing only as a late unlock; it must consume auto-reels and respect species/weight filters.

## Current repository gaps identified during audit

- The live float fight is currently based on a sine-wave marker and discrete button impulses; it is not a faithful, validated Let's Fish fight model.
- The active save schema stores a rod ID and a single generic bait count. Reels, lines, hooks, rod families, and individual bait types are not yet represented as equipped owned items.
- The shop visually lists categories for hooks, lines, spinning, trolling, nets, and other goods, but many are placeholders rather than working inventory/equipment.
- Cast currently consumes generic bait and then selects a random species from the fishery pool; species-specific bait requirements and missed-bite timing are not yet enforced.
- Fishery records currently contain region/level/species lists, but not a complete set of allowed rod families, water/season modifiers, or per-species tackle requirements.
- Tournaments, knowledge training, fishery sets, clubs, and automatic fishing are not implemented as complete systems.

## Implementation sequence and acceptance criteria

### Phase 1 — Core float fishing (first playable parity slice)
- Replace the current sine-wave/discrete-tap fight with a continuous, state-driven fish fight: changing fish runs, controlled player pulls, smooth movement, line stress, and rod bend all derive from one simulation snapshot.
- Implement a single fight gauge with a stable target/indicator model; no second progress/tension gauge.
- Add bite timing and a strike window; late/missed strike does not award a fish.
- Add first-class rod/reel/line/hook/bait equipment data and loadout validation.
- Add species-specific bait attraction for the initial fishery.
Acceptance: tests cover setup validation, bite hit/miss, light/medium/heavy fish, weak-line break, balanced tackle, and smooth delta-time-independent simulation. A browser test exercises the whole cast-to-catch/escape flow.

### Phase 2 — Real equipment and fishery compatibility
- Make each existing shop category functional, with owned/equipped states and prices.
- Restrict rod families by fishery and match fish pools/weights to each fishery.
- Make weak components affect maximum manageable fish weight and escape/break outcomes.
Acceptance: no invalid rig can cast; all listed products can be bought/equipped; switching fishery changes allowed setups and fish pool.

### Phase 3 — Spinning and sea fishing
- Implement separate input and fight loops for each rod family.
- Add lure selection/retrieve patterns and sea tackle.
Acceptance: the three families have meaningfully different play, not just renamed float rods.

### Phase 4 — Progression and collection
- Complete fish album, XP/levels, knowledge, fishery knowledge/sets, tasks, records, bonuses, magazines, and travel unlocks.
Acceptance: rewards and unlocks persist and can be earned through repeatable gameplay.

### Phase 5 — Competitive and automation systems
- Add tournaments/challenges with deterministic scoring and server-backed ranking when multiplayer is required.
- Add clubs/duels only with server-side validation.
- Add automatic fishing as a late talent unlock with consumable accounting and a results summary.
Acceptance: no client-only leaderboard or currency result is presented as authoritative multiplayer data.

## Implementation rules

- Preserve the existing right-side rod placement and leftward bend unless the user explicitly requests a change.
- Preserve the user's single-gauge requirement.
- Do not make unrelated art/layout changes while changing fishing rules.
- Keep old saves loadable; schema changes must include migration/defaults.
- Every gameplay change requires unit tests. Any change to cast/fight/result requires an end-to-end browser test.
- A green build/deploy confirms delivery only; it does not prove the feel matches Let's Fish. Report those separately.
