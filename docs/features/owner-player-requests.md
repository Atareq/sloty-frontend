# Owner review of player booking requests — contract (approved, built 2026-12-09)

Status: **approved 2026-12-08** (design and contract). Card = proof first; confirm = the question «وصلك العربون؟» inside the card (option A). Screens in Stitch project «Sloty — Player Self-Booking» (`3335971545490942916`): R0 schedule entry, **R1 alt A** list (approved), R3 reject, R4 player profile, R5 block. Dropped: R2 review sheet, R6 confirm pop-up, the checkbox version (R1 final v2). Open questions answered by the user on 2026-12-08 (§5). Contract approved 2026-12-08; workers started.

Workflow: root `AGENTS.md` §8. One Backend worker (only `../sloty-backend`) and one Frontend worker (only this repo) build against this file after it is approved.

## 1. Product decisions (user, 2026-12-08)

| # | Decision |
| :--- | :--- |
| Card | Proof first: transfer screenshot on top (tap = full-screen zoom), then «من <sender number> · <method>», then the booked slot labelled «ميعاد الحجز:», then a small player link (★ rating) and «اتبعت من …». Court name only when the club has more than one court. No separate review sheet. |
| Trust | One line under the header: «اتأكد إن التحويل وصل حسابك قبل ما تأكد». Sloty never claims the money arrived. |
| Confirm | Inside the card, a soft mint box asks «وصلك العربون؟» with three answers (no checkbox, no disabled button):<br>1. «أيوه، وصل 300 ج.م» (full-width green, amount = `expected_deposit`) confirms right away with that amount.<br>2. «وصل مبلغ تاني» (green text, pencil icon) swaps the box to «المبلغ اللي وصلك» input (16px+, suffix ج.م), a green «أكّد الحجز بـ X ج.م» (label follows the input) and a grey «رجوع». Empty or 0 shows one error line on press: «اكتب المبلغ اللي وصلك، لازم يكون أكبر من 0».<br>3. «ماوصلش» (red text, far side of the row) opens the reject sheet (R3) with «التحويل ماوصلش» already chosen.<br>After confirm the card shrinks to «اتأكد الحجز · <player> · <day time> · عربون X ج.م», then leaves the list. |
| Reject | Only from «ماوصلش». R3 sheet: reason chips (first = «التحويل ماوصلش», preselected; others e.g. «المبلغ مش كامل», «الميعاد مش متاح»), the player sees the reason. Red «رفض الطلب» + «رجوع». |
| Rating | One rating per club per player (1–5 stars). **Every club sees the average** and the count; nobody sees who rated. |
| Block | Per club: a blocked player cannot send requests to **that club's courts**. |
| Profile counts | Bookings / no-shows / cancellations **across all clubs**. |
| Staff | Can see the list and the profile; **no actions** (no confirm, reject, rate, block). Owner/Admin only for actions. |

## 2. Models (Backend)

No change to `Booking`, `BookingPaymentProof`, `ClubPlayer`.

- **`PlayerRating`** (`apps/players`): `club` FK, `player_profile` FK, `stars` (1–5), `rated_by` Profile FK, timestamps. Unique `(club, player_profile)`; rating again replaces the stars.
- **`ClubPlayerBlock`** (`apps/players`): `club` FK, `player_profile` FK, `reason` (text, optional, private to the club), `blocked_by` Profile FK, `created`. Unique `(club, player_profile)`. Unblock deletes the row.

Why not flags on `ClubPlayer`: a player can have several `ClubPlayer` rows in one club (one per exact display name), so a flag there would be duplicated. Both new tables key on `(club, player_profile)` once.

The received deposit is stored only as the created deposit `Transaction.amount` (as today). `BookingPaymentProof.deposit_amount` keeps the court's requested deposit. No new field.

## 3. Endpoints

All club-scoped (`/api/v1/clubs/{club_slug}/…`), Bearer auth, DRF pagination envelope, Arabic error messages with `code`.

### 3.1 List pending requests — `GET booking-requests/`
Owner, Admin, Staff (Staff: their assigned courts only). Only bookings that are `HOLD` with a `PENDING` payment proof. **Nearest slot first** (`start_time` ascending, then `created` ascending). Optional `court` filter. Paginated; `count` feeds «N طلبات مستنياك» and the menu badge.

