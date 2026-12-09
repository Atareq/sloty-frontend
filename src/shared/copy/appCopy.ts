/**
 * Centralized Sloty product vocabulary.
 *
 * Keep this limited to repeated labels and status wording. Unique feature
 * paragraphs stay local to their screens.
 */

import { courtSizeOptions, formatCustomCourtSize } from '../court/courtSize'

export const navigationCopy = {
  home: 'الرئيسية',
  schedule: 'الجدول',
  followUp: 'المتابعة',
  bookings: 'سجل الحجوزات',
  playerRequests: 'طلبات اللاعبين',
  transactionsStaff: 'معاملاتي المالية',
  transactionsManagement: 'سجل المعاملات المالية',
  custodyStaff: 'عهدتي',
  moneyManagement: 'إدارة الأموال',
  staffMoneyNav: 'المبالغ مع الموظفين',
  staffMoneyPage: 'المبالغ مع الموظفين',
  reports: 'التقارير',
  audit: 'سجل النشاط',
  settings: 'الإعدادات',
  courtSettings: 'إعدادات الملاعب',
  ledgerBackToMoney: '‹ إدارة الأموال',
} as const

/** @deprecated Use `navigationCopy`. Kept so existing imports stay stable. */
export const appNavCopy = navigationCopy

export const roleCopy = {
  ADMIN: 'مدير المنصة',
  OWNER: 'مالك',
  MANAGER: 'مدير',
  STAFF: 'موظف',
  PLATFORM_ADMIN: 'مدير المنصة',
} as const

export const bookingStatusCopy = {
  HOLD: 'بانتظار العربون',
  CONFIRMED: 'العربون مدفوع',
  /** CONFIRMED with nothing left to pay. */
  CONFIRMED_FULLY_PAID: 'مدفوع بالكامل',
  COMPLETED: 'تم اللعب',
  CANCELLED: 'ملغي',
  NO_SHOW: 'عدم حضور',
  EXPIRED: 'انتهت المهلة',
} as const

export const bookingActionCopy = {
  recordDepositAndConfirm: 'سجّل العربون وأكّد الحجز',
  complete: 'تم اللعب',
  noShow: 'عدم حضور',
  cancelBooking: 'إلغاء الحجز',
  endRecurrence: 'إيقاف الحجز الأسبوعي',
  editCustomer: 'تعديل بيانات الحجز',
  reschedule: 'تغيير الموعد',
  otherOptions: '••• خيارات أخرى',
  collectRemaining: (amountLabel: string) => `حصّل ${amountLabel}`,
  endedNeedsClose: 'انتهى الموعد ولسه محتاج يتقفل',
  remainingAfterEnd: (amountLabel: string) =>
    `الحجز خلص ولسه عليه ${amountLabel}`,
  remainingNow: (amountLabel: string) => `متبقي ${amountLabel}`,
  completedWithRemaining:
    'حجز تم اللعب به مبلغ متبقي — يحتاج مراجعة مالية',
  notes: 'ملاحظات',
  requiredDeposit: 'أقل عربون تقدر تسجل بيه ',
  bookingTotal: 'إجمالي الحجز',
  paidAmount: 'المدفوع',
  remainingNowLabel: 'المتبقي دلوقتي',
} as const

export const recurringCopy = {
  weeklyBooking: '↻ حجز أسبوعي',
  weeklyReserved: '↻ محجوز أسبوعيًا',
  weeklyCheckbox: 'ثبّت نفس الموعد كل أسبوع',
  currentPrice: 'السعر الحالي',
  weeklyHelper: 'التكرار الأسبوعي بيتأكد ويتحدث من السيرفر.',
  virtualOccurrenceHelper:
    'المعاد المعروض تكرار مستقبلي من الحجز الأسبوعي، وليس حجزًا جديدًا مستقلًا.',
  stopWeeklyConfirmTitle: 'إيقاف الحجز الأسبوعي؟',
  stopWeeklyConfirmBody:
    'الحجز الحالي هيفضل زي ما هو، لكن المعاد مش هيتحجز تلقائيًا في الأسابيع الجاية.',
  stopWeeklySuccess: 'تم إيقاف الحجز الأسبوعي',
  unavailableTitle: 'التثبيت الأسبوعي مش متاح',
  unavailableConflict: (whenLabel: string) =>
    `فيه حجز متعارض يوم ${whenLabel}`,
  unavailableFallback: 'فيه حجز متعارض في أحد الأسابيع الجاية.',
} as const

