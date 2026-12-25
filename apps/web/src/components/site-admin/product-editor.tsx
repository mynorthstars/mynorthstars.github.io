'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Package, Plus, Save, Trash2, Upload, X } from 'lucide-react';

import { compressImage, compressedName, MAX_UPLOAD_BYTES } from '@/lib/compress-image';
import { siteAdminFetch } from '@/lib/site-admin';
import { useFocusTrap } from '@/lib/use-focus-trap';

export interface EditableProductImage {
  id?: string;
  url: string;
  altAr?: string;
  altEn?: string;
}

export interface EditableProductVariant {
  id: string;
  nameAr: string;
  nameEn: string;
  priceMyr: number;
  link: string;
}

export interface EditableProduct {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameMs: string;
  descriptionAr: string;
  descriptionEn: string;
  descriptionMs: string;
  category: string;
  tags: string[];
  freeShipping: boolean;
  status: string;
  sortOrder: number;
  images: EditableProductImage[];
  variants: EditableProductVariant[];
}

const TR = {
  ar: {
    title: 'تعديل المنتج',
    signedInAs: 'أنت تعدّل مباشرة من صفحة الزائر',
    openAdmin: 'فتح في لوحة الإدارة',
    close: 'إغلاق',
    nameAr: 'الاسم (عربي)',
    nameEn: 'الاسم (إنجليزي)',
    nameMs: 'الاسم (ماليزي)',
    descAr: 'الوصف (عربي)',
    descEn: 'الوصف (إنجليزي)',
    descMs: 'الوصف (ماليزي)',
    category: 'الفئة',
    tags: 'الوسوم (مفصولة بفاصلة)',
    freeShipping: 'شحن مجاني',
    status: 'الحالة',
    active: 'منشور',
    draft: 'مسودة',
    archived: 'مؤرشف',
    sortOrder: 'الترتيب',
    save: 'حفظ التعديلات',
    saving: 'جاري الحفظ...',
    saved: 'تم حفظ المنتج',
    cancel: 'إلغاء',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    noPermission: 'ليس لديك صلاحية للتعديل.',
    images: 'الصور',
    uploadImages: 'رفع صور',
    uploading: 'جاري الرفع...',
    noImages: 'لا توجد صور بعد',
    deleteImageConfirm: 'حذف هذه الصورة؟',
    imageCompressFailed: 'تعذّر ضغط الصورة – جرّبوا صورة أخرى.',
    imageTooLarge: 'الصورة كبيرة جدًا حتى بعد الضغط.',
    mediaNotConfigured: 'تخزين الصور غير مهيأ (R2).',
    storageFull: 'امتلأت مساحة الصور – احذفوا صورًا قديمة.',
    tooManyImages: 'الحد ٨ صور لكل منتج.',
    videosMustBeLinks: 'الفيديو يُضاف كرابط فقط.',
    invalidImage: 'نوع الصورة غير مدعوم.',
    variants: 'الأصناف والأسعار',
    variantId: 'معرف الصنف (SKU)',
    variantNameAr: 'الاسم (عربي)',
    variantNameEn: 'الاسم (إنجليزي)',
    price: 'السعر (ر.م)',
    paymentLink: 'رابط الدفع (Stripe)',
    saveVariant: 'حفظ الصنف',
    addVariant: 'إضافة صنف',
    adding: 'جاري الإضافة...',
    variantSaved: 'تم حفظ الصنف',
    variantAdded: 'تمت إضافة الصنف',
    noVariants: 'لا توجد أصناف'
  },
  en: {
    title: 'Edit product',
    signedInAs: 'You are editing directly from the public page',
    openAdmin: 'Open in admin panel',
    close: 'Close',
    nameAr: 'Name (Arabic)',
    nameEn: 'Name (English)',
    nameMs: 'Name (Malay)',
    descAr: 'Description (Arabic)',
    descEn: 'Description (English)',
    descMs: 'Description (Malay)',
    category: 'Category',
    tags: 'Tags (comma separated)',
    freeShipping: 'Free shipping',
    status: 'Status',
    active: 'Active',
    draft: 'Draft',
    archived: 'Archived',
    sortOrder: 'Sort order',
    save: 'Save changes',
    saving: 'Saving...',
    saved: 'Product saved',
    cancel: 'Cancel',
    error: 'Something went wrong. Please try again.',
    noPermission: 'You do not have permission to edit.',
    images: 'Photos',
    uploadImages: 'Upload photos',
    uploading: 'Uploading...',
    noImages: 'No photos yet',
    deleteImageConfirm: 'Delete this photo?',
    imageCompressFailed: 'Could not compress the image – try another one.',
    imageTooLarge: 'The image is too large even after compression.',
    mediaNotConfigured: 'Photo storage is not configured (R2).',
    storageFull: 'Photo storage is full – delete older photos.',
    tooManyImages: 'The limit is 8 photos per product.',
    videosMustBeLinks: 'Video is added as a link only.',
    invalidImage: 'Unsupported image type.',
    variants: 'Variants & prices',
    variantId: 'Variant ID (SKU)',
    variantNameAr: 'Name (Arabic)',
    variantNameEn: 'Name (English)',
    price: 'Price (MYR)',
    paymentLink: 'Payment link (Stripe)',
    saveVariant: 'Save variant',
    addVariant: 'Add variant',
    adding: 'Adding...',
    variantSaved: 'Variant saved',
    variantAdded: 'Variant added',
    noVariants: 'No variants'
  }
} as const;

