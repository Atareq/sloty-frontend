# Guest Public Schedule Feature (`/public/.../schedule`)

The Guest Public Schedule provides an unauthenticated, sanitized view of court availability for players and guests at `/public/:clubSlug/courts/:courtId/schedule`.

---

## 1. Product Identity & Architectural Separation

- **Same Schedule Product / Experience:** Public Schedule delivers the identical visual design, brand palette, and layout language as the authenticated operational Schedule.
- **Separate Orchestration & Data Contracts:**
  - Rendered by standalone `PublicSchedulePage` outside `AppShell`.
  - Driven exclusively by the sanitized public availability endpoint.
  - **Zero Dexie / Offline Sync Coupling:** Never reads or writes to `sloty_local_db` or interacts with `OfflineSyncCoordinator`.
  - **Zero Guest Mutations:** Anonymous guests cannot create bookings, holds, payments, or cancellations. A logged-in player can send a booking request for courts that accept player bookings (see "Player Self-Booking").

---

## 2. Anonymous Network Contract

Public availability is fetched via:
```http
GET /api/v1/public/clubs/{club_slug}/courts/{court_id}/availability/?date=YYYY-MM-DD
```

### Network Invariants
1. **No Authorization Header (`omitAuth: true`):**
   `apiRequest()` must never attach an `Authorization: Bearer <token>` header, even if an authenticated token exists in browser storage.
2. **No Token Refresh (`skipAuthRefresh: true`):**
   Public requests must never trigger JWT token refresh attempts or session-expiry modals on 401/403 responses.
3. **Dedicated Wrapper:**
   Calls are encapsulated in `src/features/publicSchedule/publicScheduleApi.ts`.

---

### Court surface, size and description
- `court.surface_type` (`NATURAL_GRASS` / `ARTIFICIAL_GRASS` / `null`), `court.players_count` and `court.description` (`null` when empty) are public.
- The header subtitle lists the known facts, size first: `خماسي · نجيلة صناعي · مواعيد الحجز المتاحة`. Size labels come from `getCourtSizeLabel()` (`src/shared/court/courtSize.ts`: 10 خماسي, 12 سداسي, 14 سباعي, otherwise `N لاعب`).
- The owner's description is one muted paragraph at the top of the page, above the date navigator. It is hidden when empty.

---

## 3. Sanitized Availability & Privacy Boundary

### Availability States
- **`AVAILABLE` → `متاح`:** Active card. Clicking highlights the slot and displays booking/contact instructions or a login affordance for staff.
- **`UNAVAILABLE` → `غير متاح`:** Muted, disabled card. Non-clickable.

### Public HOLD & Operational Invariants
- Operational `HOLD` (awaiting deposit) surfaces publicly as `UNAVAILABLE` (`غير متاح`).
- The public frontend receives only `AVAILABLE` or `UNAVAILABLE` and never inspects internal booking statuses.
- **Absolute Customer Privacy:** Public payloads never contain, and public UI never renders, customer names, phone numbers, booking notes, prices, deposit amounts, payment statuses, or internal booking IDs.

---

## 4. Date Window & Share Experience

### Bounded 32-Day Navigation
- Navigation is strictly restricted to a 32-day window.
- Navigating to past dates or dates beyond the bounded range is blocked by the UI and route guards.

### Phase 6 Contextual Discovery Handoff (`?date=` and `?time=`)
- `buildPublicCourtSchedulePath(clubSlug, courtId, handoffContext?)` (aliased as `buildPublicCourtSchedulePathWithContext`) builds canonical or contextual links into `PublicSchedulePage`:
  - Plain Court browse or Court-only search: `/public/:clubSlug/courts/:courtId/schedule`
  - Date-filtered Court click: `/public/:clubSlug/courts/:courtId/schedule?date=YYYY-MM-DD`
  - Specific matching-time chip click: `/public/:clubSlug/courts/:courtId/schedule?date=YYYY-MM-DD&time=HH:MM`
