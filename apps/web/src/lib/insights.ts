// Insights domain – shared types and pure logic for the admin analysis system.
// Unifies customer data across bookings, inquiries, store orders and profiles.

export type InsightLang = 'ar' | 'en';

export interface BookingEvent {
  kind: 'booking';
  ref: string;
  at: string;
  packageId: string;
  packageLabel?: string;
  travelDate?: string;
  amount: number; // cents
  currency: string;
  status: string;
  payMode: string;
  payChannel: string;
  email?: string;
  phone?: string;
  name?: string;
  guestsIndex?: number;
  addons?: Record<string, boolean>;
  marketing?: boolean;
}

export interface InquiryEvent {
  kind: 'inquiry';
  ref: string;
  at: string;
  dest?: string;
  packageSlug?: string;
  message?: string;
  email?: string;
  phone?: string;
  name?: string;
  marketing?: boolean;
}

export interface OrderEvent {
  kind: 'order';
  ref: string;
  at: string;
  items: number;
  amount: number; // cents
  currency: string;
  status: string;
  email?: string;
  phone?: string;
}

export interface ProfileEvent {
  kind: 'profile';
  at: string;
  countryOfOrigin?: string;
  familySize?: string;
  interestedInSecondHome?: 'yes' | 'no';
  interestedInVenture?: 'yes' | 'no';
  investmentAmountRange?: string;
  investmentDomain?: string;
}

export type CustomerEvent = BookingEvent | InquiryEvent | OrderEvent | ProfileEvent;

export interface CustomerSegment {
  id: string;
  label: Record<InsightLang, string>;
  description: Record<InsightLang, string>;
  color: string;
  // Score 0-100. Higher = more valuable / more engaged.
  minScore: number;
  maxScore: number;
}

export const CUSTOMER_SEGMENTS: readonly CustomerSegment[] = [
  {
    id: 'vip',
    label: { ar: 'عملاء مميزون', en: 'VIP Customers' },
    description: {
      ar: 'أعلى إنفاق وتكرارًا للحجوزات',
      en: 'Highest spend and repeat bookings'
    },
    color: 'emerald',
    minScore: 80,
    maxScore: 100
  },
  {
    id: 'loyal',
    label: { ar: 'عملاء مخلصون', en: 'Loyal' },
    description: {
      ar: 'أكثر من عملية شراء واحدة',
      en: 'More than one purchase'
    },
    color: 'ocean',
    minScore: 60,
    maxScore: 79
  },
  {
    id: 'at-risk',
    label: { ar: 'معرضون للخطر', en: 'At Risk' },
    description: {
      ar: 'لم يعودوا منذ مدة طويلة',
      en: "Haven't returned in a long time"
    },
    color: 'gold',
    minScore: 40,
    maxScore: 59
  },
  {
    id: 'new',
    label: { ar: 'جدد', en: 'New' },
    description: {
      ar: 'Process一次 فقط وقريبًا',
      en: 'Only one interaction, recent'
    },
    color: 'ocean',
    minScore: 20,
    maxScore: 39
  },
  {
    id: 'cold',
    label: { ar: 'بارد', en: 'Cold' },
    description: {
      ar: 'تفاعل واحد فقط وقد مرّ عليه وقت',
      en: 'Single interaction, a while ago'
    },
    color: 'red',
    minScore: 0,
    maxScore: 19
  }
];

export function segmentFor(score: number): CustomerSegment {
  for (const seg of CUSTOMER_SEGMENTS) {
    if (score >= seg.minScore && score <= seg.maxScore) return seg;
  }
  return CUSTOMER_SEGMENTS[CUSTOMER_SEGMENTS.length - 1] as CustomerSegment;
}

/** Score a customer 0-100 based on recency, frequency and monetary value. */
export function scoreCustomer(
  events: CustomerEvent[],
  now: Date = new Date()
): { score: number; recencyDays: number; frequency: number; monetary: number } {
  const validEvents = events.filter((e) => e.at);
  const frequency = validEvents.length;
  const monetary = validEvents.reduce(
    (sum, e) => sum + (e.kind === 'booking' || e.kind === 'order' ? e.amount || 0 : 0),
    0
  );
  const latest = validEvents.reduce(
    (latest, e) => (new Date(e.at) > latest ? new Date(e.at) : latest),
    new Date(0)
  );
  const recencyDays = Math.max(0, Math.round((now.getTime() - latest.getTime()) / 86400000));

  // RFM scoring, each 0-100 then weighted.
  const recencyScore =
    recencyDays <= 7 ? 100 : recencyDays <= 30 ? 70 : recencyDays <= 90 ? 40 : 10;
  const frequencyScore = Math.min(100, frequency * 25);
  const monetaryScore = Math.min(100, Math.round(monetary / 5000)); // 5000 cents = 50 MYR per point

  const score = Math.round(recencyScore * 0.3 + frequencyScore * 0.35 + monetaryScore * 0.35);
  return { score: Math.min(100, Math.max(0, score)), recencyDays, frequency, monetary };
}

