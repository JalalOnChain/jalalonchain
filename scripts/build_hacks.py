"""Builds /hacks/ and one page per incident from data/hacks.json.
Run by hand after editing the data:  python3 scripts/build_hacks.py
(sync.py only reads data/hacks.json, to keep these pages in the sitemap.)"""
import json, os
from datetime import datetime
from html import escape as E

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://jalalonchain.com"
V = "20270103"
KEYS = [("back", "Back with the owner"), ("frozen", "Frozen"), ("parked", "Still in the thief's wallets"), ("gone", "Moved, mixed or lost")]
EXPL = {"eth": ("Ethereum", "https://etherscan.io/address/", "https://etherscan.io/tx/"),
        "btc": ("Bitcoin", "https://mempool.space/address/", "https://mempool.space/tx/"),
        "sol": ("Solana", "https://solscan.io/account/", "https://solscan.io/tx/"),
        "xrp": ("XRP Ledger", "https://xrpscan.com/account/", "https://xrpscan.com/tx/"),
        "cro": ("Cronos", "https://explorer.cronos.org/address/", "https://explorer.cronos.org/tx/")}
# Which ring of the dial a planet sits on, and whether its label goes above it.
RING = {"bitget-september-2026": 1.0, "liquid-network-september-2026": .74, "coinbase-december-2026": 1.0, "bittensor-december-2026": .7,
        "kelp-dao-april-2026": .74, "drift-protocol-april-2026": 1.0, "tectonic-august-2026": 1.0, "coldcard-july-2026": .74}


def nice(d):
    x = datetime.strptime(d, "%Y-%m-%d")
    return f"{x.day} {x.strftime('%b %Y')}"


def pct(v):
    return f"{v:g}%"


