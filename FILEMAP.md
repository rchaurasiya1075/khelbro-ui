# KhelBro UI — File Map (Isolation Rules)

**Rule:** Ek game ki file edit karo → sirf wahi game change hoga.
Doosre game / dashboard / admin ki files **mat chhedo**.

---

## Shared (sab jagah common — carefully edit)

| File | Kaam |
|------|------|
| `js/core-chips.js` | Chips balance get/save/history (sab games) |
| `js/deposit-shared.js` | Deposit modal open |
| `js/deposit-cloud.js` | Firebase deposit/withdraw |
| `js/firebase-config.js` | Firebase keys |
| `dashboard.html` | Home / game list |
| `login.html` | Login |
| `admin.html` + `js/admin-extra.js` | Admin panel |

---

## Ludo (sirf ye files)

| File | Kaam |
|------|------|
| `ludo.html` | Ludo UI (lobby + board layout) |
| `ludo-game.js` | Ludo game logic (dice, tokens, win/lose) |
| `js/ludo-admin-force.js` | Admin force win/lose |

**Mat chhedo:** `ludo-play.js`, `ludo-genuine.js`, `ludo-afk.js`, `ludo-rooms.js`
(ye purani / unused copies hain — `ludo.html` inhe load nahi karta)

---

## Crash (sirf ye files)

| File | Kaam |
|------|------|
| `crash.html` | Crash UI |
| `crash-game.js` | Crash logic + bet amount |

##Slots (sirf ye files)

| File | Kaam |
|------|------|
| `slots.html` |Slots UI |
| `slots-game.js` |Slots logic + bet amount |

## Roulette (sirf ye files)

| File | Kaam |
|------|------|
| `roulette.html` | Roulette UI |
| `roulette-game.js` | Roulette logic + chips |

## Color (sirf ye files)

| File | Kaam |
|------|------|
| `color.html` | Color UI |
| `color-app.js` | Color logic + bet amount |

---

## Examples

- **Ludo board color change** → only `ludo.html` (CSS)
- **Ludo win logic** → only `ludo-game.js`
- **Crash multiplier** → only `crash-game.js`
- **Slots symbols** → only `slots-game.js`
- **Deposit modal** → only `js/deposit-shared.js`

Kabhi bhi ek game ke liye doosre game ki `.js` file mat edit karo.