export interface UnifiedCustomer {
  key: string;
  name: string;
  email: string;
  phone: string;
  segment: CustomerSegment;
  score: number;
  recencyDays: number;
  frequency: number;
  monetaryCents: number;
  lastSeen: string;
  events: CustomerEvent[];
  firstSeen: string;
  totalBookings: number;
  totalInquiries: number;
  totalOrders: number;
  totalSpentCents: number;
  countries?: string[];
  interests?: string[];
}

/** Merge events from all sources into unified customer profiles (by email or phone). */
export function unifyCustomers(
  bookings: BookingEvent[],
  inquiries: InquiryEvent[],
  storeOrders: OrderEvent[],
  profiles: ProfileEvent[]
): UnifiedCustomer[] {
  const allEvents: Array<CustomerEvent & { entryEmail: string; entryPhone: string }> = [];

  const push = (e: CustomerEvent, entryEmail: string, entryPhone: string) => {
    allEvents.push({ ...e, entryEmail: entryEmail.toLowerCase(), entryPhone: entryPhone });
  };

  bookings.forEach((b) => push(b, b.email || '', b.phone || ''));
  inquiries.forEach((i) => push(i, i.email || '', i.phone || ''));
  storeOrders.forEach((o) => push(o, o.email || '', o.phone || ''));
  profiles.forEach((p) => push(p, '', ''));

  const parent = allEvents.map((_, i) => i);
  const find = (i: number): number => {
    let idx = i;
    while (parent[idx] !== idx) {
      parent[idx] = parent[parent[idx] as number] as number;
      idx = parent[idx] as number;
    }
    return idx;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  const idMap = new Map<string, number>();
  allEvents.forEach((e, idx) => {
    [e.entryEmail ? 'e:' + e.entryEmail : '', e.entryPhone ? 'p:' + e.entryPhone : '']
      .filter(Boolean)
      .forEach((id) => {
        if (idMap.has(id)) union(idMap.get(id) as number, idx);
        else idMap.set(id, idx);
      });
  });

  const groups = new Map<number, UnifiedCustomer>();
  allEvents.forEach((e, idx) => {
    const root = find(idx);
    const g = groups.get(root) || {
      key: String(root),
      name: '',
      email: '',
      phone: '',
      segment: CUSTOMER_SEGMENTS[0],
      score: 0,
      recencyDays: 0,
      frequency: 0,
      monetaryCents: 0,
      lastSeen: '',
      events: [] as CustomerEvent[],
      firstSeen: '',
      totalBookings: 0,
      totalInquiries: 0,
      totalOrders: 0,
      totalSpentCents: 0
    };
    const evt = e as CustomerEvent & { name?: string; email?: string; phone?: string };
    g.name = g.name || evt.name || '-';
    g.email = g.email || evt.email || '';
    g.phone = g.phone || evt.phone || '';
    g.events.push(e as CustomerEvent);
    g.totalBookings += e.kind === 'booking' ? 1 : 0;
    g.totalInquiries += e.kind === 'inquiry' ? 1 : 0;
    g.totalOrders += e.kind === 'order' ? 1 : 0;
    g.totalSpentCents += e.kind === 'booking' || e.kind === 'order' ? e.amount || 0 : 0;
    const at = new Date(e.at || 0);
    if (!g.lastSeen || at > new Date(g.lastSeen)) g.lastSeen = e.at || '';
    if (!g.firstSeen || at < new Date(g.firstSeen)) g.firstSeen = e.at || '';
    groups.set(root, g as UnifiedCustomer);
  });

  const now = new Date();
  return Array.from(groups.values()).map((g) => {
    const { score, recencyDays, frequency, monetary } = scoreCustomer(g.events, now);
    const segment = segmentFor(score);
    return {
      ...g,
      segment,
      score,
      recencyDays,
      frequency,
      monetaryCents: monetary,
      events: g.events.sort((a, b) => new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime())
    };
  });
}

export interface FunnelBreakdown {
  stage: string;
  label: Record<InsightLang, string>;
  count: number;
  conversionFromPrevious: number;
}

export interface ConversionAnalysis {
  totalVisits: number;
  totalLeads: number;
  totalBookings: number;
  totalRevenueCents: number;
  leadToBookingRate: number;
  visitorToLeadRate: number;
  byPackage: Array<{
    packageId: string;
    label: string;
    views: number;
    leads: number;
    bookings: number;
    revenueCents: number;
    conversionRate: number;
  }>;
  byChannel: Array<{
    channel: string;
    label: string;
    leads: number;
    bookings: number;
    revenueCents: number;
  }>;
  byCountry: Array<{
    country: string;
    sessions: number;
    leads: number;
    bookings: number;
    revenueCents: number;
  }>;
  monthly: Array<{ month: string; leads: number; bookings: number; revenueCents: number }>;
  funnel: FunnelBreakdown[];
}

export function defaultConversionAnalysis(_lang: InsightLang): ConversionAnalysis {
  return {
    totalVisits: 0,
    totalLeads: 0,
    totalBookings: 0,
    totalRevenueCents: 0,
    leadToBookingRate: 0,
    visitorToLeadRate: 0,
    byPackage: [],
    byChannel: [],
    byCountry: [],
    monthly: [],
    funnel: [
      {
        stage: 'visit',
        label: { ar: 'زيارات', en: 'Visits' },
        count: 0,
        conversionFromPrevious: 100
      },
      {
        stage: 'lead',
        label: { ar: 'استفسارات', en: 'Leads' },
        count: 0,
        conversionFromPrevious: 0
      },
      {
        stage: 'booking',
        label: { ar: 'حجوزات', en: 'Bookings' },
        count: 0,
        conversionFromPrevious: 0
      },
      { stage: 'paid', label: { ar: 'مدفوع', en: 'Paid' }, count: 0, conversionFromPrevious: 0 }
    ]
  };
}

export interface ActionItem {
  id: string;
  type: 'follow-up' | 're-engagement' | 'flag' | 'review' | 'refund-check';
  customer: UnifiedCustomer;
  reason: Record<InsightLang, string>;
  suggestedAction: Record<InsightLang, string>;
  priority: 'high' | 'medium' | 'low';
  dueAt: string;
}

export function generateActionItems(customers: UnifiedCustomer[]): ActionItem[] {
  const now = new Date();
  const items: ActionItem[] = [];

  for (const c of customers) {
    const daysSinceLast = c.recencyDays;

    // High-value customer who hasn't returned in 30+ days -> re-engagement
    if (c.score >= 60 && daysSinceLast > 30 && daysSinceLast <= 90) {
      items.push({
        id: `reengage-${c.key}`,
        type: 're-engagement',
        customer: c,
        reason: {
          ar: `عميل بمعدل نقاط ${c.score} لم يعد منذ ${daysSinceLast} يومًا`,
          en: `Customer with score ${c.score} hasn't returned in ${daysSinceLast} days`
        },
        suggestedAction: {
          ar: 'إرسال عرض خاص عبر واتساب أو بريد إلكتروني لتشجيع الحجز مرة أخرى',
          en: 'Send a special offer via WhatsApp or email to encourage rebooking'
        },
        priority: daysSinceLast > 60 ? 'high' : 'medium',
        dueAt: new Date(now.getTime() + 86400000).toISOString()
      });
    }

    // Lead with no booking after 14 days -> follow-up
    if (c.totalInquiries > 0 && c.totalBookings === 0 && daysSinceLast > 14) {
      items.push({
        id: `followup-${c.key}`,
        type: 'follow-up',
        customer: c,
        reason: {
          ar: `قدّم استفسارًا منذ ${daysSinceLast} يومًا ولم يتم الحجز بعد`,
          en: `Submitted an inquiry ${daysSinceLast} days ago with no booking yet`
        },
        suggestedAction: {
          ar: 'الاتصال بالعميل للإجابة على استفساره ومساعدته في إتمام الحجز',
          en: 'Call the customer to answer their inquiry and help complete the booking'
        },
        priority: daysSinceLast > 30 ? 'high' : 'medium',
        dueAt: new Date(now.getTime() + 86400000).toISOString()
      });
    }

    // At-risk customer -> flag
    if (c.segment.id === 'at-risk' || c.segment.id === 'cold') {
      items.push({
        id: `flag-${c.key}`,
        type: 'flag',
        customer: c,
        reason: {
          ar: `عميل في فئة "${c.segment.label.ar}" يحتاج متابعة`,
          en: `Customer in "${c.segment.label.en}" segment needs attention`
        },
        suggestedAction: {
          ar: 'إضافة ملاحظة للعميل ومتابعة حالته في التقرير القادم',
          en: 'Add a customer note and monitor status in the next report'
        },
        priority: 'low',
        dueAt: new Date(now.getTime() + 3 * 86400000).toISOString()
      });
    }

    // Recent high-value booking -> review request
    if (c.totalBookings > 0 && daysSinceLast <= 7 && c.score >= 60) {
      items.push({
        id: `review-${c.key}`,
        type: 'review',
        customer: c,
        reason: {
          ar: 'حجز حديث بقيمة عالية يمكن طلب تقييم منه',
          en: 'Recent high-value booking – good candidate for a review request'
        },
        suggestedAction: {
          ar: 'إرسال رابط تقييم الخدمة بعد الانتهاء من الرحلة',
          en: 'Send a service review link after the trip ends'
        },
        priority: 'medium',
        dueAt: new Date(now.getTime() + 2 * 86400000).toISOString()
      });
    }
  }

  items.sort((a, b) => {
    const p = { high: 0, medium: 1, low: 2 };
    return (p[a.priority] || 9) - (p[b.priority] || 9);
  });
  return items;
}

export function formatMoneyCents(cents: number, lang: InsightLang): string {
  const myr = (cents / 100).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US');
  return lang === 'ar' ? `${myr} ر.م` : `RM ${myr}`;
}

export function formatDate(value: string | undefined, lang: InsightLang): string {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US');
}

export const INSIGHT_TR = {
  ar: {
    title: 'تحليلات العملاء والتحويل',
    subtitle:
      'عرض موحد لكل بيانات العملاء من الحجوزات والاستفسارات والمتجر والProfiles – مع مقترحات إجراء فورية',
    customersTitle: 'العملاء',
    customersSub: 'تصنيف العملاء حسب القيمة والتفاعل، مع إجراءات مقترحة لكل عميل',
    conversionTitle: 'تحليل التحويل',
    conversionSub: 'من الزيارة إلى الاستفسار إلى الحجز – كشف نقاط التسرب والفرص',
    revenueTitle: 'الإيرادات',
    revenueSub: 'إيرادات حسب الباقة والقناة والدولة والشهر',
    segmentVip: 'مميزون',
    segmentLoyal: 'مخلصون',
    segmentAtRisk: 'معرضون للخطر',
    segmentNew: 'جدد',
    segmentCold: 'بارد',
    score: 'النقاط',
    recency: 'آخر نشاط',
    frequency: 'عدد التفاعلات',
    monetary: 'إجمالي الإنفاق',
    totalCustomers: 'إجمالي العملاء',
    vipCustomers: 'عملاء مميزون',
    atRiskCustomers: 'معرضون للخطر',
    avgScore: 'متوسط نقاط العميل',
    totalRevenue: 'إجمالي الإيرادات',
    leadToBooking: 'تحويل الاستفسار إلى حجز',
    visitorToLead: 'تحويل الزائر إلى استفسار',
    totalBookings: 'إجمالي الحجوزات',
    totalLeads: 'إجمالي الاستفسارات',
    totalVisits: 'إجمالي الزيارات',
    byPackage: 'حسب الباقة',
    byChannel: 'حسب القناة',
    byCountry: 'حسب الدولة',
    monthly: 'شهريًا',
    package: 'الباقة',
    views: 'مشاهدات',
    leads: 'استفسارات',
    bookings: 'حجوزات',
    revenue: 'إيرادات',
    conversion: 'معدل التحويل',
    channel: 'القناة',
    country: 'الدولة',
    sessions: 'جلسات',
    month: 'الشهر',
    actionsTitle: 'إجراءات مقترحة',
    actionsSub: 'مهام أولوية لفريق الإدارة بناءً على سلوك العملاء',
    followUp: 'متابعة',
    reEngagement: 'إعادة تفاعل',
    flag: 'تحديد',
    review: 'طلب تقييم',
    refundCheck: 'فحص استرداد',
    high: 'عالية',
    medium: 'متوسطة',
    low: 'منخفضة',
    reason: 'السبب',
    suggestedAction: 'الإجراء المقترح',
    due: 'الحل قبل',
    noCustomers: 'لا يوجد عملاء بعد',
    noActions: 'لا توجد إجراءات مقترحة حاليًا',
    noData: 'لا توجد بيانات كافية للتحليل بعد',
    loading: 'جاري التحميل...',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    export: 'تصدير CSV',
    refresh: 'تحديث',
    customerTimeline: 'مسار العميل',
    eventBooking: 'حجز',
    eventInquiry: 'استفسار',
    eventOrder: 'طلب متجر',
    eventProfile: 'تعديل الملف الشخصي',
    segmentBadge: 'الفئة',
    ltv: 'قيمة الحياة المتوقعة (CLV)',
    avgLtv: 'متوسط CLV',
    topPackages: 'أفضل الباقات أداءً',
    topChannels: 'أفضل القنوات أداءً',
    topCountries: 'أفضل الدول أداءً',
    conversionFunnel: 'قمع التحويل',
    dropOff: 'نقطة التسرب',
    whatsapp: 'واتساب',
    email: 'بريد إلكتروني',
    call: 'اتصال',
    addNote: 'إضافة ملاحظة',
    block: 'حظر العميل',
    unblock: 'إلغاء الحظر',
    customer: 'العميل',
    actions: 'إجراءات',
    allOrders: 'الجميع',
    clearFilters: 'مسح الفلاتر',
    travelDate: 'تاريخ السفر',
    save: 'حفظ',
    exportData: 'تصدير البيانات',
    anonymize: 'إخفاء البيانات',
    search: 'بحث',
    phone: 'الهاتف',
    customers: 'العملاء'
  },
  en: {
    title: 'Customer Intelligence & Conversion',
    subtitle:
      'Unified customer data from bookings, inquiries, store orders and profiles – with immediate action suggestions',
    customersTitle: 'Customers',
    customersSub: 'Classify customers by value and engagement, with suggested actions per customer',
    conversionTitle: 'Conversion Analysis',
    conversionSub: 'From visit to inquiry to booking – uncover drop-off points and opportunities',
    revenueTitle: 'Revenue',
    revenueSub: 'Revenue by package, channel, country and month',
    segmentVip: 'VIP',
    segmentLoyal: 'Loyal',
    segmentAtRisk: 'At Risk',
    segmentNew: 'New',
    segmentCold: 'Cold',
    score: 'Score',
    recency: 'Last Activity',
    frequency: 'Interactions',
    monetary: 'Total Spend',
    totalCustomers: 'Total Customers',
    vipCustomers: 'VIP Customers',
    atRiskCustomers: 'At Risk Customers',
    avgScore: 'Avg Customer Score',
    totalRevenue: 'Total Revenue',
    leadToBooking: 'Lead-to-Booking',
    visitorToLead: 'Visitor-to-Lead',
    totalBookings: 'Total Bookings',
    totalLeads: 'Total Leads',
    totalVisits: 'Total Visits',
    byPackage: 'By Package',
    byChannel: 'By Channel',
    byCountry: 'By Country',
    monthly: 'Monthly',
    package: 'Package',
    views: 'Views',
    leads: 'Leads',
    bookings: 'Bookings',
    revenue: 'Revenue',
    conversion: 'Conversion',
    channel: 'Channel',
    country: 'Country',
    sessions: 'Sessions',
    month: 'Month',
    actionsTitle: 'Suggested Actions',
    actionsSub: 'Priority tasks for the admin team based on customer behavior',
    followUp: 'Follow-up',
    reEngagement: 'Re-engagement',
    flag: 'Flag',
    review: 'Review Request',
    refundCheck: 'Refund Check',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    reason: 'Reason',
    suggestedAction: 'Suggested Action',
    due: 'Due By',
    noCustomers: 'No customers yet',
    noActions: 'No suggested actions at the moment',
    noData: 'Not enough data to analyze yet',
    loading: 'Loading...',
    error: 'An error occurred. Please try again.',
    export: 'Export CSV',
    refresh: 'Refresh',
    customerTimeline: 'Customer Journey',
    eventBooking: 'Booking',
    eventInquiry: 'Inquiry',
    eventOrder: 'Store Order',
    eventProfile: 'Profile Update',
    segmentBadge: 'Segment',
    ltv: 'Customer Lifetime Value (CLV)',
    avgLtv: 'Avg CLV',
    topPackages: 'Top Performing Packages',
    topChannels: 'Top Performing Channels',
    topCountries: 'Top Performing Countries',
    conversionFunnel: 'Conversion Funnel',
    dropOff: 'Drop-off',
    whatsapp: 'WhatsApp',
    email: 'Email',
    call: 'Call',
    addNote: 'Add Note',
    block: 'Block Customer',
    unblock: 'Unblock Customer',
    customer: 'Customer',
    actions: 'Actions',
    allOrders: 'All',
    clearFilters: 'Clear filters',
    travelDate: 'Travel date',
    save: 'Save',
    exportData: 'Export data',
    anonymize: 'Anonymize',
    search: 'Search',
    phone: 'Phone',
    customers: 'Customers'
  }
};
