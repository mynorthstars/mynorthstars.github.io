// NorthStar eCommerce product catalogue – the build-time fallback snapshot.
//
// D1 is the source of truth at runtime: the storefront reads GET /api/products
// and only falls back to this list when the API is unreachable. Ids must match
// the Stripe metadata ids (stripe-packages.json) and the stock item ids.
// Regenerate the soy range with: node scripts/generate-catalogue.mjs
// Regenerate the heritage range with: node scripts/generate-heritage-catalogue.mjs

import { HERITAGE_DEPARTMENTS, HERITAGE_PRODUCTS } from './heritageCatalogue';

export interface StoreProduct {
  id: string;
  /** URL-safe product family slug (detail pages use it once D3 lands). */
  slug: string;
  /** Arabic display name. */
  name: string;
  /** English display name. */
  nameEn: string;
  /** Malay display name (falls back to English when empty). */
  nameMs: string;
  category: string;
  tags: string[];
  freeShipping: boolean;
  priceMyr: number;
  /** Stripe payment link. */
  link: string;
  summary: string;
  summaryEn: string;
  summaryMs: string;
}

export const STORE_PRODUCTS: readonly StoreProduct[] = [
  {
    id: 'soya-250',
    slug: 'soya-milk',
    name: 'حليب الصويا – 250 مل',
    nameEn: 'Soy milk – 250 ml',
    nameMs: 'Susu soya – 250 ml',
    category: 'food',
    tags: [],
    freeShipping: false,
    priceMyr: 3,
    link: 'https://buy.stripe.com/6oU4gBcv70RvfoAb6wcjS0K',
    summary: 'حليب صويا طازج 100% نباتي، بدون مواد حافظة.',
    summaryEn: 'Fresh 100% plant-based soy milk, no preservatives.',
    summaryMs: 'Susu soya segar 100% berasaskan tumbuhan, tanpa bahan pengawet.'
  },
  {
    id: 'soya-500',
    slug: 'soya-milk',
    name: 'حليب الصويا – 500 مل',
    nameEn: 'Soy milk – 500 ml',
    nameMs: 'Susu soya – 500 ml',
    category: 'food',
    tags: [],
    freeShipping: false,
    priceMyr: 6,
    link: 'https://buy.stripe.com/4gM00ldzbdEhfoA2A0cjS0L',
    summary: 'حليب صويا طازج 100% نباتي، بدون مواد حافظة.',
    summaryEn: 'Fresh 100% plant-based soy milk, no preservatives.',
    summaryMs: 'Susu soya segar 100% berasaskan tumbuhan, tanpa bahan pengawet.'
  },
  {
    id: 'soya-1000',
    slug: 'soya-milk',
    name: 'حليب الصويا – 1 لتر',
    nameEn: 'Soy milk – 1 litre',
    nameMs: 'Susu soya – 1 liter',
    category: 'food',
    tags: [],
    freeShipping: false,
    priceMyr: 12,
    link: 'https://buy.stripe.com/6oU00l7aNbw94JW8YocjS0M',
    summary: 'حليب صويا طازج 100% نباتي، بدون مواد حافظة.',
    summaryEn: 'Fresh 100% plant-based soy milk, no preservatives.',
    summaryMs: 'Susu soya segar 100% berasaskan tumbuhan, tanpa bahan pengawet.'
  },
  // BEGIN HERITAGE CATALOGUE
  {
    id: 'h-abaya-open',
    slug: 'abaya-open-front',
    name: 'عباية مفتوحة من الأمام',
    nameEn: 'Open-front abaya',
    nameMs: 'Open-front abaya',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 189,
    link: '/products/abaya-open-front/',
    summary: 'عباية نيدا خفيفة مفتوحة من الأمام، تُلبس فوق أي إطلالة، بقصّة واسعة مريحة.',
    summaryEn:
      'Lightweight nida open-front abaya that layers over any outfit, with a relaxed generous cut.',
    summaryMs:
      'Lightweight nida open-front abaya that layers over any outfit, with a relaxed generous cut.'
  },
  {
    id: 'h-abaya-butterfly',
    slug: 'abaya-butterfly',
    name: 'عباية فراشة (أمبريلا)',
    nameEn: 'Butterfly (umbrella) abaya',
    nameMs: 'Butterfly (umbrella) abaya',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 219,
    link: '/products/abaya-butterfly/',
    summary: 'قصّة فراشة واسعة تنسدل كالمظلة، بقماش نيدا فاخر مناسب للمناسبات.',
    summaryEn:
      'Wide butterfly cut that falls like an umbrella, in premium nida for special occasions.',
    summaryMs:
      'Wide butterfly cut that falls like an umbrella, in premium nida for special occasions.'
  },
  {
    id: 'h-abaya-kimono',
    slug: 'abaya-kimono',
    name: 'عباية بقصّة كيمونو',
    nameEn: 'Kimono-cut abaya',
    nameMs: 'Kimono-cut abaya',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 199,
    link: '/products/abaya-kimono/',
    summary: 'كيمونو بأكمام واسعة وحزام خفيف، تنسيق عصري مع حجاب مطابق.',
    summaryEn: 'Kimono cut with wide sleeves and a soft belt for a modern silhouette.',
    summaryMs: 'Kimono cut with wide sleeves and a soft belt for a modern silhouette.'
  },
  {
    id: 'h-abaya-bisht',
    slug: 'abaya-bisht',
    name: 'عباية بشت',
    nameEn: 'Bisht-style abaya',
    nameMs: 'Bisht-style abaya',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 349,
    link: '/products/abaya-bisht/',
    summary: 'عباية بقصّة البشت العربي بأزرار وشرابة ذهبية، فخامة المناسبات الكبرى.',
    summaryEn: 'Bisht-inspired abaya with gold trim and tassel for formal occasions.',
    summaryMs: 'Bisht-inspired abaya with gold trim and tassel for formal occasions.'
  },
  {
    id: 'h-abaya-evening',
    slug: 'abaya-evening-embroidered',
    name: 'عباية سهرة مطرزة',
    nameEn: 'Embroidered evening abaya',
    nameMs: 'Embroidered evening abaya',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 429,
    link: '/products/abaya-evening-embroidered/',
    summary: 'تطريز يدوي على الأكمام والحاشية، بقماش كريب ثقيل لسهرات رمضان والأعراس.',
    summaryEn:
      'Hand-finished embroidery on the sleeves and hem in heavier crepe, for Ramadan and wedding evenings.',
    summaryMs:
      'Hand-finished embroidery on the sleeves and hem in heavier crepe, for Ramadan and wedding evenings.'
  },
  {
    id: 'h-abaya-daily',
    slug: 'abaya-daily-nida',
    name: 'عباية يومية كتان/نيدا',
    nameEn: 'Lightweight daily abaya',
    nameMs: 'Lightweight daily abaya',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 159,
    link: '/products/abaya-daily-nida/',
    summary: 'عباية خفيفة سهلة الكي للاستخدام اليومي، بجيوب داخلية وأكمام عملية.',
    summaryEn: 'Light, easy-care daily abaya with inner pockets and practical sleeves.',
    summaryMs: 'Light, easy-care daily abaya with inner pockets and practical sleeves.'
  },
  {
    id: 'h-inner-slip',
    slug: 'inner-slip-dress',
    name: 'فستان داخلي (سلوب)',
    nameEn: 'Inner slip dress',
    nameMs: 'Inner slip dress',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 89,
    link: '/products/inner-slip-dress/',
    summary: 'فستان داخلي بأكمام طويلة من القطن أو المودال، أساس تحت العباية.',
    summaryEn: 'Long-sleeve inner slip in cotton or modal — the base layer under an abaya.',
    summaryMs: 'Long-sleeve inner slip in cotton or modal — the base layer under an abaya.'
  },
  {
    id: 'h-jalabiya-gulf',
    slug: 'jalabiya-gulf',
    name: 'جلابية خليجية مطرزة',
    nameEn: 'Embroidered Gulf jalabiya',
    nameMs: 'Embroidered Gulf jalabiya',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 229,
    link: '/products/jalabiya-gulf/',
    summary: 'جلابية خليجية بتطريز دقيق عند الصدر والأكمام، مريحة للمنزل والاستقبال.',
    summaryEn:
      'Gulf jalabiya with fine chest and sleeve embroidery, comfortable for home and hosting.',
    summaryMs:
      'Gulf jalabiya with fine chest and sleeve embroidery, comfortable for home and hosting.'
  },
  {
    id: 'h-kaftan-moroccan',
    slug: 'kaftan-moroccan',
    name: 'قفطان مغربي',
    nameEn: 'Moroccan kaftan',
    nameMs: 'Moroccan kaftan',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 299,
    link: '/products/kaftan-moroccan/',
    summary: 'قفطان مغربي بأزرار وسفيفة مطرزة، قطعة تصلح للأعراس والمناسبات.',
    summaryEn:
      'Moroccan kaftan with embroidered buttons and trim, made for weddings and celebrations.',
    summaryMs:
      'Moroccan kaftan with embroidered buttons and trim, made for weddings and celebrations.'
  },
  {
    id: 'h-ramadan-lounge',
    slug: 'ramadan-lounge-dress',
    name: 'فستان رمضان منزلي',
    nameEn: 'Ramadan lounge dress',
    nameMs: 'Ramadan lounge dress',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 149,
    link: '/products/ramadan-lounge-dress/',
    summary: 'فستان واسع بقماش بارد للجلسات الرمضانية، بألوان هادئة.',
    summaryEn: 'Roomy, breathable dress for Ramadan gatherings in calm tones.',
    summaryMs: 'Roomy, breathable dress for Ramadan gatherings in calm tones.'
  },
  {
    id: 'h-house-dress',
    slug: 'belted-house-dress',
    name: 'فستان منزلي بحزام',
    nameEn: 'Belted house dress',
    nameMs: 'Belted house dress',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 139,
    link: '/products/belted-house-dress/',
    summary: 'فستان منزلي بحزام يحدد الخصر، مناسب للاستقبال والزيارات.',
    summaryEn: 'Belted house dress that shapes the waist, smart enough for receiving guests.',
    summaryMs: 'Belted house dress that shapes the waist, smart enough for receiving guests.'
  },
  {
    id: 'h-hijab-chiffon',
    slug: 'chiffon-hijab',
    name: 'طرحة شيفون',
    nameEn: 'Chiffon hijab',
    nameMs: 'Chiffon hijab',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 39,
    link: '/products/chiffon-hijab/',
    summary: 'شيفون خفيف بثبات جيد وسدلة أنيقة، بألوان أساسية وهادئة.',
    summaryEn: 'Light chiffon hijab with good hold and an elegant drape in core and muted colours.',
    summaryMs: 'Light chiffon hijab with good hold and an elegant drape in core and muted colours.'
  },
  {
    id: 'h-hijab-jersey',
    slug: 'jersey-hijab',
    name: 'طرحة جيرسي',
    nameEn: 'Jersey hijab',
    nameMs: 'Jersey hijab',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 35,
    link: '/products/jersey-hijab/',
    summary: 'جيرسي مطاطي لا يحتاج دبابيس، مثالي لليوم الطويل والسفر.',
    summaryEn: 'Stretch jersey hijab that needs no pins — ideal for long days and travel.',
    summaryMs: 'Stretch jersey hijab that needs no pins — ideal for long days and travel.'
  },
  {
    id: 'h-hijab-satin',
    slug: 'silk-satin-hijab',
    name: 'طرحة ساتان حريري',
    nameEn: 'Silk-satin hijab',
    nameMs: 'Silk-satin hijab',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 59,
    link: '/products/silk-satin-hijab/',
    summary: 'لمعة ناعمة ولمسة فاخرة، متوفرة بألوان السهرات والأعراس.',
    summaryEn: 'Soft sheen and a luxurious feel, in evening and wedding colours.',
    summaryMs: 'Soft sheen and a luxurious feel, in evening and wedding colours.'
  },
  {
    id: 'h-shayla',
    slug: 'kuwaiti-shayla',
    name: 'شيلة كويتية عريضة',
    nameEn: 'Kuwaiti wide shayla',
    nameMs: 'Kuwaiti wide shayla',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 69,
    link: '/products/kuwaiti-shayla/',
    summary: 'شيلة عريضة بقماش مطفأ تناسب اللبس الخليجي والمناسبات.',
    summaryEn: 'Wide matte shayla that suits Gulf styling and occasions.',
    summaryMs: 'Wide matte shayla that suits Gulf styling and occasions.'
  },
  {
    id: 'h-khimar-one',
    slug: 'khimar-one-piece',
    name: 'خمار قطعة واحدة',
    nameEn: 'One-piece khimar',
    nameMs: 'One-piece khimar',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 119,
    link: '/products/khimar-one-piece/',
    summary: 'خمار يغطي الرأس والكتفين بقطعة واحدة، بقماش مريح خفيف.',
    summaryEn: 'One-piece khimar covering head and shoulders in a light, comfortable fabric.',
    summaryMs: 'One-piece khimar covering head and shoulders in a light, comfortable fabric.'
  },
  {
    id: 'h-khimar-two',
    slug: 'khimar-two-piece',
    name: 'خمار قطعتين',
    nameEn: 'Two-piece khimar',
    nameMs: 'Two-piece khimar',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 129,
    link: '/products/khimar-two-piece/',
    summary: 'طاقية وخمار منفصلان لسهولة اللبس والتحكم في التغطية.',
    summaryEn: 'Separate cap and khimar for easy wearing and adjustable coverage.',
    summaryMs: 'Separate cap and khimar for easy wearing and adjustable coverage.'
  },
  {
    id: 'h-niqab',
    slug: 'niqab-tie-back',
    name: 'نقاب برباط',
    nameEn: 'Tie-back niqab',
    nameMs: 'Tie-back niqab',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 45,
    link: '/products/niqab-tie-back/',
    summary: 'نقاب برباط خلفي وقماش خفيف مريح للتنفس، قابل للتعديل.',
    summaryEn: 'Tie-back niqab in a light, breathable fabric with an adjustable fit.',
    summaryMs: 'Tie-back niqab in a light, breathable fabric with an adjustable fit.'
  },
  {
    id: 'h-prayer-dress',
    slug: 'prayer-dress-mukena',
    name: 'فستان صلاة (مُكنا/إسدال)',
    nameEn: 'Full-length prayer dress',
    nameMs: 'Full-length prayer dress',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 139,
    link: '/products/prayer-dress-mukena/',
    summary: 'فستان صلاة طويل مع خمار متصل، قماش قطني ساتر ولا يشف.',
    summaryEn: 'Full-length prayer dress with attached khimar in a modest, opaque cotton.',
    summaryMs: 'Full-length prayer dress with attached khimar in a modest, opaque cotton.'
  },
  {
    id: 'h-hijab-pins',
    slug: 'magnetic-hijab-pins',
    name: 'دبابيس حجاب مغناطيسية',
    nameEn: 'Magnetic hijab pins',
    nameMs: 'Magnetic hijab pins',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 25,
    link: '/products/magnetic-hijab-pins/',
    summary: 'أزواج مغناطيسية لا تثقب القماش، آمنة على الشيفون والساتان.',
    summaryEn: 'Magnetic pairs that do not pierce the fabric — safe for chiffon and satin.',
    summaryMs: 'Magnetic pairs that do not pierce the fabric — safe for chiffon and satin.'
  },
  {
    id: 'h-undercap',
    slug: 'cotton-undercap',
    name: 'بونيه قطني تحت الحجاب',
    nameEn: 'Cotton undercap',
    nameMs: 'Cotton undercap',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 19,
    link: '/products/cotton-undercap/',
    summary: 'طاقية قطنية بخط حريري تمنع انزلاق الحجاب وتحافظ على الشعر.',
    summaryEn: 'Cotton undercap with a silk-lined band so the hijab stays put.',
    summaryMs: 'Cotton undercap with a silk-lined band so the hijab stays put.'
  },
  {
    id: 'h-arm-sleeves',
    slug: 'hijab-arm-sleeves',
    name: 'أكمام حجاب',
    nameEn: 'Hijab arm sleeves',
    nameMs: 'Hijab arm sleeves',
    category: 'heritage',
    tags: ['women'],
    freeShipping: false,
    priceMyr: 29,
    link: '/products/hijab-arm-sleeves/',
    summary: 'أكمام منفصلة مرنة تسمح بتغطية الذراعين مع أي ثوب قصير الكم.',
    summaryEn: 'Stretch separate sleeves to add coverage under short-sleeve outfits.',
    summaryMs: 'Stretch separate sleeves to add coverage under short-sleeve outfits.'
  },
  {
    id: 'h-thobe-saudi',
    slug: 'saudi-thobe',
    name: 'ثوب سعودي بياقة',
    nameEn: 'Saudi collared thobe',
    nameMs: 'Saudi collared thobe',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 189,
    link: '/products/saudi-thobe/',
    summary: 'ثوب قطني بياقة كلاسيكية وقصة مستقيمة، مناسب للعمل والمناسبات.',
    summaryEn: 'Cotton thobe with a classic collar and straight cut for work and occasions.',
    summaryMs: 'Cotton thobe with a classic collar and straight cut for work and occasions.'
  },
  {
    id: 'h-kandora',
    slug: 'emirati-kandora',
    name: 'كندورة إماراتية بشرابة',
    nameEn: 'Emirati kandora',
    nameMs: 'Emirati kandora',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 199,
    link: '/products/emirati-kandora/',
    summary: 'كندورة بيضاء بشرابة عند الرقبة وقماش صيفي خفيف.',
    summaryEn: 'White kandora with a neck tassel in a light summer fabric.',
    summaryMs: 'White kandora with a neck tassel in a light summer fabric.'
  },
  {
    id: 'h-dishdasha',
    slug: 'omani-dishdasha',
    name: 'دشداشة عمانية',
    nameEn: 'Omani dishdasha',
    nameMs: 'Omani dishdasha',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 209,
    link: '/products/omani-dishdasha/',
    summary: 'دشداشة عمانية بفتحة رقبة مميزة وشرابة، قماش مريح متين.',
    summaryEn:
      'Omani dishdasha with its distinctive neckline and tassel in a durable, comfortable fabric.',
    summaryMs:
      'Omani dishdasha with its distinctive neckline and tassel in a durable, comfortable fabric.'
  },
  {
    id: 'h-djellaba',
    slug: 'moroccan-djellaba',
    name: 'جلابة مغربية بقبعة',
    nameEn: 'Moroccan djellaba',
    nameMs: 'Moroccan djellaba',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 249,
    link: '/products/moroccan-djellaba/',
    summary: 'جلابة مغربية بقبعة وأزرار تقليدية، مناسبة للشتاء والمناسبات.',
    summaryEn: 'Moroccan djellaba with hood and traditional buttons for winter and celebrations.',
    summaryMs: 'Moroccan djellaba with hood and traditional buttons for winter and celebrations.'
  },
  {
    id: 'h-thobe-summer',
    slug: 'summer-home-thobe',
    name: 'ثوب صيفي قصير الكم',
    nameEn: 'Short-sleeve summer thobe',
    nameMs: 'Short-sleeve summer thobe',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 149,
    link: '/products/summer-home-thobe/',
    summary: 'ثوب منزلي قصير الكم بقماش بارد للطقس الماليزي.',
    summaryEn: 'Short-sleeve home thobe in a cool fabric made for Malaysian weather.',
    summaryMs: 'Short-sleeve home thobe in a cool fabric made for Malaysian weather.'
  },
  {
    id: 'h-bisht',
    slug: 'ceremonial-bisht',
    name: 'بشت رسمي مطرز',
    nameEn: 'Ceremonial bisht',
    nameMs: 'Ceremonial bisht',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 599,
    link: '/products/ceremonial-bisht/',
    summary: 'بشت رسمي بزري ذهبي وحاشية مطرزة، للعزائم والأعراس.',
    summaryEn: 'Ceremonial bisht with gold trim and embroidered edging for formal gatherings.',
    summaryMs: 'Ceremonial bisht with gold trim and embroidered edging for formal gatherings.'
  },
  {
    id: 'h-waistcoat',
    slug: 'sudairi-waistcoat',
    name: 'صدرية سديري مطرزة',
    nameEn: 'Embroidered waistcoat',
    nameMs: 'Embroidered waistcoat',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 179,
    link: '/products/sudairi-waistcoat/',
    summary: 'صدرية مطرزة تُلبس فوق الثوب، بلمسة خليجية أنيقة.',
    summaryEn: 'Embroidered waistcoat worn over a thobe with a refined Gulf touch.',
    summaryMs: 'Embroidered waistcoat worn over a thobe with a refined Gulf touch.'
  },
  {
    id: 'h-farwa',
    slug: 'wool-farwa',
    name: 'فروة صوف شتوية',
    nameEn: 'Winter wool farwa',
    nameMs: 'Winter wool farwa',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 449,
    link: '/products/wool-farwa/',
    summary: 'فروة صوف دافئة بحاشية وجيوب داخلية، للسفر والشتاء.',
    summaryEn: 'Warm wool farwa with trim and inner pockets for travel and winter.',
    summaryMs: 'Warm wool farwa with trim and inner pockets for travel and winter.'
  },
  {
    id: 'h-shemagh',
    slug: 'shemagh-red-white',
    name: 'شماغ أحمر وأبيض',
    nameEn: 'Red & white shemagh',
    nameMs: 'Red & white shemagh',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 45,
    link: '/products/shemagh-red-white/',
    summary: 'شماغ قطني منسوج بنمط كلاسيكي، ثقيل بما يكفي ليثبت.',
    summaryEn: 'Woven cotton shemagh in the classic pattern, heavy enough to hold.',
    summaryMs: 'Woven cotton shemagh in the classic pattern, heavy enough to hold.'
  },
  {
    id: 'h-ghutra',
    slug: 'white-ghutra',
    name: 'غترة بيضاء',
    nameEn: 'White ghutra',
    nameMs: 'White ghutra',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 39,
    link: '/products/white-ghutra/',
    summary: 'غترة بيضاء ناعمة بأطراف مطرزة، تُلبس مع العقال.',
    summaryEn: 'Soft white ghutra with embroidered edges, worn with the agal.',
    summaryMs: 'Soft white ghutra with embroidered edges, worn with the agal.'
  },
  {
    id: 'h-kufi',
    slug: 'embroidered-kufi',
    name: 'كوفية/طاقية مطرزة',
    nameEn: 'Embroidered kufi',
    nameMs: 'Embroidered kufi',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 25,
    link: '/products/embroidered-kufi/',
    summary: 'طاقية مطرزة مبطنة للراحة، للصلاة والمناسبات.',
    summaryEn: 'Lined embroidered kufi for comfort during prayer and gatherings.',
    summaryMs: 'Lined embroidered kufi for comfort during prayer and gatherings.'
  },
  {
    id: 'h-agal',
    slug: 'black-agal',
    name: 'عقال أسود',
    nameEn: 'Black agal',
    nameMs: 'Black agal',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 35,
    link: '/products/black-agal/',
    summary: 'عقال أسود عملي بثبات جيد على الشماغ والغترة.',
    summaryEn: 'Practical black agal that holds the shemagh and ghutra firmly.',
    summaryMs: 'Practical black agal that holds the shemagh and ghutra firmly.'
  },
  {
    id: 'h-sirwal',
    slug: 'cotton-sirwal',
    name: 'سروال قطني أبيض',
    nameEn: 'White cotton sirwal',
    nameMs: 'White cotton sirwal',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 49,
    link: '/products/cotton-sirwal/',
    summary: 'سروال قطني فضفاض بخصر مطاطي، مريح تحت الثوب.',
    summaryEn: 'Loose cotton sirwal with an elastic waist, comfortable under a thobe.',
    summaryMs: 'Loose cotton sirwal with an elastic waist, comfortable under a thobe.'
  },
  {
    id: 'h-fanila',
    slug: 'cotton-fanila',
    name: 'فانيلة قطنية',
    nameEn: 'Cotton undershirt',
    nameMs: 'Cotton undershirt',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 39,
    link: '/products/cotton-fanila/',
    summary: 'فانيلة قطنية مسامية تمتص العرق تحت الثوب.',
    summaryEn: 'Breathable cotton undershirt that absorbs sweat under a thobe.',
    summaryMs: 'Breathable cotton undershirt that absorbs sweat under a thobe.'
  },
  {
    id: 'h-sandals',
    slug: 'leather-arabic-sandals',
    name: 'نعل عربي جلد مخيط يدويًا',
    nameEn: 'Hand-stitched leather Arabic sandals',
    nameMs: 'Hand-stitched leather Arabic sandals',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 159,
    link: '/products/leather-arabic-sandals/',
    summary: 'نعل جلد طبيعي مخيط يدويًا بنعل مريح للمشي الطويل.',
    summaryEn: 'Hand-stitched natural leather sandals with a comfortable sole for long walks.',
    summaryMs: 'Hand-stitched natural leather sandals with a comfortable sole for long walks.'
  },
  {
    id: 'h-khuffain',
    slug: 'leather-prayer-socks',
    name: 'خفّان جلد للصلاة',
    nameEn: 'Leather prayer socks (khuffain)',
    nameMs: 'Leather prayer socks (khuffain)',
    category: 'heritage',
    tags: ['men'],
    freeShipping: false,
    priceMyr: 89,
    link: '/products/leather-prayer-socks/',
    summary: 'خفّان جلد لين فوق الكاحل، يُمسح عليهما في الوضوء.',
    summaryEn: 'Soft leather khuffain above the ankle, wiped over during wudu.',
    summaryMs: 'Soft leather khuffain above the ankle, wiped over during wudu.'
  },
  {
    id: 'h-sujjadah-memory',
    slug: 'memory-foam-sujjadah',
    name: 'سجادة صلاة ميموري فوم',
    nameEn: 'Padded memory-foam sujjadah',
    nameMs: 'Padded memory-foam sujjadah',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 129,
    link: '/products/memory-foam-sujjadah/',
    summary: 'سجادة مبطنة برغوة ذاكرة مريحة للركبتين، ظهر مانع للانزلاق.',
    summaryEn: 'Memory-foam padded sujjadah that cushions the knees, with a non-slip backing.',
    summaryMs: 'Memory-foam padded sujjadah that cushions the knees, with a non-slip backing.'
  },
  {
    id: 'h-sujjadah-velvet',
    slug: 'velvet-embroidered-sujjadah',
    name: 'سجادة صلاة مخملية مطرزة',
    nameEn: 'Velvet embroidered sujjadah',
    nameMs: 'Velvet embroidered sujjadah',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 149,
    link: '/products/velvet-embroidered-sujjadah/',
    summary: 'مخمل فاخر بتطريز ذهبي، هدية مثالية للمناسبات.',
    summaryEn: 'Luxurious velvet with gold embroidery — a classic gift.',
    summaryMs: 'Luxurious velvet with gold embroidery — a classic gift.'
  },
  {
    id: 'h-sujjadah-turkish',
    slug: 'turkish-woven-sujjadah',
    name: 'سجادة صلاة تركية/مدنية',
    nameEn: 'Turkish / Madinah woven sujjadah',
    nameMs: 'Turkish / Madinah woven sujjadah',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 189,
    link: '/products/turkish-woven-sujjadah/',
    summary: 'نسيج كثيف بنقوش تركية أو مدنية، متين ومريح للسجود.',
    summaryEn: 'Dense woven mat with Turkish or Madinah motifs, durable and comfortable in sujud.',
    summaryMs: 'Dense woven mat with Turkish or Madinah motifs, durable and comfortable in sujud.'
  },
  {
    id: 'h-sujjadah-travel',
    slug: 'travel-pocket-sujjadah',
    name: 'سجادة سفر قابلة للطي',
    nameEn: 'Fold-up pocket travel sujjadah',
    nameMs: 'Fold-up pocket travel sujjadah',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 59,
    link: '/products/travel-pocket-sujjadah/',
    summary: 'سجادة خفيفة مقاومة للماء تُطوى في حقيبة صغيرة للمطار والسفر.',
    summaryEn: 'Light, water-resistant mat that folds into a small pouch for travel.',
    summaryMs: 'Light, water-resistant mat that folds into a small pouch for travel.'
  },
  {
    id: 'h-sujjadah-kids',
    slug: 'kids-learning-sujjadah',
    name: 'سجادة تعليمية للأطفال',
    nameEn: "Kids' learning sujjadah",
    nameMs: "Kids' learning sujjadah",
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 69,
    link: '/products/kids-learning-sujjadah/',
    summary: 'سجادة ملوّنة بمواضع السجود والركوع لتعليم الصلاة.',
    summaryEn: 'Colourful mat with marked positions to help children learn the prayer.',
    summaryMs: 'Colourful mat with marked positions to help children learn the prayer.'
  },
  {
    id: 'h-tasbih-wood',
    slug: 'wooden-tasbih',
    name: 'مسبحة خشب (33/99)',
    nameEn: 'Wooden tasbih (33 or 99 beads)',
    nameMs: 'Wooden tasbih (33 or 99 beads)',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 39,
    link: '/products/wooden-tasbih/',
    summary: 'مسبحة خشب صندل أو كوكا طبيعية، متوفرة بـ33 و99 حبة.',
    summaryEn: 'Natural sandalwood or kuka tasbih, available in 33 and 99 beads.',
    summaryMs: 'Natural sandalwood or kuka tasbih, available in 33 and 99 beads.'
  },
  {
    id: 'h-tasbih-stone',
    slug: 'stone-tasbih',
    name: 'مسبحة عقيق/عين النمر',
    nameEn: "Agate / tiger's eye tasbih",
    nameMs: "Agate / tiger's eye tasbih",
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 89,
    link: '/products/stone-tasbih/',
    summary: 'حجر طبيعي بحبات مصقولة وخيط متين، قطعة هدية أنيقة.',
    summaryEn: 'Natural stone beads with a strong thread — an elegant gift piece.',
    summaryMs: 'Natural stone beads with a strong thread — an elegant gift piece.'
  },
  {
    id: 'h-tasbih-digital',
    slug: 'digital-tally-counter',
    name: 'مسبحة رقمية',
    nameEn: 'Digital finger tally counter',
    nameMs: 'Digital finger tally counter',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 19,
    link: '/products/digital-tally-counter/',
    summary: 'عدّاد إلكتروني صغير للذكر، بذاكرة وشاشة واضحة.',
    summaryEn: 'Small electronic dhikr counter with memory and a clear display.',
    summaryMs: 'Small electronic dhikr counter with memory and a clear display.'
  },
  {
    id: 'h-quran-velvet',
    slug: 'velvet-quran',
    name: 'مصحف بغلاف مخملي',
    nameEn: 'Velvet-covered Quran',
    nameMs: 'Velvet-covered Quran',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 99,
    link: '/products/velvet-quran/',
    summary: 'مصحف بخط واضح وغلاف مخملي بسحّاب، حجم مناسب للحمل.',
    summaryEn: 'Clear-script Quran in a zipped velvet cover, a practical carry size.',
    summaryMs: 'Clear-script Quran in a zipped velvet cover, a practical carry size.'
  },
  {
    id: 'h-quran-tajweed',
    slug: 'tajweed-quran',
    name: 'مصحف التجويد الملوّن',
    nameEn: 'Colour-coded tajweed Quran',
    nameMs: 'Colour-coded tajweed Quran',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 79,
    link: '/products/tajweed-quran/',
    summary: 'أحكام التجويد ملوّنة لمساعدة القارئ على التلاوة الصحيحة.',
    summaryEn: 'Tajweed rules colour-coded to support correct recitation.',
    summaryMs: 'Tajweed rules colour-coded to support correct recitation.'
  },
  {
    id: 'h-rehal',
    slug: 'wooden-rehal',
    name: 'حامل مصحف خشبي (رهل)',
    nameEn: 'Wooden Quran stand (rehal)',
    nameMs: 'Wooden Quran stand (rehal)',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 45,
    link: '/products/wooden-rehal/',
    summary: 'رهل خشبي قابل للطي بنقوش بسيطة، ثابت ومريح للتلاوة.',
    summaryEn: 'Folding wooden rehal with simple carving, stable and comfortable for reading.',
    summaryMs: 'Folding wooden rehal with simple carving, stable and comfortable for reading.'
  },
  {
    id: 'h-quran-bag',
    slug: 'quran-carry-bag',
    name: 'حقيبة مصحف بسحّاب',
    nameEn: 'Zip-up Quran bag',
    nameMs: 'Zip-up Quran bag',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 35,
    link: '/products/quran-carry-bag/',
    summary: 'حقيبة مبطنة بسحّاب لحماية المصحف أثناء السفر.',
    summaryEn: 'Padded zip bag that protects the Quran while travelling.',
    summaryMs: 'Padded zip bag that protects the Quran while travelling.'
  },
  {
    id: 'h-kashida',
    slug: 'kashida-shawl',
    name: 'شال كشيدة مطرز',
    nameEn: 'Embroidered kashida shawl',
    nameMs: 'Embroidered kashida shawl',
    category: 'heritage',
    tags: ['prayer'],
    freeShipping: false,
    priceMyr: 169,
    link: '/products/kashida-shawl/',
    summary: 'شال بتطريز كشيدة دقيق، يُلبس للصلاة أو كهدية.',
    summaryEn: 'Shawl with fine kashida embroidery for prayer or gifting.',
    summaryMs: 'Shawl with fine kashida embroidery for prayer or gifting.'
  },
  {
    id: 'h-oud-chips',
    slug: 'agarwood-chips',
    name: 'رقائق عود',
    nameEn: 'Agarwood chips (oud)',
    nameMs: 'Agarwood chips (oud)',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 159,
    link: '/products/agarwood-chips/',
    summary: 'رقائق عود طبيعية برائحة عميقة، تُحرق على الفحم أو المبخرة.',
    summaryEn: 'Natural agarwood chips with a deep scent, burned over charcoal or in a burner.',
    summaryMs: 'Natural agarwood chips with a deep scent, burned over charcoal or in a burner.'
  },
  {
    id: 'h-bakhoor',
    slug: 'bakhoor-tablets',
    name: 'أقراص بخور',
    nameEn: 'Scented bakhoor tablets',
    nameMs: 'Scented bakhoor tablets',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 79,
    link: '/products/bakhoor-tablets/',
    summary: 'أقراص بخور معطرة بخلطة عربية، تكفي جلسة كاملة.',
    summaryEn: 'Bakhoor tablets in an Arabian blend — enough for a full sitting.',
    summaryMs: 'Bakhoor tablets in an Arabian blend — enough for a full sitting.'
  },
  {
    id: 'h-attar',
    slug: 'attar-oil',
    name: 'دهن عود / مخلط خالٍ من الكحول',
    nameEn: 'Alcohol-free attar / mukhallat oil',
    nameMs: 'Alcohol-free attar / mukhallat oil',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 119,
    link: '/products/attar-oil/',
    summary: 'زيت عطري مركّز خالٍ من الكحول، ثبات طويل على الملابس.',
    summaryEn: 'Concentrated alcohol-free perfume oil that lasts on clothing.',
    summaryMs: 'Concentrated alcohol-free perfume oil that lasts on clothing.'
  },
  {
    id: 'h-mabkhara-electric',
    slug: 'electric-mabkhara',
    name: 'مبخرة كهربائية',
    nameEn: 'Electric bakhoor burner',
    nameMs: 'Electric bakhoor burner',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 89,
    link: '/products/electric-mabkhara/',
    summary: 'مبخرة تُقبس بالكهرباء بلا فحم، بتحكم في الحرارة وتوقيت.',
    summaryEn: 'Plug-in burner with no charcoal, with heat control and a timer.',
    summaryMs: 'Plug-in burner with no charcoal, with heat control and a timer.'
  },
  {
    id: 'h-mabkhara-brass',
    slug: 'brass-mabkhara',
    name: 'مبخرة نحاس/سيراميك',
    nameEn: 'Brass / ceramic burner',
    nameMs: 'Brass / ceramic burner',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 139,
    link: '/products/brass-mabkhara/',
    summary: 'مبخرة تقليدية للنحاس أو السيراميك، قطعة ضيافة أنيقة.',
    summaryEn: 'Traditional brass or ceramic burner — an elegant hosting piece.',
    summaryMs: 'Traditional brass or ceramic burner — an elegant hosting piece.'
  },
  {
    id: 'h-charcoal',
    slug: 'charcoal-discs',
    name: 'أقراص فحم',
    nameEn: 'Charcoal discs',
    nameMs: 'Charcoal discs',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 15,
    link: '/products/charcoal-discs/',
    summary: 'أقراص فحم سريعة الاشتعال بلا رائحة للبخور.',
    summaryEn: 'Quick-light, odourless charcoal discs for bakhoor.',
    summaryMs: 'Quick-light, odourless charcoal discs for bakhoor.'
  },
  {
    id: 'h-miswak',
    slug: 'miswak-travel-case',
    name: 'مسواك (بيلو) مع علبة',
    nameEn: 'Miswak with travel case',
    nameMs: 'Miswak with travel case',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 12,
    link: '/products/miswak-travel-case/',
    summary: 'مسواك طبيعي مغلف بعلبة بلاستيكية للسفر والاستخدام اليومي.',
    summaryEn: 'Natural miswak with a travel case for daily use.',
    summaryMs: 'Natural miswak with a travel case for daily use.'
  },
  {
    id: 'h-sidr',
    slug: 'sidr-leaf-powder',
    name: 'مسحوق ورق السدر',
    nameEn: 'Pure sidr leaf powder',
    nameMs: 'Pure sidr leaf powder',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 39,
    link: '/products/sidr-leaf-powder/',
    summary: 'سدر مطحون ناعم للاستخدام التقليدي في العناية بالشعر والجسم.',
    summaryEn: 'Finely milled sidr for traditional hair and body care.',
    summaryMs: 'Finely milled sidr for traditional hair and body care.'
  },
  {
    id: 'h-henna',
    slug: 'yemeni-moroccan-henna',
    name: 'حناء يمنية/مغربية',
    nameEn: 'Yemeni / Moroccan henna',
    nameMs: 'Yemeni / Moroccan henna',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 29,
    link: '/products/yemeni-moroccan-henna/',
    summary: 'حناء ناعمة بألوان طبيعية، متوفرة كمسحوق أو أقماع جاهزة.',
    summaryEn: 'Fine henna in natural tones, available as powder or ready cones.',
    summaryMs: 'Fine henna in natural tones, available as powder or ready cones.'
  },
  {
    id: 'h-black-seed',
    slug: 'black-seed-oil',
    name: 'زيت الحبة السوداء',
    nameEn: 'Black seed oil',
    nameMs: 'Black seed oil',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 49,
    link: '/products/black-seed-oil/',
    summary: 'زيت حبة سوداء معصور على البارد، للاستخدام الغذائي والجسمي.',
    summaryEn: 'Cold-pressed black seed oil for food and body use.',
    summaryMs: 'Cold-pressed black seed oil for food and body use.'
  },
  {
    id: 'h-kohl',
    slug: 'ithmid-kohl',
    name: 'كحل إثمد مع مِرود نحاسي',
    nameEn: 'Ithmid kohl with brass applicator',
    nameMs: 'Ithmid kohl with brass applicator',
    category: 'heritage',
    tags: ['home'],
    freeShipping: false,
    priceMyr: 35,
    link: '/products/ithmid-kohl/',
    summary: 'كحل إثمد تقليدي ناعم مع مِرود نحاسي.',
    summaryEn: 'Traditional fine ithmid kohl with a brass applicator.',
    summaryMs: 'Traditional fine ithmid kohl with a brass applicator.'
  },
  {
    id: 'h-kids-thobe',
    slug: 'kids-thobe-kufi',
    name: 'ثوب أطفال مع كوفية',
    nameEn: "Kids' thobe with matching kufi",
    nameMs: "Kids' thobe with matching kufi",
    category: 'heritage',
    tags: ['kids'],
    freeShipping: false,
    priceMyr: 129,
    link: '/products/kids-thobe-kufi/',
    summary: 'ثوب أطفال قطني مع كوفية مطابقة، مناسب للعيد والجمعة.',
    summaryEn: "Cotton kids' thobe with a matching kufi for Eid and Fridays.",
    summaryMs: "Cotton kids' thobe with a matching kufi for Eid and Fridays."
  },
  {
    id: 'h-kids-abaya',
    slug: 'kids-ruffle-abaya',
    name: 'عباية أطفال بكشكشة',
    nameEn: "Girls' ruffle abaya",
    nameMs: "Girls' ruffle abaya",
    category: 'heritage',
    tags: ['kids'],
    freeShipping: false,
    priceMyr: 119,
    link: '/products/kids-ruffle-abaya/',
    summary: 'عباية أطفال بكشكشة خفيفة وأزرار أمامية سهلة.',
    summaryEn: 'Light ruffle abaya for girls with easy front buttons.',
    summaryMs: 'Light ruffle abaya for girls with easy front buttons.'
  },
  {
    id: 'h-kids-hijab',
    slug: 'kids-instant-hijab',
    name: 'حجاب جاهز للأطفال',
    nameEn: 'Pull-on instant hijab',
    nameMs: 'Pull-on instant hijab',
    category: 'heritage',
    tags: ['kids'],
    freeShipping: false,
    priceMyr: 29,
    link: '/products/kids-instant-hijab/',
    summary: 'حجاب جاهز يُلبس بثانية، مريح لطالبات المدارس.',
    summaryEn: 'Instant pull-on hijab, comfortable for schoolgirls.',
    summaryMs: 'Instant pull-on hijab, comfortable for schoolgirls.'
  },
  {
    id: 'h-eid-set',
    slug: 'eid-outfit-set',
    name: 'طقم العيد',
    nameEn: 'Eid outfit set',
    nameMs: 'Eid outfit set',
    category: 'heritage',
    tags: ['kids'],
    freeShipping: false,
    priceMyr: 159,
    link: '/products/eid-outfit-set/',
    summary: 'طقم كامل للعيد: ثوب أو عباية مع إكسسوار مطابق.',
    summaryEn: 'Complete Eid set: thobe or abaya with a matching accessory.',
    summaryMs: 'Complete Eid set: thobe or abaya with a matching accessory.'
  },
  {
    id: 'h-gift-ramadan',
    slug: 'ramadan-gift-box',
    name: 'صندوق هدايا رمضان',
    nameEn: 'Ramadan gift box',
    nameMs: 'Ramadan gift box',
    category: 'heritage',
    tags: ['kids'],
    freeShipping: false,
    priceMyr: 249,
    link: '/products/ramadan-gift-box/',
    summary: 'سجادة مبطنة، مسبحة، مصحف جيب، وعطر صغير في صندوق أنيق.',
    summaryEn: 'Padded sujjadah, tasbih, pocket Quran and a small attar in a gift box.',
    summaryMs: 'Padded sujjadah, tasbih, pocket Quran and a small attar in a gift box.'
  },
  {
    id: 'h-gift-eid',
    slug: 'eid-gift-box',
    name: 'صندوق هدايا العيد',
    nameEn: 'Eid gift box',
    nameMs: 'Eid gift box',
    category: 'heritage',
    tags: ['kids'],
    freeShipping: false,
    priceMyr: 279,
    link: '/products/eid-gift-box/',
    summary: 'مجموعة العيد: مصحف، مسبحة، بخور وعطر في تغليف فاخر.',
    summaryEn: 'Eid bundle: Quran, tasbih, bakhoor and attar in premium packaging.',
    summaryMs: 'Eid bundle: Quran, tasbih, bakhoor and attar in premium packaging.'
  },
  {
    id: 'h-gift-umrah',
    slug: 'umrah-hajj-box',
    name: 'حزمة العمرة والحج',
    nameEn: 'Umrah / Hajj box',
    nameMs: 'Umrah / Hajj box',
    category: 'heritage',
    tags: ['kids'],
    freeShipping: false,
    priceMyr: 299,
    link: '/products/umrah-hajj-box/',
    summary: 'إحرام أو سجادة سفر، مسواك، حقيبة أحذية، ومصحف صغير.',
    summaryEn: 'Ihram or travel mat, miswak, shoe bag and a small Quran.',
    summaryMs: 'Ihram or travel mat, miswak, shoe bag and a small Quran.'
  },
  {
    id: 'h-gift-wedding',
    slug: 'wedding-gift-box',
    name: 'صندوق هدايا الزفاف',
    nameEn: 'Wedding gift box',
    nameMs: 'Wedding gift box',
    category: 'heritage',
    tags: ['kids'],
    freeShipping: false,
    priceMyr: 399,
    link: '/products/wedding-gift-box/',
    summary: 'سجادة مخملية مطرزة، مبخرة صغيرة، عطر عود، وبطاقة تهنئة مخصصة.',
    summaryEn: 'Embroidered velvet sujjadah, mini burner, oud attar and a custom card.',
    summaryMs: 'Embroidered velvet sujjadah, mini burner, oud attar and a custom card.'
  }
  // END HERITAGE CATALOGUE
];

