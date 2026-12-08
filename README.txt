22.15.25 update: added a user-controlled Update simulator button below Sandbox, plus a calculator footer button. No background update checks or automatic installation. Verified builds are downloaded from the dedicated simulator channel, tested in a new worker, and saved in IndexedDB for reload/offline use. Existing battles keep their engine. Use bundled simulator restores the installed fallback. Daily build tooling prepares downloadable artifacts without releasing or updating userscripts. See SIMULATOR_UPDATE_AUDIT.txt.

22.15.24 update: rebuilt the self-contained simulator from official Showdown commit 20923d4372e949f82e4ab10fd94eb45238ecf42d. Current Champions roster includes Porygon-Z without explicit unbans. Added a reproducible updater and optional daily build/test/release workflow, with releases skipped when simulator/data inputs are unchanged. Legacy engine archive download is no longer used. See SIMULATOR_UPDATE_AUDIT.txt.

22.15.23 update: reduced imported-format search overhead. Challenge rules are parsed once per search/render pass instead of once per Pokemon row, and normalized format IDs use a bounded cache. Server metadata and rule edits are reread on the next search. Full results matched across 30 before/after comparisons; real WebKit STABmons filters and Champions AAA editor regressions passed. See CHAMPIONS_PERFORMANCE_AUDIT.txt.

22.15.22 update: fixed Pokemon move-filter searches in STABmons crashing on Zygarde-Complete. Multiple source formes are now resolved individually; invalid source references are ignored before accessing the modded Dex. Retains Champions-only type sources, native restricted moves and banned-move filtering. Focused actual Knock Off chip and restricted-move checks added.

22.15.21 update: imported challenge codes resolve inherited BH obtainability rules. The tested Champions OU + Balanced Hackmons code unlocks available non-native moves and abilities, permits manual starting formes without forced stones, and allows gender selection without Obtainable Misc. Explicitly restoring obtainability clauses restores editor restrictions. Nonexistent availability restrictions and BH bans remain enforced; tier display is unchanged. Native validator, Chrome/WebKit import/edit/save checks, Champions AAA and Custom Game regressions passed. See INHERITED_BH_AUDIT.txt.

22.15.20 update: improved Champions challenge-code support using the selected Champions base game and explicit custom rules. Fixes default level 5 being inferred from text inside long codes, inherits Champions rules/value clauses, calculates SP stats with native Champions formulas (including Level Clause Mod), retains the Champions Dex after stale-generation repair, and uses SP labels in the editor. Native Champions Megas use the correct selectable-form roster. STABmons uses available Champions type sources, honoring explicit unbans. Pre-Mega Speed and optimizer species overrides use Champions SP mechanics. Exact supplied AAA code tested in the builder and native validator. No OM presets added; calculator modules unchanged. See CHAMPIONS_CODES_AUDIT.txt.

22.15.19 update: Mix and Mega item-search sort buttons align with preview columns on mobile. Removed the independently wrapping mobile header and account for Showdown's scaled layout when positioning/sizing each button. Stone previews retain the existing ability when a battle-only input has no replacement ability, including illegal Champions + Mix and Mega inputs. Uses the same fallback for ability sorting. No Stats editor layout change. WebKit geometry checks passed at 320/390/600/1200 px.

22.15.18 update: calculator weather and terrain persist when switching to ordinary Pokemon. Prevents clearing manually selected Rain and reverting a departing setter's terrain to an older selection. Unchanged setting abilities do not replay after item/stat refreshes; genuinely new Pokemon/abilities still set their field. Strong weather retains native departure/priority behavior. Chrome/WebKit field-persistence checks and the focused strong-weather regression passed.

22.15.17 update: aligned pooled ability activation controls with the normal calculator label/input columns. Row now reads Switch-in followed by ability-name checkboxes, using normal text size. Beads of Ruin investigation: primary, innate Pokebilities and shared sources all changed special damage and appeared in descriptions in Chrome/WebKit; physical damage was unchanged as expected. The reported failing configuration is not yet reproduced; no Beads mechanics fix is claimed.

22.15.16 update: charging attacks execute native charging effects before the calculated strike. Fixes missing Meteor Beam/Electro Shot Special Attack boosts and Skull Bash Defense boosts with Full Potential; respects Simple, Contrary, stage limits, rain, Power Herb and Unburden. Beat Up resets its consumed participant list between RNG trials, fixing a calculator crash. Focused move comparisons and browser result-switching checks passed. See CHARGE_MOVES_AUDIT.txt.

