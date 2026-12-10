# Sloty UI & Design System

This document defines the visual design system, interaction patterns, and reusable component standards for the Sloty frontend.

> [!IMPORTANT]
> The mandatory **UX Rules** (main button position, labels, error wording, scroll preservation, progress in multi-step flows, single selection color, destructive-action separation, disabled-button explanations, simple Egyptian Arabic) live in root [`DESIGN.md`](../DESIGN.md). Every UI change must satisfy them.

---

## 1. Core Design Principle: KEEP IT UNITED

```text
KEEP IT UNITED
same behavior → same shared component
```

- Always reuse existing shared components from [`src/shared/components/`](../src/shared/components/).
- Never copy-paste or fork components into "v2", "wizard", or feature-specific parallel variants.
- Visual styles, tokens, and interactions must remain unified across authenticated and public surfaces.

---

## 2. Layout, RTL, & Mobile-First Standards

### Arabic-First & RTL
- Sloty is an Arabic-first, RTL-first product (`dir="rtl"`, `lang="ar"`).
- Use logical margins and padding (`ms-`, `me-`, `ps-`, `pe-`) or RTL-aware flex layouts.
- Primary navigation and information flow runs right-to-left.

### Mobile-First & Responsive Breakpoints
- Start layouts from mobile viewports (375px–428px) and progressively enhance for tablet (`md:`, 768px) and desktop (`lg:`, 1024px; `xl:`, 1280px).
- **No Centered Phone Mockups:** Desktop layouts must adapt intelligently to wide screens, using expanded data tables, split panels, or multi-column grids.
- **Touch Targets & Form Inputs:**
  - Form controls (`input`, `select`, `textarea`) must maintain at least `16px` (`text-base`) on mobile touch devices to prevent mobile browser auto-zoom.
  - Interactive targets must maintain a minimum touch area of `44px × 44px`.

---

## 3. Brand Palette & Visual Tokens

Sloty's canonical palette uses a distinct green brand identity:

- **Primary Green:** `#0B6B3A` (`var(--sloty-primary)`); also the single selection color (see `DESIGN.md` Rule 6)
- **Primary Dark:** `#064E3B` (`var(--sloty-primary-dark)`)
- **Available slot border:** `#22C55E`
- **Green Surface Button:** `.sloty-green-surface-button` (used for active selection, confirmed states, primary CTA)
- **Backgrounds:**
  - Page Background: `var(--sloty-bg)` (`#F8FAFC`)
  - Card / Modal Surface: `var(--sloty-surface)` (`#FFFFFF`)
  - Subtle Muted Surface: `#F1F5F9`
- **Borders & Radii:**
  - Cards, sheets, and buttons standard radius: `rounded-2xl` (16px).
  - Dialogs and outer containers: `rounded-3xl` (24px).
  - Subtle borders: `border border-[var(--sloty-border)]` (`#E2E8F0`).

---

## 4. Canonical Shared Components

### PageHeader (`src/layout/AppShell/AppShell.tsx`)
- **Exactly ONE PageHeader:** Rendered at the shell level in `AppShell`.
- Feature pages must **never** create custom inner headers.
- Supports title, optional back navigation (`showBack`), and the dynamic `PageHeaderAction` slot (e.g. Share Court Schedule).

### AppSheet (`src/shared/components/AppSheet/AppSheet.tsx`)
- Standard modal container for temporary workflows:
  - Mobile: Smooth slide-up bottom sheet with swipe-to-dismiss gesture.
  - Desktop: Centered modal dialog with backdrop blur.