const INPUT =
  'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100';
const LABEL = 'mb-1 block text-[11px] font-bold text-ocean-500';

function uploadErrorMessage(code: string, t: (key: keyof (typeof TR)['ar']) => string): string {
  if (code === 'media_not_configured') return t('mediaNotConfigured');
  if (code === 'storage_limit') return t('storageFull');
  if (code === 'too_many_images') return t('tooManyImages');
  if (code === 'videos_must_be_links') return t('videosMustBeLinks');
  if (code === 'invalid_image_type' || code === 'invalid_image_content') return t('invalidImage');
  return code || t('error');
}

/**
 * Inline product editor shown on the public product page for a signed-in
 * admin with `products.update`. Talks directly to the same admin API as the
 * admin panel (fields, photos through R2, variants) and asks the page to
 * refresh the public view after every successful change.
 */
export function ProductEditor({
  product,
  onClose,
  onSaved
}: {
  product: EditableProduct;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const [lang] = useState<'ar' | 'en'>(() => {
    if (typeof window === 'undefined') return 'ar';
    try {
      return localStorage.getItem('ns_admin_lang') === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });
  const t = (key: keyof (typeof TR)['ar']) => TR[lang][key];

  const [nameAr, setNameAr] = useState(product.nameAr);
  const [nameEn, setNameEn] = useState(product.nameEn);
  const [nameMs, setNameMs] = useState(product.nameMs);
  const [descriptionAr, setDescriptionAr] = useState(product.descriptionAr);
  const [descriptionEn, setDescriptionEn] = useState(product.descriptionEn);
  const [descriptionMs, setDescriptionMs] = useState(product.descriptionMs);
  const [category, setCategory] = useState(product.category);
  const [tags, setTags] = useState(product.tags.join(', '));
  const [freeShipping, setFreeShipping] = useState(product.freeShipping);
  const [status, setStatus] = useState(product.status || 'active');
  const [sortOrder, setSortOrder] = useState(String(product.sortOrder ?? 0));
  const [images, setImages] = useState<EditableProductImage[]>(product.images);
  const [variants, setVariants] = useState(
    product.variants.map((variant) => ({
      id: variant.id,
      nameAr: variant.nameAr,
      nameEn: variant.nameEn,
      price: String(variant.priceMyr),
      link: variant.link
    }))
  );
  const [newVariant, setNewVariant] = useState({
    id: '',
    nameAr: '',
    nameEn: '',
    price: '',
    link: ''
  });

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [variantBusy, setVariantBusy] = useState<string | null>(null);
  const [addingVariant, setAddingVariant] = useState(false);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');

  // Lock the page behind the dialog; focus trap handles Tab cycling + Escape.
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(true, dialogRef, onClose);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const saveProduct = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    setFlash('');
    try {
      const res = await siteAdminFetch('/products/' + encodeURIComponent(product.id), {
        method: 'PUT',
        body: JSON.stringify({
          nameAr,
          nameEn,
          nameMs,
          descriptionAr,
          descriptionEn,
          descriptionMs,
          category,
          tags,
          freeShipping,
          status,
          sortOrder: parseInt(sortOrder, 10) || 0
        })
      });
      if (res.status === 403) {
        setError(t('noPermission'));
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setFlash(t('saved'));
      await onSaved();
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const uploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;
    setUploading(true);
    setError('');
    setFlash('');
    try {
      for (const file of Array.from(files).slice(0, 5)) {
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
        const res = await siteAdminFetch(
          '/products/' + encodeURIComponent(product.id) + '/images',
          { method: 'POST', body: form }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(uploadErrorMessage(data.error, t));
          break;
        }
        if (data.url) {
          setImages((prev) => [...prev, { id: data.id, url: data.url }]);
        }
      }
      await onSaved();
    } catch {
      setError(t('error'));
    } finally {
      setUploading(false);
    }
  };

  const deleteImage = async (image: EditableProductImage) => {
    if (!image.id) return;
    if (!confirm(t('deleteImageConfirm'))) return;
    setError('');
    try {
      const res = await siteAdminFetch(
        '/products/' + encodeURIComponent(product.id) + '/images/' + encodeURIComponent(image.id),
        { method: 'DELETE' }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      setImages((prev) => prev.filter((item) => item.id !== image.id));
      await onSaved();
    } catch {
      setError(t('error'));
    }
  };

  const updateVariant = (id: string, patch: Partial<(typeof variants)[number]>) =>
    setVariants((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const saveVariant = async (variant: (typeof variants)[number]) => {
    if (variantBusy) return;
    const priceCents = Math.round(parseFloat(variant.price) * 100);
    if (!Number.isInteger(priceCents) || priceCents < 0) {
      setError(t('error'));
      return;
    }
    setVariantBusy(variant.id);
    setError('');
    setFlash('');
    try {
      const res = await siteAdminFetch(
        '/products/' +
          encodeURIComponent(product.id) +
          '/variants/' +
          encodeURIComponent(variant.id),
        {
          method: 'PUT',
          body: JSON.stringify({
            nameAr: variant.nameAr,
            nameEn: variant.nameEn,
            priceCents,
            link: variant.link
          })
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setFlash(t('variantSaved'));
      await onSaved();
    } catch {
      setError(t('error'));
    } finally {
      setVariantBusy(null);
    }
  };

  const addVariant = async () => {
    if (addingVariant) return;
    const id = newVariant.id.trim().toLowerCase();
    const priceCents = Math.round(parseFloat(newVariant.price) * 100);
    if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(id) || !Number.isInteger(priceCents) || priceCents < 0) {
      setError(t('error'));
      return;
    }
    setAddingVariant(true);
    setError('');
    setFlash('');
    try {
      const res = await siteAdminFetch(
        '/products/' + encodeURIComponent(product.id) + '/variants',
        {
          method: 'POST',
          body: JSON.stringify({
            id,
            nameAr: newVariant.nameAr,
            nameEn: newVariant.nameEn,
            priceCents,
            link: newVariant.link
          })
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setVariants((prev) => [
        ...prev,
        {
          id,
          nameAr: newVariant.nameAr,
          nameEn: newVariant.nameEn,
          price: String(priceCents / 100),
          link: newVariant.link
        }
      ]);
      setNewVariant({ id: '', nameAr: '', nameEn: '', price: '', link: '' });
      setFlash(t('variantAdded'));
      await onSaved();
    } catch {
      setError(t('error'));
    } finally {
      setAddingVariant(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-start justify-center overflow-y-auto bg-ocean-900/60 p-4 backdrop-blur-sm"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="site-product-editor-title"
        className="my-6 w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl focus:outline-none"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line-soft bg-white/95 px-5 py-4 backdrop-blur">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
              <Package className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="site-product-editor-title"
                className="font-display text-lg font-bold text-ocean-700"
              >
                {t('title')}
              </h2>
              <p className="text-[11px] font-semibold text-ocean-400">
                {t('signedInAs')} · {product.slug}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={'/admin/products/?edit=' + encodeURIComponent(product.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-full border border-line px-3 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 sm:inline-flex"
            >
              {t('openAdmin')}
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="rounded-full p-2 text-ocean-400 hover:bg-sand-100 hover:text-ocean-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="space-y-6 p-5">
          {(error || flash) && (
            <p
              role="status"
              className={`rounded-xl px-3 py-2 text-xs font-bold ${
                error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {error || flash}
            </p>
          )}

          {/* Core fields */}
          <section className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className={LABEL} htmlFor="spe-name-ar">
                {t('nameAr')}
              </label>
              <input
                id="spe-name-ar"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className={INPUT}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="spe-name-en">
                {t('nameEn')}
              </label>
              <input
                id="spe-name-en"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                dir="ltr"
                className={INPUT}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="spe-name-ms">
                {t('nameMs')}
              </label>
              <input
                id="spe-name-ms"
                value={nameMs}
                onChange={(e) => setNameMs(e.target.value)}
                dir="ltr"
                className={INPUT}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={LABEL} htmlFor="spe-desc-ar">
                {t('descAr')}
              </label>
              <textarea
                id="spe-desc-ar"
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                rows={2}
                className={INPUT}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={LABEL} htmlFor="spe-desc-en">
                {t('descEn')}
              </label>
              <textarea
                id="spe-desc-en"
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                rows={2}
                dir="ltr"
                className={INPUT}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={LABEL} htmlFor="spe-desc-ms">
                {t('descMs')}
              </label>
              <textarea
                id="spe-desc-ms"
                value={descriptionMs}
                onChange={(e) => setDescriptionMs(e.target.value)}
                rows={2}
                dir="ltr"
                className={INPUT}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="spe-category">
                {t('category')}
              </label>
              <input
                id="spe-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                dir="ltr"
                className={INPUT}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="spe-tags">
                {t('tags')}
              </label>
              <input
                id="spe-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                dir="ltr"
                className={INPUT}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL} htmlFor="spe-status">
                  {t('status')}
                </label>
                <select
                  id="spe-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={INPUT}
                >
                  <option value="active">{t('active')}</option>
                  <option value="draft">{t('draft')}</option>
                  <option value="archived">{t('archived')}</option>
                </select>
              </div>
              <div>
                <label className={LABEL} htmlFor="spe-sort">
                  {t('sortOrder')}
                </label>
                <input
                  id="spe-sort"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  inputMode="numeric"
                  dir="ltr"
                  className={INPUT}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 pt-5 text-sm font-bold text-ocean-600 sm:col-span-3">
              <input
                type="checkbox"
                checked={freeShipping}
                onChange={(e) => setFreeShipping(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              {t('freeShipping')}
            </label>
            <div className="flex gap-2 sm:col-span-3">
              <button
                type="button"
                onClick={saveProduct}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saving ? t('saving') : t('save')}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 rounded-full border border-line px-6 py-2.5 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
              >
                {t('cancel')}
              </button>
            </div>
          </section>

          {/* Photos */}
          <section className="rounded-2xl border border-line-soft bg-sand-50 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-ocean-700">
                {t('images')} ({images.length})
              </h3>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                {uploading ? t('uploading') : t('uploadImages')}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={(e) => {
                    void uploadImages(e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
            </div>
            {images.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-white px-4 py-6 text-center text-xs font-semibold text-ocean-400">
                <Upload className="mx-auto mb-1 h-4 w-4" aria-hidden="true" />
                {t('noImages')}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((image, index) => (
                  <div
                    key={image.id || image.url + index}
                    className="group relative overflow-hidden rounded-xl border border-line-soft bg-white"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
                    <img src={image.url} alt="" className="aspect-square w-full object-cover" />
                    {image.id ? (
                      <button
                        type="button"
                        onClick={() => void deleteImage(image)}
                        aria-label={t('deleteImageConfirm')}
                        title={t('deleteImageConfirm')}
                        className="absolute end-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-red-600 shadow-md transition-colors hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Variants */}
          <section className="rounded-2xl border border-line-soft p-4">
            <h3 className="mb-3 font-display text-sm font-bold text-ocean-700">
              {t('variants')} ({variants.length})
            </h3>
            {variants.length === 0 ? (
              <p className="text-xs font-semibold text-ocean-400">{t('noVariants')}</p>
            ) : (
              <div className="space-y-3">
                {variants.map((variant) => (
                  <div
                    key={variant.id}
                    className="grid gap-2 rounded-xl border border-line-soft bg-sand-50 p-3 sm:grid-cols-[1fr_1fr_7rem_1.4fr_auto] sm:items-end"
                  >
                    <div>
                      <label className={LABEL} htmlFor={'spe-v-ar-' + variant.id}>
                        {t('variantNameAr')}
                      </label>
                      <input
                        id={'spe-v-ar-' + variant.id}
                        value={variant.nameAr}
                        onChange={(e) => updateVariant(variant.id, { nameAr: e.target.value })}
                        className={INPUT}
                      />
                    </div>
                    <div>
                      <label className={LABEL} htmlFor={'spe-v-en-' + variant.id}>
                        {t('variantNameEn')}
                      </label>
                      <input
                        id={'spe-v-en-' + variant.id}
                        value={variant.nameEn}
                        onChange={(e) => updateVariant(variant.id, { nameEn: e.target.value })}
                        dir="ltr"
                        className={INPUT}
                      />
                    </div>
                    <div>
                      <label className={LABEL} htmlFor={'spe-v-price-' + variant.id}>
                        {t('price')}
                      </label>
                      <input
                        id={'spe-v-price-' + variant.id}
                        value={variant.price}
                        onChange={(e) => updateVariant(variant.id, { price: e.target.value })}
                        inputMode="decimal"
                        dir="ltr"
                        className={INPUT}
                      />
                    </div>
                    <div>
                      <label className={LABEL} htmlFor={'spe-v-link-' + variant.id}>
                        {t('paymentLink')}
                      </label>
                      <input
                        id={'spe-v-link-' + variant.id}
                        value={variant.link}
                        onChange={(e) => updateVariant(variant.id, { link: e.target.value })}
                        dir="ltr"
                        className={INPUT}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void saveVariant(variant)}
                      disabled={variantBusy === variant.id}
                      className="h-[38px] rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {variantBusy === variant.id ? '…' : t('saveVariant')}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add a variant */}
            <div className="mt-4 grid gap-2 rounded-xl border border-dashed border-line p-3 sm:grid-cols-[1fr_1fr_7rem_1.4fr_auto] sm:items-end">
              <div>
                <label className={LABEL} htmlFor="spe-new-v-id">
                  {t('variantId')}
                </label>
                <input
                  id="spe-new-v-id"
                  value={newVariant.id}
                  onChange={(e) => setNewVariant({ ...newVariant, id: e.target.value })}
                  placeholder="soya-250"
                  dir="ltr"
                  className={INPUT}
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="spe-new-v-ar">
                  {t('variantNameAr')}
                </label>
                <input
                  id="spe-new-v-ar"
                  value={newVariant.nameAr}
                  onChange={(e) => setNewVariant({ ...newVariant, nameAr: e.target.value })}
                  className={INPUT}
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="spe-new-v-price">
                  {t('price')}
                </label>
                <input
                  id="spe-new-v-price"
                  value={newVariant.price}
                  onChange={(e) => setNewVariant({ ...newVariant, price: e.target.value })}
                  inputMode="decimal"
                  dir="ltr"
                  className={INPUT}
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="spe-new-v-en">
                  {t('variantNameEn')}
                </label>
                <input
                  id="spe-new-v-en"
                  value={newVariant.nameEn}
                  onChange={(e) => setNewVariant({ ...newVariant, nameEn: e.target.value })}
                  dir="ltr"
                  className={INPUT}
                />
              </div>
              <button
                type="button"
                onClick={() => void addVariant()}
                disabled={addingVariant}
                className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-xl border border-emerald-600 px-4 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {addingVariant ? t('adding') : t('addVariant')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
