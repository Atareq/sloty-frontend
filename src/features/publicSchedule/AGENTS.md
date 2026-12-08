# Guest Public Schedule Agent Guide (`src/features/publicSchedule/`)

This document governs the unauthenticated Guest Public Schedule feature (`/public/:clubSlug/courts/:courtId/schedule`) in `src/features/publicSchedule/`.
For the detailed architectural specification, consult [`docs/features/public-schedule.md`](../../../docs/features/public-schedule.md).

---

## 1. Feature Responsibilities & Architectural Identity
## 1. Feature Responsibilities & Identity

- **Same Schedule Product / Experience:** Public Schedule and Authenticated Schedule deliver the same canonical Sloty schedule visual design, layout language, and branding.
- **Same Schedule Experience:** Delivers the identical Sloty visual design, brand palette, and schedule layout.
- **Separate Orchestration & Data Contracts:**
  - Public Schedule is rendered by standalone `PublicSchedulePage` outside `AppShell`.
  - Rendered by standalone `PublicSchedulePage` outside `AppShell`.
  - Driven by the sanitized public availability endpoint.
  - **Zero Dexie / Offline Sync Coupling:** Must **never** read or write to `sloty_local_db` or register with `OfflineSyncCoordinator`.
  - **Zero Dexie / Offline Sync Coupling:** Never reads or writes to `sloty_local_db` or registers with `OfflineSyncCoordinator`.
  - **Zero Guest Mutations:** Anonymous guests cannot create bookings, holds, payments, or cancellations. The ONLY write on this page is a logged-in **player's** booking request (see §7).

---

## 2. Truly Anonymous Requests

- Public requests must pass `omitAuth: true` and `skipAuthRefresh: true` to `apiRequest()`.
- Must **never** send an `Authorization: Bearer <token>` header, even if an access token exists in browser storage.
- Must **never** trigger token-refresh attempts or session-expired dialogs on HTTP 401/403 responses.
- **Exception (player request only):** `createPlayerBookingRequest` and `listPlayerBookingRequests` are authenticated as the logged-in PLAYER. Availability stays anonymous even for logged-in players.

---

## 3. Sanitized Availability & Privacy Rules

1. **Sanitized States Only:**
   - **`AVAILABLE` → `متاح`:** Clickable slot. Highlights with an attention ring and displays localized booking instructions.
   - **`AVAILABLE` → `متاح`:** Clickable slot. Highlights and displays booking/contact instructions.
   - **`UNAVAILABLE` → `غير متاح`:** Disabled, non-clickable card.
   - **`PENDING_REVIEW` → `قيد المراجعة`:** Disabled amber card — a player request waits for the court manager; nobody else can book it.
2. **Public HOLD & Private State Boundary:**
   - Backend-blocked and private operational states are represented through the sanitized public availability contract only.
   - The public frontend receives only `AVAILABLE` (`متاح`) or `UNAVAILABLE` (`غير متاح`) and never inspects or renders internal booking statuses.
   - Operational `HOLD` (waiting for deposit) is required to surface publicly as `UNAVAILABLE` (`غير متاح`).
2. **Public HOLD Boundary:**
   - Operational `HOLD` (waiting for deposit) surfaces publicly as `UNAVAILABLE` (`غير متاح`).
   - The public frontend receives only `AVAILABLE` or `UNAVAILABLE` and never inspects internal booking statuses.
3. **Absolute Privacy:**
   - The public view must **never** receive, parse, or display customer names, phone numbers, notes, prices, deposits, payment statuses, or internal booking IDs.
   - The public view never receives, parses, or displays customer names, phone numbers, notes, prices, deposits, payment statuses, or internal booking IDs.

---

## 4. Bounded 32-Day Date Navigation

- Restricts date navigation strictly to **today through today + 31 days** (32 days total).
- Navigating to past dates or dates beyond 31 days in the future is prevented by the UI and route guards.
- Restricts date navigation strictly to **today - 1 through today + 30 inclusive** (32 Egypt-local dates total).
- Navigating to dates before yesterday (`today - 1`) or beyond 30 days in the future (`today + 30`) is prevented by the UI and route guards.
- Restricts date navigation strictly to a 32-day window.
- Navigating to past dates or dates beyond the 32-day window is prevented by the UI and route guards.

---

## 5. Share Experience & Login Affordance

1. **Share Action (`مشاركة الجدول`):**
   - Single canonical public schedule URL builder: `buildCourtScheduleShareUrl({ clubSlug, courtId, origin? })`.
   - **Invariant:** `copiedUrl === sharedUrl === qrEncodedValue` (exact string equality).
   - QR generation owns only encoding and presentation (`generateQrSvg` using `qrcode`); it never constructs or derives URLs.
   - Uses `navigator.share` on supported platforms, falling back to clipboard copy (`navigator.clipboard.writeText`) on desktop/unsupported environments.
   - Clipboard fallback provides instant button feedback (`✓ تم النسخ`) and displays the canonical confirmation notice:
     ```text
     تم نسخ رابط الجدول
     الرابط جاهز للمشاركة مع اللاعبين.
     ```
