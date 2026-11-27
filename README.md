# 🫙 ArisanKu — *arisan tanpa bandar*

**Trustless rotating savings circles on Gno.land.** The realm holds the pot, picks the winner by a public rule and pays out in the same transaction, so nobody has to trust an organiser with the group's money.

[![Live on Gno.land testnet](https://img.shields.io/badge/live-onyx--1%20testnet-2f9e6b)](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku)
[![tests](https://img.shields.io/badge/gno%20test-17%20passing-2f9e6b)](#how-to-test)
[![lint](https://img.shields.io/badge/gno%20lint-clean-2f9e6b)](#how-to-test)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> Built for the **Gnome Tavern Hackathon** (Gno.land × DoraHacks).
> 🔗 **Live app:** https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku
> 🎬 **Demo video (1:53, captioned):** [`docs/arisanku-demo.mp4`](docs/arisanku-demo.mp4), also on the DoraHacks BUIDL page

<p align="center"><img src="docs/screenshots/03-ready-to-draw.png" width="720" alt="A running ArisanKu circle: the SVG arisan wheel, circle facts and the Pay / Draw buttons"></p>

---

## Contents

- [What is an arisan?](#what-is-an-arisan)
- [The problem: the *bandar*](#the-problem-the-bandar)
- [What ArisanKu does](#what-arisanku-does)
- [Live deployment](#live-deployment)
- [Screenshots](#screenshots)
- [Try it in 2 minutes](#try-it-in-2-minutes)
- [Architecture](#architecture)
- [Security notes](#security-notes)
- [How to test](#how-to-test)
- [gnokey cheat-sheet](#gnokey-cheat-sheet)
- [Roadmap](#roadmap)
- [License & credits](#license--credits)

---

## What is an arisan?

An **arisan** is Indonesia's rotating savings circle (a ROSCA, *rotating savings and credit association*). A group agrees on a fixed contribution, the **iuran**. Every round everyone pays in, and one member who hasn't won yet takes the whole pot home. After *N* rounds each of the *N* members has received the pot exactly once.

Tens of millions of Indonesians run arisan at the office, in the neighbourhood (RT/RW) and in the family. The same institution exists all over the world: *tanda* (Mexico), *hui* (China), *susu* (West Africa), *chit funds* (India), *tontines* (France / Francophone Africa).

## The problem: the *bandar*

Off-chain, an arisan runs on trust in the organiser, the **bandar**, who holds the cash and "shakes the jar" (**kocok**) to pick the winner. *"Bandar arisan kabur"* (the organiser ran off with the money) is a recurring headline. The other classic failure is members who stop paying once they have already won.

## What ArisanKu does

ArisanKu replaces the bandar with a Gno realm:

| | Off-chain arisan | ArisanKu |
|---|---|---|
| Who holds the money | the bandar | the realm (native GNOT escrow) |
| Who picks the winner | the bandar shakes a jar | a public rule: **Giliran** (fixed turns) or **Kocok** (auditable on-chain draw) |
| Payout | whenever the bandar hands it over | in the **same transaction** that decides the round |
| Someone doesn't pay | the round stalls, arguments | after the deadline anyone calls **Draw**; the missed payment becomes a public **utang** (debt) owed straight to that round's winner |
| Winner stops paying | common, hard to chase | members with an open debt **cannot win** until it's settled; anyone (family) can settle for them |
| Nobody eligible | — | every payer is **refunded** and the round repeats: funds never get stuck |
| Reputation | word of mouth | a portable **trust score** per address across every circle |

**Features**

- **Two winner modes.** *Giliran*: the earliest-joined eligible member wins, fully predictable. *Kocok*: winner drawn among eligible members from entropy mixed by every join, payment and the draw itself (SHA-256, length-prefixed, auditable).
- **Deadlines that can't be stalled.** Each round has a period (1 minute to 31 days). Draw opens when everyone has paid *or* the deadline has passed.
- **Debt to the winner, not to the house.** A missed contribution is recorded as a `Debt{Debtor, Creditor, Amount}`; `PayDebt` forwards the coins directly to the creditor.
- **Portable reputation.** On-time, late, missed, settled, wins, contributed, received. The score starts at 50: +5 on-time, +2 late, +4 settled debt, −15 missed (clamped 0–100). Readable by any realm through `TrustScore(addr)`.
- **Fully usable from gnoweb, no frontend needed.** SVG "arisan wheel" with per-seat colours, stat cards, one-click tx buttons (`Join`, `Pay` with the exact `-send` pre-filled, `Draw`, `Settle`), a `<gno-form>` to create a circle, member profile pages and a bilingual (EN/ID) explainer.
- **Composable.** A stateless, reusable package `p/…/arisan/v0` (modes, entropy, winner picking, formatting, SVG wheel) plus read APIs (`CircleJSON`, `TrustScore`, `CircleCount`, `TotalPaidOut`) and events (`CircleCreated`, `Joined`, `Paid`, `Drawn`, `DebtRecorded`, `DebtSettled`, `RoundRolledOver`, `Finished`, …) for wallets, bots and other realms.
- **Circle lifecycle:** `CreateCircle → Join … (auto-start when full, or Start) → each round: Pay × N → Draw → … → Finished`. `Leave` and `Cancel` are possible before the start (no funds are held then).

## Live deployment

Network: **Gno.land testnet Onyx** (chain id `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`).

| | Path | Deploy tx (height) |
|---|---|---|
| Realm | [`gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku`](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku) | `ZHtC4AQuF4yWJJ8k9p1cdNkxQmFnOI9kytf5GTe7Twk=` (1453893) |
| Package | [`gno.land/p/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisan/v0`](https://onyx.testnets.gno.land/p/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisan/v0) | `28hMukEeUfETNcJVr5G+I0WDG1u4+C9JW9Vl/gU4q0A=` (1453867) |

Useful pages: [source](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku$source) · [functions / actions](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku$help) · [start a circle](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku:new) · [how it works](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku:how)

### Demo data on chain (real transactions, 5 wallets)

| Circle | Setup | What it shows | State |
|---|---|---|---|
| [#1 Arisan Keluarga RT 09](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku:circle/1) | 3 members · 0.5 GNOT · Giliran · 2-min rounds | full happy path: 9 payments, 3 draws, 3 × 1.5 GNOT paid out | ✅ finished |
| [#2 Arisan Kantor Lt 3](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku:circle/2) | 4 members · 1 GNOT · Kocok · 3-min rounds | random draw; Dewi misses round 2 → Draw rejected before the deadline, accepted after → debt to the winner → settled with `PayDebt` | running (round 3) |
| [#3 Arisan Gnome Tavern](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku:circle/3) | 5 seats · 0.25 GNOT · Giliran · weekly | **open: judges can join it** | 🟢 open 2/5 |

11.5 GNOT has been paid to winners so far (`TotalPaidOut()`), plus 1 GNOT of settled debt forwarded to its creditor.

<details>
<summary>All 33 transactions (tx hashes)</summary>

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

## Screenshots

| | |
|---|---|
| **Home**: live stats, open / running / finished circles<br><img src="docs/screenshots/01-home.png" width="420"> | **Open circle**: one-click Join, auto-start when full<br><img src="docs/screenshots/02-open-circle.png" width="420"> |
| **Everyone paid → Draw unlocks**<br><img src="docs/screenshots/03-ready-to-draw.png" width="420"> | **Pot paid out, round history with block heights**<br><img src="docs/screenshots/04-round-paid-out.png" width="420"> |
| **Missed payment → public debt to the winner**<br><img src="docs/screenshots/05-debt-recorded.png" width="420"> | **Debt settled with PayDebt**<br><img src="docs/screenshots/06-debt-settled.png" width="420"> |
| **Member page: portable trust score**<br><img src="docs/screenshots/07-member-reputation.png" width="420"> | **Create a circle from a gnoweb form**<br><img src="docs/screenshots/08-create-circle.png" width="420"> |
| **How it works (EN + Bahasa Indonesia)**<br><img src="docs/screenshots/09-how-it-works.png" width="420"> | **Circle finished: everyone won exactly once**<br><img src="docs/screenshots/11-circle-finished.png" width="420"> |

The `Pay` function as gnoweb shows it, with its documentation: [`docs/screenshots/10-pay-function.png`](docs/screenshots/10-pay-function.png).

## Try it in 2 minutes

1. Get testnet GNOT from the [Onyx faucet](https://faucet.gno.land) into a wallet such as [Adena](https://adena.app) (switch it to the Onyx testnet).
2. Open [circle #3 "Arisan Gnome Tavern"](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku:circle/3) and press **Join this circle**, or [start your own circle](https://onyx.testnets.gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku:new) with a 1–2 minute round length and invite a friend.
3. When the circle starts, press **Pay** (the exact iuran is pre-filled as `-send`), then **Draw** once everyone has paid or the deadline has passed. The winner receives the pot in that same transaction.
4. Check anyone's reputation at `…/arisanku:member/<address>`.

## Architecture

```
repo/
├── gnowork.toml                      # workspace: `gno test ./...` from the root
├── p/arisan/v0/                      # stateless, reusable package
│   ├── arisan.gno                    #   Mode (giliran/kocok), ParseMode, MixEntropy, PickIndex,
│   │                                 #   PickWinner, FormatGNOT, ShortAddr, ProgressBar
│   ├── wheel.gno                     #   Wheel / WheelImage: SVG arisan wheel (data: URI image)
│   └── arisan_test.gno               #   8 tests
└── r/arisanku/                       # the realm (state + money)
    ├── arisanku.gno                  #   Circle / Member / Debt / Reputation, crossing functions,
    │                                 #   read APIs, guards
    ├── render.gno                    #   gnoweb UI: home, circle/{id}, member/{addr}, new, how
    └── arisanku_test.gno             #   9 tests (lifecycle, guards, debts, kocok, render/JSON)
```

**Package `gno.land/p/…/arisan/v0`** keeps no state, so any realm can reuse it with its own storage, token or rules (a GRC20 arisan, a DAO-run arisan, a savings-goal app).

**Realm `gno.land/r/…/arisanku`** stores everything in `avl.Tree`s: `circles` and `debts` (zero-padded ids), `reps` and `memberships` (by address).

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
| `Render(path)` | gnoweb pages: `""`, `circle/{id}`, `member/{addr}`, `new`, `how` |

**Round decision (`Draw`)**

1. Fold the draw's height and time into the circle's entropy.
2. Candidates = members who **paid** this round, **haven't won** yet and have **no open debt** in this circle.
3. No candidate → refund every payer, mark non-payers as missed, repeat the round with a new deadline (funds never get stuck).
4. Otherwise pick the winner (`Giliran`: first candidate in join order; `Kocok`: `candidates[seed mod n]`), send the whole pot with `BankerTypeRealmSend`, record a `Debt` for every non-payer (creditor = winner), append the round to the public history, and start the next round or finish the circle.

## Security notes

- **Inbound payments are verified the way the Gno docs require.** `Pay` and `PayDebt` first assert `cur.Previous().IsUserCall()`, then check `unsafe.OriginSend()` contains *exactly one* coin of *exactly* the expected `ugnot` amount. The pair matters: only for a direct user call is `OriginSend` guaranteed to have landed on this realm. Coins routed through an intermediate realm or a `maketx run` script are rejected; `TestPayRejectsIntermediateRealm` covers this with an attacker code realm.
- **Spoofing guard.** Every crossing function goes through `callerOf(cur)`, which panics unless `cur.IsCurrent()`, and identifies the caller as `cur.Previous().Address()`.
- **Solvency.** The realm only ever sends what it holds for the round (`Held`) or what was attached to the very same `PayDebt` transaction. Tests assert realm and member balances after payouts, refunds and settlements, and that the realm ends every completed scenario holding exactly 0.
- **No stuck funds.** No-eligible-winner rounds refund payers; circles hold nothing before they start, so `Cancel`/`Leave` need no refunds.
- **Injection-safe UI.** Circle names and nicknames are whitelisted (letters, digits, space and `- _ . , ' & !`, length-capped) instead of trying to escape markdown, HTML and SVG separately; the SVG wheel additionally HTML-escapes its text.
- **Bounded state.** 2–12 members, 0.1 to 1,000,000 GNOT iuran, 1 minute to 31 days per round, 6-decimal amounts parsed without floats.
- **Honest limits.** *Kocok* entropy is not a VRF: the block proposer or the last payer has slight influence. It is documented in the UI, and *Giliran* mode needs zero trust. Native GNOT only for now. This is a testnet demo, not financial advice.

## How to test

Requirements: the `gno` CLI (built from [gnolang/gno](https://github.com/gnolang/gno), `chain/mainnet` branch; tested with commit `8364821`, Go 1.27).

```bash
git clone https://github.com/muhamadrizki025/arisanku && cd arisanku
gno test ./... -v     # 17 tests: 8 package + 9 realm
gno lint ./...        # clean
```

```
ok      ./p/arisan/v0   1.78s
ok      ./r/arisanku    2.21s
```

What the realm tests cover: the full Giliran lifecycle with balance checks, input validation, join / leave / start / cancel rules, payment guards (wrong amount, extra coins, double pay, non-member, early draw), the intermediate-realm bypass, missed payment → debt → settle-by-family → debtor can win again, the no-eligible-winner refund path, Kocok "everyone wins exactly once", GNOT parsing, and every Render route plus `CircleJSON`.

To click through the UI locally, load both folders with [`gnodev`](https://docs.gno.land) and open the realm path in the browser it starts.

## gnokey cheat-sheet

```bash
REALM=gno.land/r/g19py87s5zn89dm6h2xy7q6la27ckza7f3jdw56y/arisanku
NET="-chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443"
TX="-gas-fee 1000000ugnot -gas-wanted 50000000 -broadcast $NET"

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
- [ ] **Stronger randomness** for Kocok: commit-reveal by members, or a VRF / randomness beacon when one is available on Gno.land
- [ ] **Notifications**: a small bot that reads the events and pings members (Telegram / WhatsApp) before deadlines
- [ ] **Profiles via `r/sys/users`** usernames instead of nicknames; shareable circle cards
- [ ] **Mobile-first frontend** on top of `CircleJSON` and the events, with Adena wallet connect
- [ ] Independent review of the payment paths before real value is held

## License & credits

[MIT](LICENSE) © 2026 Muhamad Rizki.

Built solo by **Muhamad Rizki** (Indonesia) for the Gnome Tavern Hackathon on Gno.land.
Built with AI assistance.

*ArisanKu is an independent community project and is not affiliated with or endorsed by Gno.land / NewTendermint.*
