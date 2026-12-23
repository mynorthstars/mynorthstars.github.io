import {
  BookOpen,
  Coffee,
  Gift,
  Hotel,
  Mail,
  Milk,
  Package,
  ShoppingBag,
  Sparkles,
  Truck,
  UtensilsCrossed
} from 'lucide-react';

import { EMAILS } from '@northstars/branding';
import { localizePath, translate, type Locale } from '@northstars/i18n';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';
import { CorporateFooter } from '@/components/corporate/corporate-footer';

import { StoreCartPanel } from './store-cart-panel';
import { StoreNewsletter } from './store-newsletter';
import { StoreProductGrid } from './store-product-grid';

const WHATSAPP = 'https://wa.me/601157829925';
const ECOMMERCE_EMAILS = EMAILS.ecommerce;

const IDEAS = [
  { name: 'حليب الصويا بالنكهات', note: 'شوكولاتة · تمر · ماتشا', icon: Milk },
  { name: 'باقات واشتراك شهري لحليب الصويا', note: 'علب ٦ / ١٢ عبوة · اشتراك شهري', icon: Package },
  { name: 'سلال الهدايا', note: 'رمضان · زفاف · شركات', icon: Gift },
  { name: 'المؤونة الماليزية', note: 'قهوة بيضاء · سكر النخيل · بهارات', icon: Coffee },
  {
    name: 'تذكارات السفر',
    note: 'سجادة صلاة ببوصلة · غطاء جواز · حقيبة قماشية',
    icon: ShoppingBag
  },
  { name: 'حقيبة ترحيب لنزلاء الفنادق', note: 'بالشراكة مع باقاتنا الفندقية', icon: Hotel },
  { name: 'الكتاب الرقمي', note: 'دليل ماليزيا للمسافر العربي', icon: BookOpen },
  { name: 'اقترحوا منتجًا', note: 'أخبرونا بما ترغبون بشرائه', icon: Sparkles }
];

const SHIPPING = ['PosLaju', 'DHL', 'FedEx', 'UPS', 'EMS'];