22.15.15 update: added independent activation checkboxes for pooled switch-in abilities in Gen 9 Pokebilities and Shared Power (Intimidate, Download, Intrepid Sword, Dauntless Shield, Slow Start and Teraform Zero). Disabling a trigger suppresses its native Start/SwitchIn callback while retaining the ability. Primary abilities retain their native checkbox; snapshots read its actual state rather than the last pooled ability query. Confirmed Salamence vs Mirror Armor Corviknight in Chrome/WebKit, including damage, description, repeated toggles and shared abilities.

22.15.14 update: removed the broad <=1100px calculator layout override, restoring native panel/result layout. Typing-changing OMs explicitly show Pokemon types even when unchanged; Revelationmons/The Card Game show move types and Type Split/Category Swap show move categories even when unchanged. Godly Gift descriptions add [N Base Stat] beside the relevant attacking/defending/HP stat, following Body Press, Psyshock, Foul Play, Full Potential and No Holds Barred stat selection. Retains copy-only Show format suffix. Focused description checks, existing quick OM regression suite and real WebKit phone/God controls passed.

22.15.13 update: sandbox species and ability edits refresh native Pokebilities pools and active ability effects, Shared Power donor caches, and Mix and Mega original-species metadata. Preserves selected AAA abilities, ordinary edit battle state, and visited-donor restrictions. Verified Ceruledge -> Orthworm through the native Teams editor in Chrome and WebKit. Added Ghost-filter coverage for Aegislash-Blade and Mimikyu-Busted; both classify and render as Illegal in the tested NatDex PokeAAA format. See SANDBOX_OM_AUDIT.txt.

22.15.12 update: fixed recursive weather/ability attribution causing Weather Ball stack overflows with Primordial Sea and Desolate Land. The field now reflects the simulator-resolved strong weather, so Snow Warning cannot leave Snow selected over active Heavy Rain. Preserve strong weather when no ordinary weather is requested; use the native Snowscape ID for Snow. Apply editable base power before native ModifyMove callbacks so Weather Ball/Terrain Pulse retain doubling, and execute native weather move-blocking checks for Heavy Rain/Harsh Sunshine. Descriptions read resolved weather. Added focused numerical and Chrome/WebKit interaction coverage. See WEATHER_AUDIT.txt.

22.15.11 update: /dt metadata matches native Showdown detail-line formatting: small text, gray field labels, native spaced separators, normal weight text and native BP emphasis. Removed the oversized paragraph spacing. Modified values are retained; compact Data Preview still omits metadata. Verified renderer and command output in Chrome and WebKit.

22.15.10 update: temporary battle-only formes that Showdown omits from its selectable roster stay in Illegal results instead of inheriting eligibility from a legal base Pokemon. Covers Castform weather formes, Wishiwashi-School, Cramorant-Gulping/Gorging, Ogerpon Tera formes and similar entries. Uses the native unrestricted roster so valid listed transformations retain their normal classification. Custom Game, explicit unbans and removal of Obtainable Formes remain supported.

22.15.9 update: /stealteam and /steal insert at the top, and repeated copies update/move the same team to the top. Self copies use the full private roster, including unrevealed moves, items and Pokemon. Published open team sheets are read directly from their original packed data. Other opponents still use only known public information. Failed saves restore team contents and order.

22.15.8 update: extended release audit and calculator fixes. Corrected Analytic/Payback/Fishious Rend/Bolt Beak turn order, switching-state handling, ability activation checkboxes, Nature Power called attacks, edited Rage Fist base power, and the empty ability dropdown silently restoring native abilities. Hidden accessibility instructions no longer widen the mobile document. See EXTENDED_AUDIT.txt for validation and limits.

22.15.7 update: automatic Data Preview and /dp team/target cards show only the compact Pokemon row (typing, abilities and stats). Extra dex metadata is omitted. /dt retains its full metadata. Preview renderer and /dt browser checks passed.

