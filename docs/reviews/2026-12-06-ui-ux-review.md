# Sloty UI/UX review: fix list (2026-12-06)

A handoff for the next working session. It lists what the 2026-12-05/06 global review (390px phone first, then 1280px desktop) found and did not fix yet.

**Start the session by reading:**
1. This file.
2. Root `AGENTS.md`.
3. `DESIGN.md` (the 9 UX rules, including "fewer words").
4. The scoped `AGENTS.md` of any folder you touch.

**How to work through it:**
- Fix the items in order.
- Tick each box when it is done.
- Delete this file once the list is empty.

---

## 0. State before starting

- **Nothing is committed.**
  - The frontend has the full round-2 work (see §7).
  - The backend has the `Court.surface_type` change.
  - Commit only when asked. Suggested split: the backend `surface_type` commit first, then the frontend round 2.
- **Last verification (2026-12-06):** all passed.
  - `npx tsc -b --noEmit` ✅
  - `npm run lint` ✅
  - `npx vitest run`: 198 files, 1689 tests ✅
  - `npm run build` ✅
  - Backend court and dashboard tests ✅
- **Backend migration:** done 2026-12-08: Backend migrations were rebuilt into one or two initial files per app, and the dev and production databases were recreated and reseeded.
- **Never run destructive git commands:** `reset --hard`, `checkout .`, `restore .`, `clean`, `stash`.
- **Backend changes are contract-first:** propose, get approval, then build the backend before the frontend.

---

## 1. Bugs (do first)

### [ ] A1. Unknown URLs go to the login page instead of a 404
- **Where:** `src/app/router.tsx:308`. The `path: '*'` route has `element: <Navigate to="/login" replace />`.
- **Problem:** a mistyped link sends a player or owner to login, which looks like being logged out.
- **Fix:**
  - Build a small 404 page: one H1 («الصفحة دي مش موجودة») and one button «ارجع للرئيسية» linking to `/`.
  - Use the public layout. No `handle.seo`, so it stays `noindex` by default.
  - Check the route's nesting first: the catch-all sits inside a parent route, so confirm which layout wraps it.
- **Done when:** `/anything` shows the 404 page for signed-out visitors, players and owners. App and router tests are updated.

### [ ] A2. Header buttons scroll away
- **Decided (2026-12-07):** slim sticky bar (burger, page title, Home). Design it in Stitch first, then build.
- **Finding:** `PageHeader.tsx` already has a `sticky top-0` controls layer, but it sits inside the `<header>`, which has `overflow-x-hidden`. That makes the header its scroll container, so the layer can never stick to the viewport. The fix may be to move or repair this layer rather than add a new one.
- **Where:** `src/shared/components/PageHeader/PageHeader.tsx`, `src/layout/AppShell/AppShell.tsx`.
- **Problem:** on long pages (bookings, transactions, audit, court settings) the burger and Home button scroll away with the green header, so users must scroll back up to navigate.
- **Decision needed:**
  - Recommended: keep the big header as it is, and after scrolling show a slim sticky bar with the burger, the page title and Home.
  - Alternative: make the whole header sticky. It is too tall on phones.
- **Watch out:** the court-settings floating save (`SettingsCourtDetailsPage.tsx`) moves to `top-[…+1rem]` once `scrollY > 64`. A sticky bar would cover it, so update that offset together.
- **Done when:** at 390px, after scrolling, the burger is reachable and nothing overlaps the floating save.

### [ ] A3. Native English date boxes ("mm/dd/yyyy")
- **Where:** `src/features/audit/AuditLogsPage/AuditLogsPage.tsx`, which has the «من تاريخ» / «إلى تاريخ» `type="date"` inputs.
  - Also check the other `type="date"` uses: `TransactionsListPage.tsx`, `BookingsListPage.tsx`, `ReportsPage.tsx`.
