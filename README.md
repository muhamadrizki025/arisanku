# 🫙 ArisanKu — *arisan tanpa bandar*

**Trustless rotating savings circles on Gno.land.** The realm holds the pot, picks the winner by a public rule and pays out in the same transaction, so nobody has to trust an organiser with the group's money.

[![Web app](https://img.shields.io/badge/web%20app-live-e9a12b)](https://muhamadrizki025.github.io/arisanku/)
[![Live on Gno.land testnet](https://img.shields.io/badge/realm%20v2-onyx--1%20testnet-2f9e6b)](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2)
[![tests](https://img.shields.io/badge/gno%20test-34%20passing-2f9e6b)](#how-to-test)
[![demo video](https://img.shields.io/badge/demo-YouTube-c2412d)](https://youtu.be/RzL54oQrcdE)
[![lint](https://img.shields.io/badge/gno%20lint-clean-2f9e6b)](#how-to-test)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> Built for the **Gnome Tavern Hackathon** (Gno.land × DoraHacks).
> 📱 **Web app (mobile-first, ID/EN, Adena wallet):** https://muhamadrizki025.github.io/arisanku/
> 🔗 **Realm in gnoweb:** https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2 (v2, current rules) · https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku (v1, the originally submitted realm, still live and unchanged)
> 🎬 **Demo video (1:57, captioned, no voice):** https://youtu.be/RzL54oQrcdE (also in the repo: [`docs/arisanku-demo.mp4`](docs/arisanku-demo.mp4))
> 🇮🇩 **Ajak teman ikut arisan di testnet:** [docs/JOIN_GUIDE_ID.md](docs/JOIN_GUIDE_ID.md)

<p align="center"><img src="docs/screenshots/web-01-home.png" width="760" alt="The ArisanKu web app home page: live stats read from the realm and open, running and finished circles"></p>

## ⏱️ 60-second tour for judges

1. **Open the app** → https://muhamadrizki025.github.io/arisanku/web/ (no wallet needed to look around; toggle ID/EN top-right).
2. **See a finished circle where a debtor still got paid fairly** → [v2 circle #1 "Arisan Netting Demo"](https://muhamadrizki025.github.io/arisanku/web/#/c/1): Budi missed round 1, still won round 3, and the realm paid his 0.2 GNOT debt to Rizki out of the pot in the same transaction.
3. **See a circle that could never finish in v1 end cleanly** → [v2 circle #2 "Arisan Ghost Seat"](https://muhamadrizki025.github.io/arisanku/web/#/c/2): the last seat stopped paying; after 3 refunded rounds the circle closed with nothing left in escrow.
4. **Join a real circle** → [v2 circle #3 "Arisan Teman Rizki"](https://muhamadrizki025.github.io/arisanku/web/#/c/3) with [Adena](https://adena.app) + [faucet GNOT](https://faucet.gno.land) (or from gnoweb: [`$help`](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2$help&func=Join&circleID=3)).
5. **Check the code is what runs** → [realm source on chain](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2$source) · `gno test ./...` → 34 passing ([how](#how-to-test)).

| Hackathon requirement | Where |
|---|---|
| Live deployment on Gno.land testnet | realm v2 [`r/…/arisanku/v2`](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2) · realm v1 [`r/…/arisanku`](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku) · package [`p/…/arisan/v0`](https://onyx.testnets.gno.land/p/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisan/v0) on `onyx-1` |
| Public code repository | this repo (MIT) |
| Genuine Gno component | a realm holding native GNOT escrow + a stateless reusable package |
| README: what it does, how to use it | this file · [quick start](#try-it-in-2-minutes) · [gnokey cheat-sheet](#gnokey-cheat-sheet) |
| Demo video | https://youtu.be/RzL54oQrcdE |
| Real usage | 85 successful testnet transactions from our 5 demo wallets, plus the first outside wallet joining circle #3 on v1 (`g1yuds…hvdy`) |

---

## Contents

- [What is an arisan?](#what-is-an-arisan)
- [The problem: the *bandar*](#the-problem-the-bandar)
- [What ArisanKu does](#what-arisanku-does)
- [What's new in v2](#whats-new-in-v2)
- [Live deployment](#live-deployment)
- [The web app](#the-web-app)
- [Screenshots (gnoweb)](#screenshots-gnoweb)
- [Try it in 2 minutes](#try-it-in-2-minutes)
- [Architecture](#architecture)
- [Security and threat model](#security-and-threat-model)
- [How to test](#how-to-test)
- [gnokey cheat-sheet](#gnokey-cheat-sheet)
- [Roadmap](#roadmap)
- [License & credits](#license--credits)

---

## What is an arisan?

An **arisan** is Indonesia's rotating savings circle (a ROSCA, *rotating savings and credit association*). A group agrees on a fixed contribution, the **iuran**. Every round everyone pays in, and one member who hasn't won yet takes the whole pot home. After *N* rounds each of the *N* members has received the pot exactly once.

Indonesians run arisan at the office, in the neighbourhood (RT/RW) and in the family. The same institution exists all over the world: *tanda* (Mexico), *hui* (China), *susu* (West Africa), *chit funds* (India), *tontines* (France / Francophone Africa).

## The problem: the *bandar*

Off-chain, an arisan runs on trust in the organiser, the **bandar**, who holds the cash and "shakes the jar" (**kocok**) to pick the winner. *"Bandar arisan kabur"* (the organiser ran off with the money) is a recurring headline (for example [Kompas, March 2023](https://regional.kompas.com/read/2023/03/13/153751678/bawa-kabur-uang-member-rp-63-miliar-bandar-arisan-beli-mobil-hingga-rumah) and [Kompas, April 2025](https://megapolitan.kompas.com/read/2025/04/14/15340411/terduga-pelaku-arisan-bodong-di-bekasi-menghilang-puluhan-korban-lapor)). The other classic failure is members who stop paying once they have already won.

## What ArisanKu does

ArisanKu replaces the bandar with a Gno realm:

| | Off-chain arisan | ArisanKu |
|---|---|---|
| Who holds the money | the bandar | the realm (native GNOT escrow) |
| Who picks the winner | the bandar shakes a jar | a public rule: **Giliran** (fixed turns) or **Kocok** (auditable on-chain draw) |
| Payout | whenever the bandar hands it over | in the **same transaction** that decides the round |
| Someone doesn't pay | the round stalls, arguments | after the deadline anyone calls **Draw**; the missed payment becomes a public **utang** (debt) owed straight to that round's winner |
| Winner stops paying | common, hard to chase | debt-free members **win first**; a debtor only wins when nobody else who paid is left, and then the **pot pays their debts first**. Anyone (family) can settle a debt any time |
| Nobody eligible | — | every payer is **refunded** and the round repeats; after **3** such rounds the circle **closes**. Funds never get stuck and every circle ends |
| Reputation | word of mouth | a portable **trust score** per address across every circle |

**Features**

- **Two winner modes.** *Giliran*: the earliest-joined eligible member wins, fully predictable. *Kocok*: winner drawn among eligible members from entropy mixed by the circle's creation, every join and every payment (SHA-256, length-prefixed, auditable). In v2 the result no longer depends on who calls `Draw` or when.
- **Deadlines that can't be stalled.** Each round has a period (1 minute to 31 days). Draw opens when everyone has paid *or* the deadline has passed.
- **Debt to the winner, not to the house.** A missed contribution is recorded as a `Debt{Debtor, Creditor, Amount}`; `PayDebt` forwards the coins directly to the creditor.
- **Portable reputation.** On-time, late, missed, settled, wins, contributed, received. The score starts at 50: +5 on-time, +2 late, +4 settled debt, −15 missed (clamped 0–100). Readable by any realm through `TrustScore(addr)`.
- **A mobile-first web app** ([live](https://muhamadrizki025.github.io/arisanku/)): plain HTML/CSS/JS on GitHub Pages that reads the realm over RPC and sends transactions through the Adena wallet, in Bahasa Indonesia or English. See [The web app](#the-web-app).
- **Also fully usable from gnoweb, no frontend needed.** SVG "arisan wheel" with per-seat colours, stat cards, one-click tx buttons (`Join`, `Pay` with the exact `-send` pre-filled, `Draw`, `Settle`), a `<gno-form>` to create a circle, member profile pages and a bilingual (EN/ID) explainer.
- **Composable.** A stateless, reusable package `p/…/arisan/v0` (modes, entropy, winner picking, formatting, SVG wheel) plus read APIs (`CircleJSON`, `TrustScore`, `CircleCount`, `TotalPaidOut`) and events (`CircleCreated`, `Joined`, `Paid`, `Drawn`, `DebtRecorded`, `DebtSettled`, `RoundRolledOver`, `Finished`, …) for wallets, bots and other realms.
- **Circle lifecycle:** `CreateCircle → Join … (auto-start when full, or Start) → each round: Pay × N → Draw → … → Finished`. `Leave` and `Cancel` are possible before the start (no funds are held then).

## What's new in v2

A strict self-review of the submitted realm (v1) found three real issues. They are fixed in [`r/arisanku/v2`](r/arisanku/v2), deployed to a **new path** so the submitted v1 realm, its history and the circle an outside user joined stay exactly as they were.

| # | Issue in v1 | Fix in v2 | Proof |
|---|---|---|---|
| 1 | **Liveness.** If every member still waiting for a turn had an open debt, each round was refunded and repeated forever. | Debt-free payers still win first. If none paid, an indebted payer can win and the **pot settles their debts in this circle first** (oldest first), the rest goes to them. If no member still waiting for a turn pays for `MaxRollovers` = 3 rounds in a row, the circle is **closed** (status `closed`). | `TestIndebtedLastMemberWinsWithNetting`, `TestNettingSeveralDebts`, `TestRefundRollsBackReputationAndCloses`; on chain: v2 circles #1 and #2 |
| 2 | **Reputation farming.** A refunded payment still counted as on-time (+5 trust). | Refunds reverse the on-time / late counter (`Member.PaidLate` remembers which). | `TestRefundRollsBackReputationAndCloses`, `TestLatePaymentCountsAsLate` |
| 3 | **Draw grinding.** The Kocok seed mixed the `Draw` call's own height and time, so whoever called `Draw` could wait for a block that favoured them. | The draw seed is fixed by the circle's history (joins, payments, earlier draws). Anyone can predict the winner once the round is ready, and nobody can change it by calling later. | `TestKocokSeedIgnoresDrawCaller` |

Also new: `RulesVersion()` read API, `rollovers` in `CircleJSON`, a `Closed` event, netted amounts in the round history, 17 new tests (34 in total), and a solvency check (`realm balance == sum of pots held`) after every money-moving step in the new tests.

The web app now talks to **v2 by default**. The v1 circles stay one tap away: the home page links the **v1 archive** (`?v=1`), which reads and writes the original realm.

| v2: a debtor wins, the pot pays the creditor first | v2: the last seat stopped paying, the circle closes |
|---|---|
| <img src="docs/screenshots/v2-01-netting-history.png" width="400"> | <img src="docs/screenshots/v2-02-closed-circle.png" width="300"> |

## Live deployment

Network: **Gno.land testnet Onyx** (chain id `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`).

| | Path | Deploy tx (height) |
|---|---|---|
| **Realm v2** (current rules, web app default) | [`gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2`](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2) | `+Ly+akKLtfcstA79BXXW2c/kREevPpO3fSwDfYrW59c=` (1539099) |
| Realm v1 (as submitted, unchanged) | [`gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku`](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku) | `ZHtC4AQuF4yWJJ8k9p1cdNkxQmFnOI9kytf5GTe7Twk=` (1453893) |
| Package | [`gno.land/p/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisan/v0`](https://onyx.testnets.gno.land/p/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisan/v0) | `28hMukEeUfETNcJVr5G+I0WDG1u4+C9JW9Vl/gU4q0A=` (1453867) |

Useful pages (v2): [source](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2$source) · [functions / actions](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2$help) · [start a circle](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2:new) · [how it works](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2:how)

### Demo data on v2 (2026-12-01, 27 transactions)

| Circle | Setup | What it shows | State |
|---|---|---|---|
| [#1 Arisan Netting Demo](https://muhamadrizki025.github.io/arisanku/web/#/c/1) | 3 members · 0.2 GNOT · Giliran · 1-min rounds | Budi misses round 1 → debt to Rizki → debt-free Ayu wins round 2 → Budi wins round 3 and **0.2 GNOT of his 0.6 GNOT pot goes straight to Rizki** (`Draw` tx `uYhWqwYxyAsVzPmmOi+JdD91AJdGGwXJU/HQX6Q/Imc=`) | ✅ finished |
| [#2 Arisan Ghost Seat](https://muhamadrizki025.github.io/arisanku/web/#/c/2) | 2 members · 0.1 GNOT · Giliran · 1-min rounds | Cici wins round 1, Dewi never pays again → Cici's payment refunded 3 times → **closed** (`Draw` tx `dSTwzJANApIgoKwwsdweILqKamps0mjESi/1coaW5eE=`) | 🔒 closed |
| [#3 Arisan Teman Rizki](https://muhamadrizki025.github.io/arisanku/web/#/c/3) | 5 seats · 0.5 GNOT · Kocok · daily | **open: judges and friends can join** ([Indonesian join guide](docs/JOIN_GUIDE_ID.md)) | 🟢 open |

All v2 transaction hashes are in [`docs/TX_LOG_V2.md`](docs/TX_LOG_V2.md).

### Demo data on v1 (2026-11-27/28, real transactions, 5 wallets)

| Circle | Setup | What it shows | State |
|---|---|---|---|
| [#1 Arisan Keluarga RT 09](https://muhamadrizki025.github.io/arisanku/web/?v=1#/c/1) | 3 members · 0.5 GNOT · Giliran · 2-min rounds | full happy path with `gnokey`: 9 payments, 3 draws, 3 × 1.5 GNOT paid out | ✅ finished |
| [#2 Arisan Kantor Lt 3](https://muhamadrizki025.github.io/arisanku/web/?v=1#/c/2) | 4 members · 1 GNOT · Kocok · 3-min rounds | Dewi misses round 2 → Draw rejected before the deadline, accepted after → debt to the winner → settled with `PayDebt` → Dewi is eligible again and wins round 3; rounds 3–4 were played through the web app | ✅ finished (4 winners) |
| [#3 Arisan Gnome Tavern](https://muhamadrizki025.github.io/arisanku/web/?v=1#/c/3) | 5 seats · 0.25 GNOT · Giliran · weekly | open; the first outside wallet (`g1yuds…hvdy`, "John") joined it | 🟢 open 3/5 |
| [#4 Arisan Warung Kopi](https://muhamadrizki025.github.io/arisanku/web/?v=1#/c/4) | 3 members · 0.5 GNOT · Kocok · 1-hour rounds | created, joined, paid and drawn **entirely through the web app** (15 transactions) | ✅ finished |

58 successful transactions on v1 (2 deploys + 56 calls), 25 of them sent through the web app. 24 GNOT has been paid to winners (`TotalPaidOut()`), plus 1 GNOT of settled debt forwarded to its creditor. Each circle's page links its gnoweb view; every tx hash below opens on [Gnoscan](https://gnoscan.io/realms/details?path=gno.land%2Fr%2Fg19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y%2Farisanku&chainId=onyx-1).

<details>
<summary>First 33 transactions, sent with gnokey (tx hashes)</summary>

| Step | Signer | Call | Tx hash |
|---|---|---|---|
| deploy package | dev | `addpkg p/…/arisan/v0` | `28hMukEeUfETNcJVr5G+I0WDG1u4+C9JW9Vl/gU4q0A=` |
| deploy realm | dev | `addpkg r/…/arisanku` | `ZHtC4AQuF4yWJJ8k9p1cdNkxQmFnOI9kytf5GTe7Twk=` |
| c1 create | dev (Rizki) | `CreateCircle("Arisan Keluarga RT 09","Rizki","0.5",3,2,"giliran")` | `UbXJurXupQYaLFviECEuV1Ezq2xID9LD9pZsSYyrfBw=` |
| c1 join | Ayu | `Join(1,"Ayu")` | `/hbF7QwZafkrddj8mk2UL+X/Irx33EeOvPGCfMeWHcQ=` |
| c1 join | Budi | `Join(1,"Budi")` → auto-start | `R/X9YmyLC42cGdtFwlsgtonCpEnjgeAdPiJl9otG2pU=` |
| c1 r1 pay | Rizki | `Pay(1)` + 0.5 GNOT | `kvZBvKSCeXjHihgltGBre2DZGNsfTpVJGwRJNf9wgV4=` |
| c1 r1 pay | Ayu | `Pay(1)` + 0.5 GNOT | `0aEDI+cWUiWRidf0E2FgxNp8uzR2RvFf5PujytDl8U0=` |
| c1 r1 pay | Budi | `Pay(1)` + 0.5 GNOT | `5Kif928G7Fo6r9c/XW7S3aWnjMMHBx9jPZsDZFwL1uA=` |
| c1 r1 draw | Budi | `Draw(1)` → Rizki wins 1.5 GNOT | `ZhNbxobaPhxeXNYQ+oJfU2j3LtV4186CzdXnY0gtehw=` |
| c1 r2 pay | Rizki | `Pay(1)` | `L2DiCyz61640h2ekbdJg3AR6fOCRzqUc6sPC1/qjVsc=` |
| c1 r2 pay | Ayu | `Pay(1)` | `iwlWz3GOBxlegf595SQ6nY4ZmMNeQN1jwW7bBg3A4nk=` |
| c1 r2 pay | Budi | `Pay(1)` | `qx2RAKGt5TKgQnNnsPNwzExXVjiMMpmia2nqrrXyrT0=` |
| c1 r2 draw | Ayu | `Draw(1)` → Ayu wins | `XCAB47azJjCat/U6xiVc9IchxaA1cAN6Doh8D0TOuvU=` |
| c1 r3 pay | Rizki | `Pay(1)` | `q0TnJ93asHxG7rbY5b5SQ0wdyHC4USE1onUQ32RGoVw=` |
| c1 r3 pay | Ayu | `Pay(1)` | `icUlKW/hBnA2wkEejSgEF3wt0EEX39z86H6UfL+s7tU=` |
| c1 r3 pay | Budi | `Pay(1)` | `wOFf1TpHuvC97Y3Qh8W831OYnnbGZwVb8xX5ACOvUgE=` |
| c1 r3 draw | Ayu | `Draw(1)` → Budi wins, circle finished | `d2nbRNP8FJ1W+nmZDX6weE8NHS84wIJypAW5zcO7XNM=` |
| c2 create | Ayu | `CreateCircle("Arisan Kantor Lt 3","Ayu","1",4,3,"kocok")` | `kWGie6s1M641RoqkN1V9PFhl4xUWVY6BJSJ70ozmb/I=` |
| c2 join | Budi | `Join(2,"Budi")` | `Yy4NYwis3uwde81kQGSfrWXzgrEn+xtBlpA2TRZHPf4=` |
| c2 join | Cici | `Join(2,"Cici")` | `Ht3awK/rIxZXbCigEVkYdBuMHnr2k0O/MiJ4GGHnV4M=` |
| c2 join | Dewi | `Join(2,"Dewi")` → auto-start | `86MPB7mUZqiWWA5e2tzRwAMum+aMarYQeoVcAgt9JGA=` |
| c2 r1 pay | Ayu | `Pay(2)` + 1 GNOT | `H5FLUIc57MGIlbnDU7rHebZznxFTUlk7e994LDdZ8qE=` |
| c2 r1 pay | Budi | `Pay(2)` + 1 GNOT | `6/CK2eZuM33wotea4Tbe/5UZSZzv8Y/0Q4GXeQnGtYs=` |
| c2 r1 pay | Cici | `Pay(2)` + 1 GNOT | `IXn3Q3lw3PM7UL6tzDXNB6bKoA5WLwhzZI9MDIKMXV8=` |
| c2 r1 pay | Dewi | `Pay(2)` + 1 GNOT | `PKlDYKSwgbso9nGZfONvjp5KY65MS1pVzoscbUm7884=` |
| c2 r1 draw | Cici | `Draw(2)` → kocok picks Ayu, 4 GNOT | `VeDfBHSmY5utjs2FuHr5n5pED/7vPOCzHDo5lzCMVL4=` |
| c2 r2 pay | Ayu | `Pay(2)` | `vvs7RQCAfVTHP5pP+o/I/aUnsnX9xP+OvHGPr4f5+qM=` |
| c2 r2 pay | Budi | `Pay(2)` | `UBkxsFB4dYZbk0BAImfPPmIiK2+nmjQNFPDUGIszHK8=` |
| c2 r2 pay | Cici | `Pay(2)` (Dewi does not pay) | `1irpqYQCOivuwo+/owFaVcEZ0KwNXrTNyUNwGvtodac=` |
| c3 create | Rizki | `CreateCircle("Arisan Gnome Tavern","Rizki","0.25",5,10080,"giliran")` | `RNzxUYQIFZfHvBcYtDcu5axhKv7z7+d4rS4Olbv08mU=` |
| c3 join | Cici | `Join(3,"Cici")` | `pJYzbsnP0jbhR6tv7hDhDMfYIjDzBrFQjvNQQ3wWDVs=` |
| c2 r2 draw | Budi | `Draw(2)` before the deadline → **rejected** ("round is still open"); after the deadline → Budi wins 3 GNOT, Dewi gets debt #1 | `cL+Xvgb5awAkoQWKfgoRIwMBlW9GOeAn2u4OpxfbV40=` |
| c2 settle | Dewi | `PayDebt(1)` + 1 GNOT → forwarded to Budi | `dfPkTIlaoFSH5lO+mg1OnOluz4QfWCUqqVJm5r1gAqg=` |

</details>

## The web app

**Live:** https://muhamadrizki025.github.io/arisanku/ (source in [`web/`](web), served by GitHub Pages from `main`).

It reads and writes **realm v2** by default; add `?v=1` (or use the *v1 archive* card on the home page) to open the original v1 realm. A mobile-first client for people who have never seen gnoweb: open the link from a WhatsApp group, connect Adena, join, pay, draw. No backend and no build step: three static files that talk to the chain.

| | How |
|---|---|
| **Reads** | `POST` to the Onyx RPC (`abci_query`): `vm/qeval` for `CircleCount()`, `CircleJSON(id)`, `TrustScore(addr)`, `TotalPaidOut()`; `vm/qrender` for the round-history and debt tables of `Render("circle/{id}")` and the member stats of `Render("member/{addr}")`. Refreshes every 15 s; the header shows the latest block height. |
| **Writes** | `window.adena.DoContract` with a `/vm.m_call` message to the realm: `CreateCircle`, `Join`, `Start`, `Leave`, `Cancel`, `Pay` (attaches the exact iuran as `send`), `Draw`, `PayDebt`. It asks Adena to switch to (or add) `onyx-1` first, then shows the result with a Gnoscan link. Transactions carry the memo `ArisanKu web`. |
| **Screens** | Home (live stats, open / running / finished circles, your circles), circle page (arisan wheel, context-aware actions, live deadline countdown, members with trust scores, round history, debts with *settle for them*, WhatsApp share), member profile (trust gauge, track record, open debts), create form (validation that mirrors the realm, live preview of the wheel and payouts), how-it-works. |
| **No wallet** | Read-only mode with an install hint; every action also has a prefilled gnoweb `$help` link, so nothing depends on this app. |
| **Details** | Bahasa Indonesia / English toggle, 390 px-first layout, self-hosted Plus Jakarta Sans (an Indonesian typeface by Tokotype) and Fraunces, kawung batik motif, `prefers-reduced-motion` respected, all on-chain text HTML-escaped. |

How the demo was recorded: circle #4 and rounds 3–4 of circle #2 were played on the **live Pages site** in a headless browser. A small test stand-in for `window.adena` passed each `DoContract` message unchanged to `gnokey maketx call` with our five testnet keys, so every transaction below came from the app's own code path; the Adena pop-up itself is not part of the recording. You can check the memo `ArisanKu web` on [this Draw on Gnoscan](https://gnoscan.io/transactions/details?txhash=KTaOgoQ34cxy0YogKYzaTfwx%2FXcTDMWZXB8%2FOUgCoKk%3D&chainId=onyx-1).

| | |
|---|---|
| **Create a circle** (live preview)<br><img src="docs/screenshots/web-02-create.png" width="420"> | **Draw: the pot is paid in the same tx**<br><img src="docs/screenshots/web-03-draw-winner.png" width="420"> |
| **Debt → settled → debtor wins later; circle finished**<br><img src="docs/screenshots/web-04-debt-settled-finished.png" width="420"> | **Member profile and trust score**<br><img src="docs/screenshots/web-05-member.png" width="420"> |
| **On a phone: ID home, a started circle, read-only mode**<br><img src="docs/screenshots/web-06-mobile.png" width="420"> | **A web-app tx on Gnoscan (memo `ArisanKu web`)**<br><img src="docs/screenshots/web-07-gnoscan-web-tx.png" width="420"> |

<details>
<summary>The 25 transactions sent through the web app (tx hashes)</summary>

| step | signer | call | tx hash |
|---|---|---|---|
| c4 create | Rizki | `CreateCircle("Arisan Warung Kopi","Rizki","0.5",3,60,"kocok")` | `QiJRcxSxKjMVQ23d4yJgVEcvTl+38/4HqEUqygY3Rz8=` |
| c4 join | Ayu | `Join(4,"Ayu")` | `RGihQEtAKTzkCHuO91n1OHveDnTkfiDTWkFe58VDu3Q=` |
| c4 join | Budi | `Join(4,"Budi")` → auto-start | `7tAdEfZoyq5JTaPJY/9dUEhz1pOofFkooh1trOagBcc=` |
| c4 r1 pay | Rizki | `Pay(4)` + 0.5 GNOT | `OA1rqvgk9nzG9q/QC6ZUhOWH8QhwciWv4dD/24Rk8gw=` |
| c4 r1 pay | Ayu | `Pay(4)` | `ySQGxyGcDYcl6Ud+3HxmsHIiP422eAxZ3x/mTQ+eLSs=` |
| c4 r1 pay | Budi | `Pay(4)` | `HjNbKKmxXGHMNGrsBpObt2QWaxGlfKFbEBPuLsfqMa4=` |
| c4 r1 draw | Budi | `Draw(4)` → Rizki wins 1.5 GNOT | `KTaOgoQ34cxy0YogKYzaTfwx/XcTDMWZXB8/OUgCoKk=` |
| c4 r2 pay | Rizki | `Pay(4)` | `bGDks5Yn5oGOcCJXXTzA9nZ8dts54MN2dK0Zsr3xgYM=` |
| c4 r2 pay | Ayu | `Pay(4)` | `lWz3RTlBNNPZZ4xf8yG+FK6oAiUumTC1DDJu/8mqqOE=` |
| c4 r2 pay | Budi | `Pay(4)` | `uQ8MLejEsRyo2fsy+AN928bgmwnYtF52ll/+6wUxpgM=` |
| c4 r2 draw | Ayu | `Draw(4)` → Ayu wins | `OXxSzagTWc3yMPXdPHmB8gf7Lqhtzbqj6f/A0Vc2X7g=` |
| c4 r3 pay | Rizki | `Pay(4)` | `BzbW/3jMdkZcEHWu23L5Skfp96TabqtnNMM0ngj/6kk=` |
| c4 r3 pay | Ayu | `Pay(4)` | `ncnkUnJVj5oDJ6zAnCTH2LYbNgicayWOEx8uKAzT1kw=` |
| c4 r3 pay | Budi | `Pay(4)` | `rV7k9m7cCzq2sozTZ2SeeILXl+KS2SEPc4pq81R30Eg=` |
| c4 r3 draw | Ayu | `Draw(4)` → Budi wins, circle finished | `6RrBKssiJhCt45kauXM/SYoKl10XhUntiS5kLEnoQRA=` |
| c2 r3 pay | Ayu | `Pay(2)` + 1 GNOT (late) | `BfE2pvuwWmIZDCBrX2YBD89rt7nQcWxHhZTBKVLMMis=` |
| c2 r3 pay | Budi | `Pay(2)` (late) | `qWaJFHdbtkJS5Tw0zBdXjm3RTu1HL+7iY2Vk6oqRfso=` |
| c2 r3 pay | Cici | `Pay(2)` (late) | `QXMHgoentQtP+fn0fvOwTexpxXtrNAcT+Fn98Gtlt80=` |
| c2 r3 pay | Dewi | `Pay(2)` (late) | `daYU0ybV7oTYX91chiPSdzuU4CE23vaCW9OlpXFkf9k=` |
| c2 r3 draw | Cici | `Draw(2)` → Dewi wins 4 GNOT (debt settled earlier, so eligible) | `sUh5CRf39ZwmE3PNRbPDdnQuoTbO6MYiu6B+ot4mxcY=` |
| c2 r4 pay | Ayu | `Pay(2)` | `7oQpUBo5flShvgd3oWTaT3rACF5iAiINCs0z7MWouJI=` |
| c2 r4 pay | Budi | `Pay(2)` | `5MM2XRg434jwnvr3JNw+MgC1tMtVhltlhKxLa4A222E=` |
| c2 r4 pay | Cici | `Pay(2)` | `/DjcxCsVmg+jFmZ54trA5/S0GxguZwRe19wyQphf6uc=` |
| c2 r4 pay | Dewi | `Pay(2)` | `Mg91BSGI8tvbywYeXS/zv6/U7e8VOUsj/DGl9LQ60Ks=` |
| c2 r4 draw | Dewi | `Draw(2)` → Cici wins, circle finished | `JyTNFLY2m9jsuT6jedr0CF5p5Ioeevr7ZuU7E7T9Ig8=` |

</details>

## Screenshots (gnoweb)

| | |
|---|---|
| **Home**: live stats, open / running / finished circles<br><img src="docs/screenshots/01-home.png" width="420"> | **Open circle**: one-click Join, auto-start when full<br><img src="docs/screenshots/02-open-circle.png" width="420"> |
| **Everyone paid → Draw unlocks**<br><img src="docs/screenshots/03-ready-to-draw.png" width="420"> | **Pot paid out, round history with block heights**<br><img src="docs/screenshots/04-round-paid-out.png" width="420"> |
| **Missed payment → public debt to the winner**<br><img src="docs/screenshots/05-debt-recorded.png" width="420"> | **Debt settled with PayDebt**<br><img src="docs/screenshots/06-debt-settled.png" width="420"> |
| **Member page: portable trust score**<br><img src="docs/screenshots/07-member-reputation.png" width="420"> | **Create a circle from a gnoweb form**<br><img src="docs/screenshots/08-create-circle.png" width="420"> |
| **How it works (EN + Bahasa Indonesia)**<br><img src="docs/screenshots/09-how-it-works.png" width="420"> | **Circle finished: everyone won exactly once**<br><img src="docs/screenshots/11-circle-finished.png" width="420"> |

The `Pay` function as gnoweb shows it, with its documentation: [`docs/screenshots/10-pay-function.png`](docs/screenshots/10-pay-function.png).

## Try it in 2 minutes

1. Install [Adena](https://adena.app), switch it to the Onyx testnet (`onyx-1`; the app offers to switch for you) and get testnet GNOT from the [Onyx faucet](https://faucet.gno.land).
2. Open [circle #3 "Arisan Teman Rizki"](https://muhamadrizki025.github.io/arisanku/web/#/c/3) in the web app (v2; the v1 circle [#3 "Arisan Gnome Tavern"](https://muhamadrizki025.github.io/arisanku/web/?v=1#/c/3) also still has seats), press **Connect Adena**, then **Join this circle**. Or [start your own circle](https://muhamadrizki025.github.io/arisanku/web/#/new) with a short round length and send the link to a friend.
3. When the circle starts, press **Pay** (the exact iuran is attached for you), then **Draw** once everyone has paid or the deadline has passed. The winner receives the pot in that same transaction.
4. Open any member to see their trust score.

Prefer no extra frontend? The same steps work in gnoweb: [circle #3](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2:circle/3) · [start a circle](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2:new).

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    W["Web app (GitHub Pages)<br/>static HTML/CSS/JS"]
    G["gnoweb<br/>Render() + $help tx links"]
    K["gnokey / bots"]
  end
  A["Adena wallet"]
  subgraph Chain["Gno.land onyx-1"]
    R["realm r/…/arisanku/v2<br/>circles · debts · reputation<br/>GNOT escrow"]
    P["package p/…/arisan/v0<br/>modes · entropy · PickWinner · SVG wheel"]
    B["banker (native GNOT)"]
  end
  W -- "vm/qeval CircleJSON, TrustScore<br/>vm/qrender history, debts" --> R
  W -- "DoContract /vm.m_call<br/>Join · Pay + send · Draw · PayDebt" --> A --> R
  G --> R
  K -- "maketx call" --> R
  R -- imports --> P
  R -- "RealmSend: pot → winner,<br/>debt → creditor, refunds" --> B
```

```
repo/
├── gnowork.toml                      # workspace: `gno test ./...` from the root
├── p/arisan/v0/                      # stateless, reusable package
│   ├── arisan.gno                    #   Mode (giliran/kocok), ParseMode, MixEntropy, PickIndex,
│   │                                 #   PickWinner, FormatGNOT, ShortAddr, ProgressBar
│   ├── wheel.gno                     #   Wheel / WheelImage: SVG arisan wheel (data: URI image)
│   └── arisan_test.gno               #   8 tests
├── r/arisanku/                       # realm v1 (as submitted, deployed, unchanged)
│   ├── arisanku.gno                  #   Circle / Member / Debt / Reputation, crossing functions,
│   │                                 #   read APIs, guards
│   ├── render.gno                    #   gnoweb UI: home, circle/{id}, member/{addr}, new, how
│   ├── arisanku_test.gno             #   9 tests (lifecycle, guards, debts, kocok, render/JSON)
│   └── v2/                           # realm v2 (current rules, web app default)
│       ├── arisanku.gno              #   + debt netting, MaxRollovers close, refund-safe reputation,
│       │                             #     caller-independent Kocok seed, RulesVersion()
│       ├── render.gno                #   + closed status, netted amounts in history
│       └── arisanku_test.gno         #   17 tests (v1's 9, adapted, + 8 new) with solvency checks
├── web/                              # static web app (GitHub Pages), no build step
│   ├── index.html · style.css        #   mobile-first layout, ID/EN
│   ├── app.js                        #   RPC reads (vm/qeval, vm/qrender) + Adena DoContract writes
│   └── fonts/                        #   self-hosted OFL fonts
└── index.html                        # Pages root → redirects to web/
```

**Package `gno.land/p/…/arisan/v0`** keeps no state, so any realm can reuse it with its own storage, token or rules (a GRC20 arisan, a DAO-run arisan, a savings-goal app).

**Realm `gno.land/r/…/arisanku/v2`** (and v1 before it) stores everything in `avl.Tree`s: `circles` and `debts` (zero-padded ids), `reps` and `memberships` (by address).

| Crossing function | Who | What |
|---|---|---|
| `CreateCircle(name, nickname, contribution, members, periodMinutes, mode) int` | anyone | new circle; caller is member #1 |
| `Join(circleID, nickname)` | anyone | take a seat; auto-starts when full |
| `Leave(circleID)` | member (not creator) | before start only |
| `Start(circleID)` / `Cancel(circleID)` | creator | start early with ≥2 members / cancel before start |
| `Pay(circleID)` + exact iuran | member, **direct user call** | deposit for the current round |
| `Draw(circleID) address` | anyone | when all paid or deadline passed; pays the winner, records debts |
| `PayDebt(debtID)` + exact amount | anyone, **direct user call** | settles a debt, forwards coins to the creditor |

| Read API (safe for `vm/qeval`) | Returns |
|---|---|
| `CircleJSON(id) string` | JSON summary of a circle (members, paid, won_round, open_debts, deadline) |
| `TrustScore(addr) int` | 0–100 reputation score (50 for new addresses) |
| `CircleCount() int` / `TotalPaidOut() int64` | global stats |
| `RulesVersion() string` | `"2.0.0"` (v2 only) |
| `Render(path)` | gnoweb pages: `""`, `circle/{id}`, `member/{addr}`, `new`, `how` |

**Round decision (`Draw`, v2)**

1. Seed = `SHA-256(circle entropy ‖ "draw" ‖ round ‖ #history)`. The circle entropy already folds in the creation, every join and every payment (payer, height, time); nothing about the `Draw` call itself goes in.
2. Candidates = members who **paid** this round and **haven't won** yet, debt-free ones first. Only if no debt-free member paid do indebted payers become candidates.
3. No candidate → refund every payer (and undo the on-time/late credit), mark non-payers as missed, repeat the round with a new deadline. After `MaxRollovers` (3) such rounds in a row the circle is `closed`.
4. Otherwise pick the winner (`Giliran`: first candidate in join order; `Kocok`: `candidates[seed mod n]`). If the winner has open debts in this circle, pay them to their creditors from the pot (oldest first), then send the rest to the winner with `BankerTypeRealmSend`. Record a `Debt` for every non-payer (creditor = winner), append the round to the public history, and start the next round or finish the circle.

## Security and threat model

| Threat | Who | Mitigation | Test / evidence |
|---|---|---|---|
| Organiser runs off with the pot | creator | No organiser holds funds: the realm escrows each round and pays out in the deciding tx. The creator's only powers are `Start` early and `Cancel` before start (nothing is held then). | `TestJoinLeaveStartCancel`, `TestGiliranFullLifecycle` |
| Fake payment (coins never reached the realm) | any caller, an intermediate realm, a `maketx run` script | `Pay`/`PayDebt` require `cur.Previous().IsUserCall()` **and** exactly one coin of exactly the expected `ugnot` amount in `OriginSend`. | `TestPayGuards`, `TestPayRejectsIntermediateRealm` |
| Caller spoofing | another realm | every crossing function goes through `callerOf(cur)` (`cur.IsCurrent()`), caller = `cur.Previous().Address()` | all tests |
| Winner stops paying / member disappears | member | after the deadline anyone can `Draw`; the miss becomes a public debt to that round's winner; debt-free members win first; a debtor's pot settles their debts first; a circle whose remaining seats stop paying closes after 3 refunded rounds | `TestMissedPaymentBecomesDebt`, `TestIndebtedLastMemberWinsWithNetting`, `TestNettingSeveralDebts`, `TestRefundRollsBackReputationAndCloses` |
| Stuck funds / insolvency | bug | the realm only sends what it holds for the round or what arrived in the same `PayDebt` tx; tests assert `realm balance == Σ held` after every money-moving step | `assertSolvent` in the v2 tests |
| Trust score farming | member | score only moves on real outcomes; refunded payments are reversed (v2); score clamped 0–100 | `TestRefundRollsBackReputationAndCloses`, `TestTrustScoreBounds` |
| Kocok manipulation | whoever calls `Draw` | v2 seed ignores the `Draw` call (height, time, caller) | `TestKocokSeedIgnoresDrawCaller` |
| Kocok manipulation | the last payer, a block proposer | **not fully solved**: the last payer can choose *when* to pay, which changes the seed. Each retry costs them a block and is visible. Use *Giliran* (zero trust) for high-value circles; commit-reveal or a VRF is on the roadmap. | documented in the UI and here |
| Markdown / HTML / SVG injection | any user text | names and nicknames are whitelisted and length-capped; the SVG wheel escapes text; the web app HTML-escapes all on-chain text | `TestCreateValidation` |
| Unbounded state / gas | spammer | 2–12 members, 0.1–1,000,000 GNOT iuran, 1 min–31 days rounds; per-circle work is bounded by the member count. Debt lookup iterates the debt tree, fine at testnet scale; a per-circle index is planned before mainnet. | `TestCreateValidation` |

**Notes**

- **Inbound payments are verified the way the Gno docs require.** `Pay` and `PayDebt` first assert `cur.Previous().IsUserCall()`, then check `unsafe.OriginSend()` contains *exactly one* coin of *exactly* the expected `ugnot` amount. The pair matters: only for a direct user call is `OriginSend` guaranteed to have landed on this realm. Coins routed through an intermediate realm or a `maketx run` script are rejected; `TestPayRejectsIntermediateRealm` covers this with an attacker code realm.
- **Spoofing guard.** Every crossing function goes through `callerOf(cur)`, which panics unless `cur.IsCurrent()`, and identifies the caller as `cur.Previous().Address()`.
- **Solvency.** The realm only ever sends what it holds for the round (`Held`) or what was attached to the very same `PayDebt` transaction. Tests assert realm and member balances after payouts, refunds and settlements, and that the realm ends every completed scenario holding exactly 0.
- **No stuck funds.** No-eligible-winner rounds refund payers; circles hold nothing before they start, so `Cancel`/`Leave` need no refunds.
- **Injection-safe UI.** Circle names and nicknames are whitelisted (letters, digits, space and `- _ . , ' & !`, length-capped) instead of trying to escape markdown, HTML and SVG separately; the SVG wheel additionally HTML-escapes its text.
- **Bounded state.** 2–12 members, 0.1 to 1,000,000 GNOT iuran, 1 minute to 31 days per round, 6-decimal amounts parsed without floats.
- **Honest limits.** *Kocok* entropy is not a VRF: the last payer (or a block proposer) has slight influence; since v2 the `Draw` caller has none. *Giliran* mode needs zero trust. Native GNOT only for now. This is a testnet demo, not financial advice, and the code has not had an independent audit.

## How to test

Requirements: the `gno` CLI (built from [gnolang/gno](https://github.com/gnolang/gno), `chain/mainnet` branch; tested with commit `8364821`, Go 1.27).

```bash
git clone https://github.com/muhamadrizki025/arisanku && cd arisanku
gno test ./... -v     # 34 tests: 8 package + 9 realm v1 + 17 realm v2
gno lint ./...        # clean
```

```
ok      ./p/arisan/v0     1.92s
ok      ./r/arisanku      2.61s
ok      ./r/arisanku/v2   0.87s
```

v2 adds: debtor-wins-with-netting (one and several debts), rollover → refund that reverses reputation → close after 3, rollover streak reset, late payment accounting, trust score bounds, Kocok seed independence from the `Draw` caller and block, `RulesVersion`, and `Leave` undoing the join on the member's record. Every new money test ends with the solvency invariant.

What the v1 realm tests cover: the full Giliran lifecycle with balance checks, input validation, join / leave / start / cancel rules, payment guards (wrong amount, extra coins, double pay, non-member, early draw), the intermediate-realm bypass, missed payment → debt → settle-by-family → debtor can win again, the no-eligible-winner refund path, Kocok "everyone wins exactly once", GNOT parsing, and every Render route plus `CircleJSON`.

To click through the UI locally, load both folders with [`gnodev`](https://docs.gno.land) and open the realm path in the browser it starts. The web app is static: `python3 -m http.server -d web` serves it locally against the public Onyx RPC.

## gnokey cheat-sheet

```bash
REALM=gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku/v2   # v1: drop /v2
NET="-chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443"
TX="-gas-fee 50000ugnot -gas-wanted 30000000 -broadcast $NET"   # onyx gas price: 1ugnot per 1000 gas

# create a 3-person circle, 0.5 GNOT per round, 60-minute rounds, fixed turns
gnokey maketx call -pkgpath $REALM -func CreateCircle \
  -args "Arisan Kos Melati" -args "Rizki" -args "0.5" -args 3 -args 60 -args giliran $TX mykey

# join circle #3
gnokey maketx call -pkgpath $REALM -func Join -args 3 -args "Ayu" $TX mykey

# pay this round's iuran (attach exactly the contribution)
gnokey maketx call -pkgpath $REALM -func Pay -args 1 -send 500000ugnot $TX mykey

# decide the round (anyone, once everyone paid or the deadline passed)
gnokey maketx call -pkgpath $REALM -func Draw -args 1 $TX mykey

# settle debt #1 on someone's behalf
gnokey maketx call -pkgpath $REALM -func PayDebt -args 1 -send 1000000ugnot $TX mykey

# read-only queries (no key needed)
gnokey query vm/qeval -data "$REALM.CircleJSON(1)" -remote https://rpc.onyx.testnets.gno.land:443
gnokey query vm/qeval -data "$REALM.TrustScore(\"g1p9xhk7lxlej2xe0mpq2f9p95xsc5zww85a8yvj\")" -remote https://rpc.onyx.testnets.gno.land:443
gnokey query vm/qrender -data "$REALM:circle/1" -remote https://rpc.onyx.testnets.gno.land:443
```

## Roadmap

- [ ] **Mainnet (`gnoland-1`) deployment** with a community launch in Indonesian arisan groups
- [ ] **GRC20 iuran**: stablecoin or community-token circles alongside native GNOT
- [ ] **Invite-only circles & minimum trust score** to join (gate on `TrustScore`)
- [ ] **Bidding arisan** (*arisan lelang*): members bid a discount to take the pot early, the discount is shared with the others
- [x] **Kocok draw independent of the `Draw` caller** (v2)
- [x] **Every circle terminates**: debt netting + close after 3 refunded rounds (v2)
- [ ] **Stronger randomness** for Kocok: commit-reveal by members, or a VRF / randomness beacon when one is available on Gno.land
- [ ] **Notifications**: a small bot that reads the events and pings members (Telegram / WhatsApp) before deadlines
- [ ] **Profiles via `r/sys/users`** usernames instead of nicknames; shareable circle cards
- [x] **Mobile-first web app** with Adena wallet connect ([live](https://muhamadrizki025.github.io/arisanku/))
- [ ] `HistoryJSON` / `DebtsJSON` read APIs and a per-circle debt index, so clients no longer parse `Render` tables
- [ ] Independent review of the payment paths before real value is held

## License & credits

[MIT](LICENSE) © 2026 Muhamad Rizki.

Built solo by **Muhamad Rizki** (Indonesia) for the Gnome Tavern Hackathon on Gno.land.
Built with AI assistance.

*ArisanKu is an independent community project and is not affiliated with or endorsed by Gno.land / NewTendermint.*
