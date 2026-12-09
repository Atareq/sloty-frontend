# Product Copy

Canonical repeated vocabulary lives in `src/shared/copy/appCopy.ts`.
Unique feature paragraphs stay local to their respective screens.

Tone: **مصري بسيط ومحترف** (Simple, professional Egyptian Arabic). Explain the employee's next task directly, without exposing technical backend internals.

Digits: Latin (0-9) in every string, including copy (`اكتب 6 حروف`, `آخر 7 أيام`) and formatted dates (`الخميس، 2 يوليو`). Never Arabic-Indic (٠-٩). See `APP_DISPLAY_LOCALE` in `src/shared/utils/locale.ts`.

---

## 1. Navigation

| Destination | Path | Label | Notes |
| :--- | :--- | :--- | :--- |
| Schedule (Home) | `/schedule` | `الرئيسية` | Do not use `لوحة التحكم` as the Home label. |
| Operational Schedule | `/schedule` | `الجدول` | Header / breadcrumb label. |
| Dashboard | `/dashboard` | `المتابعة` | Operational analytics (secondary nav). |
| Bookings History | `/bookings` | `سجل الحجوزات` | All historical bookings for selected club. |
| Staff Ledger | `/transactions` | `معاملاتي المالية` | Nav label for `STAFF` role. |
| Owner/Admin Ledger | `/transactions` | `سجل المعاملات المالية` | Nav label for `OWNER` and `ADMIN` roles. |
| Staff Custody | `/settlements` | `عهدتي` | Nav label for `STAFF` role. |
| Owner/Admin Settlements | `/settlements` | `إدارة الأموال` | Nav label for `OWNER` and `ADMIN` roles. |
| Staff Balances Section | `/settlements` | `المبالغ مع الموظفين` | Section header inside Settlements hub. |
| Player Requests | `/requests` | `طلبات اللاعبين` | Owner/Admin/Staff; amber count badge. |
| Reports | `/reports` | `التقارير` | Court utilization reports. |
| Audit Trail | `/audit` | `سجل النشاط` | Append-only business audit history. |
| Settings | `/settings` | `الإعدادات` | Club settings hub. |
| Court Settings | `/settings/courts` | `إعدادات الملاعب` | Court setup and working hours editor. |

> [!WARNING]
> Do not use `عهد الموظفين`, `التحصيلات`, `تحصيلاتي`, or `مبالغ الموظفين` as sidebar/burger destinations.
> Do not use `التقارير الاستهلاكية للملاعب` as the Reports nav label.
> Do not alternate Audit with `سجل النشاطات`, `Audit Logs`, or `سجل التدقيق`.

**Logout confirmation (staff / owner / admin):** title `تسجيل الخروج؟` · message `الحجوزات والمواعيد المحفوظة على الجهاز هتتمسح.` · buttons `رجوع` / `تسجيل الخروج` (busy: `بنسجّل خروجك...`). Players get their own message (see §12).

---

## 2. Roles

| Role Key | Arabic Label | Description |
| :--- | :--- | :--- |
| `ADMIN` | `مدير المنصة` | Sloty platform administrator with cross-club authority. |
| `OWNER` | `مالك` | Club owner with full tenant authority across their clubs. |
| `STAFF` | `موظف` | Club staff member scoped to assigned courts. |

---

## 3. Booking Statuses

| Backend Status | Arabic Label | Meaning / Context |
| :--- | :--- | :--- |
| `HOLD` | `بانتظار العربون` | Temporary reservation awaiting deposit confirmation. |
| `CONFIRMED` | `العربون مدفوع` | Deposit paid; booking confirmed. `مدفوع بالكامل` when `remaining_amount` is 0 (slot + booking details). |
| `COMPLETED` | `تم اللعب` | Match played and completed. |
| `CANCELLED` | `ملغي` | Booking cancelled. |
| `NO_SHOW` | `عدم حضور` | Customer did not show up. |
| `EXPIRED` | `انتهت المهلة` | Hold duration expired without deposit payment. |

> [!IMPORTANT]
> Do not use `لم يحضر` or `منتهي` for exact booking statuses (`لم يحضر العميل` is reserved as a no-show cancellation reason).

---

## 4. Slot Statuses

