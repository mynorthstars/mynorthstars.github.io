'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Archive,
  Download,
  Edit,
  ImagePlus,
  Package,
  Percent,
  Plus,
  RefreshCw,
  Save,
  Share2,
  ShoppingBag,
  Star,
  Trash2,
  Upload,
  X
} from 'lucide-react';

import {
  ADMIN_API,
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  can,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';
import { SharePanel } from '@/components/admin/share-panel';
import { compressImage, compressedName, MAX_UPLOAD_BYTES } from '@/lib/compress-image';
import { getProductHref } from '@/lib/store-display';

const TR = {
  ar: {
    title: 'منتجات المتجر',
    subtitle: 'إدارة كتالوج المتجر الإلكتروني: المنتجات والأصناف والأسعار وروابط الدفع',
    addProduct: 'إضافة منتج',
    newProduct: 'منتج جديد',
    refresh: 'تحديث',
    id: 'المعرف',
    slug: 'الرابط (slug)',
    nameAr: 'الاسم (عربي)',
    nameEn: 'الاسم (إنجليزي)',
    nameMs: 'الاسم (ماليزي)',
    descAr: 'الوصف (عربي)',
    descEn: 'الوصف (إنجليزي)',
    descMs: 'الوصف (ماليزي)',
    tags: 'الوسوم (مفصولة بفاصلة)',
    freeShipping: 'شحن مجاني',
    storefront: 'المتجر الفرعي',
    originCountry: 'بلد المنشأ',
    sampleItem: 'عنصر نموذجي (غير قابل للبيع)',
    category: 'الفئة',
    status: 'الحالة',
    active: 'منشور',
    draft: 'مسودة',
    archived: 'مؤرشف',
    sortOrder: 'الترتيب',
    variants: 'الأصناف',
    addVariant: 'إضافة صنف',
    newVariant: 'صنف جديد',
    variantId: 'معرف الصنف (SKU)',
    variantNameAr: 'الاسم (عربي)',
    variantNameEn: 'الاسم (إنجليزي)',
    price: 'السعر (ر.م)',
    link: 'رابط الدفع (Stripe)',
    stockItem: 'صنف المخزون',
    noStockItem: 'غير مربوط',
    availability: 'التوفر',
    inStock: 'متوفر',
    lowStock: 'منخفض',
    outOfStock: 'نفد',
    untracked: 'غير متتبع',
    available: 'المتاح',
    save: 'حفظ',
    saving: 'جاري الحفظ...',
    cancel: 'إلغاء',
    create: 'إنشاء',
    creating: 'جاري الإنشاء...',
    edit: 'تعديل',
    archive: 'أرشفة',
    share: 'مشاركة',
    delete: 'حذف',
    images: 'الصور',
    uploadImages: 'رفع صور',
    uploading: 'جاري الرفع...',
    noImages: 'لا توجد صور',
    mediaNotConfigured: 'تخزين الصور غير مهيأ (R2)',
    deleteImageConfirm: 'حذف هذه الصورة؟',
    imageCompressFailed: 'تعذّر ضغط الصورة – جرّبوا صورة أخرى.',
    imageTooLarge: 'الصورة كبيرة جدًا حتى بعد الضغط.',
    storageFull: 'امتلأت مساحة الصور – احذفوا صورًا قديمة.',
    tooManyImages: 'الحد ٨ صور لكل منتج.',
    videosMustBeLinks: 'الفيديو يُضاف كرابط فقط (YouTube أو Drive…) ولا يُخزَّن.',
    exportCsv: 'تصدير CSV',
    importCsv: 'استيراد CSV',
    importHint:
      'الأعمدة: variant_id, price_myr, status, stock_quantity. لتعديل الجرد: صدّروا الملف، صحّحوا stock_quantity بعد الجرد، ثم استوردوه — كل تغيير يُسجَّل في سجل المخزون.',
    importRun: 'استيراد',
    importing: 'جاري الاستيراد...',
    updated: 'تم التحديث',
    skippedRows: 'تم تخطيه',
    archiveConfirm: 'أرشفة هذا المنتج وكل أصنافه؟ لن يظهر في المتجر بعد الآن.',
    archiveVariantConfirm: 'أرشفة هذا الصنف؟ لن يظهر في المتجر بعد الآن.',
    loading: 'جاري التحميل...',
    noProducts: 'لا توجد منتجات بعد',
    noVariants: 'لا توجد أصناف',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    noPermission: 'ليس لديك صلاحية لهذا الإجراء.',
    productCreated: 'تم إنشاء المنتج',
    saved: 'تم الحفظ',
    discountsTitle: 'الخصومات',
    code: 'الرمز',
    kind: 'النوع',
    percent: 'نسبة %',
    fixed: 'مبلغ ثابت',
    value: 'القيمة',
    maxUses: 'حد الاستخدام',
    used: 'مستخدم',
    discountActive: 'نشط',
    discountInactive: 'موقوف',
    addDiscount: 'إضافة خصم',
    noDiscounts: 'لا توجد خصومات',
    reviewsTitle: 'تقييمات المنتجات',
    noReviews: 'لا توجد تقييمات',
    approve: 'اعتماد',
    reject: 'رفض',
    pending: 'بانتظار المراجعة',
    approved: 'معتمد',
    rejected: 'مرفوض'
  },
  en: {
    title: 'Store Products',
    subtitle: 'Manage the online store catalogue: products, variants, prices and payment links',
    addProduct: 'Add product',
    newProduct: 'New product',
    refresh: 'Refresh',
    id: 'ID',
    slug: 'Slug',
    nameAr: 'Name (Arabic)',
    nameEn: 'Name (English)',
    nameMs: 'Name (Malay)',
    descAr: 'Description (Arabic)',
    descEn: 'Description (English)',
    descMs: 'Description (Malay)',
    tags: 'Tags (comma separated)',
    freeShipping: 'Free shipping',
    storefront: 'Sub-store',
    originCountry: 'Origin country',
    sampleItem: 'Sample item (not sellable)',
    category: 'Category',
    status: 'Status',
    active: 'Active',
    draft: 'Draft',
    archived: 'Archived',
    sortOrder: 'Sort order',
    variants: 'Variants',
    addVariant: 'Add variant',
    newVariant: 'New variant',
    variantId: 'Variant ID (SKU)',
    variantNameAr: 'Name (Arabic)',
    variantNameEn: 'Name (English)',
    price: 'Price (MYR)',
    link: 'Payment link (Stripe)',
    stockItem: 'Stock item',
    noStockItem: 'Not linked',
    availability: 'Availability',
    inStock: 'In stock',
    lowStock: 'Low',
    outOfStock: 'Out',
    untracked: 'Untracked',
    available: 'Available',
    save: 'Save',
    saving: 'Saving...',
    cancel: 'Cancel',
    create: 'Create',
    creating: 'Creating...',
    edit: 'Edit',
    archive: 'Archive',
    share: 'Share',
    delete: 'Delete',
    images: 'Images',
    uploadImages: 'Upload photos',
    uploading: 'Uploading...',
    noImages: 'No images',
    mediaNotConfigured: 'Image storage is not configured (R2)',
    deleteImageConfirm: 'Delete this image?',
    imageCompressFailed: 'The image could not be compressed – try another one.',
    imageTooLarge: 'The image is too large even after compression.',
    storageFull: 'Image storage is full – delete some old photos.',
    tooManyImages: 'At most 8 images per product.',
    videosMustBeLinks: 'Video is added as a link only (YouTube, Drive…) – never stored.',
    exportCsv: 'Export CSV',
    importCsv: 'Import CSV',
    importHint:
      'Columns: variant_id, price_myr, status, stock_quantity. For a stocktake: export, correct stock_quantity after counting, import – every change is recorded in the stock history.',
    importRun: 'Import',
    importing: 'Importing...',
    updated: 'Updated',
    skippedRows: 'Skipped',
    archiveConfirm: 'Archive this product and all its variants? It disappears from the store.',
    archiveVariantConfirm: 'Archive this variant? It disappears from the store.',
    loading: 'Loading...',
    noProducts: 'No products yet',
    noVariants: 'No variants',
    error: 'An error occurred. Please try again.',
    noPermission: 'You do not have permission for this action.',
    productCreated: 'Product created',
    saved: 'Saved',
    discountsTitle: 'Discounts',
    code: 'Code',
    kind: 'Type',
    percent: 'Percent %',
    fixed: 'Fixed amount',
    value: 'Value',
    maxUses: 'Max uses',
    used: 'Used',
    discountActive: 'Active',
    discountInactive: 'Inactive',
    addDiscount: 'Add discount',
    noDiscounts: 'No discounts',
    reviewsTitle: 'Product reviews',
    noReviews: 'No reviews',
    approve: 'Approve',
    reject: 'Reject',
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected'
  }
};

interface Variant {
  id: string;
  product_id?: string;
  nameAr: string;
  nameEn: string;
  sku: string;
  priceCents: number;
  priceMyr: number;
  compareAtPriceCents?: number | null;
  link: string;
  stockItemId?: string | null;
  stockName?: string | null;
  availability: 'in_stock' | 'low_stock' | 'out_of_stock' | 'untracked';
  available?: number | null;
  status: string;
}

interface Product {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameMs?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  descriptionMs?: string;
  tags?: string[];
  freeShipping?: boolean;
  storefront?: string;
  sample?: boolean;
  originCountry?: string;
  category?: string;
  status: string;
  sortOrder?: number;
  images?: Array<{ id?: string; url: string }>;
  variants: Variant[];
}

interface StockItem {
  id: string;
  name: string;
  type: string;
}

interface Discount {
  id: string;
  code: string;
  kind: string;
  value: number;
  min_subtotal_cents: number;
  starts_at?: string | null;
  ends_at?: string | null;
  max_uses?: number | null;
  used_count: number;
  active: number;
  created_at: string;
}

interface Review {
  id: string;
  product_id: string;
  product_name?: string;
  customer_email?: string;
  rating: number;
  title?: string;
  body?: string;
  status: string;
  created_at: string;
}

const AVAILABILITY_TONE: Record<Variant['availability'], 'emerald' | 'gold' | 'red' | 'ocean'> = {
  in_stock: 'emerald',
  low_stock: 'gold',
  out_of_stock: 'red',
  untracked: 'ocean'
};

const STATUS_TONE: Record<string, 'emerald' | 'gold' | 'red'> = {
  active: 'emerald',
  draft: 'gold',
  archived: 'red'
};

export default function AdminProducts() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [products, setProducts] = useState<Product[]>([]);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [saving, setSaving] = useState(false);

  // Create-product form
  const [creating, setCreating] = useState(false);
  const [newId, setNewId] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [newNameAr, setNewNameAr] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newCategory, setNewCategory] = useState('food');

  // Inline product editor
  const [editing, setEditing] = useState<string | null>(null);
  const [editSlug, setEditSlug] = useState('');
  const [editNameAr, setEditNameAr] = useState('');
  const [editNameEn, setEditNameEn] = useState('');
  const [editNameMs, setEditNameMs] = useState('');
  const [editDescAr, setEditDescAr] = useState('');
  const [editDescEn, setEditDescEn] = useState('');
  const [editDescMs, setEditDescMs] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editFreeShipping, setEditFreeShipping] = useState(false);
  const [editStorefront, setEditStorefront] = useState('northstar');
  const [editSample, setEditSample] = useState(false);
  const [editOrigin, setEditOrigin] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editStatus, setEditStatus] = useState('draft');

  // Inline variant editor (variantId '' = new variant)
  const [variantForm, setVariantForm] = useState<{ productId: string; variantId: string } | null>(
    null
  );
  const [vNewId, setVNewId] = useState('');
  const [vNameAr, setVNameAr] = useState('');
  const [vNameEn, setVNameEn] = useState('');
  const [vPrice, setVPrice] = useState('');
  const [vLink, setVLink] = useState('');
  const [vStock, setVStock] = useState('');
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newCode, setNewCode] = useState('');
  const [newKind, setNewKind] = useState<'percent' | 'fixed'>('percent');
  const [newValue, setNewValue] = useState('');
  const [newMaxUses, setNewMaxUses] = useState('');
  const [discountBusy, setDiscountBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [shareFor, setShareFor] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importCsv, setImportCsv] = useState('');
  const [importBusy, setImportBusy] = useState(false);
  const [importResult, setImportResult] = useState('');
  const [deepLinkDone, setDeepLinkDone] = useState(false);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const canCreate = can(user, 'products.create');
  const canUpdate = can(user, 'products.update');
  const canDelete = can(user, 'products.delete');

  const loadAll = () => {
    setLoading(true);
    setError('');
    Promise.all([
      adminFetch('/products'),
      adminFetch('/stock'),
      adminFetch('/discounts'),
      adminFetch('/reviews')
    ])
      .then(async ([productsRes, stockRes, discountsRes, reviewsRes]) => {
        if (productsRes.status === 401) {
          router.replace('/admin/login/');
          return;
        }
        const productsData = await productsRes.json();
        setProducts(productsData.products || []);
        // Stock list is optional: without stock.view the field stays free text.
        if (stockRes.ok) {
          const stockData = await stockRes.json();
          setStockItems(stockData.items || []);
        }
        if (discountsRes.ok) {
          const discountsData = await discountsRes.json();
          setDiscounts(discountsData.discounts || []);
        }
        if (reviewsRes.ok) {
          const reviewsData = await reviewsRes.json();
          setReviews(reviewsData.reviews || []);
        }
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!user) return;
    loadAll();
  }, [user]);

  const startCreate = () => {
    setCreating(true);
    setEditing(null);
    setVariantForm(null);
    setNewId('');
    setNewSlug('');
    setNewNameAr('');
    setNewNameEn('');
    setNewCategory('food');
  };

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const res = await adminFetch('/products', {
        method: 'POST',
        body: JSON.stringify({
          id: newId,
          slug: newSlug,
          nameAr: newNameAr,
          nameEn: newNameEn,
          category: newCategory
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setCreating(false);
      setFlash(t('productCreated'));
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p: Product) => {
    setEditing(p.id);
    setCreating(false);
    setVariantForm(null);
    setEditSlug(p.slug);
    setEditNameAr(p.nameAr);
    setEditNameEn(p.nameEn);
    setEditNameMs(p.nameMs || '');
    setEditDescAr(p.descriptionAr || '');
    setEditDescEn(p.descriptionEn || '');
    setEditDescMs(p.descriptionMs || '');
    setEditTags((p.tags || []).join(', '));
    setEditFreeShipping(Boolean(p.freeShipping));
    setEditStorefront(p.storefront || 'northstar');
    setEditSample(Boolean(p.sample));
    setEditOrigin(p.originCountry || '');
    setEditCategory(p.category || '');
    setEditStatus(p.status);
  };

  // Deep link from the public site's admin mode: /admin/products/?edit=<id|slug>
  // opens that product's editor and scrolls it into view.
  useEffect(() => {
    if (deepLinkDone || loading) return;
    if (!products.length) {
      setDeepLinkDone(true);
      return;
    }
    const wanted = new URLSearchParams(window.location.search).get('edit');
    if (!wanted) {
      setDeepLinkDone(true);
      return;
    }
    const match = products.find((p) => p.id === wanted || p.slug === wanted);
    setDeepLinkDone(true);
    if (!match) return;
    startEdit(match);
    setTimeout(() => {
      const node = document.getElementById('admin-product-' + match.id);
      if (node && typeof node.scrollIntoView === 'function') {
        node.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  }, [deepLinkDone, loading, products]);

  const submitEdit = async (productId: string) => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const res = await adminFetch('/products/' + encodeURIComponent(productId), {
        method: 'PUT',
        body: JSON.stringify({
          slug: editSlug,
          nameAr: editNameAr,
          nameEn: editNameEn,
          nameMs: editNameMs,
          descriptionAr: editDescAr,
          descriptionEn: editDescEn,
          descriptionMs: editDescMs,
          tags: editTags,
          freeShipping: editFreeShipping,
          storefront: editStorefront,
          sample: editSample,
          originCountry: editOrigin,
          category: editCategory,
          status: editStatus
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setEditing(null);
      setFlash(t('saved'));
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const archiveProduct = async (productId: string) => {
    if (!confirm(t('archiveConfirm'))) return;
    setError('');
    try {
      const res = await adminFetch('/products/' + encodeURIComponent(productId), {
        method: 'DELETE'
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      loadAll();
    } catch {
      setError(t('error'));
    }
  };

  const startVariant = (productId: string, variant?: Variant) => {
    setVariantForm({ productId, variantId: variant ? variant.id : '' });
    setEditing(null);
    setCreating(false);
    setVNewId('');
    setVNameAr(variant?.nameAr || '');
    setVNameEn(variant?.nameEn || '');
    setVPrice(variant ? String(variant.priceCents / 100) : '');
    setVLink(variant?.link || '');
    setVStock(variant?.stockItemId || '');
  };

  const submitVariant = async () => {
    if (!variantForm || saving) return;
    setSaving(true);
    setError('');
    try {
      const priceCents = Math.round(parseFloat(vPrice) * 100);
      if (!Number.isInteger(priceCents) || priceCents < 0) {
        setError(t('error'));
        return;
      }
      const body = JSON.stringify({
        id: variantForm.variantId ? undefined : vNewId,
        nameAr: vNameAr,
        nameEn: vNameEn,
        priceCents,
        link: vLink,
        stockItemId: vStock || null
      });
      const path = variantForm.variantId
        ? '/products/' +
          encodeURIComponent(variantForm.productId) +
          '/variants/' +
          encodeURIComponent(variantForm.variantId)
        : '/products/' + encodeURIComponent(variantForm.productId) + '/variants';
      const res = await adminFetch(path, {
        method: variantForm.variantId ? 'PUT' : 'POST',
        body
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setVariantForm(null);
      setFlash(t('saved'));
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const archiveVariant = async (productId: string, variantId: string) => {
    if (!confirm(t('archiveVariantConfirm'))) return;
    setError('');
    try {
      const res = await adminFetch(
        '/products/' + encodeURIComponent(productId) + '/variants/' + encodeURIComponent(variantId),
        { method: 'DELETE' }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      loadAll();
    } catch {
      setError(t('error'));
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const createDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (discountBusy) return;
    setDiscountBusy(true);
    setError('');
    try {
      // The API stores a fixed discount in cents and a percent as 1–100.
      const valueCents =
        newKind === 'fixed'
          ? Math.round((parseFloat(newValue) || 0) * 100)
          : parseInt(newValue, 10);
      const res = await adminFetch('/discounts', {
        method: 'POST',
        body: JSON.stringify({
          code: newCode,
          kind: newKind,
          value: valueCents,
          maxUses: newMaxUses === '' ? null : parseInt(newMaxUses, 10)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setNewCode('');
      setNewValue('');
      setNewMaxUses('');
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setDiscountBusy(false);
    }
  };

  const toggleDiscount = async (discount: Discount) => {
    if (discountBusy) return;
    setDiscountBusy(true);
    try {
      const res = await adminFetch('/discounts/' + encodeURIComponent(discount.id), {
        method: 'PUT',
        body: JSON.stringify({ active: !discount.active })
      });
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setDiscountBusy(false);
    }
  };

  const moderateReview = async (review: Review, status: 'approved' | 'rejected') => {
    if (discountBusy) return;
    setDiscountBusy(true);
    try {
      const res = await adminFetch('/reviews/' + encodeURIComponent(review.id), {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setDiscountBusy(false);
    }
  };

  // Product photos go to R2 through the Worker (multipart upload) – the admin
  // page only needs the session token, not a JSON body.
  const uploadImages = async (productId: string, files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;
    setUploading(productId);
    setError('');
    try {
      for (const file of Array.from(files).slice(0, 5)) {
        // Compress in the browser: only the resized WebP/JPEG is uploaded.
        let compressed: Blob;
        try {
          compressed = await compressImage(file);
        } catch {
          setError(t('imageCompressFailed'));
          break;
        }
        if (compressed.size > MAX_UPLOAD_BYTES) {
          setError(t('imageTooLarge'));
          break;
        }
        const form = new FormData();
        form.append('file', compressed, compressedName(file.name, compressed));
        const res = await fetch(
          ADMIN_API + '/products/' + encodeURIComponent(productId) + '/images',
          {
            method: 'POST',
            credentials: 'include',
            body: form
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(
            data.error === 'media_not_configured'
              ? t('mediaNotConfigured')
              : data.error === 'storage_limit'
                ? t('storageFull')
                : data.error === 'too_many_images'
                  ? t('tooManyImages')
                  : data.error === 'videos_must_be_links'
                    ? t('videosMustBeLinks')
                    : data.error || t('error')
          );
          break;
        }
      }
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setUploading(null);
    }
  };

  const deleteImage = async (productId: string, imageId: string) => {
    if (!confirm(t('deleteImageConfirm'))) return;
    setError('');
    try {
      const res = await adminFetch(
        '/products/' + encodeURIComponent(productId) + '/images/' + encodeURIComponent(imageId),
        { method: 'DELETE' }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      loadAll();
    } catch {
      setError(t('error'));
    }
  };

  // CSV export / import (also the stocktake path: count, edit the column, import).
  const exportCsv = async () => {
    setError('');
    try {
      const res = await adminFetch('/products/export');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      const BOM = String.fromCharCode(0xfeff);
      const blob = new Blob([BOM + (data.csv || '')], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'northstar-products-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    } catch {
      setError(t('error'));
    }
  };

  const importProducts = async () => {
    if (importBusy || !importCsv.trim()) return;
    setImportBusy(true);
    setImportResult('');
    setError('');
    try {
      const res = await adminFetch('/products/import', {
        method: 'POST',
        body: JSON.stringify({ csv: importCsv })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setImportResult(
        `${t('updated')}: ${data.updated ?? 0} · ${t('skippedRows')}: ${data.skipped ?? 0}` +
          (data.errors && data.errors.length ? ' · ' + data.errors.join(' · ') : '')
      );
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setImportBusy(false);
    }
  };

  const statusLabel = (status: string) =>
    status === 'active' ? t('active') : status === 'archived' ? t('archived') : t('draft');

  const availabilityLabel = (a: Variant['availability']) =>
    a === 'out_of_stock'
      ? t('outOfStock')
      : a === 'low_stock'
        ? t('lowStock')
        : a === 'untracked'
          ? t('untracked')
          : t('inStock');

  const stockField = (value: string, onChange: (value: string) => void) =>
    stockItems.length > 0 ? (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
      >
        <option value="">{t('noStockItem')}</option>
        {stockItems.map((s) => (
          <option key={s.id} value={s.id}>
            {s.id} – {s.name}
          </option>
        ))}
      </select>
    ) : (
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('stockItem')}
        dir="ltr"
        className="w-full rounded-lg border border-line px-3 py-2 text-sm"
      />
    );

  return (
    <AdminShell
      title={t('title')}
      icon={ShoppingBag}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
            <p className="text-sm text-ocean-500">{t('subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canCreate && (
              <button
                onClick={startCreate}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> {t('addProduct')}
              </button>
            )}
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> {t('refresh')}
            </button>
            {canUpdate && (
              <>
                <button
                  onClick={exportCsv}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
                >
                  <Download className="h-4 w-4" aria-hidden="true" /> {t('exportCsv')}
                </button>
                <button
                  onClick={() => setImportOpen(!importOpen)}
                  className="inline-flex items-center gap-2 rounded-xl border border-line-soft bg-white px-4 py-2.5 text-sm font-bold text-ocean-600 hover:bg-ocean-50 transition-colors"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" /> {t('importCsv')}
                </button>
              </>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold"
          >
            {error}
          </div>
        )}
        {flash && !error && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-line text-emerald-700 text-sm font-bold">
            {flash}
          </div>
        )}

        {creating && canCreate && (
          <form
            onSubmit={submitCreate}
            className="mb-6 bg-white rounded-2xl shadow-sm border border-line-soft p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end"
          >
            <div>
              <label htmlFor="p_newId" className="mb-1.5 block text-xs font-bold text-ocean-500">
                {t('id')}
              </label>
              <input
                id="p_newId"
                required
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                placeholder="soya"
                dir="ltr"
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="p_newSlug" className="mb-1.5 block text-xs font-bold text-ocean-500">
                {t('slug')}
              </label>
              <input
                id="p_newSlug"
                required
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="soya-milk"
                dir="ltr"
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="p_newNameAr"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('nameAr')}
              </label>
              <input
                id="p_newNameAr"
                required
                value={newNameAr}
                onChange={(e) => setNewNameAr(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="p_newNameEn"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('nameEn')}
              </label>
              <input
                id="p_newNameEn"
                required
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="p_newCategory"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('category')}
              </label>
              <input
                id="p_newCategory"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold py-2.5 text-sm transition-colors disabled:opacity-60"
              >
                {saving ? t('creating') : t('create')}
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="flex-1 rounded-full border border-line text-emerald-600 font-bold text-sm py-2.5 hover:bg-emerald-50 transition-colors"
              >
                {t('cancel')}
              </button>
            </div>
          </form>
        )}

        {importOpen && canUpdate && (
          <div className="mb-6 bg-white rounded-2xl shadow-sm border border-line-soft p-6">
            <p className="mb-3 text-xs text-ocean-500">{t('importHint')}</p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={async (e) => {
                const file = e.target.files && e.target.files[0];
                if (file) setImportCsv(await file.text());
              }}
              className="mb-3 block text-xs text-ocean-500"
            />
            <textarea
              value={importCsv}
              onChange={(e) => setImportCsv(e.target.value)}
              rows={6}
              dir="ltr"
              placeholder="variant_id,price_myr,status,stock_quantity"
              className="w-full rounded-xl border border-line px-3 py-2 font-mono text-xs focus:border-emerald-600 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={importProducts}
                disabled={importBusy || !importCsv.trim()}
                className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold px-6 py-2.5 text-sm transition-colors disabled:opacity-60"
              >
                {importBusy ? t('importing') : t('importRun')}
              </button>
              {importResult && (
                <span className="text-xs font-bold text-ocean-600">{importResult}</span>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl shadow-sm border border-line-soft p-10 text-center text-ocean-400">
            {t('loading')}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-line-soft p-10 text-center text-ocean-400">
            {t('noProducts')}
          </div>
        ) : (
          <div className="space-y-6">
            {products.map((p) => (
              <div
                key={p.id}
                id={'admin-product-' + p.id}
                className="bg-white rounded-2xl shadow-sm border border-line-soft overflow-hidden"
              >
                <div className="p-6 border-b border-line-soft flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
                      <Package className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display font-bold text-lg text-ocean-700">
                        {lang === 'ar' ? p.nameAr : p.nameEn}
                        <span className="ms-2 text-xs font-bold text-ocean-400" dir="ltr">
                          {p.id}
                        </span>
                      </h3>
                      <p className="text-xs text-ocean-400" dir="ltr">
                        /{p.slug} · {p.variants.length} {t('variants')}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminBadge tone={STATUS_TONE[p.status] || 'ocean'}>
                      {statusLabel(p.status)}
                    </AdminBadge>
                    {canUpdate && (
                      <button
                        onClick={() => startEdit(p)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line-soft bg-white px-3 py-2 text-xs font-bold text-ocean-600 hover:bg-ocean-50 transition-colors"
                      >
                        <Edit className="h-3.5 w-3.5" aria-hidden="true" /> {t('edit')}
                      </button>
                    )}
                    {canUpdate && (
                      <button
                        onClick={() => startVariant(p.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50 transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {t('addVariant')}
                      </button>
                    )}
                    {canDelete && p.status !== 'archived' && (
                      <button
                        onClick={() => archiveProduct(p.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" /> {t('archive')}
                      </button>
                    )}
                    <button
                      onClick={() => setShareFor(shareFor === p.id ? null : p.id)}
                      aria-pressed={shareFor === p.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gold-400 bg-white px-3 py-2 text-xs font-bold text-gold-700 hover:bg-gold-50 transition-colors"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> {t('share')}
                    </button>
                  </div>
                </div>

                {shareFor === p.id && (
                  <div className="border-b border-line-soft p-6">
                    <SharePanel
                      url={'https://alyafie.my' + getProductHref(p)}
                      caption={(lang === 'ar' ? p.nameAr : p.nameEn) + ' – Alyafie eCommerce'}
                      mediaUrl={p.images && p.images[0] ? p.images[0].url : undefined}
                      lang={lang}
                    />
                  </div>
                )}

                {editing === p.id && (
                  <div className="border-b border-line-soft bg-sand-50 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                    <div>
                      <label
                        htmlFor="p_editSlug"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('slug')}
                      </label>
                      <input
                        id="p_editSlug"
                        value={editSlug}
                        onChange={(e) => setEditSlug(e.target.value)}
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_editNameAr"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('nameAr')}
                      </label>
                      <input
                        id="p_editNameAr"
                        value={editNameAr}
                        onChange={(e) => setEditNameAr(e.target.value)}
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_editNameEn"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('nameEn')}
                      </label>
                      <input
                        id="p_editNameEn"
                        value={editNameEn}
                        onChange={(e) => setEditNameEn(e.target.value)}
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_editCategory"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('category')}
                      </label>
                      <input
                        id="p_editCategory"
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_editNameMs"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('nameMs')}
                      </label>
                      <input
                        id="p_editNameMs"
                        value={editNameMs}
                        onChange={(e) => setEditNameMs(e.target.value)}
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-5">
                      <label
                        htmlFor="p_editDescAr"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('descAr')}
                      </label>
                      <textarea
                        id="p_editDescAr"
                        value={editDescAr}
                        onChange={(e) => setEditDescAr(e.target.value)}
                        rows={2}
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-5">
                      <label
                        htmlFor="p_editDescEn"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('descEn')}
                      </label>
                      <textarea
                        id="p_editDescEn"
                        value={editDescEn}
                        onChange={(e) => setEditDescEn(e.target.value)}
                        rows={2}
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-5">
                      <label
                        htmlFor="p_editDescMs"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('descMs')}
                      </label>
                      <textarea
                        id="p_editDescMs"
                        value={editDescMs}
                        onChange={(e) => setEditDescMs(e.target.value)}
                        rows={2}
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_editTags"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('tags')}
                      </label>
                      <input
                        id="p_editTags"
                        value={editTags}
                        onChange={(e) => setEditTags(e.target.value)}
                        placeholder="flash-deals, under-rm50"
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <label className="flex items-center gap-2 pb-2 text-sm font-bold text-ocean-600">
                      <input
                        type="checkbox"
                        checked={editFreeShipping}
                        onChange={(e) => setEditFreeShipping(e.target.checked)}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      {t('freeShipping')}
                    </label>
                    <div>
                      <label
                        htmlFor="p_editStorefront"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('storefront')}
                      </label>
                      <select
                        id="p_editStorefront"
                        value={editStorefront}
                        onChange={(e) => setEditStorefront(e.target.value)}
                        className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="northstar">northstar</option>
                        <option value="grocery">grocery</option>
                        <option value="restaurant">restaurant</option>
                        <option value="dropship">dropship</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="p_editOrigin"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('originCountry')}
                      </label>
                      <input
                        id="p_editOrigin"
                        value={editOrigin}
                        onChange={(e) => setEditOrigin(e.target.value.toUpperCase().slice(0, 2))}
                        placeholder="SA"
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <label className="flex items-center gap-2 pb-2 text-sm font-bold text-red-600">
                      <input
                        type="checkbox"
                        checked={editSample}
                        onChange={(e) => setEditSample(e.target.checked)}
                        className="h-4 w-4 accent-red-600"
                      />
                      {t('sampleItem')}
                    </label>
                    <div>
                      <label
                        htmlFor="p_editStatus"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('status')}
                      </label>
                      <select
                        id="p_editStatus"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm"
                      >
                        <option value="draft">{t('draft')}</option>
                        <option value="active">{t('active')}</option>
                        <option value="archived">{t('archived')}</option>
                      </select>
                    </div>
                    <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
                      <button
                        onClick={() => submitEdit(p.id)}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold px-6 py-2.5 text-sm transition-colors disabled:opacity-60"
                      >
                        <Save className="h-4 w-4" aria-hidden="true" /> {t('save')}
                      </button>
                      <button
                        onClick={() => setEditing(null)}
                        className="inline-flex items-center gap-2 rounded-full border border-line text-emerald-600 font-bold text-sm px-6 py-2.5 hover:bg-emerald-50 transition-colors"
                      >
                        <X className="h-4 w-4" aria-hidden="true" /> {t('cancel')}
                      </button>
                    </div>
                  </div>
                )}

                {variantForm?.productId === p.id && (
                  <div className="border-b border-line-soft bg-sand-50 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
                    <div>
                      <label
                        htmlFor="p_variantId"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('variantId')}
                      </label>
                      <input
                        id="p_variantId"
                        value={variantForm.variantId || vNewId}
                        disabled={Boolean(variantForm.variantId)}
                        onChange={(e) => setVNewId(e.target.value)}
                        placeholder="soya-250"
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm disabled:bg-sand-100"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_vNameAr"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('variantNameAr')}
                      </label>
                      <input
                        id="p_vNameAr"
                        value={vNameAr}
                        onChange={(e) => setVNameAr(e.target.value)}
                        placeholder="250 مل"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_vNameEn"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('variantNameEn')}
                      </label>
                      <input
                        id="p_vNameEn"
                        value={vNameEn}
                        onChange={(e) => setVNameEn(e.target.value)}
                        placeholder="250 ml"
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_vPrice"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('price')}
                      </label>
                      <input
                        id="p_vPrice"
                        type="number"
                        step="0.01"
                        min="0"
                        value={vPrice}
                        onChange={(e) => setVPrice(e.target.value)}
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="p_vLink"
                        className="mb-1.5 block text-xs font-bold text-ocean-500"
                      >
                        {t('link')}
                      </label>
                      <input
                        id="p_vLink"
                        value={vLink}
                        onChange={(e) => setVLink(e.target.value)}
                        placeholder="https://buy.stripe.com/…"
                        dir="ltr"
                        className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-ocean-500">
                        {t('stockItem')}
                      </label>
                      {stockField(vStock, setVStock)}
                    </div>
                    <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
                      <button
                        onClick={submitVariant}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold px-6 py-2.5 text-sm transition-colors disabled:opacity-60"
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        {saving ? t('saving') : t('save')}
                      </button>
                      <button
                        onClick={() => setVariantForm(null)}
                        className="inline-flex items-center gap-2 rounded-full border border-line text-emerald-600 font-bold text-sm px-6 py-2.5 hover:bg-emerald-50 transition-colors"
                      >
                        <X className="h-4 w-4" aria-hidden="true" /> {t('cancel')}
                      </button>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-sand-100 text-ocean-600">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-bold text-start">
                          {t('variantId')}
                        </th>
                        <th scope="col" className="px-4 py-3 font-bold text-start">
                          {t('variantNameAr')}
                        </th>
                        <th scope="col" className="px-4 py-3 font-bold">
                          {t('price')}
                        </th>
                        <th scope="col" className="px-4 py-3 font-bold text-start">
                          {t('stockItem')}
                        </th>
                        <th scope="col" className="px-4 py-3 font-bold">
                          {t('availability')}
                        </th>
                        <th scope="col" className="px-4 py-3 font-bold text-start">
                          {t('link')}
                        </th>
                        <th scope="col" className="px-4 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {p.variants.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-6 text-center text-ocean-400">
                            {t('noVariants')}
                          </td>
                        </tr>
                      ) : (
                        p.variants.map((v) => (
                          <tr key={v.id} className="hover:bg-emerald-50">
                            <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                              {v.id}
                            </td>
                            <td className="px-4 py-3 text-ocean-700">
                              {lang === 'ar' ? v.nameAr : v.nameEn}
                            </td>
                            <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                              {(v.priceCents / 100).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-ocean-600" dir="ltr">
                              {v.stockItemId || '-'}
                              {v.stockName ? (
                                <span className="text-xs text-ocean-400"> · {v.stockName}</span>
                              ) : null}
                            </td>
                            <td className="px-4 py-3">
                              <AdminBadge tone={AVAILABILITY_TONE[v.availability]}>
                                {availabilityLabel(v.availability)}
                              </AdminBadge>
                              {v.available !== null && v.available !== undefined ? (
                                <span className="ms-2 text-xs text-ocean-400" dir="ltr">
                                  {v.available}
                                </span>
                              ) : null}
                            </td>
                            <td className="px-4 py-3 text-xs text-ocean-500" dir="ltr">
                              {v.link ? (
                                <a
                                  href={v.link}
                                  target="_blank"
                                  rel="noopener"
                                  className="underline-offset-2 hover:underline"
                                >
                                  {v.link.replace('https://buy.stripe.com/', 'buy.stripe.com/…')}
                                </a>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-2">
                                {canUpdate && (
                                  <button
                                    onClick={() => startVariant(p.id, v)}
                                    aria-label={t('edit') + ' ' + v.id}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-line-soft bg-white px-3 py-2 text-xs font-bold text-ocean-600 hover:bg-ocean-50 transition-colors"
                                  >
                                    <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                                {canDelete && v.status !== 'archived' && (
                                  <button
                                    onClick={() => archiveVariant(p.id, v.id)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
                                    aria-label={t('archive')}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-line-soft p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-ocean-500">{t('images')}</p>
                    {canUpdate && (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        {uploading === p.id ? t('uploading') : t('uploadImages')}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          className="hidden"
                          disabled={uploading !== null}
                          onChange={(e) => uploadImages(p.id, e.target.files)}
                        />
                      </label>
                    )}
                  </div>
                  {(p.images || []).length === 0 ? (
                    <p className="text-xs text-ocean-400">{t('noImages')}</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {(p.images || []).map((image, index) => (
                        <div key={image.id || image.url + index} className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser */}
                          <img
                            src={image.url}
                            alt=""
                            className="h-16 w-16 rounded-lg border border-line-soft object-cover"
                          />
                          {canUpdate && image.id && (
                            <button
                              onClick={() => {
                                if (image.id) deleteImage(p.id, image.id);
                              }}
                              aria-label={t('delete')}
                              className="absolute -end-1.5 -top-1.5 rounded-full bg-red-600 p-0.5 text-white"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {can(user, 'discounts.view') && (
            <div className="rounded-2xl border border-line-soft bg-white p-6 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-ocean-700">
                <Percent className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                {t('discountsTitle')}
              </h3>
              {can(user, 'discounts.manage') && (
                <form
                  onSubmit={createDiscount}
                  className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  <input
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                    placeholder={t('code')}
                    dir="ltr"
                    className="rounded-lg border border-line px-3 py-2 text-sm"
                  />
                  <select
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as 'percent' | 'fixed')}
                    aria-label={t('kind')}
                    className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
                  >
                    <option value="percent">{t('percent')}</option>
                    <option value="fixed">{t('fixed')}</option>
                  </select>
                  <input
                    required
                    type="number"
                    min="1"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder={t('value')}
                    dir="ltr"
                    className="rounded-lg border border-line px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min="1"
                    value={newMaxUses}
                    onChange={(e) => setNewMaxUses(e.target.value)}
                    placeholder={t('maxUses')}
                    dir="ltr"
                    className="rounded-lg border border-line px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={discountBusy}
                    className="col-span-2 rounded-full bg-emerald-600 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 sm:col-span-4"
                  >
                    {t('addDiscount')}
                  </button>
                </form>
              )}
              {discounts.length === 0 ? (
                <p className="text-sm text-ocean-400">{t('noDiscounts')}</p>
              ) : (
                <ul className="divide-y divide-line-soft text-sm">
                  {discounts.map((discount) => (
                    <li
                      key={discount.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <span className="font-bold text-ocean-800" dir="ltr">
                        {discount.code}
                      </span>
                      <span className="text-ocean-500" dir="ltr">
                        {discount.kind === 'percent'
                          ? discount.value + '%'
                          : (discount.value / 100).toLocaleString() + ' MYR'}
                      </span>
                      <span className="text-xs text-ocean-400" dir="ltr">
                        {discount.used_count}
                        {discount.max_uses != null ? '/' + discount.max_uses : ''}
                      </span>
                      <AdminBadge tone={discount.active ? 'emerald' : 'red'}>
                        {discount.active ? t('discountActive') : t('discountInactive')}
                      </AdminBadge>
                      {can(user, 'discounts.manage') && (
                        <button
                          onClick={() => toggleDiscount(discount)}
                          disabled={discountBusy}
                          className="text-xs font-bold text-ocean-500 hover:underline disabled:opacity-60"
                        >
                          {discount.active ? t('discountInactive') : t('discountActive')}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {can(user, 'reviews.moderate') && (
            <div className="rounded-2xl border border-line-soft bg-white p-6 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-ocean-700">
                <Star className="h-5 w-5 text-gold-500" aria-hidden="true" />
                {t('reviewsTitle')}
              </h3>
              {reviews.length === 0 ? (
                <p className="text-sm text-ocean-400">{t('noReviews')}</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {reviews.map((review) => (
                    <li key={review.id} className="rounded-xl border border-line-soft p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-ocean-800">
                          {review.product_name || review.product_id}
                        </span>
                        <span className="text-gold-500" aria-label={String(review.rating)}>
                          {'★'.repeat(review.rating)}
                        </span>
                        <AdminBadge
                          tone={
                            review.status === 'approved'
                              ? 'emerald'
                              : review.status === 'rejected'
                                ? 'red'
                                : 'gold'
                          }
                        >
                          {review.status === 'approved'
                            ? t('approved')
                            : review.status === 'rejected'
                              ? t('rejected')
                              : t('pending')}
                        </AdminBadge>
                      </div>
                      {review.title && (
                        <p className="mt-1 font-bold text-ocean-700">{review.title}</p>
                      )}
                      {review.body && <p className="mt-1 text-ocean-500">{review.body}</p>}
                      <p className="mt-1 text-xs text-ocean-400" dir="ltr">
                        {review.customer_email || ''}
                      </p>
                      {review.status === 'pending' && (
                        <div className="mt-2 flex gap-2">
                          <button
                            onClick={() => moderateReview(review, 'approved')}
                            disabled={discountBusy}
                            className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                          >
                            {t('approve')}
                          </button>
                          <button
                            onClick={() => moderateReview(review, 'rejected')}
                            disabled={discountBusy}
                            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
                          >
                            {t('reject')}
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