/** One line per product for the assistant's system prompt. */
const CORE_PRODUCTS = STORE_PRODUCTS.filter((product) => product.category !== 'heritage');

export function storeProductsPrompt(locale: 'ar' | 'en' = 'ar'): string {
  // Heritage products are summarised separately so the prompt stays small.
  return CORE_PRODUCTS.map((p) =>
    locale === 'ar'
      ? `- ${p.name} | ${p.priceMyr} RM | ${p.link}`
      : `- ${p.nameEn} | ${p.priceMyr} RM | ${p.link}`
  ).join('\n');
}

/** "Soy milk – 250 ml (3 RM), …" for prompt examples. */
export function storeProductsShort(locale: 'ar' | 'en' = 'ar'): string {
  const separator = locale === 'ar' ? '، ' : ', ';
  return CORE_PRODUCTS.map((p) =>
    locale === 'ar' ? `${p.name} (${p.priceMyr} RM)` : `${p.nameEn} (${p.priceMyr} RM)`
  ).join(separator);
}

/** One bullet line per product, e.g. "• Soy milk – 250 ml: 3 RM". */
export function storeProductsLines(locale: 'ar' | 'en' = 'ar'): string[] {
  return CORE_PRODUCTS.map((p) =>
    locale === 'ar' ? `• ${p.name}: ${p.priceMyr} RM` : `• ${p.nameEn}: ${p.priceMyr} RM`
  );
}