22.15.6 update: fixed NatDex forme classification and the default Banned section. Reference pools use native, undecorated format data; imported NatDex rules use the proper NatDex pool. Intrinsic illegality is checked before bans. Legal Megas retain full rows; unavailable boss formes stay Illegal. G-Max variants and Custom cosmetic placeholders are hidden from ordinary listings. Bans are restored for blank searches and classified after final native text-search bucketing. Server replies rebuild relevant searches, clear stale profiles, and leave unrelated searches alone. See FORME_LEGALITY_AUDIT.txt.

22.15.5 update: added Mega Pokemon search tag with negation and typed-search support. Release smoke checks passed; see RELEASE_SMOKE.txt for scope and measurements.

22.15.4 update: bypass duplicate legacy ability attribution in Gen 9 Shared Power/Pokébilities, keep bounded snapshot caches across refreshes, coalesce queued refreshes, cache descriptions/button measurements, and run lighter attribution probes. Format/rule callbacks are excluded from battle-effect attribution at the source. Copy uses one formatter: abbreviated [SP + TS] tags appear only when Show format is checked, never on the visible calculation. WebKit benchmark with 18 shared abilities: first refresh 235 ms -> 96 ms; unchanged refreshes about 60 ms -> 13 ms. These are local measurements. Focused calculator, clipboard, move-switching, and format-hook regression checks passed.

22.15.3 update: exclude failed Dex lookups from ability lists and avoid creating them during move-rule classification. Add Native abilities at the top for Pokébilities and PokéAAA. Battle-only transformations require at least one legal starting forme when Obtainable Formes applies; Ultra Necrozma is banned by technicality if both Dawn Wings and Dusk Mane are unavailable. Focused ability-picker and transformation cases passed in WebKit; 13 existing regression scenarios passed.

22.15.2 update: Pokémon ability filters keep native and specific OM-granted abilities in AAA/PokéAAA and unrestricted-ability formats. Universal ability eligibility remains in the ability picker. Verified in WebKit for AAA, PokéAAA, and !Obtainable Abilities.

22.15.1 update: ability and item descriptions now verify actual result changes instead of treating simulator queries as contributors. Contributor names use a stable order. Show format above the move results remembers its setting and controls the copied format suffix. Focused calculator and WebKit clipboard/reload checks passed.

Pokémon Showdown Teambuilder QOL — 22.15.0

22.15.0 CLEAR ALL, CONTRIBUTOR DESCRIPTIONS AND CUSTOM GAME SEARCH
Clear All is available next to Everything in the Shared Power suggestions and
Sharing is Caring item selector. It removes the entire shared list in one
operation, keeps the Pokemon's own ability/item, and recalculates immediately.

Descriptions now collect startup boosts before the simulator begins, direct
and single-event modifier returns, mutations of the move in any argument,
positive ability/item dependencies used inside damage callbacks, suppression,
held/shared items, screens/conditions, weather/terrain and residual sources.
Suppressed abilities no longer inherit stale native labels. Explicit kernel
paths cover burn, grounding/immunity, Ability Shield and hazard-blocking boots.
Zero-damage immunity descriptions bypass the native formatter's invalid KO
estimate. Mod abbreviations remain clipboard-only, and stat deltas stay hidden.
Native berry use is evaluated with restored state for every random roll, so
Unnerve/Ripen and consumption callbacks affect damage without leaking into
subsequent trials. All 16 outcomes are retained and sorted for valid ranges.

Type custom or custom game in Pokemon or move search, then choose Custom Game.
The removable chip expands that search to every entry up to the team's
current generation, including unavailable formes and special Z/Max/LGPE moves.
Other filters can narrow this pool. Removing the chip restores the ordinary
pool/legality display. The team format and saved sets are not changed by it.
Native Illegal sections can still show unavailable entries after it is removed.

Validation: 94 automated check groups, 653 additional contributor-audit
calculations, repeated mouse/touch result selections in Chrome/WebKit, filter
restoration, Clear All after Everything, mobile width and idle checks.

Tests: npm test; npm run test:everything; npm run test:custom-game;
npm run test:interactions; npm run test:filters. Browser checks use Chrome and
mobile-touch WebKit; physical Safari/Userscripts remains untested.

22.14.0 RELEVANT EFFECTS AND EVERYTHING
Descriptions now observe direct modifier returns and move/boost mutations,
not only chainModify calls. This includes Adaptability's STAB replacement.
Only handlers that actually change a relevant value are added by this trace.
Gen 9 Shared Power alone uses the native simulator path as well as mashups.