- **Problem:** the browser's English, left-to-right date box breaks the Arabic UI.
- **Fix:** reuse the app's existing date picker pattern (`DayPicker` in an `AppSheet`, as in the schedule date picker and the discovery day sheet). The trigger shows an Arabic date; the request still sends `YYYY-MM-DD`.
- **Done when:** no native date box is left on these pages. Tests are updated.

### [ ] A4. Audit phone filter is a plain text box
- **Where:** `src/features/audit/AuditLogsPage/AuditLogsPage.tsx:292` (`placeholder="01xxxxxxxxx"`).
- **Rule:** AGENTS.md §5 says all phone fields use `SlotyPhoneNumberInput` and `validatePhoneNumber()`.
- **Check first:** inspect the backend audit filter (`../sloty-backend`: tests, then the filter or view code). Does it accept a partial phone?
  - **Partial match:** keep a text search, but label it as a search, not a phone field.
  - **Full number only:** switch to `SlotyPhoneNumberInput`.

### [ ] A5. No warning when leaving court settings with unsaved changes
- **Where:** `src/features/courts/SettingsCourtDetailsPage/SettingsCourtDetailsPage.tsx`.
- **Problem:** `beforeunload` covers refresh and closing the tab, but the back icon and burger links leave silently and the changes are lost.
- **Fix:**
  - The app uses `createBrowserRouter`, so React Router's `useBlocker` works. While the page is dirty, block navigation and open an `AppSheet`.
  - Sheet title: «فيه تعديلات متحفظتش».
  - Main button: «احفظ».
  - Separate quiet destructive action: «اخرج من غير حفظ» (Rule 7).
- **Done when:**
  - With changes, the back icon or a menu link opens the sheet.
  - Without changes, the page leaves directly.
  - Tests cover both cases.

---

## 2. Noise to remove (DESIGN.md Rule 9: fewer words)

### [ ] B1. Booking list cards repeat two lines on every card
- **Where:** `src/features/bookings/components/BookingListCard/BookingListCard.tsx`. Tests: `BookingListCard.test.tsx`. Also grep `courtImageRoutes.test.tsx` and `CourtFormPage.test.tsx` for the same text.
- **Remove:** «الحد الأدنى للعربون: …» and «آخر تحديث للحالة بواسطة: …».
- **Check first:** confirm `BookingActionSheet` already shows both. If not, move them there.
- **Done when:** a card shows name, phone, status, remaining amount, time, court and note only.

### [ ] B2. ↻ appears on every free schedule slot
- **Where:** `src/features/schedule/components/BookingCard/bookingCard.helpers.ts`, in `showRecurringIcon`. The case `isFree && slot.canStartRecurring === true` puts ↻ on free slots.
- **Problem:** staff read ↻ as "this is already a weekly booking", but on a free slot it only means "a weekly booking can start here".
- **Fix:** show ↻ only for `recurring_reserved` and real recurring bookings.
  - Update the helper tests.
  - Update `src/features/schedule/AGENTS.md` §"Compact Slot Buttons" if needed.

### [ ] B3. Dashboard status cards: chip plus helper line say the same thing
- **Where:** `src/features/dashboard/components/SummaryActionCard/SummaryActionCard.tsx` shows the chip «عرض التفاصيل». `BookingStatusBreakdown.tsx:29` adds the helper «عرض الحجوزات المطابقة».
- **Fix:** drop the helper in `BookingStatusBreakdown`; the whole card is already the link. Check `NeedsActionSection.tsx` for the same pattern.

### [ ] B4. Long header subtitles
- **Where:**
  - `src/shared/navigation/navigation.config.ts:154` (transactions)
  - `src/shared/navigation/navigation.config.ts:159` (money management, two lines)
  - `src/shared/copy/appCopy.ts:333` (audit)
  - The bookings subtitle «قائمة مراجعة الحجوزات حسب الفلاتر»
- **Fix:** shorten each to 2–4 words, or remove it. Suggestions:

  | Page | Suggested subtitle |
  | :--- | :--- |
  | Transactions | «كل التحصيلات والاستردادات» |
  | Money management | «استلم الفلوس من الموظفين» |
  | Audit | «كل التعديلات في النادي» |
  | Bookings | «كل حجوزات النادي» |