2. **Guest Header Actions & Login Affordance:**
   - **Mobile Layout:** Unauthenticated visitors see the compact `LogIn` icon button and compact `Share2` icon button (`mobileIconOnly`) placed together at the top-left (`endAction` in RTL `PageHeader`).
   - **Responsive Enhancement:** On tablet and desktop viewports (`sm:`), both actions expand to display their full Arabic labels (`تسجيل الدخول` and `مشاركة الجدول`).
   - **Slot Click Guidance:** Clicking an available slot on public schedule opens the `PublicScheduleVisitorPopup` (`AppSheet` modal/dialog) with exact Arabic guidance for players and staff. It does not open the booking flow, does not redirect, does not trigger login button highlights, and strictly preserves the user's scroll and schedule position. There is **zero booking flow** on guest public schedule.
   - **Isolation Boundary:** Authenticated schedule retains its standalone share button with full text and never adopts guest compact icon styling.
   - **Login Page Affordance (`/login`):**
     - Every unauthenticated `/login` visit shows the primary `تسجيل الدخول` action and the approved guest block: `مش من فريق العمل في الملعب؟` · `تقدر تدخل كزائر وتشوف المواعيد المتاحة فقط.` · `المتابعة كزائر`. Visibility never depends on the entry route.
     - Tapping `المتابعة كزائر` always navigates to the existing Public Courts Home (`/`), never back to the originating Public Schedule (`guestReturnTo` is ignored), and creates no authentication state.

---

## 6. Search Indexing (SEO)

- Public schedule pages are `noindex` in Phase 1 via `publicScheduleSeo` (`publicSchedule.seo.ts`), declared on the route in `src/app/router.tsx`.
- Never set `document.title` or head tags from this feature; SEO is owned by `src/core/seo` (see [`docs/seo.md`](../../../docs/seo.md)).
- Public discovery (`/`) links each real Court here via `buildPublicCourtSchedulePath(clubSlug, courtId, handoffContext?)` (supporting optional Phase 6 `?date=YYYY-MM-DD` and `&time=HH:MM` handoff context). Both plain and query-parameterized Public Schedule URLs remain `noindex, nofollow` and are never added to `sitemap.xml`.

Detailed architectural specification: [`docs/public-schedule-architecture.md`](../../../docs/public-schedule-architecture.md).
Detailed architectural specification: [`docs/features/public-schedule.md`](../../../docs/features/public-schedule.md).

---

## 7. Player Self-Booking (logged-in PLAYER)

- Enabled per court by the backend: `availability.player_booking` (deposit + payment methods) is non-null only when the owner switched `player_booking_enabled` on in court settings, the court has an active payment method, and a deposit above zero. Slot `price` is filled only then. These are the only prices shown publicly.
- **Slot tap routing** (`handleSelectSlot`): staff/owner/admin → `PublicStaffSchedulePrompt` (open `/schedule`); court without `player_booking` → `PublicScheduleVisitorPopup` (contact guidance); guest → `PublicBookingAuthPrompt` → `/signup` or `/login` with `state.returnTo` = this schedule + `?date&time&book=1`; player → `PublicBookingRequestSheet`. After auth, `book=1` reopens the sheet for that slot once.
- `PublicBookingRequestSheet`: progress header (`الخطوة X من 3`), name (prefilled, editable), account phone (read-only), green-selected method cards, copy rows (receiver number, name, amount), optional InstaPay `payment_link` button, **Vodafone Cash is copy-only**, required sender phone + receipt screenshot, sticky `اطلب الحجز`, Rule-3 error messages (`playerBookingErrorMessages`), text draft kept in sessionStorage while the player leaves to pay.
- After submit: `PublicBookingRequestSuccessSheet` + a **silent** availability refresh (board stays rendered, no scroll jump). The slot then shows `قيد المراجعة`.
- Player pages: `/signup` (`SignupPage`), `/my-bookings` (`MyBookingsPage`, `PlayerRoute`). Players never enter AppShell; `/` shows court discovery for them. A logged-in player gets the `PageHeader` burger (`PlayerMenu`: الملاعب, طلباتي, عن سلوتي; bottom row: تسجيل الخروج with confirmation + a round call-center button) instead of the login button on `/`, the Public Schedule, and `/my-bookings`.
- Call center: `CallCenterLink` (`slotyCallCenter` in `shared/config/contact.ts`). It is Sloty's one phone number: the About «اتصل بنا» dials it too. It is only for Sloty's own problems (account, app). Booking problems go to the court: the request success sheet keeps help closed under «عندك مشكلة؟» (refund note + «اتصل بالملعب» = `tel:` the Club `phone_number`) and has no call-center link.
