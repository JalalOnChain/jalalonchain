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

## Ready to push (not on main yet)

`play/game.js` and `play/index.html` in this pack are newer than main. Jak saw the preview but hasn't said yes to pushing yet, so ask him first.

- Hackers fire **EXPLOIT TX** packets from a hand-held device (it glows before firing). Dodge them, or shoot them down for +5.
- Hits per hacker steal 1/2/3 coins: Script Kiddie TRX, Phisher SOL, Fake Support ETH (1/1/2), Rug Puller TRX+SOL+ETH. The **3rd hit drains 1 ₿ from the saved wallet**, then the count resets. TXs cost no hearts; touching a hacker still costs a heart and 20% of the climb's coins.
- Fire rate: about 3.4 s in World 1 down to about 1.8 s in World 10. Killing a hacker makes its TXs fizzle.
- Top bar now says **WALLET**. Chips are compact on phones and big numbers are shortened (1.2k), with the exact amount on hover.
- Bug fix: the "… EXPOSED!" headline for new or 3-hit scam blocks didn't show (on live now). Long headlines also shrink to fit.
- Cache version bumped to `game.js?v=20261228`.

## The game (play/)

One canvas game in `play/game.js` (ES5, IIFE) plus screens in `play/index.html`. It's an Icy Tower-style climber: 100 blocks in 10 worlds, and all coins are pretend.

- **Save:** localStorage key `jocBlockchainRunner.v1` (keep the key), save version `v:2`. Older saves reset to a fresh start but keep name and leaderboard.
- **Stars:** ★ reach the top; ★★ block ≥60% of threats; ★★★ block ≥85% and grab ≥60% of coins. You need ★★ to unlock the next block, and ★★★ from block 71.
- **Hearts:** start with 3; Armour +2 max; Spare heart +1; 6 max. Every touch costs 1 heart. An extra life costs 1 ₿, then 2 ₿ (2 per climb). Losing keeps half the climb's coins.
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

`guide/` holds the source for the 8-page guide (cover.html, body.html, mk.js and images). Build it with `node mk.js`, then `qpdf --empty --pages cover.pdf body.pdf -- guide.pdf`. Paths inside mk.js point to /tmp/g2; change them if needed. Section 03 (hackers) needs updating for EXPLOIT TXs once that change is pushed.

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
