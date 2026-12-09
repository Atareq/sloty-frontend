# Sloty (سلوتي) — DESIGN.md

The design rules every person and AI tool (coding agents, Stitch, v0, Figma AI, …) must follow when designing or building Sloty UI.

- **Values** (colors, radii, fonts) come from the code: [`src/index.css`](src/index.css) is the source of truth. If this file and the code disagree on a value, the code wins and this file gets updated.
- **Component APIs and patterns** are detailed in [`docs/ui-system.md`](docs/ui-system.md). **Exact Arabic vocabulary** lives in [`docs/copy.md`](docs/copy.md).
- **The UX Rules in §1 are mandatory.** A screen that breaks one of them is not done.

---

## 1. UX Rules (mandatory)

### Rule 1 — The main button never moves
People build muscle memory for the main action fast, so it stays in the same spot.
- In sheets and pages, the primary action sits in the **sticky footer**: full width at the bottom on mobile, and at the end side (visual left in RTL) of the footer on desktop dialogs.
- Across the steps of one flow, the button stays in the same place. Only its label may change.
- Never swap the primary and secondary buttons between screens, and never put the main action at the top on one screen and at the bottom on another.

### Rule 2 — Labels above inputs, hints inside disappear while typing
- Every input has a visible label **above** it (14px, bold). Never use a placeholder as the only label.
- Example or hint text inside the field (e.g. `01X XXX XXXX`, `اسمك زي ما هيتكتب في الحجز`) disappears as soon as the user starts typing. This is native placeholder behavior; never pre-fill example values.
- Optional fields say so in the label: `ملاحظات (اختياري)`. Required fields carry no tag.

### Rule 3 — Every error explains the mistake and the fix
- Say **what is wrong** with what the user entered and **how to fix it**, in one short sentence.
  - ✗ `بيانات غير صحيحة`
  - ✓ `رقم الموبايل ناقص. لازم يكون ١١ رقم ويبدأ بـ 01`
  - ✓ `الصورة كبيرة أوي. اختار صورة أقل من ١٠ ميجا`
  - ✓ `الميعاد ده اتحجز من شوية. اختار ميعاد تاني من الجدول`
- Field errors appear right under the field (red border + 12px red text). When several fields fail, also show a short summary above the main button: `فاضل حاجتين: رقم الموبايل وصورة التحويل`.
- Map backend error codes to these human messages; never show raw codes or technical text.

### Rule 4 — Always preserve the scroll position
- Going **back** to a page returns the user to exactly where they were scrolled.
- Opening or closing a sheet or dialog, refreshing data after an action, or changing a filter never jumps the page.
- Only **new forward navigation** to a different page starts at the top.
- Implemented by `src/layout/RouteScrollReset.tsx` (AppShell + public site): positions are saved per history entry and restored on back/forward (with a short retry while async content loads). Sheets must not change the page scroll, and data refreshes must keep the rendered content (no loading blank) so the page height does not collapse.

### Rule 5 — Show progress in every multi-step flow
- Any flow with 2 or more steps (e.g. booking request) shows a progress bar at the top of the flow, under the title strip, with words beside it:
  - `الخطوة ١ من ٣`
  - `الخطوة ٢ من ٣ · فاضل خطوة`
  - `الخطوة ٣ من ٣ · قربت تخلص`
- The bar fill uses the selection color (Rule 6). Completed steps show a green check.
- The progress bar is part of the flow, so it doesn't move the main button (Rule 1).

### Rule 6 — One selection color across the whole product
- Anything **selected** (chips, tabs, cards, options, the selected date, the selected payment method, radio/checkbox choices) uses Sloty green and nothing else:
  - fill or border: `--sloty-primary` `#0B6B3A` (2px border on cards, or the green grass surface on chips)
  - tint: `--sloty-soft-mint` `#ECFDF5`
  - a green check badge on selected cards
- Brand or method accents (InstaPay indigo, wallet violet) are allowed **only as icon tints**, never as the selected state.
- Status colors (amber pending, red danger, blue completed) describe a state. They are never used to show selection.

### Rule 7 — Keep destructive actions far from confirm and continue
- Destructive actions (`حذف`, `إلغاء الحجز`, `رفض الطلب`, `إلغاء الدفعة`) use the danger style and are **never adjacent** to the main confirm or continue button.
- Put them in `••• خيارات أخرى`, at the end of the content, or in a separate section at least 24px from the main action. Never place them side by side with the main button.
- Every destructive action asks for confirmation that states the consequence: `الحجز هيتلغي ومش هيرجع. متأكد؟`

### Rule 8 — Explain every disabled button
- If a button is disabled, show **why** and **what to do** in one line right above it:
  - `اكتب رقم الموبايل عشان تكمل`
  - `ارفع صورة التحويل الأول`
  - `محتاج إنترنت عشان تحجز`
- Prefer keeping the main button enabled and validating on press (Rule 3) when there are several missing fields. Use disabled only when the reason is single and clear.

### Rule 9 — Simple Egyptian Arabic, few words, very clear
- Write for a simple user: short, everyday Egyptian Arabic, no technical or backend terms.
  - ✓ `اختار ميعاد متاح` · `حوّل العربون وارجع هنا` · `طلبك وصل للملعب`
  - ✗ `يرجى إتمام عملية السداد لاستكمال إجراءات الحجز`