export const publicScheduleVisitorCopy = {
  title: '⚽️ لاعب  ! ',
  bodyPlayer:
    'الملعب ده لسه مش بيستقبل حجز أونلاين. كلّم الملعب عشان تحجز الميعاد.',
  stayTuned: 'احجز بالتليفون',
  bodyStaff: 'لو أنت من فريق العمل، سجّل الدخول دلوقتي واحجز لغيرك.',
  continueAction: 'كمل',
} as const

/** Guest tapping a bookable slot: log in or sign up first. */
export const publicScheduleAuthPromptCopy = {
  title: 'احجز بنفسك',
  body: 'اعمل حساب أو سجّل دخول عشان تحجز الميعاد ده. هنرجعك هنا تاني.',
  signup: 'اعمل حساب',
  login: 'سجّل دخول',
} as const

/** Staff/owner tapping a public slot. */
export const publicScheduleStaffCopy = {
  title: 'انت داخل كفريق عمل',
  body: 'احجز للعملاء من جدول الملعب جوه البرنامج.',
  openSchedule: 'افتح الجدول',
} as const

export const customerCopy = {
  customerName: 'اسم العميل',
  customerNameRequired: 'اسم اللاعب مطلوب',
  playerName: 'اسم اللاعب',
  playerNamePlaceholder: 'اختر اسمًا محفوظًا أو اكتب اسمًا جديدًا',
  lastUsed: 'آخر استخدام',
  noSavedPlayers: 'مفيش لاعب محفوظ بالبيانات دي',
  searching: 'جاري البحث...',
  mobileNumber: 'رقم الموبايل',
  /** Server `search` currently covers customer name and phone. Notes are a Backend gap. */
  customerOrMobileSearch: 'اسم العميل أو رقم الموبايل',
} as const

export const financeCopy = {
  withEmployeeNow: 'معاه دلوقتي',
  receiveAmount: 'استلام المبلغ',
  confirmReceiveAmount: 'تأكيد استلام المبلغ',
  receiveAmountSuccess: 'تم استلام المبلغ بنجاح',
  viewDetails: 'عرض التفاصيل',
  viewLinkedTransactions: 'عرض المعاملات المرتبطة',
  hideLinkedTransactions: 'إخفاء المعاملات',
  reviewPreviouslyReceived: 'مراجعة المبالغ المستلمة سابقًا',
  amountsNeedingReceipt: 'مبالغ محتاجة استلام',
  previouslyReceived: 'تم استلامها سابقًا',
  allEmployees: 'كل الموظفين',
  /** Collector may be OWNER or STAFF. Never use `الموظف المحصل`. */
  collector: 'المحصل',
  collectorRequired: 'تعذر تحديد المحصل لهذه التسوية.',
  financialLedgerLink: 'عرض سجل المعاملات المالية',
  collectedBy: 'حصّلها',
  receivedBy: 'تم الاستلام بواسطة',
  paymentReference: 'مرجع الدفع',
  noAmountWithYou: 'مفيش مبالغ معاك دلوقتي.',
  noAmountNeedingHandover: 'مفيش مبلغ معاك محتاج يتسلّم دلوقتي.',
  settlementPreviewEmpty: 'مفيش مبلغ حالي للموظف دلوقتي.',
  currentCustody: 'العهدة الحالية',
  currentEmployeeMoney: 'المبالغ الموجودة مع الموظفين حاليًا',
  currentCustodyEmpty: 'لا توجد مبالغ مستحقة للتسليم حاليًا',
  currentCustodyZero: 'صافي المبلغ المستحق حاليًا: 0 ج.م',
  currentCustodyPositive: (amountLabel: string) =>
    `المبلغ المستحق للتسليم: ${amountLabel}`,
  settlementPreviewStale: 'المبلغ اتغير. جبنا آخر حالة من السيرفر.',
  selfPreviewDenied:
    'المبلغ ده خاص بتحصيلاتك، ولازم يستلمه شخص عنده صلاحية الاستلام.',
} as const

export const searchCopy = {
  quickShortcuts: 'اختصارات البحث السريع',
  quickShortcutsShort: 'اختصارات',
  resultsRefreshing: 'نتائج البحث',
} as const

