# JalalOnChain: Blockchain Climber handoff

Everything from the long build chat, so this chat can carry on alone.
The owner is Jak (JalalOnChain). Site: jalalonchain.com, repo JalalOnChain/jalalonchain, branch main, GitHub Pages.

## How Jak wants to work

- Short, direct answers. Times in IST.
- **Ask before every push to main.** Say what changed, wait for a yes, push, then confirm the "pages build and deployment" run went green.
- Show previews (screenshots) and confirm before building or sending new files.
- Accuracy first: test thoroughly before saying something is done.
- Text should sound human, and visuals shouldn't look AI-made.
- Don't make a release file until every requested change is done.

## Latest game update (live since 21 Dec, 12:36 IST)

- Hackers fire **EXPLOIT TX** packets from a hand-held device (it glows before firing). Dodge them, or shoot them down for +5.
- Hits per hacker steal 1/2/3 coins: Script Kiddie TRX, Phisher SOL, Fake Support ETH (1/1/2), Rug Puller TRX+SOL+ETH. The **3rd hit drains 1 ₿ from the saved wallet**, then the count resets. TXs cost no hearts; touching a hacker still costs a heart and 20% of the climb's coins.
- Fire rate: about 3.4 s in World 1 down to about 1.8 s in World 10. Killing a hacker makes its TXs fizzle.
- Top bar says **WALLET**. Chips are compact on phones and big numbers are shortened (1.2k), with the exact amount on hover.
- The start floor reads "GENESIS" on block 1 only; every other block shows "BLOCK N · START".
- Current cache version: `game.js?v=20261229`.

## The homepage (index.html), as of 21 Dec

- **Top bar:** chain heartbeat · Reading the Chain · Tools ▾ · live sync pill · theme toggle. Chains/Tokens/DeFi links and the Play button were removed on purpose.
  - Heartbeat (`assets/heartbeat.js`): BTC block + next-block fee (sat/vB) from mempool.space, ETH block + gas (gwei) from a public Ethereum RPC, polled in the visitor's browser. The BTC part links to the block on mempool.space, the ETH part to the block on Etherscan. A small trace beats per ETH block, bigger orange beat per BTC block. `window.HB_SIM = {btc, eth, gwei, fee}` fakes data for previews.
  - Tools menu: Tornado Cash Tracer, Railgun Tracer, All tools. The top bar is allowed to be 1280px wide (page content is 1180px) so it fits on one row from ~1265px up.
  - Live pill labels are short on purpose ("LIVE · synced 5m ago", "DELAYED · 1h ago", "STALLED · 3h ago") to keep the bar on one row.
- **Hero:** "The Open Ledger" + the Blockchain Climber card with an animation (`assets/game-card.js`: the investigator climbs, grabs coins, shoots an EXPLOIT TX, exposes a Script Kiddie). No tracers in the middle of the page; Jak wants them only in the Tools menu and the left side panel.
- **Market Pulse** (`#prices`): BTC and ETH cards only (price, 24h change, market cap), live from CoinGecko every minute with the hourly sync as fallback; the cards link to the coin's CoinGecko page. Dominance chips plus a plain-English read of them (`dominanceWhy`). No table, search, gainer or loser.
- **New tokens / New DeFi:** no inner box, so card edges line up with every other section. DeFi shows 12 (6 on phones) with a Show all button; tokens show 4 on phones with Show all.
- **Spacing rule:** every section sits 24px apart and content lines up on one left edge. Anchor links leave room for the sticky top bar (`--topbar-h`, set by a small script).
- **Support line** under "Powered by espresso. Settled on-chain.": "Built and run by one investigator, on caffeine and curiosity. If something here was useful, you can back the next build." Jak doesn't want the word "tip" or anything that sounds like begging.

## Naming rule

Don't name data providers or other companies in site copy. Links can point to them; the visitor sees where they land. The one exception is the small linked "Data: CoinGecko" credit at the end of the Market Pulse note, which CoinGecko's free API requires. Etherscan's free API only needs a backlink, and the tracer results already link to etherscan.io.

## Tracers (tools/)

- Railgun Tracer uses Railgun's own words: shield / unshield. The button reads "Check likely unshields". Tornado Cash Tracer's button reads "Check likely withdrawals".
- Both send Etherscan calls one at a time, at least 380 ms apart (the free key allows 3 per second, shared by every visitor), and retry up to 3 times when Etherscan says "rate limit". Don't speed this up.
- `/tools/wallet-check/` files are still in the repo but unlinked; Jak wants to bring that tool back later.

## Hack incidents (hacks/)

- All content lives in `data/hacks.json`. After editing it run `python3 scripts/build_hacks.py`, which writes `/hacks/index.html` and one page per case. Don't edit those HTML files by hand.
- `hacks/hole.js` is the black-hole dashboard (planet angle = date, size = loss, ring = where the money went) plus one search box that finds cases and checks wallet addresses. `hacks/replay.js` is the per-case replay: in each timeline entry `d` is the share drained so far and `o` the share of the outcome revealed.
- `out` must add up to 100: `back` / `frozen` / `parked` / `gone`. Set the ring for new cases in `RING` in the build script if two planets sit close together.
- Reports are our own writing, researched from several public sources each. Never copy or mirror another site's hack database; the big public one forbids republishing. Check every address on-chain before adding it, and set `checked: false` if that wasn't possible.
- `sync.py` adds the pages to the sitemap from the same data file. The top-bar link hides below 1090px (the homepage section covers it).
- Homepage first screen: slim game strip, then the black hole (`hacks/dash.json`, written by the build script), sized so both fit without scrolling. No visible title; the page heading is there for search engines and screen readers. `hacks/stage.css` holds the black-hole styles shared with /hacks/.
- Homepage order after that: alerts tabs (Enforcement first), Market Pulse, tokens, DeFi, lessons. The general News section was removed in Jan 2027.
- OFAC tab: `sync.py` reads OFAC's own feed (`/recent-actions/index.json`), with the Federal Register API as backup. `CRYPTO_RE` decides what counts as crypto and matches whole words only.