- One idea per sentence. Lead with the action the user must take.
- **Fewer words.** A label or a title is usually enough. No helper line that repeats the label, no paragraph that explains the screen, no section description under a section title. Add a helper only when it changes what the user does (e.g. `فاضية = إلغاء الحجوزات مش متاح.`). When unsure, delete it.
- Use the canonical vocabulary in [`docs/copy.md`](docs/copy.md) (statuses, actions, money terms).

---

## 2. Product Principles

- **Arabic-first, RTL-first, mobile-first** (375–428px first, then `sm` 640, `md` 768, `lg` 1024, `xl` 1280). Desktop never looks like a centered phone mockup; it uses split panels, wider grids and centered dialogs.
- **KEEP IT UNITED:** one `PageHeader`, one `AppSheet`, one `AppButton` system, one palette. Never fork components into v2 or wizard variants.
- Touch targets ≥ 44×44px. Mobile inputs ≥ 16px text (no browser auto-zoom).

## 3. Visual Tokens (from `src/index.css`)

| Token | Value | Use |
| --- | --- | --- |
| `--sloty-primary` | `#0B6B3A` | Brand, primary actions, **selection** |
| `--sloty-primary-dark` | `#064E3B` | Prices, time ranges, emphasis |
| `--sloty-soft-mint` | `#ECFDF5` | Selection tint, summary cards |
| `--sloty-bg` / `--sloty-surface` | `#F8FAFC` / `#FFFFFF` | Page / cards, sheets |
| `--sloty-border` | `#E5E7EB` | Hairline borders |
| `--sloty-text-primary` / `--sloty-text-muted` | `#111827` / `#6B7280` | Text |
| `--sloty-success` / `-soft` | `#16A34A` / `#DCFCE7` | Done, copied, confirmed |
| `--sloty-hold` / `-soft` | `#F59E0B` / `#FEF3C7` | Pending / on hold |
| `--sloty-danger` / `-soft` | `#DC2626` / `#FEE2E2` | Errors, destructive |
| `--sloty-instapay` / `--sloty-wallet` / `--sloty-cash` | `#4F46E5` / `#7C3AED` / `#059669` | Payment-method **icon tints only** |

- **Green grass surface** (`.sloty-green-surface`, `.sloty-green-surface-button`): `#0B6B3A` with the pitch texture image `public/images/sloty-green-surface-bg.png`. Used only for the PageHeader, AppSheet title strips, selected chips and primary buttons.
- **Font:** Cairo (fallback IBM Plex Sans Arabic, Tajawal). Titles 900, labels 700, body 600, helper 12px/700.
- **Radii:** 16px for cards, inputs and buttons; 24px for sheets and dialogs; 28px for the court board.
- **Numbers:** Latin digits (0-9) everywhere, with Arabic words around them: dates (`الخميس، 2 يوليو`), times (`9:00 م`), money (`300 ج.م`, never `300.00`; real decimals stay: `150.50 ج.م`), phones (`0104 444 4441`) and counts. Format through `APP_DISPLAY_LOCALE` (`src/shared/utils/locale.ts`). The booking time range is one LTR string, `10:00 م - 9:00 م` (end - start, rendered with `dir="ltr"`). Phones and amounts render LTR.

## 4. Core Components (look and behavior)

- **PageHeader** (the only header): full-bleed green grass block with bottom corners rounded 24px. On the right (RTL start): `Sloty` wordmark, optional club name, H1 title, subtitle. On the left: 44px rounded actions; on mobile they're icon-only, and on desktop they get labels. No white top bar, no logo icon, no custom page headers.
- **AppSheet**: a bottom sheet on mobile (max 85% height, no grab handle) and a centered dialog on desktop. Green grass title strip with a white title and a round white close button at the top-left. The body scrolls, and the **sticky footer holds the main button** (Rule 1).
- **AppButton**: `primary` (green grass), `secondary`, `outline`, `danger`, `ghost` (all in `appButtonStyles.ts`). Full width on mobile.
- **Inputs**: label above (Rule 2), white, 1px border, 16px radius, 48px tall. Phone fields always use `SlotyPhoneNumberInput` (country picker defaulting to Egypt `+20`, number LTR).
- **Slot tile**: time + one status word. `متاح` = white + green `#22C55E` border, `قيد المراجعة` = amber, `غير متاح` = gray at 70% opacity. Never shows names, phones or money.
- **Selectable card** (e.g. payment method): selected = green 2px border + mint tint + green check (Rule 6). Icon keeps its method tint.
- **Copy row**: label, LTR value, and a small `نسخ` button that changes to green `✓ تم النسخ`.
- **Progress header** (multi-step flows): `AppProgressSteps` — thin green bar + `الخطوة X من Y` + an encouraging word (Rule 5).
- **Shared building blocks:** `SelectableOptionCard` (Rule 6 selection), `CopyValueRow` (+ `useCopyToClipboard`), `ImageUploadField`, `CallCenterLink`, `CallCenterIconLink` (round call button next to logout in every menu), `AppCollapsibleSection`.
- **Settings page = collapsible sections + one floating save**: long settings pages (e.g. court settings) are a few `AppCollapsibleSection` cards, closed by default; tapping the title or the arrow opens one. An amber dot marks unsaved changes, a red dot marks errors. There are **no save buttons inside sections**: one floating `حفظ` pill appears at the top-left only while something changed, saves everything in one press, then shows `✓ اتحفظ`. Invalid fields block the save and their sections open; parts that fail on the server stay unsaved and turn red, parts that succeed are kept. This is the settings exception to Rule 1: the button still never moves, it is always the same top-left pill.
- **Status chip**: rounded pill with a soft background and strong text (amber pending, green confirmed, red declined).