- Update `docs/copy.md` and the tests that assert these strings.

### [ ] B5. Money-management filter card repeats the header
- **Where:** `src/features/settlements/SettlementsHubPage/SettlementsHubPage.tsx:583`.
- **Fix:** remove «المبالغ اللي لسه مع الموظفين ولم يتم استلامها.»; the title is enough.

---

## 3. UX improvements

### [ ] C1. Two green buttons side by side on the users page
- **Where:** `src/features/settings/SettingsUsersPage/SettingsUsersPage.tsx:616` («فلترة» next to «إضافة موظف»). The same pattern is in `src/features/adminUsers/AdminUsersPage/AdminUsersPage.tsx:236`.
- **Fix:** keep green only for «إضافة موظف». Make «فلترة» a secondary or outline button, like the «اختصارات» filter on bookings and transactions.

### [x] C2. Mixed digit styles
- **Done (2026-12-07):** Latin digits everywhere. All formatters use `APP_DISPLAY_LOCALE` (`src/shared/utils/locale.ts`). Copy digits were converted. ESLint blocks plain `'ar-EG'` in `Intl` / `toLocale*` and Arabic-Indic digits in strings. Rule added to `AGENTS.md`, `DESIGN.md` and `docs/copy.md`.
- **Problem:** dates and times use Arabic-Indic digits (٢٢ سبتمبر ١٠:٠٠), while amounts, phones and some times use Latin digits (150.00, 9:00 ص in audit).
- **Where:**
  - `src/shared/utils/date.ts`
  - `src/features/bookings/bookingDisplay.helpers.ts`
  - `src/features/bookings/bookingDetailTime.helpers.ts`
  - The offline filter helpers (all use `Intl` with `ar-EG`)
- **Decision needed:**
  - Recommended: Latin digits everywhere via `ar-EG-u-nu-latn`, because phones and money are already Latin.
  - Alternative: Arabic-Indic everywhere.
- **Warning:** many tests assert formatted strings. Do this as its own step, run the full suite, and update `docs/copy.md`.

### [ ] C3. Sign-up password field has no hint
- **Where:** `src/features/player/SignupPage/SignupPage.tsx`.
- **Fix:**
  - Add the same placeholder as login («كلمة المرور»).
  - Make «إظهار» use the same font weight as on the login page.

### [ ] C4. Nudge owners to add a court picture
- **Problem:** a court without a picture shows the green "Sloty" placeholder, and the picture is the first thing a player sees.
- **Where:** `src/features/courts/SettingsCourtsPage/SettingsCourtsPage.tsx`, on the court card.
- **Fix:** when the court has no image, show a short line «ضيف صورة للملعب» linking to court settings. Keep it to one line, no banner.

### [ ] C5. Settings hub section titles
- **Where:** `src/features/settings/SettingsHubPage/SettingsHubPage.tsx`.
- **Problem:** the top cards have no section title, but «الأمان والحساب» has one.
- **Fix:** add «النادي» above the top group, or drop the lower title.

---

## 4. Needs backend (contract first: propose, get approval, then backend before frontend)

### [x] D1. Show players the court size and description
- **Done (2026-12-07):** Backend `Court.notes` was renamed `description` (migration `courts/0009`, applied to the dev DB). Public availability `court` returns `players_count` and `description` (`null` when empty); discovery items return `players_count` only. Frontend: size chip on discovery cards; size in the Public Schedule subtitle; description above the date navigator, hidden when empty. The label on both court forms is «وصف الملعب (بيظهر للاعبين)».
- **Deploy:** run backend `migrate` (0008 + 0009) before the frontend. Courts that already have text in the old «ملاحظات» field will show it to players, so check that text first.
- **What:** add `players_count` (as خماسي / سداسي / سباعي) and the court description (`Court.notes`) to the public discovery cards and the Public Schedule.
- **Backend:** add them to `serialize_public_court` and the public availability court payload. Follow the same path as `surface_type`:
  - `apps/dashboard/services.py`
  - `apps/dashboard/serializers.py`
  - `tests/dashboard/test_dashboard_api.py`