/** One summary line for the Arabian Heritage & Lifestyle Store. */
export function heritageStorePrompt(locale: 'ar' | 'en' = 'ar'): string {
  const departments = HERITAGE_DEPARTMENTS.map((department) =>
    locale === 'ar' ? department.nameAr : department.nameEn
  ).join(locale === 'ar' ? '، ' : ', ');
  const prices = HERITAGE_PRODUCTS.map((product) => product.priceMyr);
  const lowest = prices.length ? Math.min(...prices) : 0;
  return locale === 'ar'
    ? `متجر التراث والحياة العربية (/ecommerce/heritage/): ${HERITAGE_PRODUCTS.length} قطعة في أقسام ${departments}. الأسعار تبدأ من ${lowest} ر.م، وتُجهَّز عند الطلب وتُشحن داخل ماليزيا.`
    : `Arabian Heritage & Lifestyle Store (/ecommerce/heritage/): ${HERITAGE_PRODUCTS.length} items across ${departments}. Prices from ${lowest} MYR, made to order and shipped within Malaysia.`;
}

/** One-line pitch for the store range (from the first product's summary). */
export function storePitch(locale: 'ar' | 'en' = 'ar'): string {
  const first = STORE_PRODUCTS[0];
  if (!first) return '';
  return locale === 'ar' ? first.summary : first.summaryEn;
}

/**
 * Store products mentioned in a text. "soya"/"صويا" matches the whole soy range
 * so a vague "buy soya" still offers every size.
 */
export function findStoreProductsInText(text: string): StoreProduct[] {
  if (!text) return [];
  const haystack = text.toLowerCase();
  const named = STORE_PRODUCTS.filter(
    (p) =>
      haystack.includes(p.name.toLowerCase()) ||
      haystack.includes(p.nameEn.toLowerCase()) ||
      (p.nameMs && haystack.includes(p.nameMs.toLowerCase()))
  );
  if (named.length) return named;
  return /(soya|soy|صويا|susu)/i.test(text) ? [...CORE_PRODUCTS] : [];
}