def js(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def head(title, desc, path, ld, extra=""):
    t, d, u = E(title), E(desc), SITE + path
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>try{{var t=localStorage.getItem("joc-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);}}catch(e){{}}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-CVTJPLDH93"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag('js',new Date());gtag('config','G-CVTJPLDH93');</script>
<title>{t}</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{u}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#131B2B">
<meta property="og:type" content="website">
<meta property="og:site_name" content="JalalOnChain">
<meta property="og:url" content="{u}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="{SITE}/assets/logo.png">
<meta name="twitter:card" content="summary">
<meta name="twitter:site" content="@JalalOnChain">
<link rel="icon" type="image/png" href="/assets/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;700;800&family=Share+Tech+Mono&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="/hacks/hacks.css?v={V}">
<link rel="stylesheet" href="/hacks/stage.css?v={V}">
<script type="application/ld+json">{js(ld)}</script>
</head>
<body>
"""


TOP = """<header class="top">
    <a class="brand" href="/"><img src="/assets/logo.png" alt="" width="36" height="36"><span>Jalal<em>OnChain</em></span></a>
    <nav aria-label="Site"><a class="keep" href="/hacks/">Hack incidents</a><a href="/tools/">Tools</a><a href="/learn/">Reading the Chain</a></nav>
    <button type="button" class="theme-toggle" id="themeToggle" aria-label="Switch between light and dark mode" title="Light / dark"></button>
  </header>"""


def bar(o):
    return '<div class="bar" aria-hidden="true">' + "".join(f'<i class="k-{k}" style="flex:{o[k]} 1 0"></i>' for k, _ in KEYS if o[k] > 0) + "</div>"


def legend(o):
    return '<ul class="legend">' + "".join(f'<li class="k-{k}">{E(n)}<b>{pct(o[k])}</b></li>' for k, n in KEYS if o[k] > 0) + "</ul>"


def write(path, html):
    full = os.path.join(ROOT, path.strip("/"), "index.html")
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(html)


def index(d):
    H = d["items"]
    total = sum(h["loss"] for h in H)
    safe = sum(h["loss"] * (h["out"]["back"] + h["out"]["frozen"]) / 100 for h in H)
    n_w = sum(1 for h in H for w in h["wallets"] if not w["tx"])
    view = [dict(slug=h["slug"], name=h["name"], short=h["short"], date=h["date"], nice=nice(h["date"]), loss=h["loss"], lossLabel=h["lossLabel"],
                 type=h["type"], method=h["method"], chains=h["chains"], who=h["who"], hook=h["hook"], out=h["out"], ring=RING.get(h["slug"], 1.0),
                 wallets=[dict(addr=w["addr"], role=w["role"], note=w["note"], kind=w["kind"], tx=w["tx"]) for w in h["wallets"]]) for h in H]
    # Small copy for the homepage's black hole
    slim = [{k: v for k, v in x.items() if k not in ("wallets", "chains", "who", "method")} for x in view]
    with open(os.path.join(ROOT, "hacks", "dash.json"), "w", encoding="utf-8") as f:
        json.dump(dict(total=f"${total/1000:.2f}B", items=slim), f, ensure_ascii=False, separators=(",", ":"))
    desc = f"The biggest crypto hacks of 2026, explained in plain English: how each one happened, a replay of the theft, where the money went, and {n_w} wallet addresses to check."
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "Hack incidents", "url": SITE + "/hacks/", "description": desc,
          "hasPart": [{"@type": "Article", "headline": h["name"] + " hack", "url": f"{SITE}/hacks/{h['slug']}/"} for h in H]}
    orbs = "".join(f'<button type="button" class="orb" aria-pressed="false" aria-label="{E(h["name"])}, {E(h["lossLabel"])}, {nice(h["date"])}"><span><b>{E(h["short"])}</b>{E(h["lossLabel"])}</span></button>' for h in H)
    cards = "".join(f"""<a class="case cut" data-i="{i}" href="/hacks/{h['slug']}/"><div class="r"><h3>{E(h['name'])}</h3><span class="amt">{E(h['lossLabel'])}</span></div>
      <p>{E(h['hook'])}</p>{bar(h['out'])}<div class="meta">{nice(h['date'])} &middot; {E(h['type'])} &middot; {E(h['method'])}</div></a>""" for i, h in enumerate(H))
    b = f"""<div class="wrap">
  {TOP}
  <h1>Hack incidents</h1>
  <p class="lede">{len(H)} of the biggest crypto thefts of 2026, falling into the same hole. About {safe/total*100:.0f}% has been returned or frozen so far. Pick a planet to see its story.</p>

  <div class="stage">
    <div class="sky" id="sky"><canvas id="hole" aria-hidden="true"></canvas>
      <div class="core" id="core"><b>${total/1000:.2f}B</b><span>taken</span></div>
      {orbs}
    </div>
    <div class="lock" id="lock">
      <div class="when" id="lWhen"></div><h2 id="lName"></h2><div class="amt" id="lAmt"></div><p id="lHook"></p>
      <div class="bar" id="lBar" aria-hidden="true"></div><ul class="legend" id="lLeg"></ul>
      <a class="btn" id="lGo" href="#cases">Open the case</a>
      <div class="nav2"><button type="button" id="prev">Earlier</button><button type="button" id="next">Later</button></div>
    </div>
  </div>

  <div class="finder">
    <div class="find-row"><input id="find" type="search" autocomplete="off" spellcheck="false" aria-label="Search cases or check a wallet address" placeholder="Find a hack or check a wallet">
      <select id="sort" aria-label="Sort cases"><option value="date">Newest first</option><option value="loss">Biggest first</option><option value="back">Most saved</option></select></div>
    <div class="verdict cut" id="verdict" role="status" hidden></div>
  </div>
  <div class="cases" id="cases">{cards}</div>
  <div class="none" id="none" hidden>Nothing here matches that. Try a chain, like Solana, or clear the search.</div>

  <div class="foot">
    <p>Planet size shows how much was taken. The ring around it shows what happened to the money. Position is the date, read like a clock with January at the top.</p>
    <p>Losses are priced on the day of the theft and different trackers count differently, so treat every total as a good estimate. Wallets were last checked on {E(d['checked'])}. Balances may have changed since.</p>
  </div>
</div>
<script type="application/json" id="hackData">{js(dict(items=view))}</script>
<script src="/hacks/ui.js?v={V}"></script>
<script src="/hacks/hole.js?v={V}"></script>
</body>
</html>
"""
    write("/hacks/", head("Hack Incidents: The Biggest Crypto Hacks of 2026 — JalalOnChain", desc, "/hacks/", ld) + b)


def wallet(w):
    name, a, x = EXPL[w["chain"]]
    cls = "wr" + (" tx" if w["tx"] else " victim" if w["kind"] == "victim" else "")
    note = w["note"] + ("" if w["checked"] else ("" if "re-check" in w["note"] else ". Reported publicly, not checked by us."))
    label = "transaction" if w["tx"] else "victim's wallet" if w["kind"] == "victim" else ""
    return f"""<div class="{cls}"><div class="ro">{E(w['role'])} <span class="note">{E(name)}{' &middot; ' + label if label else ''}</span></div><div class="ad">{E(w['addr'])}</div><div class="no">{E(note)}</div><div class="ac"><button type="button" data-copy="{E(w['addr'])}" aria-label="Copy {E(w['role'])}">Copy</button><a href="{(x if w['tx'] else a) + E(w['addr'])}" target="_blank" rel="noopener">View</a></div></div>"""


def case(d, i):
    H = d["items"]; h = H[i]; path = f"/hacks/{h['slug']}/"
    P = lambda xs: "".join(f"<p>{E(x)}</p>" for x in xs)
    year = h["date"][:4]
    desc = f"{h['name']} hack, {nice(h['date'])}: {h['lossLabel']} taken. How it happened, the timeline, where the money went and the wallet addresses involved."
    ld = {"@context": "https://schema.org", "@type": "Article", "headline": f"{h['name']} hack: what happened to {h['lossLabel']}", "description": h["hook"], "datePublished": h.get("published", d["updated"]), "dateModified": d["updated"],
          "author": {"@type": "Organization", "name": "JalalOnChain", "url": SITE + "/"}, "publisher": {"@type": "Organization", "name": "JalalOnChain", "logo": {"@type": "ImageObject", "url": SITE + "/assets/logo.png"}}, "mainEntityOfPage": SITE + path, "image": SITE + "/assets/logo.png"}
    older = H[i + 1] if i + 1 < len(H) else None
    newer = H[i - 1] if i else None
    b = f"""<div class="wrap narrow">
  {TOP}
  <div class="crumbs"><a href="/hacks/">Hack incidents</a> / {E(h['name'])}</div>
  <h1>{E(h['name'])} hack</h1>
  <p class="hook">{E(h['hook'])}</p>
  <dl class="facts"><div><dt>Taken</dt><dd class="big">{E(h['lossLabel'])}</dd></div><div><dt>Date</dt><dd>{nice(h['date'])}</dd></div><div><dt>Method</dt><dd>{E(h['method'])}</dd></div><div><dt>Chains</dt><dd>{E(', '.join(h['chains']))}</dd></div></dl>

  <div class="replay" role="group" aria-label="Replay of the theft">
    <canvas id="rp" aria-hidden="true"></canvas>
    <div class="rp-cap" aria-live="off"><div class="mono" id="rpWhen"></div><div id="rpWhat"></div></div>
    <div class="rp-ctl"><button type="button" class="btn" id="rpPlay">Play</button><div class="rp-dots">{''.join(f'<button type="button" aria-label="Step {n+1}: {E(x["when"])}"></button>' for n, x in enumerate(h['timeline']))}</div></div>
  </div>

  <section class="b"><h2>What happened</h2>{P(h['summary'])}</section>
  <section class="b"><h2>How they did it</h2>{P(h['how'])}</section>
  <section class="b split"><h2>Where the money went</h2>{bar(h['out'])}{legend(h['out'])}<p class="note" style="margin-top:12px">{E(h['outNote'])}</p>
    <p style="margin-top:14px"><b>Who did it:</b> {E(h['who'])}<br><b>Status:</b> {E(h['status'])}</p></section>
  <section class="b"><h2>Timeline</h2><ol class="tl">{''.join(f'<li><span class="mono">{E(x["when"])}</span><span>{E(x["what"])}</span></li>' for x in h['timeline'])}</ol><p class="note" style="margin-top:10px">Clock times are UTC.</p></section>
  <section class="b"><h2>Wallets and transactions</h2><div class="wl">{''.join(wallet(w) for w in h['wallets'])}</div><p class="note" style="margin-top:12px">Red marks the thief's side, indigo the victim's. Last checked on-chain {E(d['checked'])}. Never send anything to these addresses, and compare every character, since lookalikes are common.</p></section>
  <section class="b"><div class="lesson cut"><h2>What to take from it</h2><p>{E(h['lesson'])}</p></div></section>
  <section class="b refs"><h2>Read further</h2>{''.join(f'<a href="{E(u)}" target="_blank" rel="noopener" aria-label="Reference {n+1}">{n+1}</a>' for n, u in enumerate(h['refs']))}</section>
  <div class="pn">{f'<a href="/hacks/{older["slug"]}/">&larr; {E(older["name"])}</a>' if older else '<span></span>'}{f'<a href="/hacks/{newer["slug"]}/">{E(newer["name"])} &rarr;</a>' if newer else '<a href="/hacks/">All cases</a>'}</div>
</div>
<script type="application/json" id="caseData">{js(dict(short=h['short'], out=h['out'], timeline=h['timeline']))}</script>
<script src="/hacks/ui.js?v={V}"></script>
<script src="/hacks/replay.js?v={V}"></script>
</body>
</html>
"""
    write(path, head(f"{h['name']} Hack {year}: How {h['lossLabel']} Was Taken — JalalOnChain", desc, path, ld) + b)


if __name__ == "__main__":
    with open(os.path.join(ROOT, "data", "hacks.json"), encoding="utf-8") as f:
        data = json.load(f)
    index(data)
    for n in range(len(data["items"])):
        case(data, n)
    print("built", len(data["items"]), "cases")
