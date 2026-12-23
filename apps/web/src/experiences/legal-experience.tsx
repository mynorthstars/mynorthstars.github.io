import { GROUP_EMAIL } from '@northstars/branding';
import { translate, type Locale } from '@northstars/i18n';

import { CorporateFooter } from '@/components/corporate/corporate-footer';

interface LegalSection {
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

interface LegalPageData {
  eyebrow: string;
  title: string;
  sections: readonly LegalSection[];
}

const CONTACT = GROUP_EMAIL;
const WHATSAPP_DISPLAY = '+60 11-5782 9925';

export const PRIVACY: LegalPageData = {
  eyebrow: 'سياسة الخصوصية',
  title: 'كيف نتعامل مع بياناتكم',
  sections: [
    {
      heading: 'من نحن',
      paragraphs: [
        `Northstar Travel (نورث ستار للسياحة والسفر) وكالة سفر مقرها كوالالمبور، ماليزيا. يمكنكم التواصل معنا عبر ${CONTACT} أو واتساب ${WHATSAPP_DISPLAY}.`
      ]
    },
    {
      heading: 'البيانات التي نجمعها',
      paragraphs: [],
      bullets: [
        'بيانات ترسلونها بأنفسكم عبر نماذج الموقع: الاسم، رقم الجوال، البريد الإلكتروني، الباقة المفضلة والملاحظات.',
        'عند إرسال أي نموذج، تُفتح محادثة واتساب والمعطيات تُرسل عبره إلى فريقنا — أي أن الإرسال يتم داخل تطبيق واتساب ووفق شروطه.',
        'لا نستخدم في الموقع ملفات تعريف ارتباط (كوكيز) خاصة بنا ولا أدوات تتبع إعلانية.'
      ]
    },
    {
      heading: 'كيف نستخدم البيانات',
      paragraphs: [
        'نستخدم البيانات فقط للرد على استفساراتكم، وإعداد عروض الرحلات والحجوزات، وتقديم الدعم خلال رحلتكم. لا نبيع بياناتكم ولا نشاركها مع أطراف أخرى إلا بما يلزم لإتمام الخدمة (كالحجوزات والفنادق) أو إذا ألزمنا القانون.'
      ]
    },
    {
      heading: 'خدمات خارجية',
      paragraphs: [
        'يستعين الموقع بخدمات خارجية لعرضه (مثل Google Fonts و Tailwind CSS و Lucide للأيقونات) وبروابط إلى واتساب وإنستغرام. لكل من هذه الخدمات سياسة خصوصية خاصة بها.'
      ]
    },
    {
      heading: 'الدفع عبر Stripe',
      paragraphs: [
        'عند اختيار الدفع الإلكتروني، تتم معالجة بيانات البطاقة أو FPX مباشرة عبر بوابة Stripe الآمنة ووفق سياسة خصوصيتها. نحن لا نستلم بيانات بطاقتكم ولا نخزنها.'
      ]
    },
    {
      heading: 'مدة الاحتفاظ وحقوقكم',
      paragraphs: [
        'نحتفظ ببيانات الاستفسارات للمدة اللازمة لتقديم الخدمة والسجلات المحاسبية. يحق لكم طلب الاطلاع على بياناتكم أو تصحيحها أو حذفها عبر مراسلتنا على البريد أعلاه.'
      ]
    },
    {
      heading: 'التحديثات',
      paragraphs: ['قد نحدّث هذه السياسة من وقت لآخر، ويسري أي تحديث فور نشره على هذه الصفحة.']
    }
  ]
};

export const TERMS: LegalPageData = {
  eyebrow: 'الشروط والأحكام',
  title: 'شروط استخدام الموقع والخدمات',
  sections: [
    {
      heading: '1. طبيعة الموقع',
      paragraphs: [
        'موقع northstars.my عرض تعريفي لخدمات Northstar Travel. الحجز الفعلي ودفع قيمة الباقة يتم عبر مستشار السفر (واتساب، هاتف أو بريد إلكتروني) وبموجب تأكيد كتابي من الطرفين.'
      ]
    },
    {
      heading: '2. الأسعار والعملات',
      paragraphs: [
        'الأسعار الأساسية بالرنغت الماليزي (MYR). عرض الريال السعودي (SAR) والدولار الأمريكي (USD) في الموقع تقديري فقط مبني على أسعار صرف تقريبية، وقد يختلف المبلغ النهائي. قد تختلف أسعار الفنادق حسب الموسم والتواريخ (الأعياد، عطل المدارس، رأس السنة)، ويعكس عرض السفر المؤكد السعر النهائي.'
      ]
    },
    {
      heading: '3. الحجز والدفع',
      paragraphs: [
        'لا يكتمل أي حجز إلا بتأكيد التوفر وسداد الدفعة المطلوبة. قد يتم الدفع إلكترونيًا عبر بوابة Stripe الآمنة (بطاقة ائتمانية أو FPX) أو بالتحويل البنكي حسب الاتفاق. تفاصيل الدفع والإلغاء والتعديل تُحدد في عرض الباقة المؤكد وتختلف حسب الفنادق والجهات الناقلة.'
      ]
    },
    {
      heading: '4. الإلغاء والتعديل',
      paragraphs: [
        'تخضع الإلغاءات والتعديلات لشروط الفنادق والناقلين ومزودي الخدمة المعنيين، وقد تُطبق رسوم. سنوضح لكم الشروط قبل تأكيد أي حجز.'
      ]
    },
    {
      heading: '5. المسؤولية',
      paragraphs: [
        'نبذل جهدنا لتقديم معلومات دقيقة، لكننا لا نضمن خلو الموقع من الأخطاء أو الملاحظات الطباعية في الأسعار أو العروض. كما تخضع الرحلات لظروف خارجة عن إرادتنا (طقس، تأشيرات، قرارات حكومية).'
      ]
    },
    {
      heading: '6. الملكية الفكرية',
      paragraphs: [
        'جميع محتويات الموقع من نصوص وصور وشعارات ملك لـ Northstar Travel أو مستخدمة بترخيص، ولا يجوز إعادة استخدامها دون إذن.'
      ]
    },
    {
      heading: '7. القانون الواجب التطبيق',
      paragraphs: [
        'تخضع هذه الشروط لقوانين ماليزيا، مع مراعاة أي قوانين حماية للمستهلك واجبة التطبيق في بلد العميل.'
      ]
    },
    {
      heading: '8. التواصل',
      paragraphs: [`لأي استفسار: ${CONTACT} أو واتساب ${WHATSAPP_DISPLAY}.`]
    }
  ]
};

function LegalPage({ locale, page }: { locale: Locale; page: LegalPageData }) {
  const t = (source: string) => translate(source, locale);

  return (
    <>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <p className="mb-3 inline-flex items-center font-display text-sm font-bold text-gold-600">
          {t(page.eyebrow)}
        </p>
        <h1 className="mb-8 font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          {t(page.title)}
        </h1>

        <div className="space-y-8 leading-relaxed text-ocean-600">
          {page.sections.map((section, index) => (
            <section key={section.heading || 'bullets-' + index}>
              {section.heading ? (
                <h2 className="mb-2 font-display text-xl font-bold text-ocean-700">
                  {t(section.heading)}
                </h2>
              ) : null}
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mb-2">
                  {t(paragraph)}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 ? (
                <ul className="list-disc space-y-1 pe-6">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{t(bullet)}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>

        <p className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ocean-500">
          <a href={`mailto:${CONTACT}`} className="font-bold text-emerald-600 underline">
            {CONTACT}
          </a>
          <a
            href="https://wa.me/601157829925"
            target="_blank"
            rel="noopener"
            dir="ltr"
            className="font-bold text-emerald-600 underline"
          >
            {WHATSAPP_DISPLAY}
          </a>
        </p>
      </main>
      <CorporateFooter />
    </>
  );
}

export function PrivacyExperience({ locale }: { locale: Locale }) {
  return <LegalPage locale={locale} page={PRIVACY} />;
}

export function TermsExperience({ locale }: { locale: Locale }) {
  return <LegalPage locale={locale} page={TERMS} />;
}
