// Permission catalogue for the admin UI.
//
// The keys are the contract with workers/api/src/worker.mjs (PERMISSION_KEYS).
// Grouping and labels live here so the tick-box editor stays readable.

export interface PermissionGroup {
  key: string;
  ar: string;
  en: string;
  permissions: readonly string[];
}

export const PERMISSION_GROUPS: readonly PermissionGroup[] = [
  {
    key: 'orders',
    ar: 'الطلبات',
    en: 'Orders',
    permissions: ['orders.view', 'orders.update_status', 'orders.resend_receipt', 'orders.refund']
  },
  {
    key: 'reports',
    ar: 'التقارير والتحليلات',
    en: 'Reports & analytics',
    permissions: [
      'reports.view',
      'reports.run',
      'reports.settings',
      'reports.delete',
      'analytics.report'
    ]
  },
  {
    key: 'stock',
    ar: 'المخزون',
    en: 'Stock',
    permissions: [
      'stock.view',
      'stock.adjust',
      'stock.create',
      'stock.update',
      'stock.delete',
      'stock.history',
      'stock.alerts_manage'
    ]
  },
  {
    key: 'products',
    ar: 'منتجات المتجر',
    en: 'Store products',
    permissions: ['products.view', 'products.create', 'products.update', 'products.delete']
  },
  {
    key: 'fulfillment',
    ar: 'الشحن والتوصيل',
    en: 'Fulfillment',
    permissions: ['fulfillment.view', 'fulfillment.manage']
  },
  {
    key: 'discounts',
    ar: 'الخصومات',
    en: 'Discounts',
    permissions: ['discounts.view', 'discounts.manage']
  },
  {
    key: 'returns',
    ar: 'المرتجعات',
    en: 'Returns',
    permissions: ['returns.view', 'returns.manage']
  },
  {
    key: 'settings',
    ar: 'إعدادات الموقع',
    en: 'Site settings',
    permissions: ['settings.manage']
  },
  {
    key: 'users',
    ar: 'المستخدمون والأمان',
    en: 'Users & security',
    permissions: [
      'users.view',
      'users.create',
      'users.update',
      'users.delete',
      'users.role',
      'users.permissions',
      'users.resend_otp',
      'sessions.view',
      'sessions.revoke',
      'security.ip_allowlist'
    ]
  },
  {
    key: 'audit',
    ar: 'سجل التدقيق',
    en: 'Audit log',
    permissions: ['audit.view']
  },
  {
    key: 'chat',
    ar: 'محادثات الفريق',
    en: 'Team chat',
    permissions: [
      'chat.use',
      'chat.create_direct',
      'chat.create_department',
      'chat.create_guidance',
      'chat.reply_inquiry',
      'chat.calls_manage'
    ]
  },
  {
    key: 'profile',
    ar: 'الملف الشخصي',
    en: 'Profile',
    permissions: ['profile.edit', 'profile.photo_others']
  }
];

const LABELS: Record<string, { ar: string; en: string }> = {
  'orders.view': { ar: 'عرض الطلبات', en: 'View orders' },
  'orders.update_status': { ar: 'تحديث حالة الطلب', en: 'Update order status' },
  'orders.resend_receipt': { ar: 'إعادة إرسال الإيصال', en: 'Resend receipt' },
  'orders.refund': { ar: 'استرداد المبلغ', en: 'Refund payments' },
  'reports.view': { ar: 'عرض التقارير', en: 'View reports' },
  'reports.run': { ar: 'إنشاء تقرير الآن', en: 'Run a report' },
  'reports.settings': { ar: 'إعدادات التقرير التلقائي', en: 'Automatic report settings' },
  'reports.delete': { ar: 'حذف التقارير', en: 'Delete reports' },
  'analytics.report': { ar: 'تقرير التحليلات', en: 'Analytics report' },
  'stock.view': { ar: 'عرض المخزون', en: 'View stock' },
  'stock.adjust': { ar: 'تعديل الكمية', en: 'Adjust quantity' },
  'stock.create': { ar: 'إضافة صنف', en: 'Create item' },
  'stock.update': { ar: 'تعديل صنف', en: 'Update item' },
  'stock.delete': { ar: 'حذف صنف', en: 'Delete item' },
  'stock.history': { ar: 'سجل تعديلات المخزون', en: 'Stock history' },
  'stock.alerts_manage': { ar: 'إعدادات تنبيه المخزون', en: 'Stock alert settings' },
  'products.view': { ar: 'عرض المنتجات', en: 'View products' },
  'products.create': { ar: 'إضافة منتج', en: 'Create products' },
  'products.update': { ar: 'تعديل منتج أو صنف', en: 'Update products & variants' },
  'products.delete': { ar: 'أرشفة منتج', en: 'Archive products' },
  'fulfillment.view': { ar: 'عرض الشحنات', en: 'View shipments' },
  'fulfillment.manage': { ar: 'إنشاء شحنة وتعليم التسليم', en: 'Ship and deliver orders' },
  'discounts.view': { ar: 'عرض الخصومات', en: 'View discounts' },
  'discounts.manage': { ar: 'إدارة الخصومات', en: 'Manage discounts' },
  'returns.view': { ar: 'عرض المرتجعات', en: 'View returns' },
  'returns.manage': { ar: 'معالجة المرتجعات', en: 'Handle returns' },
  'reviews.moderate': { ar: 'مراجعة التقييمات', en: 'Moderate reviews' },
  'settings.manage': { ar: 'إدارة إعدادات الموقع', en: 'Manage site settings' },
  'users.view': { ar: 'عرض المستخدمين', en: 'View users' },
  'users.create': { ar: 'إضافة مستخدم', en: 'Create user' },
  'users.update': { ar: 'تعديل مستخدم', en: 'Update user' },
  'users.delete': { ar: 'حذف مستخدم', en: 'Delete user' },
  'users.role': { ar: 'تغيير الأدوار', en: 'Change roles' },
  'users.permissions': { ar: 'إدارة الصلاحيات', en: 'Manage permissions' },
  'users.resend_otp': { ar: 'إرسال رمز الدخول', en: 'Resend login code' },
  'sessions.view': { ar: 'عرض الجلسات', en: 'View sessions' },
  'sessions.revoke': { ar: 'إلغاء جلسات الآخرين', en: "Revoke others' sessions" },
  'security.ip_allowlist': { ar: 'قائمة عناوين IP', en: 'IP allowlist' },
  'audit.view': { ar: 'عرض سجل التدقيق', en: 'View audit log' },
  'chat.use': { ar: 'استخدام المحادثات', en: 'Use team chat' },
  'chat.create_direct': { ar: 'محادثة مباشرة', en: 'Start direct chat' },
  'chat.create_department': { ar: 'إنشاء قناة قسم', en: 'Create department channel' },
  'chat.create_guidance': { ar: 'قناة توجيه الإدارة', en: 'Management guidance channel' },
  'chat.reply_inquiry': { ar: 'الرد على الاستفسارات بالبريد', en: 'Reply to inquiries' },
  'chat.calls_manage': { ar: 'إدارة مكالمات المجموعة', en: 'Manage group calls' },
  'profile.edit': { ar: 'تعديل ملفي الشخصي', en: 'Edit own profile' },
  'profile.photo_others': { ar: 'تعديل صور الآخرين', en: "Edit others' photos" }
};

export function permissionLabel(key: string, lang: 'ar' | 'en'): string {
  const label = LABELS[key];
  if (!label) return key;
  return lang === 'ar' ? label.ar : label.en;
}