## The game (play/)

One canvas game in `play/game.js` (ES5, IIFE) plus screens in `play/index.html`. It's an Icy Tower-style climber: 100 blocks in 10 worlds, and all coins are pretend.

- **Save:** localStorage key `jocBlockchainRunner.v1` (keep the key), save version `v:2`. Older saves reset to a fresh start but keep name and leaderboard.
- **Stars:** ★ reach the top; ★★ block ≥60% of threats; ★★★ block ≥85% and grab ≥60% of coins. You need ★★ to unlock the next block, and ★★★ from block 71.
- **Hearts:** start with 3; Armour +2 max; Spare heart +1; 6 max. Every touch costs 1 heart. An extra life costs 1 ₿, then 2 ₿ (2 per climb). Losing keeps half the climb's coins.
- **Never stranded:** dropped planks return after 2.5 s and rugs after 3.5 s. For 0.2 s after a tile drops (or you run off an edge) you still get a full jump. Wall jump: touch a wall in the air + jump kicks you off and up about 2 floors; each wall works once per landing.
- **Out of coins:** climbs are free. With no BTC, one free "faucet" life per climb. Comeback help per block (`save.fails`): 2 fails = +1 heart and 10% slower scroll, 4 fails = +2 and 20%, cleared on a pass; those hearts don't score. Hackers can't drain the last BTC.
- **Bug reports:** "Found a bug? Report it" opens an in-game form (what went wrong, block, browser) sent through Web3Forms to Jak's inbox. The key in game.js is public by design. FormSubmit was dropped because it kept going down.
- **PS5 / controllers:** on the PS5 browser X fires and the D-pad moves; other browsers use the Gamepad API. Test page: `/play/pad-test/`.
- **What coins buy:**
  - BTC: hearts and lives (Armour 3/6 ₿, Spare heart 1 ₿).
  - TRX: hats, accessories, Coin Magnet.
  - SOL: gear and packs.
  - ETH: permanent powers, outfits and pets.
- **Threat debuts:** Hacker 1, Flying Spam 3, Fake Airdrop 5, Phisher 6, Rolling Scam Coin 8, Address Poisoning (phishing) 9, MEV beams 9, Bouncing Ponzi 12, Fake Support 15, Drainer 16, Sandwich Bot 18, Rug Puller 25.
- **22 shootable scam blocks** (`SCAMS` in game.js), with a debut block each:
  - World 1: Spam 1, Free Gift 2, Ponzi 4, Exploit 7.
  - Then 2 per world at x1 and x3: Honeypot, Fake Presale, Fake Bridge, Pump & Dump, Fake Wallet, Clipboard Hijack, Fake Yield Farm, Malicious Approval, Fake Exchange, Giveaway Scam, Fake Staking, SIM Swap, Pig Butchering, Recovery Scam, Fake NFT Mint, Permit Phishing, Impersonation, Fake Job.
- **Learning aids:** NEW cards before a block, a "Threats ahead" roadmap and "New here" lines on the Levels screen, and a blinking NEW tag on a scam block for its first 3 blocks.
- **Difficulty:**
  - Sliding tiles from block 2 (20% → about 40%).
  - Narrower platforms.
  - Scroll starts after 1.5 s.
  - World 1 has +2 threats per block.
- **Test hook:** `window.__BR` (`build`, `scams`, `threatDef`, `state`, `run`, `level`, `save`, `open`, `start`, `shoot`, `jump`, `move`).

## Worldwide leaderboard (Supabase)

- Project URL `https://ffazrekgiejglrsqpauy.supabase.co`. The publishable key is in game.js (`ONLINE`); it's meant to be public. Never ask for or use the secret key.
- Schema: `supabase/leaderboard.sql` (already run in Jak's project). It has a `runs` table (insert only, with caps and a 5 s rate limit) and the RPCs `board(kind,me)` and `block_board(lvl,me)`. Each board shows the top 10 plus your own rank; the week starts Monday 00:00 IST.
- **Be careful when testing:** a real browser test that finishes a climb posts a real score. Route `ONLINE.url` to a stand-in, or block supabase.co, while testing.

## Player guide PDF

`guide/` holds the source for the 8-page guide (cover.html, body.html, mk.js and images). Build it with `node mk.js`, then `qpdf --empty --pages cover.pdf body.pdf -- guide.pdf`. Paths inside mk.js point to /tmp/g2; change them if needed. Section 03 (hackers) still needs updating for EXPLOIT TXs, which are now live.

## Tests (tests/)

Playwright scripts. They expect the site served at http://localhost:8772 (`python3 -m http.server 8772` from the repo root) and use /tmp paths, so adjust as needed.

- `p15.js`: builds all 100 blocks and checks that every debut appears (expect "PROBLEMS: none").
- `p13.js`: fresh start and shop purchase totals.
- `p22.js`: EXPLOIT TX amounts per hacker.
- `cbot.js`: a crude bot climb, e.g. `node cbot.js 1,25,50 2`. It only catches errors; it doesn't judge difficulty.

## Ideas not done yet

- Update the PDF guide for EXPLOIT TXs.
- Player accounts across devices / app stores (Supabase auth could do this).
- Server-side score checks against cheating.
