// =========================================================
// Al-Gharamah Medical Tourism – curated programmes & hospitals
// =========================================================
// Estimates are based on published Malaysian hospital offers and
// third-party cost guides (2026). The final treatment plan and cost
// always come from the hospital after the specialist consultation.
//
// Every Arabic string here is a dictionary key (see packages/i18n).

export type MedicalPackageIcon =
  'stethoscope' | 'clipboard-check' | 'heart-pulse' | 'bone' | 'baby' | 'activity';

export interface MedicalPackage {
  id: string;
  /** Arabic title (dictionary key). */
  title: string;
  /** Arabic summary (dictionary key). */
  summary: string;
  /** Suggested hospital(s). */
  hospital: string;
  image: string;
  imageAlt: string;
  /** Indicative hospital cost, in MYR. */
  priceFrom: number;
  /** Arabic duration label (dictionary key). */
  duration: string;
  /** Arabic inclusion lines (dictionary keys). */
  includes: readonly string[];
  icon: MedicalPackageIcon;
}

export const MEDICAL_PACKAGES: readonly MedicalPackage[] = [
  {
    id: 'essential-screening',
    title: 'فحص صحي أساسي',
    summary: 'فحوصات الدم والسكر والضغط ووظائف الكلى والكبد مع تقرير طبي خلال يوم واحد.',
    hospital: 'Prince Court · Sunway Medical',
    image: '/medical/packages/screening.webp',
    imageAlt: 'ممرضة تسحب عينة دم لمريض في غرفة فحص حديثة',
    priceFrom: 600,
    duration: '3 أيام / ليلتان',
    includes: [
      'الفحص الطبي الكامل',
      'استقبال من المطار',
      'ليلتان في فندق قريب',
      'منسق ناطق بالعربية'
    ],
    icon: 'stethoscope'
  },
  {
    id: 'executive-screening',
    title: 'فحص صحي شامل (تنفيذي)',
    summary: 'فحوصات القلب والأورام والهرمونات والأشعة مع استشارة تخصصية وتقرير مفصل.',
    hospital: 'Prince Court · Gleneagles KL',
    image: '/medical/packages/executive-screening.webp',
    imageAlt: 'طبيب يشرح نتائج الفحوصات لزوجين في عيادة حديثة',
    priceFrom: 1500,
    duration: '4 أيام / 3 ليالٍ',
    includes: ['فحوصات موسعة', 'استشارة تخصصية', 'إقامة 3 ليالٍ', 'مواصلات خاصة'],
    icon: 'clipboard-check'
  },
  {
    id: 'cardiac-care',
    title: 'تقييم القلب والقسطرة',
    summary: 'تخطيط وإيكو وتصوير الشرايين التاجية، مع تنسيق القسطرة وتركيب الدعامات عند الحاجة.',
    hospital: 'Institut Jantung Negara (IJN)',
    image: '/medical/packages/cardiology.webp',
    imageAlt: 'فريق طب القلب في غرفة قسطرة مجهزة بأحدث الأجهزة',
    priceFrom: 9000,
    duration: '5 أيام / 4 ليالٍ',
    includes: ['استشارة قلبية', 'فحوصات وتصوير', 'تنسيق القسطرة', 'مرافق عربي'],
    icon: 'heart-pulse'
  },
  {
    id: 'knee-replacement',
    title: 'استبدال مفصل الركبة',
    summary: 'تشخيص وجراحة استبدال الركبة مع الإقامة والعلاج الطبيعي والتأهيل.',
    hospital: 'Prince Court · Gleneagles KL',
    image: '/medical/packages/orthopedics.webp',
    imageAlt: 'طبيب عظام يراجع صورة أشعة للركبة مع مريض',
    priceFrom: 28888,
    duration: '8 أيام / 7 ليالٍ',
    includes: ['الجراحة والإقامة', 'علاج طبيعي وتأهيل', 'غرفة لمرافق', 'مواصلات من وإلى المستشفى'],
    icon: 'bone'
  },
  {
    id: 'ivf-programme',
    title: 'برنامج أطفال الأنابيب (IVF)',
    summary: 'استشارات الخصوبة والفحوصات والمتابعة وتنسيق دورة IVF كاملة.',
    hospital: 'Sunway · Prince Court',
    image: '/medical/packages/fertility.webp',
    imageAlt: 'مختبر أجنّة حديث مجهز بالمجاهر وأجهزة المتابعة',
    priceFrom: 14000,
    duration: '10 أيام / 9 ليالٍ',
    includes: ['استشارة خصوبة', 'فحوصات وموجات صوتية', 'تنسيق الدورة', 'إقامة قريبة'],
    icon: 'baby'
  },
  {
    id: 'bariatric',
    title: 'جراحات السمنة والتمثيل الغذائي',
    summary: 'تكميم المعدة أو تحويل المسار مع متابعة التغذية والبرنامج التأهيلي.',
    hospital: 'Sunway · Gleneagles KL',
    image: '/medical/packages/bariatric.webp',
    imageAlt: 'استشاري جراحة السمنة يستقبل مريضاً في عيادة المشورة',
    priceFrom: 25000,
    duration: '7 أيام / 6 ليالٍ',
    includes: ['استشارة الجراحة والتغذية', 'الجراحة والإقامة', 'متابعة بعد العملية', 'منسق عربي'],
    icon: 'activity'
  }
];