### Operational Schedule (`/schedule`)
- `FREE`: Slot is open for booking (`متاح`).
- `UNAVAILABLE`: Court is closed or past slot time (`غير متاح`).
- `RECURRING_RESERVED`: Virtual future weekly occurrence (`↻ محجوز أسبوعيًا`).
- `HOLD`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`, `EXPIRED`: Concrete booking slots using booking status labels.

### Guest Public Schedule (`/public/.../schedule`)
- Sanitized to two guest-facing states only:
  - Available: `متاح`
  - Unavailable: `غير متاح`
- Zero internal status names, customer names, phone numbers, or payment states are ever displayed.

---

## 5. Booking Actions

| Action | Arabic Label | Usage & Styling |
| :--- | :--- | :--- |
| Deposit & Confirm | `سجّل العربون وأكّد الحجز` | Primary action on `HOLD` bookings. |
| Complete | `تم اللعب` | Action on ended, fully-paid `CONFIRMED` bookings. |
| No Show | `عدم حضور` | Action on ended `CONFIRMED` bookings when customer did not attend. |
| Collect Remaining | `حصّل [المبلغ]` | Quick payment action when balance is owed. |
| Cancel Booking | `إلغاء الحجز` | Destructive action; placed at end of `••• خيارات أخرى` menu with danger styling. |
| Stop Weekly Recurrence | `إيقاف الحجز الأسبوعي` | Outline/secondary styling. Confirmation title: `إيقاف الحجز الأسبوعي؟`. |
| Edit Booking Details | `تعديل بيانات الحجز` | Opens sheet to edit customer name, phone, or notes. |
| Reschedule | `تغيير الموعد` | Opens reschedule sheet to select a new slot. |
| More Options | `••• خيارات أخرى` | Secondary actions menu toggle. |

---

## 6. Financial Ledger & Transactions

| Term | Arabic Label | Usage |
| :--- | :--- | :--- |
| Payment | `تحصيل` | Positive inflow transaction. |
| Refund | `استرداد` | Refund transaction. |
| Cash | `نقدي` | Payment method `CASH`. |
| Digital Wallet | `محفظة إلكترونية` | Payment method `DIGITAL_WALLET`. |
| Bank Transfer | `تحويل بنكي` | Payment method `BANK_TRANSFER`. |
| Other | `أخرى` | Payment method `OTHER`. |
| Payment Reference | `مرجع الدفع` | Required for digital wallet / bank transfer if enabled. |
| Required Deposit | ` أقل عربون تقدر تسجل بيه` | Snapshot deposit amount. |
| Total Price | `إجمالي الحجز` | Total agreed booking price. |
| Paid Amount | `المدفوع` | Sum of confirmed payments. |
| Remaining Balance | `المتبقي دلوقتي` | Remaining unpaid balance. |
| Currency suffix | `ج.م` | Default suffix of `formatMoneyAmount()` for every amount. Never `جنيه`. |

---

## 7. Current Custody & Settlements

| Concept | Arabic Label | Context |
| :--- | :--- | :--- |
| Collector | `المحصل` | Label for OWNER or STAFF collector identity. Do not use `الموظف المحصل`. |
| Collector required | `تعذر تحديد المحصل لهذه التسوية.` | Confirm error when preview/create has no collector ID. |
| Current Custody | `العهدة الحالية` | Heading for live unsettled cash section. |
| Custody with Employee | `معاه دلوقتي` | Badge/stat showing collector's current unsettled cash. |
| Receive Amount | `استلام المبلغ` | Primary CTA to initiate settlement confirmation. |
| Confirm Settlement | `تأكيد استلام المبلغ` | Modal confirmation CTA. |
| Settlement Success | `تم استلام المبلغ بنجاح` | Toast on completed settlement. |
| Settled Previously | `تم استلامها سابقًا` | Toggle/tab for historical settlements. |
| Empty Custody | `لا توجد مبالغ مستحقة للتسليم حاليًا` | Zero unsettled balance state. |
| Zero Net Balance | `صافي المبلغ المستحق حاليًا: 0 ج.م` | Displayed when collector has zero balance. |
| Self Settlement Prohibited | `المبلغ ده خاص بتحصيلاتك، ولازم يستلمه شخص عنده صلاحية الاستلام.` | Warning when a user attempts to settle with themselves. |

> [!WARNING]
> Do not use `مراجعة العهدة`, `استلام العهدة`, `غير مسوى`, or `عهد الموظفين` in user-facing copy.

---

## 8. Recurring Bookings

| Label | Copy | Context |
| :--- | :--- | :--- |
| Weekly Indicator | `↻ حجز أسبوعي` | Chip/badge on weekly recurring bookings. |
| Virtual Occurrence | `↻ محجوز أسبوعيًا` | Slot badge on future weekly reserved slots. |
| Checkbox | `ثبّت نفس الموعد كل أسبوع` | Checkbox in booking creation sheet. |
| Helper Text | `التكرار الأسبوعي بيتأكد ويتحدث من السيرفر.` | Booking creation helper. |
| Virtual Slot Helper | `المعاد المعروض تكرار مستقبلي من الحجز الأسبوعي، وليس حجزًا جديدًا مستقلًا.` | Bottom sheet explanation on virtual recurrence slots. |
| Online Recurring Unavailable Title | `التثبيت الأسبوعي مش متاح` | Floating amber warning title for `RECURRING_UNAVAILABLE` on online create. |
| Online Recurring Unavailable Body | `فيه حجز متعارض يوم {local datetime}` / `فيه حجز متعارض في أحد الأسابيع الجاية.` | ~5s floating warning; keep Add Booking sheet open; never show `conflicting_booking_id`; do not add to Needs Review. |
| Stop Confirm Body | `الحجز الحالي هيفضل زي ما هو، لكن المعاد مش هيتحجز تلقائيًا في الأسابيع الجاية.` | Confirmation dialog message. |
| Stop Success | `تم إيقاف الحجز الأسبوعي` | Success feedback toast. |

---

## 9. Customer Details

- **Customer Name:** `اسم العميل`
- **Mobile Number:** `رقم الموبايل`
- **Phone Placeholder:** `01X XXX XXXX` (display as muted placeholder text, never default input value)
- **Search Placeholder:** `اسم العميل أو رقم الموبايل`
- **Quick shortcuts trigger:** visible `اختصارات`; the full `searchCopy.quickShortcuts` stays as its accessible name.
- **Phone required (ar):** `رقم الموبايل مطلوب`
- **Phone invalid (ar):** `رقم الموبايل غير صحيح`
- **Phone required (en):** `Mobile number is required`
- **Phone invalid (en):** `Enter a valid mobile number`

Phone validation copy is resolved from `src/shared/copy/phoneValidation.ts` using the document language. Do not hardcode these strings in feature forms.

---

## 10. Settings & Working Hours

- **Section Header:** `إعدادات الملاعب`
- **Digital Reference Toggle:** `طلب مرجع للدفع الإلكتروني`
- **Digital Reference Helper (admin court form only):** `عند التفعيل، يجب إدخال مرجع العملية عند الدفع بمحفظة إلكترونية أو تحويل بنكي.`
- **Add Pricing Period:** `إضافة فترة` (the `+` is the icon; never repeat it in the text) · delete: quiet `حذف` (aria `حذف الفترة`)
- **Court settings page (`courtSettingsCopy`):** sections `بيانات الملعب` · `مواعيد العمل والأسعار` · `الحجز والدفع`; floating save `حفظ` → `بنحفظ...` → `✓ اتحفظ`; back icon `رجوع للملاعب`; fields `صورة الملعب` · `اسم الملعب` · `العنوان` (helper `عنوان النادي، بيظهر مع كل ملاعبه.`) · `نوع الملعب` (`خماسي` / `سداسي` / `سباعي`) · `نوع النجيلة` (`نجيلة طبيعية` / `نجيلة صناعي`, same labels on player cards and the Public Schedule subtitle) · `وصف الملعب (بيظهر للاعبين)` (same label on the Admin court form) · `أقل عربون` · `مهلة دفع العربون` · `استرداد العربون (أيام قبل الميعاد)`; errors `فيه حاجات محتاجة تتصلح…` / `فيه حاجات متحفظتش…`
- **Embedded hours editor:** no title or description; `طبّق مواعيد [اليوم] على كل الأيام` changes the draft only; closed day `اليوم ده مقفول.`
- **Apply Day to Week:** `حفظ وتطبيق مواعيد [اليوم] على باقي الأسبوع`
- **Apply Day Helper:** `يحفظ التعديلات الحالية ويطبق نفس الفترات والأسعار على الأيام الأخرى`
- **Save Validation Error:** `حصلت مشكلة في بعض البيانات. راجع الحقول المحددة.`

---

## 11. Public Site (SEO pages)

Copy for public discovery (`/`) and About (`/about/`) lives in `src/features/publicSite/publicSite.copy.ts`; the same strings feed visible headings, meta descriptions, and JSON-LD. Court list and Phase 2 filter copy lives in `src/features/publicDiscovery/publicDiscovery.copy.ts`. See [`seo.md`](./seo.md).

- **Audience & register:** Players, pitch owners, and staff arriving from search. Use clear, simple Modern Standard Arabic (فصحى مبسطة) so wording matches how people search. Operational screens and player filter prompts keep the simple Egyptian tone above.
- **Brand:** Always pair `Sloty` and `سلوتي` in identity text (`سلوتي (Sloty)`, `Sloty | سلوتي`). Treat سلوتي as feminine (`منصة`): `تساعد`، `بدأت`.
- **Location:** Visible copy uses `مصر`. Do not write misspellings or repeat spelling variants for ranking.
- **Discovery first:** On `/`, one short identity sentence comes before the Courts; brand and feature content belongs on `/about/`.
- **Truthfulness:** Players browse real Courts, see available times, and contact the court to confirm (`تواصل مع الملعب لتأكيد الحجز`). Say `احجز أونلاين` on a Court card only when Backend `accepts_player_booking` is true. Do not promise prices, ratings, or availability on Court cards.

| Element | Copy |
| :--- | :--- |
| Identity statement | `سلوتي (Sloty) منصة لحجز وإدارة ملاعب كرة القدم والمرافق الرياضية في مصر، تساعد اللاعبين على معرفة مواعيد الملاعب المتاحة، وتساعد أصحاب الملاعب وفريق العمل على إدارة الحجوزات والمواعيد والمدفوعات بسهولة.` |
| Discovery title | `Sloty \| سلوتي لحجز وإدارة ملاعب كرة القدم` |
| Discovery description | `سلوتي (Sloty) منصة مصرية لحجز وإدارة ملاعب كرة القدم، تساعد اللاعبين على معرفة المواعيد المتاحة وأصحاب الملاعب وفريق العمل على إدارة الحجوزات والمواعيد بسهولة.` |
| Discovery H1 | `سلوتي لحجز ملاعب كرة القدم` |
| Discovery Courts heading | `ملاعب كرة القدم` |
| Discovery Courts hint | `اختر الملعب لتشاهد جدول مواعيده، ثم تواصل مع الملعب لتأكيد الحجز.` |
| Filter bar | `اليوم` (`أي يوم`, `النهارده`, `بكرة`) · `الساعة` (`أي وقت`) · switch `أونلاين بس` · `مسح الفلاتر` · `يوم تاني؟ افتح النتيجة` (no `بحث`; filters apply immediately) |
| Court card booking flag | `احجز أونلاين` (players can book) · `المواعيد بس` (schedule only) |
| Player waiting notice (home, players only) | `طلبك مستني رد الملعب` → «طلباتي» |
| Hour board | `الصبح` · `بالليل` · `اختار لحد 5 مواعيد` · `تم اختيار 5 مواعيد` · `مختار` · `تم` |
| Phase 2/3/4 filtered headings & labels | `الملاعب المناسبة لمواعيدك` (day + times) · `الملاعب المتاحة في اليوم المختار` (day only) · `ملاعب بتتحجز أونلاين` (online switch only) · `المواعيد المتاحة` |
| Court list loading | `جاري تحميل الملاعب...` |
| Court list error / retry | `تعذر تحميل الملاعب الآن. حاول مرة أخرى.` · `إعادة المحاولة` |
| Court list empty (default / online chip only / day+times / day-only / Court+day+times / Court+day-only) | `مفيش ملاعب متاحة حاليًا.` · `مفيش ملاعب بتتحجز أونلاين حاليًا.` · `مفيش ملاعب متاحة في المواعيد دي حاليًا.` · `مفيش ملاعب متاحة في اليوم ده حاليًا.` · `الملعب ده مش متاح في المواعيد دي حاليًا.` · `الملعب ده مش متاح في اليوم ده حاليًا.` |
| Court list next page | `عرض ملاعب أكثر` · `جاري تحميل المزيد...` · `تعذر تحميل المزيد من الملاعب. حاول مرة أخرى.` |
| About title / H1 | `عن سلوتي \| Sloty` · `عن سلوتي` |
| About link text | `عن سلوتي` |
| About content | Minimal and exact: hero `إحنا Sloty ⚽️`, `من نحن؟`, `ليه Sloty؟`, `مين Sloty ليه؟`, `هدفنا`, `مجاني 100% 🤍`, `عايز تبدأ مع Sloty؟` (source: `aboutPageCopy`). Do not add feature or audience descriptions. |
| About CTA / contact sheet | `ابدأ مجانًا` (only primary CTA) · sheet `ابدأ مع Sloty` · `اختار الطريقة المناسبة ليك:` · `اتصل بنا` · `راسلنا` |
| Login primary action | `تسجيل الدخول` |
| Header login | `تسجيل الدخول` |
| Public schedule tab title | `جدول مواعيد الملعب \| Sloty` |
| Private app tab title | `Sloty \| سلوتي` |

---

## 12. Player Self-Booking

| Element | Copy |
| :--- | :--- |
| Sign-up title / CTA | `اعمل حساب` · `اعمل الحساب` · login link `عندك حساب؟ سجّل دخول` |
| Login new-player CTA | `لاعب جديد؟` · `اعمل حساب لاعب` |
| Guest slot prompt | `احجز بنفسك` · `اعمل حساب أو سجّل دخول عشان تحجز الميعاد ده. هنرجعك هنا تاني.` |
| Public pending slot | `قيد المراجعة` (disabled, amber) |
| Request sheet | title `طلب حجز` · steps `بياناتك` / `ادفع العربون` / `أكّد التحويل` · CTA `اطلب الحجز` |
| Request statuses (player) | `قيد المراجعة` · `اتأكد الحجز` · `اترفض الطلب` (+ `السبب: …`) · confirmed: `المدفوع 150 ج.م` · `الباقي 150 ج.م`; else `العربون 300 ج.م` · each card `اتصل بالملعب` |
| Success | `طلبك وصل للملعب` · `الميعاد متعلّق باسمك ومحدش يقدر يحجزه لحد ما مدير الملعب يقرر.` · closed `عندك مشكلة؟` → refund note + `اتصل بالملعب` (`tel:` the court's Club phone). No call-center link here. |
| Call center | `كلّم خدمة العملاء` (a `tel:` link that opens the dialer; never print the number). Only for Sloty's own problems (account, app); booking problems go to the court. |
| Player menu (burger) | `الملاعب` · `طلباتي` · `عن سلوتي` · bottom row: `تسجيل الخروج` (confirm: `هتخرج من حسابك. تقدر تدخل تاني برقمك وكلمة المرور.`) + round call icon (aria `كلّم خدمة العملاء`) |
| Court settings switch | `اللاعبين يحجزوا أونلاين` · on+ready: `شغال: زرار الحجز ظاهر للاعبين.` · on, no number: `مش شغال: ضيف رقم استلام عربون.` · on, deposit 0: `مش شغال: العربون لازم يكون أكبر من 0.` (save blocked: `لازم العربون يكون أكبر من 0 عشان اللاعبين يحجزوا أونلاين.`) · off: `مقفول: اللاعبين بيشوفوا المواعيد بس.` |
| Court receiving numbers | `أرقام استلام العربون` · rows `InstaPay` / `فودافون كاش` · `مش متضاف` · `إضافة` / `تعديل` · sheet `تمام` · remove `شيل …` (saved with the page) |

Field errors always state the mistake and the fix (DESIGN.md Rule 3); see `src/features/publicSchedule/playerBooking.copy.ts`.

**Owner review (`/requests`, `src/features/playerRequests/playerRequests.copy.ts`)**

| Element | Copy |
| :--- | :--- |
| Schedule banner | `طلب لاعب مستنيك` / `3 طلبات لاعبين مستنياك` · `راجع` |
| Trust line | `اتأكد إن التحويل وصل حسابك قبل ما تأكد` |
| Card | `من … · InstaPay` · `ميعاد الحجز:` · `لاعب جديد` · `اتبعت من 5 دقايق` · empty `مفيش طلبات مستنياك` · Staff heading `طلب واحد مستني رد المالك` + `التأكيد والرفض للمالك بس.` |
| Deposit box | `وصلك العربون؟` · `أيوه، وصل 200 ج.م` · `وصل مبلغ تاني` · `ماوصلش` · `أكّد الحجز بـ 150 ج.م` · `رجوع` · error `اكتب المبلغ اللي وصلك، لازم يكون أكبر من 0` · done `اتأكد الحجز` |
| Reject sheet | `رفض الطلب` · chips `التحويل ماوصلش` (default) / `المبلغ مش كامل` / `الميعاد مش متاح` · `الحجز هيتلغي والميعاد يرجع متاح.` |
| Player profile | `بيانات اللاعب` · `حجز` / `غياب` / `إلغاء` · `في كل الملاعب` · pending request in `آخر الحجوزات`: `قيد المراجعة` · `تقدر تقيّمه بعد أول حجز عندك` · `حظر اللاعب` / `إلغاء الحظر` · chip `محظور` |
| Block confirm | `تحظر …؟` · `السبب (اختياري، ليك إنت بس)` · `حظر` |
| Notes | offline `محتاج إنترنت عشان تأكد أو ترفض` · locked `الطلب ده اتقرر من حد تاني. حدّثنا القائمة.` |
| Player blocked (Public Schedule) | `مش هتقدر تحجز أونلاين في الملعب ده. كلّم الملعب.` |
