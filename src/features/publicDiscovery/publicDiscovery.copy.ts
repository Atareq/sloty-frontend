/**
 * Copy for the public Court discovery list and its filters.
 *
 * Cards show real Backend data only; this module holds state, filter, and
 * action text, never Court content. See docs/copy.md section 11.
 */
export const courtDiscoveryCopy = {
  loading: 'جاري تحميل الملاعب...',
  error: 'تعذر تحميل الملاعب الآن. حاول مرة أخرى.',
  retry: 'إعادة المحاولة',
  empty: 'مفيش ملاعب متاحة حاليًا.',
  emptyDayAndTimes: 'مفيش ملاعب متاحة في المواعيد دي حاليًا.',
  emptyDayOnly: 'مفيش ملاعب متاحة في اليوم ده حاليًا.',
  emptyOnlineBooking: 'مفيش ملاعب بتتحجز أونلاين حاليًا.',
  loadMore: 'عرض ملاعب أكثر',
  loadingMore: 'جاري تحميل المزيد...',
  loadMoreError: 'تعذر تحميل المزيد من الملاعب. حاول مرة أخرى.',
  imageAlt: (courtName: string) => `صورة ${courtName}`,

  /** Filter bar: every change searches immediately. */
  filterGroupAriaLabel: 'تصفية الملاعب حسب اليوم والساعة',
  dayLabel: 'اليوم',
  hourLabel: 'الساعة',
  anyDay: 'أي يوم',
  anyHour: 'أي وقت',
  today: 'النهارده',
  tomorrow: 'بكرة',
  otherDay: 'يوم تاني؟ افتح النتيجة',
  chooseDay: 'اختار اليوم',
  onlineBookingOnly: 'أونلاين بس',
  clearFilters: 'مسح الفلاتر',
  /** Card flags (`DiscoveryBookingFlag`). */
  onlineBookingFlag: 'احجز أونلاين',
  viewOnlyFlag: 'المواعيد بس',

  /** Mini hour board, same look as the schedule's slots. */
  morning: 'الصبح',
  evening: 'بالليل',
  timeSelectionHint: 'اختار لحد 5 مواعيد',
  fiveTimesSelected: 'تم اختيار 5 مواعيد',
  doneSelectingTimes: 'تم',
  slotSelectedLabel: 'مختار',

  /** Filtered results headings & labels */
  matchingTimesHeading: 'الملاعب المناسبة لمواعيدك',
  availableDayHeading: 'الملاعب المتاحة في اليوم المختار',
  onlineBookingHeading: 'ملاعب بتتحجز أونلاين',
  availableMatchingTimesLabel: 'المواعيد المتاحة',
  matchingTimeAriaLabel: (courtName: string, time24: string, time12: string) =>
    `موعد متاح ${time24} (${time12}) في ${courtName}`,
} as const