Shared Power's ability suggestions and Sharing is Caring's item selector now
include Everything. It adds the whole eligible generation-filtered list in one
operation, merges with existing selections, and avoids duplicates. Manually
chosen effects remain removable; individual negative choices remain available.
Abilities with negative simulator ratings are excluded, along with Neutralizing
Gas, No Ability, Truant, Slow Start, Defeatist, Stall, Klutz, Normalize, Color
Change, Wimp Out and Emergency Exit. Items excluded: Flame Orb, Toxic Orb,
Sticky Barb, Black Sludge, Iron Ball, Lagging Tail, Full Incense, Ring Target,
Macho Brace and the six Power training items. Conditional tradeoffs such as
Life Orb or choice items remain eligible. These pools currently contain 300
abilities and 525 items for Gen 9; conflicting effects follow simulator order.

Overflow can make later random rolls smaller than earlier ones. All 16 values
are now sorted before the calculator reads their endpoints, so the displayed
range uses the true minimum and maximum without losing probability outcomes.
Existing copied-only mod suffix formatting remains unchanged.
Run npm run test:everything for the actual selector/clipboard/layout checks.

22.13.2 RUIN ABILITY FIX
Fixed a crash after damage calculation when the stat summary called ModifyDef
without a move, causing Sword of Ruin to read ruinedDef from null. Stat sums
now use boosted values before move-specific modifiers, matching NHB's order.
Full Potential's description-stat selection supplies the actual move context.
Damage still uses the native format's ability modifiers. Tests cover all four
Ruin abilities, physical/special/status moves, field flags and repeated UI move
selection in Chrome and mobile-touch WebKit. Run npm run test:ruin.

22.13.1 DESCRIPTION FORMATTING
Stat-changing OMs no longer print base-stat values or deltas. Changed typings
appear only when different from the base species. Cross Evolution and Frantic
Fusions identify their donors as (CE: name) and (Fusion: name).
Changed move categories/types use separate parentheses, e.g. (Special)(Grass).
Category Swap relies on the attacking-stat prefix. Shared items and relevant
abilities appear before the Pokemon name. Passive Aggressive status and hazard
types appear with the residual source rather than alongside the Pokemon name.
The active-mod abbreviation suffix is omitted from the on-page result and
appended when clicking the result to copy it. The native copy tooltip remains.
Small-window credits use less top/bottom padding. Damage mechanics are unchanged.

22.13.0 TYPES, WEIGHTS AND DESCRIPTIONS
Adds The Card Game (TCG / Trading Card Game) and Type Split to the calculator.
TCG uses Showdown's complete ten-type chart, Fairy -> Psychic conversion,
airborne Normal mechanics and native move/ability/item modifications. Its
chart is also used by weakness/resistance filters, coverage and local commands.
Type Split classifies the final move type after earlier type-changing effects,
while preserving moves such as Body Press and Psyshock's stat overrides.
Cross Evolution and Frantic Fusions gray each other out in both directions.
TCG also follows the existing restriction against combining distinct base mods.

Modified /dt cards include generation, height, weight and Low Kick/Grass Knot
power, color, egg groups, gender and evolution details. Explicit command aliases
include /dt garchomp, tcg and /dt garchomp, typesplit. Mix and Mega and Cross
Evolution weight changes reach both the preview and calculator mechanics.

Every OM result ends with its active-mod abbreviations. Contextual descriptions
include unnatural typing, relevant stat/donor changes, transformed move types
and categories, inherited damage-modifying abilities/items, and effect sources.
Tera Override move notes appear only when it changes the selected result.
CALCULATOR_EXAMPLES.txt contains actual rendered examples for all 26 OMs.
Source modules include calc-descriptions.js; build:addon bundles them into the
single installable userscript. Previous result-selection/idle/filter fixes remain.

Validation includes 70 automated check groups, all 100 TCG type-chart matchups,
native command routing, changed weights, reversible type/category controls,
446 top-result selections across 34 setups per engine (892 total in Chrome
and mobile-touch WebKit), and responsive layouts at 1440/768/390 px. Physical Safari/Userscripts
remains untested.
See verification/ for browser logs, descriptions and screenshots.