```json
{
  "id": 412,
  "court": { "id": 1, "name": "ملعب 1" },
  "start_time": "2026-12-10T21:00:00+02:00",
  "end_time": "2026-12-10T22:00:00+02:00",
  "created": "2026-12-08T13:48:00+02:00",
  "expected_deposit": "300.00",
  "player": {
    "id": 77,
    "name": "أحمد علي",
    "phone": "+201002828648",
    "rating": { "average": "4.5", "count": 8 }
  },
  "proof": {
    "method_type": "INSTAPAY",
    "receiver_number": "+201012345678",
    "sender_phone": "+201002828648",
    "receipt_url": "https://…presigned…"
  }
}
```
`expected_deposit` (the court's deposit at request time = `BookingPaymentProof.deposit_amount`) is the amount on «أيوه، وصل X ج.م» and prefills «وصل مبلغ تاني». `rating.average` is `null` when `count` is 0 (UI: «لاعب جديد»).

### 3.2 Confirm — `POST bookings/{id}/payment-proof/accept/` (existing, extended)
Owner/Admin only (Staff → 403). New optional body field `deposit_amount` (decimal, `> 0`, `≤ booking total_price`); default = `BookingPaymentProof.deposit_amount`. The UI always sends the amount from the card. The `≤ total_price` rule is checked by Backend only; the UI shows its field error under the amount. The deposit transaction uses this amount. Existing `payment_reference` stays optional. The court's minimum-deposit and payment-reference rules don't apply here (the screenshot is the proof). Errors: `VALIDATION_ERROR` (field `deposit_amount`), 409 `PAYMENT_PROOF_ALREADY_REVIEWED` or `TRANSACTION_BOOKING_LOCKED` (someone already decided).

### 3.3 Reject — `POST bookings/{id}/payment-proof/reject/` (existing, unchanged)
Owner/Admin only. Body `{ "reason": "…" }` (required, shown to the player).

Player routes (3.4–3.6) live under the existing `player-profiles/{player_profile_id}/` path. `players/{id}/` is already the ClubPlayer detail (ClubPlayer id), and the existing `player-profiles/{id}/` retrieve keeps its current shape.

### 3.4 Player profile — `GET player-profiles/{player_profile_id}/summary/`
Owner, Admin, Staff. 404 unless the player has at least one booking or request at this club.

```json
{
  "id": 77,
  "name": "أحمد علي",
  "phone": "+201002828648",
  "rating": { "average": "4.5", "count": 8, "mine": 4 },
  "can_rate": true,
  "stats": { "bookings": 12, "no_shows": 1, "cancellations": 0 },
  "recent_bookings": [
    { "id": 390, "court_name": "ملعب 1", "start_time": "…", "status": "COMPLETED", "review_status": null }
  ],
  "is_blocked": false
}
```
- `stats` count **all clubs**: `bookings` = CONFIRMED + COMPLETED; `no_shows` = NO_SHOW; `cancellations` = CANCELLED excluding rejected player requests.
- `recent_bookings`: **this club only**, last 5. `review_status` is set for player requests; `PENDING` shows «قيد المراجعة» instead of the HOLD label.
- `rating.mine`: this club's stars or `null`.
- `can_rate`: `true` only when the player has at least one `CONFIRMED`, `COMPLETED` or `NO_SHOW` booking at this club. UI: stars only when `true`; otherwise one muted line «تقدر تقيّمه بعد أول حجز عندك».
- `is_blocked`: `true` → the profile shows «إلغاء الحظر» where «حظر اللاعب» was.

### 3.5 Rate — `PUT player-profiles/{id}/rating/`
Owner/Admin. Body `{ "stars": 1..5 }`. Same 404 rule as 3.4. Returns the `rating` object. When `can_rate` is false → 403 `PLAYER_RATING_NOT_ALLOWED` «تقدر تقيّم اللاعب بعد ما يحجز عندك».

### 3.6 Block / unblock — `POST player-profiles/{id}/block/`, `DELETE player-profiles/{id}/block/`
Owner/Admin. POST body `{ "reason": "" }` (optional, private). Idempotent. Returns `{ "is_blocked": true|false }`.

### 3.7 Player side (existing create, extended)
`POST` player booking request on a court of a club that blocked the player → 403 `PLAYER_BLOCKED_BY_CLUB`. Player copy: «مش هتقدر تحجز أونلاين في الملعب ده. كلّم الملعب.» Pending requests sent before the block stay for the owner to decide.
`GET player/booking-requests/` items also carry `paid_amount` (what the owner confirmed) and `club.phone_number` (E.164, may be empty). «طلباتي»: confirmed → «المدفوع» + «الباقي» (`total_price - paid_amount`, hidden at 0); each card «اتصل بالملعب».

## 4. Frontend scope
- Route `/requests` «طلبات اللاعبين» (AppShell, Owner/Admin/Staff), menu item with an amber count badge.
- R0: amber banner on `/schedule` when `count > 0`; the pending slot opens `/requests` scrolled to that request's card.
- R1 list with the «وصلك العربون؟» box inside each card (three answers, see §1 Confirm), R3 reject sheet, R4 profile sheet, R5 block confirm. Screenshot tap opens a full-screen zoom. Staff: same cards without the «وصلك العربون؟» box; heading «N طلبات مستنية رد المالك» + «التأكيد والرفض للمالك بس.».
- After confirm or reject the card leaves the list and the count/badge drop by one. `TRANSACTION_BOOKING_LOCKED` (someone else decided) refreshes the list with a short note.
- Court name on cards only when the club has more than one court (from the session's accessible courts).
- Time range via the existing slot time component (no bidi jumble). Latin digits. Copy in `docs/copy.md`.

## 5. Answered questions (user, 2026-12-08)
1. List order: **nearest slot first**.
2. Blocking a player with pending requests: **leave them for the owner** to confirm or reject; the block only stops new requests.
3. Unblock: **yes**, «إلغاء الحظر» on the profile (R4) → `DELETE player-profiles/{id}/block/`.
4. Rating: **only players who booked at this club** (`can_rate`, §3.4/3.5).