export const settingsCopy = {
  courtSettings: 'إعدادات الملاعب',
  requireDigitalPaymentReference: 'طلب مرجع للدفع الإلكتروني',
  requireDigitalPaymentReferenceHelper:
    'عند التفعيل، يجب إدخال مرجع العملية عند الدفع بمحفظة إلكترونية أو تحويل بنكي.',
  addPricingPeriod: 'إضافة فترة',
  applyDayToAll: (weekdayLabel: string) => `طبّق مواعيد ${weekdayLabel} على كل الأيام`,
  appliedDayToAll: 'اتطبّقت على كل الأيام',
  saveAndApplyDayToRest: (weekdayLabel: string) =>
    `حفظ وتطبيق مواعيد ${weekdayLabel} على باقي الأسبوع`,
  saveAndApplyDayHelper:
    'يحفظ التعديلات الحالية ويطبق نفس الفترات والأسعار على الأيام الأخرى',
  copyDayToRest: (weekdayLabel: string) =>
    `تطبيق مواعيد ${weekdayLabel} على باقي أيام الأسبوع`,
  copyDayAction: (weekdayLabel: string) => `تطبيق مواعيد ${weekdayLabel}`,
  workingHoursSaveSummary:
    'حصلت مشكلة في بعض البيانات. راجع الحقول المحددة.',
  confirmPassword: 'تأكيد كلمة المرور',
  passwordMismatch: 'تأكيد كلمة المرور غير مطابق',
  showPassword: 'إظهار كلمة المرور',
  hidePassword: 'إخفاء كلمة المرور',
} as const

export const validationCopy = {
  required: 'هذا الحقل مطلوب',
  emailInvalid: 'البريد الإلكتروني غير صحيح',
  passwordRequired: 'كلمة المرور مطلوبة',
  amountRequired: 'المبلغ مطلوب',
  amountPositive: 'المبلغ يجب أن يكون أكبر من صفر',
  firstPaymentMinimum: (amountLabel: string) =>
    `الدفعة الأولى لازم تكون على الأقل ${amountLabel}.`,
} as const

export const authCopy = {
  loginHeading: 'تسجيل الدخول',
  loginAction: 'تسجيل الدخول',
  loginSubmitting: 'جاري تسجيل الدخول...',
  newPlayerPrompt: 'لاعب جديد؟',
  createPlayerAccount: 'اعمل حساب',
  continueAsGuest: 'المتابعة كزائر',
} as const

/** Court payment methods for player deposits (InstaPay / Vodafone Cash). */
export const courtPaymentMethodCopy = {
  sectionTitle: 'أرقام استلام العربون',
  loadFailed: 'معرفناش نحمّل الأرقام. افتح الصفحة تاني.',
  methodLabels: { INSTAPAY: 'InstaPay', VODAFONE_CASH: 'فودافون كاش' },
  notAdded: 'مش متضاف',
  add: 'إضافة',
  edit: 'تعديل',
  addTitle: (label: string) => `إضافة ${label}`,
  editTitle: (label: string) => `تعديل ${label}`,
  numberLabel: (label: string) => `رقم ${label}`,
  nameLabel: 'اسم صاحب الحساب',
  namePlaceholder: 'زي ما هو في التطبيق',
  nameRequired: 'اكتب اسم صاحب الحساب',
  linkLabel: 'لينك الدفع (اختياري)',
  linkInvalid: 'اللينك لازم يبدأ بـ https://',
  apply: 'تمام',
  deactivate: (label: string) => `شيل ${label}`,
} as const