22.12.3 CALCULATOR INTERACTIONS
Reproduced the frozen top result with Inverse, Leftovers and a weak damaging
move. The adapter accumulated simulator log lines while evaluating many
hypothetical end-of-turn branches. Showdown's unsent-line guard eventually
threw "Infinite loop", so the selected radio changed but the header stayed
on the old result. Status moves bypassed that path. Each branch now restores
its simulation state and discards its output; the guard itself is unchanged.
Repeated residual states and completed KO checks are memoized with limits.
Fainting branches restore stats, ability activity, Tera, field effects and
side faint counters. No trial output is sent anywhere.

Queued calculations and late OM-data responses now respect a newer explicit
move-button click. Manual category and zero-power edits are applied in the
advanced simulator path. Tiny positive KO chances no longer display as 0%.

npm run test:interactions performs mouse/touch checks in Chrome and WebKit.
It covers all 21 added OMs, the native baseline and three built-in OMs, and
six combinations (31 setups per engine). It asserts selected buttons, move
names, damage ranges and rolls through 407 top-button clicks per engine,
including both Pokemon, status moves, Leftovers, burn, toxic/Black Sludge,
donor/item controls and manual move edits. A delayed data response checks
that a user selection is retained. These checks are also in test:browser.
Physical Safari/Userscripts-app interaction is still not claimed.

22.12.2 FILTER PERFORMANCE
Weak/Resists/Neutral previously rebuilt format banlists and inherited rules
for each Pokemon result, on every query. Search/render calls now share one
short-lived context for rules, mods and type matchups. Pokemon sharing a type
pair also share its matchup check within the update. The entire context is
released afterwards, including on errors; format changes and new server
banlists are read on the next search. Filters retain the same results.
Typemons comparison in local WebKit: Weak Ice median 64 -> 11 ms; Resists Fire
63 -> 10 ms; combined Weak Ice + Resists Fire 75 -> 9 ms. These are local
engine measurements, not measurements from a physical iPhone/Safari session.
Repeated searches, clearing, format changes and idle updates have regression
coverage in Chrome and WebKit. Run npm run test:filters for those checks.

22.12.1 CALCULATOR FIX
Stops a feedback loop caused by listening to result-button changes as if they
were editable inputs. Calculations and Pokemon input snapshots now stop when
the calculator is idle. Also reapplies our stat modifiers after native OM
changes and preserves abilities while reading native stat baselines.
Browser regressions cover document-start and late script injection, idle
startup, selecting results, Tier Shift/Flipped, Cross Evolution/Tier Shift,
Forte item choices, stable option counts, EV edits and species changes.

22.12.0 MERGE
Uses the supplied 22.11.1 script as the current base, with this chat's
teambuilder and calculator changes carried forward from 21.13.0. Originals
have not been changed. Retains the current userscript grants/page wrapper,
verified simulator resource download and cache, sandbox Worker extensions,
authenticated invitations, challenge editor rules, and search improvements.
The calculator now obtains its simulator through the same resource loader.

Includes multi-OM calculator selection and compatibility checks; Cross
Evolution, Inverse, Bonus Type, Full Potential, No Holds Barred, Passive
Aggressive, Fortemons, Sharing is Caring and Tera Override; Revelationmons
and Re-Evolution fixes; native-style buttons, relevant compact effect-type
controls, aligned donor and shared-item dropdowns, and responsive layout.
Keeps existing OMs. Includes Card Game/Type Split/Bonus Type builder entries,
expanded Custom Game choices, imported unobtainable formes under Illegal,
banned-ability strikethrough, and Inverse weakness/resistance searches.
Bio-Mech-Mons remains deferred as requested. Random secondary move effects
are excluded from deterministic damage ranges. Script-based OMs with different
Showdown base mods cannot be selected together. Calculator mechanics additions
use Gen 9; existing controls retain their previous generation support.

DEVELOPMENT
npm test runs simulator, client, teambuilder and calculator checks.
npm run test:browser uses installed Google Chrome (or CHROME_PATH) and the
live calculator page. Both require network access on an uncached first run.
npm run build:addon synchronizes src modules into the standalone userscript.
Tests execute the exact embedded simulator and verify its source SHA-256.
npm run update:simulator rebuilds from current official source; --ref accepts
an exact commit and --bump increments the patch version when inputs change.
Verification logs and Chrome screenshots are in verification/.
Live account-to-account invitation delivery and physical Safari/mobile
interaction were not tested as part of this merge.