export interface MedicalHospital {
  id: string;
  name: string;
  area: string;
  image: string;
  imageAlt: string;
  blurb: string;
  stats: readonly string[];
  href: string;
}

export const MEDICAL_HOSPITALS: readonly MedicalHospital[] = [
  {
    id: 'prince-court',
    name: 'Prince Court Medical Centre',
    area: 'كوالالمبور',
    image: '/medical/prince-court.webp',
    imageAlt: 'المبنى الرئيسي لمستشفى Prince Court Medical Centre في كوالالمبور',
    blurb:
      'مستشفى خاص متعدد التخصصات، 277 سريراً وأكثر من 200 استشاري، مع مركز أورام متكامل وقسم مخصص للمرضى الدوليين.',
    stats: ['JCI', '277 سريراً', 'أكثر من 200 استشاري'],
    href: 'https://princecourt.com/'
  },
  {
    id: 'gleneagles',
    name: 'Gleneagles Hospital Kuala Lumpur',
    area: 'أمبانغ، كوالالمبور',
    image: '/medical/gleneagles.webp',
    imageAlt: 'مدخل مستشفى Gleneagles Hospital Kuala Lumpur',
    blurb:
      'من أعرق مستشفيات كوالالمبور الخاصة: 40 تخصصاً و223 طبيباً استشارياً، مع جراحة روبوتية وعلاج إشعاعي متقدم.',
    stats: ['JCI', '376 سريراً', '40 تخصصاً'],
    href: 'https://www.gleneagles.com.my/kuala-lumpur'
  },
  {
    id: 'sunway',
    name: 'Sunway Medical Centre',
    area: 'بندر سانواي، سيلانغور',
    image: '/medical/sunway.jpg',
    imageAlt: 'مبنى مستشفى Sunway Medical Centre في بندر سانواي',
    blurb:
      'من أكبر المستشفيات الخاصة في ماليزيا، يضم مراكز للقلب والأورام والأعصاب والعظام وجراحة الروبوت.',
    stats: ['JCI', 'ACHS', 'أكبر مستشفى خاص'],
    href: 'https://www.sunwaymedical.com/en/'
  },
  {
    id: 'pantai',
    name: 'Pantai Hospital Kuala Lumpur',
    area: 'بانغسار، كوالالمبور',
    image: '/medical/pantai-main.jpg',
    imageAlt: 'مبنى مستشفى Pantai Hospital Kuala Lumpur',
    blurb:
      'مستشفى خاص معروف بعلاج الأورام والقلب وجراحة المفاصل، ضمن مجموعة IHH Healthcare العالمية.',
    stats: ['JCI', 'MSQH', 'قلب وأورام'],
    href: 'https://www.pantai.com.my/kuala-lumpur'
  },
  {
    id: 'sjmc',
    name: 'Subang Jaya Medical Centre',
    area: 'سوبانغ جايا، سيلانغور',
    image: '/medical/sjmc.png',
    imageAlt: 'منظر جوي لمستشفى Subang Jaya Medical Centre',
    blurb:
      'مستشفى رباعي التخصصات بـ442 سريراً وأكثر من 260 استشارياً، ويعد من أوائل المستشفيات المعتمدة دولياً في ماليزيا.',
    stats: ['JCI', '442 سريراً', 'أكثر من 260 استشارياً'],
    href: 'https://subangjayamedicalcentre.com/'
  },
  {
    id: 'ijn',
    name: 'Institut Jantung Negara (IJN)',
    area: 'كوالالمبور',
    image: '/medical/ijn-main.jpg',
    imageAlt: 'صالة المرضى الدوليين في معهد القلب الوطني IJN',
    blurb:
      'معهد القلب الوطني في ماليزيا: أكثر من 23 ألف إجراء قلبي وأكثر من 4,500 جراحة قلب سنوياً، مع صالة مخصصة للمرضى الدوليين.',
    stats: ['معهد وطني متخصص', 'أكثر من 23 ألف إجراء', '4,500 جراحة سنوياً'],
    href: 'https://ijn.com.my/'
  }
];