/** Court settings page (`/settings/courts/:courtId`): three sections, one save. */
export const courtSettingsCopy = {
  back: 'رجوع للملاعب',
  loading: 'بنحمّل بيانات الملعب...',
  loadFailed: 'معرفناش نحمّل الملعب. جرّب تاني.',
  invalidLink: 'رابط الملعب مش صحيح',
  readOnly: 'الإعدادات دي للعرض بس في حسابك.',
  sections: {
    details: 'بيانات الملعب',
    hours: 'مواعيد العمل والأسعار',
    booking: 'الحجز والدفع',
  },
  save: 'حفظ',
  saving: 'بنحفظ...',
  saved: 'اتحفظ',
  saveLabel: 'احفظ كل التعديلات',
  discard: 'تراجع',
  discardLabel: 'تراجع عن كل التعديلات',
  fixErrors: 'فيه حاجات محتاجة تتصلح. افتح الأقسام اللي عليها علامة حمرا.',
  partialSaveFailed: 'فيه حاجات متحفظتش. راجع الأقسام اللي عليها علامة حمرا وجرّب تاني.',
  leaveWarning: 'فيه تعديلات متحفظتش.',
  image: 'صورة الملعب',
  imageAlt: 'صورة الملعب',
  noImage: 'مفيش صورة',
  imageLoadFailed: 'معرفناش نحمّل الصورة',
  chooseImage: 'اختار صورة',
  changeImage: 'غيّر الصورة',
  undoImage: 'رجّع القديمة',
  imageSaveFailed: 'معرفناش نحفظ الصورة.',
  name: 'اسم الملعب',
  nameRequired: 'اكتب اسم الملعب',
  address: 'العنوان',
  addressHelper: 'عنوان النادي، بيظهر مع كل ملاعبه.',
  addressLoadFailed: 'معرفناش نحمّل العنوان.',
  addressSaveFailed: 'معرفناش نحفظ العنوان.',
  playersCount: 'نوع الملعب',
  playersOptions: courtSizeOptions,
  playersCustom: formatCustomCourtSize,
  surfaceType: 'نوع النجيلة',
  description: 'وصف الملعب (بيظهر للاعبين)',
  descriptionPlaceholder: 'نجيلة صناعي، إضاءة، غرف تغيير...',
  courtSaveFailed: 'معرفناش نحفظ بيانات الملعب.',
  deposit: 'أقل عربون',
  depositInvalid: 'العربون لازم يكون رقم، صفر أو أكتر',
  currency: 'ج.م',
  holdExpiry: 'مهلة دفع العربون',
  holdExpiryHelper: 'لو العربون مدفعش في المهلة، الحجز بيتلغي.',
  holdExpiryOptions: [
    { value: '1', label: 'ساعة' },
    { value: '2', label: 'ساعتين' },
    { value: '6', label: '6 ساعات' },
    { value: '12', label: '12 ساعة' },
    { value: '16', label: '16 ساعة' },
    { value: '24', label: '24 ساعة' },
  ],
  refundDays: 'استرداد العربون (أيام قبل الميعاد)',
  refundDaysInvalid: 'اكتب رقم من 0 لـ 30، أو سيبها فاضية',
  refundHelperEmpty: 'فاضية = إلغاء الحجوزات مش متاح.',
  refundHelperZero: 'العربون يرجع لو الإلغاء قبل الميعاد.',
  refundHelperDays: (days: number) => `العربون يرجع لو الإلغاء قبل الميعاد بـ ${days} يوم أو أكتر.`,
  playerBookingToggle: 'اللاعبين يحجزوا أونلاين',
  playerBookingReady: 'شغال: زرار الحجز ظاهر للاعبين.',
  playerBookingOff: 'مقفول: اللاعبين بيشوفوا المواعيد بس.',
  playerBookingNoMethod: 'مش شغال: ضيف رقم استلام عربون.',
  playerBookingNoDeposit: 'مش شغال: العربون لازم يكون أكبر من 0.',
  depositRequiredForPlayers: 'لازم العربون يكون أكبر من 0 عشان اللاعبين يحجزوا أونلاين.',
  paymentMethodsSaveFailed: 'معرفناش نحفظ أرقام الاستلام.',
} as const

/** Player burger menu (public home, public schedule, «طلباتي»). */
export const playerMenuCopy = {
  menuLabel: 'قائمة اللاعب',
  close: 'إغلاق القائمة',
  roleLabel: 'لاعب',
  courts: 'الملاعب',
  myBookings: 'طلباتي',
  about: 'عن سلوتي',
  logout: 'تسجيل الخروج',
  logoutMessage: 'هتخرج من حسابك. تقدر تدخل تاني برقمك وكلمة المرور.',
} as const

/** Player sign-up screen (/signup). Simple Egyptian Arabic, few words. */
export const playerAuthCopy = {
  signupTitle: 'اعمل حساب',
  signupSubtitle: 'عشان تحجز ملعبك بنفسك',
  nameLabel: 'اسمك',
  namePlaceholder: 'اسمك زي ما هيظهر في الحجز',
  nameRequired: 'اكتب اسمك عشان يظهر في الحجز',
  phoneHelper: 'هتسجل دخول بالرقم ده بعد كده',
  passwordLabel: 'كلمة المرور',
  passwordHelper: '6 حروف أو أرقام على الأقل',
  passwordTooShort: 'كلمة المرور قصيرة. اكتب 6 حروف أو أرقام على الأقل',
  phoneAlreadyRegistered: 'الرقم ده عليه حساب بالفعل. سجّل دخول بيه بدل ما تعمل حساب جديد.',
  submit: 'اعمل الحساب',
  submitting: 'جاري عمل الحساب...',
  haveAccount: 'عندك حساب؟',
  login: 'سجّل دخول',
  returnBanner: (slotLabel: string) =>
    `بعد ما تعمل الحساب هنرجعك لميعادك: ${slotLabel}`,
  genericError: 'معرفناش نعمل الحساب دلوقتي. جرّب تاني بعد شوية.',
  callCenterPrompt: 'مشكلة في رقمك أو حسابك؟',
} as const

export const sessionCopy = {
  expired: 'انتهت الجلسة. سجّل دخولك تاني علشان تكمل.',
} as const

export const auditCopy = {
  helper:
    'متابعة الإجراءات والتعديلات التي أجراها المستخدمون داخل النادي.',
} as const

/** @deprecated Use `financeCopy`. Kept so existing imports stay stable. */
export const moneyCopy = financeCopy