INSTALL
Replace your existing script with showdown-teambuilder.user.js and reload
Showdown. Keep one copy enabled. The same file supports Tampermonkey and the
Safari Userscripts app; no companion script is installed.
On iPhone/iPad, save the file in the folder selected in Userscripts, open its
Safari extension popup so it detects the updated file, and reload Showdown.
Userscripts must already be enabled and allowed on the Showdown site.

SIMULATOR LOADING
The simulator is included in this userscript. It is decompressed only when a
local Worker is needed, and no old release archive is fetched. Updating the
installed userscript updates the engine and data together. Modern Safari with
DecompressionStream support is required (iOS 16.4+).

USER-CONTROLLED SIMULATOR UPDATES
Click Update simulator below Sandbox on Showdown, or in the calculator footer.
The click checks the dedicated simulator-channel manifest. No check happens
at startup or on a timer. A newer compatible build is checked by SHA-256 and
started in a test worker before being selected. IndexedDB stores the downloaded
build; localStorage stores its selection. Reloads restore the chosen build
without a network check. Failed checks/downloads retain the current simulator.
Use bundled simulator restores the installed fallback. Existing battle workers
are never replaced. The selection is local to that browser/site; the calculator
has its own update button because it runs on a different origin.

BUILD CHANNEL
.github/workflows/build-simulator.yml runs on main and checks/builds official
Showdown source daily using the tooling on simulator-channel. It tests the
candidate, publishes simulator/engine.gz and an exact-commit manifest to that
branch, and leaves installed scripts and userscript releases alone. When the
compiled inputs are unchanged, the downloadable build stays unchanged.
The channel includes source and focused regression checks for reproducibility.
Custom challenge-code bans/unbans stay explicit. This feature updates local
simulation; Showdown’s server validates online challenges independently.

TYPE COMMAND (SANDBOX ONLY)
/set type 1 opp fire flying ice dark
Sets the opponent's original team slot 1 to all four listed types.
The number refers to the original team order, not the current active position.

/set type water fairy
Sets your active Pokemon's types. A slot and me/opp are optional.
Spaces, slashes and commas separate types; duplicate types are combined.
Bench Pokemon can also be edited. Overrides persist through switches and saved
battle restoration. They affect actual type effectiveness, immunity and STAB.
Normal Terastallization still determines effective typing while Terastallized.

/set type 1 opp reset
Removes that Pokemon's override and restores its current species' normal types.
Unknown types and invalid team slots are rejected before any edits are made.
Species data and the opponent's other Pokemon are not changed.

PHAZE POKEMON FILTER
Type phaze and select its suggestion to find Pokemon that can learn a forced-
switching move (Roar, Whirlwind, Dragon Tail, Circle Throw, or other moves with
the forceSwitch effect). !phaze excludes them. This uses the existing move-
legality and OM-aware filter logic and also supports Cross Evolution searches.
Phazing / forceswitch are aliases. Yawn and self-switching moves are not phazing.

CONVERGENCE MEGAMONS BANLIST LOADING
The named format has a small local starting snapshot, so its Banned header and
Manaphy ban apply before the server response arrives. No simulator download is
needed for this metadata. The current public server response was checked on
2026-11-21 and matches the bundled starting rules. Verified server replies
replace the starting snapshot, including later unbans. Explicit custom rules
continue to apply afterward. Native unavailable Pokemon retain Illegal labels.
A missed unverified format request is retried after 30 seconds during subsequent
lookups, with a limit of three attempts per page session. Format-name matching
handles registered aliases among multiple pending requests.

OR FILTER GROUPS
Type dragon | grass in Pokemon search and press Enter (or select the OR row).
It becomes a single removable (Dragon | Grass) chip. Other chips remain AND
conditions, e.g. that chip plus Recovery requires recovery and either type.
The same syntax works in move search: technician | multihit. Per-branch negation
is supported, e.g. fire | !physical in move search.

A leading pipe appends to the previous chip: after Dragon, type | grass and
press Enter. Adding another | water extends that group. Removal uses the normal
x button or Backspace in an empty input. No Pokemon/team set is selected by
accepting an OR row. Incomplete expressions stay as suggestions, not filters.
Groups allow 2-8 different alternatives; mode selectors such as National Dex
and Full List remain separate chips. The group contains alternatives, with
no extra AND operators or nested parentheses inside an individual branch.
Existing OM typing/abilities, move providers and Cross Evolution pair views
are used when evaluating OR branches.