- Optional `footer` slot: header and footer stay fixed and only the content scrolls (used by the public discovery selectors' sticky `مسح الاختيار`). Without `footer`, the whole panel scrolls as before. Never build a separate sticky-footer sheet.
- Used by: Add Booking, Booking Actions, Payment Recording, Filters, Reschedule, Details.

### AppButton (`src/shared/components/AppButton/AppButton.tsx`)
- Canonical button primitive supporting variants:
  - `primary`: Solid Sloty green (`sloty-green-surface-button`).
  - `secondary`: Neutral slate surface.
  - `outline`: Bordered with transparent background.
  - `danger`: Rose/red for destructive actions (cancel, void).
  - `ghost`: Borderless text action.
- Supports `isLoading` with animated spinner, and native `disabled` states.

### AppCard (`src/shared/components/AppCard/AppCard.tsx`)
- Standard surface card: `rounded-2xl border border-[var(--sloty-border)] bg-white p-4 shadow-sm`.
- Used across Dashboard, Schedule summary, Booking list items, and Transaction list items.

### AppSuccessNotice (`src/shared/components/AppSuccessNotice/AppSuccessNotice.tsx`)
- Standard non-intrusive floating feedback banner for successful actions (e.g. "تم تسجيل الدفعة بنجاح").

### AppCollapsibleSection (`src/shared/components/AppCollapsibleSection/AppCollapsibleSection.tsx`)
- Settings card that shows only its title until opened. The whole header (title + chevron) is one button with `aria-expanded`; the content stays mounted while closed (`hidden`), so unsaved edits survive closing and reopening.
- Amber dot = unsaved changes inside; red dot + red title = something inside needs fixing.

### CourtSurfaceChip (`src/shared/components/CourtSurfaceChip/CourtSurfaceChip.tsx`)
- Small mint pill with a sprout icon for the Court grass type (`نجيلة طبيعية` / `نجيلة صناعي`). Labels and the parser live in `src/shared/court/courtSurface.ts`; an unknown or blank value renders nothing.

### CourtSizeChip (`src/shared/components/CourtSizeChip/CourtSizeChip.tsx`)
- The same mint pill with a people icon for the Court size (`خماسي` / `سداسي` / `سباعي`). It takes the label from `getCourtSizeLabel()` in `src/shared/court/courtSize.ts`, which is also the source of the court-settings size options. On discovery cards it sits before `CourtSurfaceChip` in one wrapping row.

### Court image placeholder (`src/features/publicDiscovery/components/CourtImagePlaceholder.tsx`)
- A Court without a picture (or with a broken one) shows the Sloty green field surface with a white `Sloty` wordmark, decorative (`aria-hidden`). Never a stock photo or invented URL.

### Money
- `formatMoneyAmount()` (`src/shared/utils/money.ts`) adds `ج.م` by default. Use that one suffix everywhere; never write `جنيه` next to an amount.

### Settings save pattern (court settings)
- `/settings/courts/:courtId` is three `AppCollapsibleSection`s, closed by default: `بيانات الملعب` (picture, name, Club address, `خماسي`/`سداسي`/`سباعي`, `نوع النجيلة`, description), `مواعيد العمل والأسعار` (embedded `CourtWorkingHoursSection`), `الحجز والدفع` (deposit, hold, refund days, digital reference, player booking switch, receiving numbers).
- Every edit is a local draft. One floating save pill (fixed, top-left, level with the back icon below the header so it never covers the title; pinned to the very corner once that row scrolls away) appears only while something changed. There are no other save buttons on the page, including inside the hours editor and the payment-method sheet (`تمام` only updates the draft).
- Beside it (RTL: to its right; «حفظ» keeps the corner), an orange «تراجع» pill (`RotateCcw`, `--sloty-hold` with dark amber text, aria `تراجع عن كل التعديلات`) shows while something changed. One press puts every section back to the last loaded/saved values (Court draft, Club address, picked picture, receiving numbers, and the hours editor via `CourtWorkingHoursSectionHandle.discard()`), clears errors, and sends nothing. No confirmation.
- One press saves through the existing endpoints in order: working hours / Court PATCH (Court first only when the deposit goes down, because Backend keeps the deposit at or below the cheapest hour), Club PATCH for the address, primary image upload, payment-method create/deactivate, then a reload of the methods. Failed parts stay unsaved and their section turns red with the Backend message; succeeded parts are kept. `beforeunload` warns while there are unsaved changes.
- Back is an icon-only link (`ArrowRight`, aria `رجوع للملاعب`) at the RTL start of the page.

---

## 5. List, Search, & Filter Patterns

```text
Booking History = Transaction History structure
```

Booking History and Transaction History share identical structural patterns:

1. **Search (`SearchInput`):**
   - Real-time debounced text input.
   - Clears via standard reset affordance.
2. **Filters (`FilterSheet`, `FilterCheckboxGroup`):**
   - Opened via filter button displaying active filter count badge.
   - Quick filters are minimized to domain-essential filters only.
3. **Order By (`OrderByControl` / `SortOrderToggle`):**
   - Shared sorting control toggling ascending/descending order with field selection.
4. **Pagination (`AppPagination`):**
   - Standardized page navigation (`السابق`, page indicators, `التالي`).
5. **Access Boundaries:**
   - Transactions are accessed strictly through `عهدتي` / Custody workflows, not through top-level burger menu shortcuts.

---

## 6. Offline UI & Disabled-Action Presentation

When the device is offline or the backend is unreachable (`isOfflineLike === true`):

- **Data Visibility:** Cached and loaded data remains fully visible.
- **Action Blocking:** Interactive mutations are disabled:
  - Schedule slot buttons are non-clickable (`handleSelectSlot` early returns).
  - Booking creation, payment recording, cancellation, and settlement buttons are disabled or hidden.
- **Freshness Banner:** The last updated timestamp is visible directly above the Slots section in both online and offline modes.