- `PublicSchedulePage` validates `?date=` (`YYYY-MM-DD`) and `?time=` (`HH:MM`, accepted only when `date` is valid) via `parsePublicScheduleHandoffSearch` and initializes `selectedDate` directly on first render without fetching `today` first.
- `getPublicCourtAvailability` remains the sole authority for slot availability. When a handed-off `time` matches a slot on the active `date` (`findMatchingPublicScheduleHandoffSlotId`, supporting both `HH:MM[:SS]` and full ISO datetimes including overnight slots), `PublicSlotCard` adds a secondary Sloty highlight ring (`data-handoff-target="true"`) and scrolls the slot into view once without auto-activating the slot or auto-opening `PublicScheduleVisitorPopup`.
- Manually changing the date inside `AppDateNavigator` clears the initial handoff-time highlight.

### Share Experience
- `PageHeaderAction` provides a `مشاركة الجدول` button.
- `PageHeaderAction` provides a single `مشاركة الجدول` button.
- **Canonical Public Share URL (`buildCourtScheduleShareUrl`):** Single source of truth for constructing public court schedule URLs (`/public/:clubSlug/courts/:courtId/schedule`).
- **Exact URL Equality Invariant:**
  ```text
  copiedUrl === sharedUrl === qrEncodedValue
  ```
  The exact same URL string is supplied to clipboard copy, native Web Share, and QR generation.
- **QR Architecture & Presentation:**
  - QR generation owns only encoding and presentation (`generateQrSvg` using `qrcode`); it never constructs or derives URLs.
  - Generates scanner-safe black-on-white SVG with quiet zone margin >= 4 and error correction level 'M'.
  - Branded QR Card presentation wraps the QR code with Sloty branding, court name, and helper copy without altering the QR matrix.
- Uses `navigator.share` on supported mobile devices.
- Falls back to clipboard copy (`navigator.clipboard.writeText`) on desktop/unsupported browsers with toast feedback:
  ```text
  تم نسخ رابط الجدول
  الرابط جاهز للمشاركة مع اللاعبين.
  ```

### Staff Login Affordance
- Public schedule offers a clear bridge (`تسجيل الدخول`) for staff members to access `/login`.
- On `/login`, the visitor always sees the primary `تسجيل الدخول` action and the global guest block (`مش من فريق العمل في الملعب؟` · `تقدر تدخل كزائر وتشوف المواعيد المتاحة فقط.` · `المتابعة كزائر`). `المتابعة كزائر` navigates to the existing Public Courts Home (`/`), not back to the Public Schedule, without creating any authentication state or Backend identity.

---

## 5. Search Indexing

- The public schedule is **public but `noindex, nofollow`** in Phase 1. The route declares `handle: routeSeo(publicScheduleSeo)` in `src/app/router.tsx`; the page itself never touches the document head.
- Tab title: `جدول مواعيد الملعب | Sloty`. No canonical, Open Graph, or JSON-LD is emitted.
- Rationale: date-dependent utility pages reached from public discovery (`/`) or a shared link/QR. They are the Court destination, not search landing pages; Court pages are not the primary SEO strategy. See [`docs/seo.md`](../seo.md) section 11.
- Raw HTML for this URL is the generic `app.html` fallback (`noindex, nofollow`, empty `#root`, no page metadata); the runtime SEO layer then applies the public schedule title.

---

## Player Self-Booking

- Backend contract: `GET public/.../availability/` adds `player_booking { deposit_amount, payment_methods[] } | null`, slot `price` (only when `player_booking` is set), `club.phone_number`, and slot `availability: PENDING_REVIEW`. `POST player/clubs/{slug}/courts/{id}/booking-requests/` (multipart, PLAYER JWT) creates a HOLD that never expires and waits for the Owner/Admin decision. `GET player/booking-requests/` lists the player's own requests.
- Players sign up at `/signup` (`POST auth/player/register/`: phone + password ≥ 6 + name, no email, no OTP) and log in on the shared `/login`. Tokens are stored in localStorage for every role.
- UX follows DESIGN.md: progress header, labels above inputs, sticky main button, one green selection color, errors with the fix, silent refresh after submit.