export function EcommerceExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const waLink = (name: string) =>
    WHATSAPP + '?text=' + encodeURIComponent('أرغب بمعرفة توفر: ' + name);

  return (
    <>
      <main id="workspace-content">
        <BusinessPageHeader
          business="ecommerce"
          nav={[{ label: 'شراكات الأعمال', href: '/ventures/' }]}
          cta={{ label: 'تسوّق الآن', href: '#products' }}
        />

        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-3 font-display text-sm font-bold text-gold-600">Yusof Product</p>
            <h1 className="mb-5 font-display text-3xl font-extrabold text-ocean-700 md:text-5xl">
              {t('متجر نورث ستار الإلكتروني')}
            </h1>
            <p className="leading-relaxed text-ocean-500">
              {t(
                'حليب الصويا والمنتجات الحلال المختارة، تُشحن إلى جميع أنحاء ماليزيا عبر شركاء التوصيل الموثوقين، بدفع آمن عبر Stripe.'
              )}
            </p>
          </div>

          <article className="space-y-8">
            {/* Products */}
            <section
              id="products"
              className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8"
            >
              <h2 className="mb-5 font-display text-2xl font-bold text-ocean-700">
                {t('منتجاتنا')}
              </h2>
              <StoreProductGrid locale={locale} />
              <p className="mt-4 text-[11px] text-ocean-400">
                {t('دفع آمن عبر Stripe (بطاقة، AMEX، Apple Pay أو FPX) — أو')}{' '}
                <a className="underline" href={WHATSAPP} target="_blank" rel="noopener">
                  {t('اطلبوا عبر واتساب')}
                </a>
                .
              </p>
            </section>

            {/* Cart – only rendered once something is in it */}
            <StoreCartPanel locale={locale} />

            {/* Business hub – grocery, restaurant, dropshipping */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
                {t('أنشطتنا التجارية')}
              </h2>
              <p className="mb-5 text-sm leading-relaxed text-ocean-500">
                {t(
                  'متجر إلكتروني ومخزن فعلي في كوالالمبور: بقالة عربية مستوردة، مطعم عربي، ودروبشيبينغ من الدول العربية.'
                )}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-50 p-4">
                  <div className="mb-1 flex items-center gap-2 font-bold text-ocean-700">
                    <ShoppingBag className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {t('البقالة العربية')}
                  </div>
                  <p className="text-sm leading-relaxed text-ocean-500">
                    {t(
                      'منتجات عربية مستوردة، مع مخزن فعلي يمكنكم الشراء منه مباشرة. توصيل فوري بدراجة نارية داخل المدينة للطلبات المؤهلة.'
                    )}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-50 p-4">
                  <div className="mb-1 flex items-center gap-2 font-bold text-ocean-700">
                    <UtensilsCrossed className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {t('المطعم العربي')}
                  </div>
                  <p className="mb-2 text-sm leading-relaxed text-ocean-500">
                    {t('مطعم البنجرامة العربي: أكل في المطعم وتوصيل لبعض المناطق.')}
                  </p>
                  <a
                    href={localizePath('/restaurant/', locale)}
                    className="text-xs font-bold text-emerald-700 underline-offset-2 hover:underline"
                  >
                    {t('صفحة المطعم')}
                  </a>
                </div>
                <div className="rounded-xl border border-emerald-50 p-4">
                  <div className="mb-1 flex items-center gap-2 font-bold text-ocean-700">
                    <Package className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {t('الدروبشيبينغ')}
                  </div>
                  <p className="text-sm leading-relaxed text-ocean-500">
                    {t('نطلب لكم من الدول العربية (طعام، ملابس، منتجات) ونوصلها إليكم في ماليزيا.')}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-50 p-4">
                  <div className="mb-1 flex items-center gap-2 font-bold text-ocean-700">
                    <Truck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    {t('توصيل سريع')}
                  </div>
                  <p className="text-sm leading-relaxed text-ocean-500">
                    {t('توصيل بدراجة نارية داخل المدينة، وشحن وطني للمدن الأخرى عبر شركائنا.')}
                  </p>
                </div>
              </div>
            </section>

            {/* Payment & shipping */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
                {t('الدفع والتوصيل')}
              </h2>
              <p className="mb-5 text-sm leading-relaxed text-ocean-500">
                {t('دفع آمن عبر')} <strong className="text-ocean-700">Stripe</strong>{' '}
                {t(
                  '(بطاقات Visa / Mastercard / AMEX، أو FPX / Online Banking). الشحن عبر شركاء موثوقين:'
                )}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {SHIPPING.map((carrier) => (
                  <span
                    key={carrier}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-sand-100 px-4 py-2 text-sm font-bold text-ocean-600"
                  >
                    <Package className="h-4 w-4 text-emerald-600" aria-hidden="true" /> {carrier}
                  </span>
                ))}
              </div>
            </section>

            {/* Contact */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
                {t('تواصلوا معنا')}
              </h2>
              <ul className="mt-4 space-y-3 text-sm">
                {(
                  [
                    ['معلومات', ECOMMERCE_EMAILS.info],
                    ['مبيعات', ECOMMERCE_EMAILS.sales],
                    ['تواصل', ECOMMERCE_EMAILS.contact]
                  ] as const
                ).map(([label, address]) => (
                  <li key={address} className="flex flex-wrap items-center gap-2">
                    <span className="w-16 text-ocean-400">{t(label)}</span>
                    <a
                      href={`mailto:${address}`}
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 font-bold text-emerald-700 underline-offset-2 hover:underline"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" /> {address}
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            {/* Returns & shipping policy */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
                {t('سياسة الاسترجاع والشحن')}
              </h2>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-ocean-500">
                <li>
                  {t(
                    'الاسترجاع خلال ٧ أيام من الاستلام، ويُعاد المبلغ المدفوع بعد استلام المنتج إلى وسيلة الدفع الأصلية.'
                  )}
                </li>
                <li>
                  {t('الشحن: ١٠ ر.م داخل ماليزيا و٣٠ ر.م دوليًا عبر PosLaju وDHL وFedEx وUPS وEMS.')}
                </li>
                <li>
                  {t(
                    'منتج تالف أو خاطئ؟ تواصلوا معنا خلال ٤٨ ساعة وسنرسل بديلًا أو نعيد المبلغ كاملًا.'
                  )}
                </li>
                <li>{t('تابعوا طلبكم برقم الطلب والبريد الإلكتروني من صفحة متابعة الطلب.')}</li>
              </ul>
            </section>

            <StoreNewsletter locale={locale} />

            {/* Planned products */}
            <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
              <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
                {t('قريبًا في المتجر')}
              </h2>
              <p className="mb-5 text-sm leading-relaxed text-ocean-500">
                {t(
                  'اضغطوا على أي منتج لإبداء اهتمامكم عبر واتساب — كل اهتمام يساعدنا على تحديد ما نضيفه أولًا.'
                )}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {IDEAS.map((idea) => {
                  const Icon = idea.icon;
                  return (
                    <a
                      key={idea.name}
                      href={waLink(idea.name)}
                      target="_blank"
                      rel="noopener"
                      className="flex items-start gap-3 rounded-xl border border-emerald-50 p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
                    >
                      <Icon
                        className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="mb-1 text-sm font-bold text-ocean-700">{t(idea.name)}</div>
                        <div className="text-xs text-ocean-400">{t(idea.note)}</div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Partnership teaser */}
            <section className="rounded-2xl bg-ocean-700 p-8 text-center text-white md:p-10">
              <h2 className="mb-3 font-display text-2xl font-extrabold md:text-3xl">
                {t('هل تبيعون منتجاتكم في ماليزيا؟')}
              </h2>
              <p className="mx-auto mb-6 max-w-xl leading-relaxed text-sand-100/70">
                {t(
                  'نساعد الشركات الأجنبية على التأسيس والعمل في ماليزيا، أو نكون شريككم وضامن شركتكم.'
                )}
              </p>
              <a
                href={localizePath('/ventures/', locale)}
                className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display font-bold text-ocean-900 transition-colors hover:bg-gold-500"
              >
                Yusof Business Partnership
              </a>
            </section>
          </article>
        </div>
      </main>
      <CorporateFooter />
    </>
  );
}