MOVE FILTERS
multihit selects moves with fixed or variable hit counts above one.
technician selects damaging moves with listed base power from 1 to 60 per hit,
excluding fixed damage. This is a listed-power search; conditional power can
differ in battle (for example, Low Kick has no listed positive base power).
!multihit and !technician negate these filters. Existing type/category and
other move filters can be combined with either.

DATA PREVIEW
Godly Gift previews retain the team roster, donor and receiver slot. Automatic
switch-in cards, /dp team and known /dp Pokemon targets use the same context.
Unknown roster entries keep their positions; temporary boosts and Tera do not
change this format-data preview. Fusion nicknames are also retained for team
previews. Automatic cards refresh when full format rules finish loading.

SILENT VERSION CHECK AND INVITATIONS
22.11.1 restores the incoming "Player wants to battle!" heading on the first
native challenge render and keeps the challenger display name on refresh.

/versioncheck username reads versions reported by that player's connected
script inboxes. In their PM, /versioncheck automatically targets that player.
The lookup sends no request to their browser and no Showdown PM. The command
remains absent from modhelp. Versions are self-reported, not an integrity check.
Unknown means no supported inbox is connected, not proof of no installed script.

Sandbox invitations also use the relay exclusively, while retaining Showdown's
normal challenge card, team selector, Accept/Reject and native battle controls.
Both players need 22.11.0 or newer for this silent invitation system. Older or
unavailable scripts produce a local error; there is no PM fallback. Old releases
still send their old PM probes/invitations until those installations are updated.
Different later script versions can use compatible battle capabilities; peers
never download or execute one another's userscript.

The inbox verifies your existing Showdown identity using a signed login proof.
The relay retains usernames and reported versions while inboxes are connected.
It does not send version queries to recipients, and it does not log battle data.
No extra script or manual relay setup is required. Replace the script and reload.

VALIDATED SILENT PATH
Actual isolated browser recipients, including a browser with no userscript,
receive zero Showdown messages/PM windows/notices from version checks or failed
invitations. Two scripted native clients accept invitations and play through
preview, turns, timers, rewind and rematch. Relay tests reject forged identity
proofs and confirm version queries send zero packets to the target.

SEARCH HEADER PRESERVATION
Populated native move sections keep their original headings, including Usually
useless moves and Sketched moves. Only truly empty sections are hidden.
Mix and Mega item sorting preserves its item sections and notices.

TYPED POKEMON SEARCH HEADERS
The final native search pass now reapplies Pokemon legality sections while
typing, including exact names and shortened searches such as zac. Banned
Zacian-Crowned retains its Banned header and native match highlighting.

ZERO-DEFENSE OVERFLOW FIX
Overflowed zero Defense / Special Defense now use the simulator integer damage
calculation instead of being treated as Defense 1. Normal nonzero calculations
continue through the installed calculator. Fixed damage remains fixed damage.
Native simulator comparisons cover Earthquake, critical hits, special attacks,
Psystrike, Wonder Room, Power Trick, defensive abilities and fixed damage.
Overflow Stat Mod must be off to reproduce the zero-stat mechanic; with the
mod enabled the stat is capped before nature multiplication.
The included fallback uses upstream damage-calc Gen 7-9 mechanics, with only
the zero-defense guard and division-by-zero result changed.

VALIDATION
Regression checks include the actual simulator and native Showdown renderer,
multi-type effectiveness/immunity, original slots, bench edits, switches, reset,
save/reload, no-GM page startup, verified lazy download/cache recovery and the
existing Tampermonkey path. An isolated mobile-sized Chromium browser starts
the actual engine from a cross-origin fixture and then from cache while offline.
The published raw file's checksum and CORS header were verified separately;
a direct remote Chromium fetch timed out in this environment.
The physical iPhone/Safari Userscripts app has not been tested here.

QUICK VALIDATION
npm test now runs the focused smoke checks and skips bulk-pool/catalog stress
tests. npm run test:full retains the complete automated suite; npm run
test:browser:full retains the full browser matrix. Browser suites are optional
and should be selected for the changed feature. No further suite was run just
to change these test command defaults.

Multihit trials restore their complete Pokemon state between RNG samples and
retain the selected full hit count for overkill calculations. Native PrepareHit
callbacks now execute, including Parental Bond, with between-hit modifiers.
