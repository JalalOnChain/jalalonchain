"""Builds the address-label files used by the Wallet Check tool.

Output (all under data/labels/):
  risk.json      {evm_address: [category, name, source]}  - small, loaded on every lookup
  ofac.json      {"updatedAt":..., "lists": {CHAIN: [addresses]}} - OFAC SDN digital currency addresses
  ent/<xx>.json  {evm_address: [name_tag, label, [chain_ids]]} - entity names, sharded by the
                 first two hex chars after 0x so a lookup only downloads one small file
  meta.json      counts + timestamps, shown on the tool page

Sources (all free / open):
  - OFAC SDN digital currency addresses, parsed nightly by 0xB10C
    https://github.com/0xB10C/ofac-sanctioned-digital-currency-addresses
  - Scam Sniffer public scam address list  https://github.com/scamsniffer/scam-database
  - eth-labels (Etherscan-derived public labels)  https://github.com/dawsbot/eth-labels
"""
import json
import os
from datetime import datetime, timezone

import requests

OFAC_BASE = "https://raw.githubusercontent.com/0xB10C/ofac-sanctioned-digital-currency-addresses/lists/"
OFAC_CHAINS = ["ETH", "XBT", "TRX", "USDT", "USDC", "SOL", "LTC", "BCH", "XMR", "DASH", "ZEC",
               "ETC", "BSC", "ARB", "BSV", "BTG", "XRP", "XVG"]
SCAMSNIFFER_URL = "https://raw.githubusercontent.com/scamsniffer/scam-database/main/blacklist/address.json"
ETHLABELS_URL = "https://raw.githubusercontent.com/dawsbot/eth-labels/v1/data/json/accounts.json"

# Etherscan label slug -> risk category
MIXER_LABELS = {"tornado-cash", "mixer", "ethereum-mixer"}
SANCTION_LABELS = {"ofac-sanctioned", "ofac-sanctions-lists"}
HACK_LABELS = {"heist", "exploit", "phish-hack"}
SCAM_LABELS = {"scam"}
FROZEN_LABELS = set()  # Etherscan's "blocked" tag is too broad (it even covers the USDT contract), so it isn't used
GENERIC_LABELS = {"blocked", "take-action", "genesis-address", "old-contract", "deprecated", "token-contract", "stablecoin"}

LABELS_REFRESH_DAYS = 3

# Pool / router contracts the site's own tracers already use (Ethereum mainnet).
TORNADO_POOLS = {
    "0x12d66f87a04a9e220743712ce6d9bb1b5616b8fc": "ETH 0.1", "0x47ce0c6ed5b0ce3d3a51fdb1c52dc66a7c3c2936": "ETH 1",
    "0x910cbd523d972eb0a6f4cae4618ad62622b39dbf": "ETH 10", "0xa160cdab225685da1d56aa342ad8841c3b53f291": "ETH 100",
    "0xd4b88df4d29f5cedd6857912842cff3b20c8cfa3": "DAI 100", "0xfd8610d20aa15b7b2e3be39b396a1bc3516c7144": "DAI 1,000",
    "0x07687e702b410fa43f4cb4af7fa097918ffd2730": "DAI 10,000", "0x23773e65ed146a459791799d01336db287f25334": "DAI 100,000",
    "0x22aaa7720ddd5388a3c0a3333430953c68f1849b": "cDAI 5,000", "0x03893a7c7463ae47d46bc7f091665f1893656003": "cDAI 50,000",
    "0x2717c5e28cf931547b621a5dddb772ab6a35b701": "cDAI 500,000", "0xd21be7248e0197ee08e0c20d4a96debdac3d20af": "cDAI 5,000,000",
    "0xd96f2b1c14db8458374d9aca76e26c3d18364307": "USDC 100", "0x4736dcf1b7a3d580672cce6e7c65cd5cc9cfba9d": "USDC 1,000",
    "0x169ad27a470d064dede56a2d3ff727986b15d52b": "USDT 100", "0x0836222f2b2b24a3f36f98668ed8f0b38d1a872f": "USDT 1,000",
    "0x178169b423a011fff22b9e3f3abea13414ddd0f1": "WBTC 0.1", "0x610b717796ad172b316836ac95a2ffad065ceab4": "WBTC 1",
    "0xbb93e510bbcd0b7beb5a853875f9ec60275cf498": "WBTC 10",
}
RAILGUN_CONTRACTS = {
    "0xfa7093cdd9ee6932b4eb2c9e1cde7ce00b1fa4b9": "Railgun: Smart Wallet (proxy)",
    "0xac9f360ae85469b27aeddeafc579ef2d052ad405": "Railgun: Relay Adapt",
    "0x4025ee6512dbbda97049bcf5aa5d38c54af6be8a": "Railgun: Relay Adapt (old)",
}


def _now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _get_json(url, timeout=60):
    r = requests.get(url, timeout=timeout)
    r.raise_for_status()
    return r.json()