- **Privacy decision needed:** `notes` may hold internal remarks today. If it becomes public, the court-settings label must say so (e.g. «وصف الملعب (اللاعيبة بتشوفه)»), or add a separate public description field.

### [ ] D2. (Only if wanted) one HTTP request for court settings
- **Today:** one save press calls the existing endpoints in order, and failed parts stay red.
- **Option:** a true single call needs a new aggregate backend endpoint. Ask the user before doing this.

---

## 5. Not browser-tested yet

- [ ] **Player session:**
  - `/my-bookings`.
  - Player burger menu: «عن سلوتي» link and the round call button.
  - The public booking sheet.
- [ ] **Staff role:** court settings must be read-only with no floating save; check the menus.
- [ ] **Real iPhone / Safari:**
  - The floating save position with the safe area.
  - The 16px inputs (no zoom).
  - The `beforeunload` behavior.

---

## 6. Ops and blockers

- [ ] **R2 upload blocker:** the R2 token returns 403 on bucket `sloty-prod-payment-proofs`. Either the token has no access or the bucket name differs. Real deposit-proof uploads fail until it is fixed. Restart the backend afterwards.
- [ ] **Deploy order:** backend `migrate` (0008 `surface_type`, 0009 `notes` → `description`) before the frontend.
- [ ] **Owner review UI:** the next feature phase is the owner/admin screen to accept or reject player requests. The backend endpoints exist; designs are in the Stitch project "Sloty — Player Self-Booking". Start it after this list.

---

## 7. Reference: what round 2 already changed (uncommitted)

### Court settings (`/settings/courts/:courtId`)
- Three collapsible sections, closed by default (`AppCollapsibleSection`).
- One floating save at the top left:
  - Global green with a white border.
  - Shows «✓ اتحفظ» after saving.
  - `beforeunload` guard while there are unsaved changes.
- The back button is an icon.
- All other save buttons were removed.

### Grass type
- **Backend:** `Court.surface_type` (`NATURAL_GRASS` / `ARTIFICIAL_GRASS` / blank), exposed by the court, discovery and public availability APIs.
- **Frontend:**
  - The `CourtSurfaceChip` component.
  - Labels in `src/shared/court/courtSurface.ts`.
  - Shown on discovery cards and in the Public Schedule subtitle.

### Player menu and About
- The player burger menu has «عن سلوتي» and a round call-center button next to logout.
- About page: «اتصل بنا» opens `tel:` with the call-center number, and «راسلنا» opens `mailto:tarekahmad8509@gmail.com` (`src/shared/config/contact.ts`).

### Public pages
- The public footer was removed.
- The home page is the intro, the «عن سلوتي» link for non-players, then the courts list.

### Review fixes already done
- Dropdown labels match other labels.
- Money uses one suffix, «ج.م» (the `formatMoneyAmount` default).
- «إلغاء التحصيل» is separated from «عرض التفاصيل».
- Booking cards are top-aligned on desktop.
- Custody amounts stay on one line.
- A zero booking count is muted.
- Courts without a picture show the branded placeholder.
- The pricing editor and hours editor are trimmed.
- The visible shortcuts label is «اختصارات».
- The Public Schedule login button is solid white.

### Docs updated
- `AGENTS.md` §5b and §5c
- `DESIGN.md`
- `docs/copy.md`
- `docs/ui-system.md`
- `docs/seo.md`
- `docs/features/public-schedule.md`
- `src/features/publicSchedule/AGENTS.md`

---

## 8. Verification after each fix

```bash
npx tsc -b --noEmit
npm run lint
npx vitest run          # or the touched folder first, then the full suite
npm run build
```

Then check the changed page in the browser at 390px first, then 1280px:
- No horizontal overflow.
- One H1.
- No console errors.