def risk_category(label):
    if not label:
        return None
    if label in SANCTION_LABELS:
        return "sanctioned"
    if label in HACK_LABELS or label.endswith("-exploit"):
        return "hack"
    if label in SCAM_LABELS:
        return "scam"
    if label in MIXER_LABELS:
        return "mixer"
    if label in FROZEN_LABELS:
        return "frozen"
    return None


RANK = {"sanctioned": 5, "hack": 4, "scam": 4, "mixer": 3, "frozen": 2, "watch": 1}


def build(out_dir, ofac_lists, scam_addrs, accounts):
    """ofac_lists: {CHAIN: [addr]}, scam_addrs: [addr], accounts: eth-labels accounts.json list"""
    os.makedirs(os.path.join(out_dir, "ent"), exist_ok=True)
    risk = {}

    def add(addr, cat, name, src):
        a = addr.lower()
        cur = risk.get(a)
        if cur is None or RANK[cat] > RANK[cur[0]]:
            risk[a] = [cat, name, src]

    evm_ofac = set()
    for chain in ("ETH", "USDT", "USDC", "ETC", "BSC", "ARB"):
        for a in ofac_lists.get(chain, []):
            if a.lower().startswith("0x"):
                evm_ofac.add(a.lower())
    for a in evm_ofac:
        add(a, "sanctioned", "OFAC SDN list", "ofac")

    for a, d in TORNADO_POOLS.items():
        add(a, "mixer", "Tornado Cash: " + d + " pool", "jalalonchain")
    for a, n in RAILGUN_CONTRACTS.items():
        add(a, "mixer", n, "jalalonchain")

    for a in scam_addrs:
        if isinstance(a, str) and a.lower().startswith("0x") and len(a) == 42:
            add(a, "scam", "Reported scam / drainer address", "scamsniffer")

    shards = {}
    for acc in accounts:
        a = (acc.get("address") or "").lower()
        if not (a.startswith("0x") and len(a) == 42):
            continue
        label = acc.get("label") or ""
        name = acc.get("nameTag") or label
        cat = risk_category(label)
        if cat == "sanctioned" and a not in evm_ofac:
            # Etherscan still carries some older OFAC tags (e.g. Tornado Cash, delisted
            # in 2025). Only the live OFAC list counts as "sanctioned".
            cat = "mixer" if "tornado" in name.lower() else "watch"
        if cat:
            add(a, cat, name, "etherscan")
        sh = shards.setdefault(a[2:4], {})
        cur = sh.get(a)
        cid = acc.get("chainId")
        if cur is None:
            sh[a] = [name, label, [cid] if cid else []]
        elif cur[1] in GENERIC_LABELS and label not in GENERIC_LABELS:
            cur[1] = label
            if cid and cid not in cur[2]:
                cur[2].append(cid)
        else:
            if cid and cid not in cur[2]:
                cur[2].append(cid)
            if cid == 1 and label not in GENERIC_LABELS and (cur[1] in GENERIC_LABELS or not cur[1]):
                cur[0], cur[1] = name, label

    with open(os.path.join(out_dir, "risk.json"), "w") as f:
        json.dump(risk, f, separators=(",", ":"))
    with open(os.path.join(out_dir, "ofac.json"), "w") as f:
        json.dump({"updatedAt": _now(), "lists": ofac_lists}, f, separators=(",", ":"))
    for k, v in shards.items():
        with open(os.path.join(out_dir, "ent", k + ".json"), "w") as f:
            json.dump(v, f, separators=(",", ":"))
    meta = {
        "updatedAt": _now(),
        "riskAddresses": len(risk),
        "ofacAddresses": sum(len(v) for v in ofac_lists.values()),
        "scamAddresses": len(scam_addrs),
        "entityAddresses": sum(len(v) for v in shards.values()),
    }
    with open(os.path.join(out_dir, "meta.json"), "w") as f:
        json.dump(meta, f, indent=2)
        f.write("\n")
    return meta


def sync_labels(data_dir):
    out_dir = os.path.join(data_dir, "labels")
    meta_path = os.path.join(out_dir, "meta.json")
    try:
        with open(meta_path) as f:
            last = datetime.strptime(json.load(f)["updatedAt"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        if (datetime.now(timezone.utc) - last).days < LABELS_REFRESH_DAYS:
            print("labels: fresh enough, skipping")
            return
    except Exception:
        pass
    ofac = {}
    for c in OFAC_CHAINS:
        try:
            ofac[c] = _get_json(OFAC_BASE + "sanctioned_addresses_" + c + ".json", 30)
        except Exception as e:
            print(f"labels: OFAC {c} failed: {e}")
    if not ofac.get("ETH"):
        print("labels: OFAC ETH list missing, keeping previous files")
        return
    try:
        scam = _get_json(SCAMSNIFFER_URL)
    except Exception as e:
        print(f"labels: scamsniffer failed: {e}")
        scam = []
    try:
        accounts = _get_json(ETHLABELS_URL, 180)
    except Exception as e:
        print(f"labels: eth-labels failed ({e}), keeping previous entity files")
        accounts = None
    if accounts is None:
        return
    meta = build(out_dir, ofac, scam, accounts)
    print(f"labels: {meta}")
