import type { Article, L10n, Offer } from './types';

const L = (ar: string, en: string, ms: string): L10n => ({ ar, en, ms });

export const ARTICLES: readonly Article[] = [
  {
    slug: 'best-time-to-visit-malaysia',
    title: L(
      'أفضل وقت لزيارة ماليزيا: دليل شامل',
      'Best time to visit Malaysia: a complete guide',
      'Masa terbaik melawat Malaysia: panduan lengkap'
    ),
    excerpt: L(
      'متى تسافر إلى ماليزيا؟ مواسم الأمطار، العطل المدرسية، وذروة الأسعار — كل ما تحتاج معرفته.',
      'When should you travel to Malaysia? Rainy seasons, school holidays and price peaks — all you need to know.',
      'Bilakah masa terbaik ke Malaysia? Musim hujan, cuti sekolah dan puncak harga — semua yang perlu anda tahu.'
    ),
    date: '2026-12-01',
    readingMinutes: 5,
    cover: '/travel/dest-kl.jpg',
    tag: L('نصائح السفر', 'Travel tips', 'Tip perjalanan'),
    sections: [
      {
        heading: L('لمحة عامة عن المناخ', 'Climate overview', 'Gambaran iklim'),
        body: L(
          'ماليزيا استوائية بطقس دافئ (27–33°م) على مدار السنة، لكن الأمطار تتوزع بين السواحل الغربية والشرقية. أفضل وقت للشواطئ في لنكاوي وبينانج هو ديسمبر–مارس، بينما تبقى كوالالمبور مناسبة معظم العام.',
          'Malaysia is tropical and warm (27–33°C) all year, but rainfall patterns differ between the west and east coasts. December–March is best for the beaches of Langkawi and Penang, while Kuala Lumpur works most of the year.',
          'Malaysia beriklim tropika dan panas (27–33°C) sepanjang tahun, tetapi taburan hujan berbeza antara pantai barat dan timur. Disember–Mac terbaik untuk pantai Langkawi dan Penang, manakala Kuala Lumpur sesuai hampir sepanjang tahun.'
        )
      },
      {
        heading: L(
          'موسم الذروة وأثره على الأسعار',
          'Peak season and prices',
          'Musim puncak dan harga'
        ),
        body: L(
          'ارتفعت الأسعار خلال رأس السنة وعيد الفطر وعطلة المدارس في ماليزيا. إن أردتم توفيرًا، اختاروا مايو–يونيو أو سبتمبر–أكتوبر وتجنبوا الإجازات المزدحمة.',
          'Prices peak over New Year, Eid and Malaysian school holidays. For savings, consider May–June or September–October and avoid the busiest holiday weeks.',
          'Harga memuncak pada Tahun Baru, Aidilfitri dan cuti sekolah Malaysia. Untuk jimat, pilih Mei–Jun atau September–Oktober dan elakkan minggu cuti tersibuk.'
        )
      },
      {
        heading: L(
          'أفضل وقت حسب الوجهة',
          'Best time by destination',
          'Masa terbaik mengikut destinasi'
        ),
        body: L(
          'كوالالمبور: أي وقت. لنكاوي وبينانج: ديسمبر–مارس. كاميرون هايلاند وجنتنج: منعشة طوال العام. كوتا كينابالو: يناير–أبريل للأنشطة البحرية وتسلق الجبل.',
          'Kuala Lumpur: any time. Langkawi & Penang: December–March. Cameron Highlands & Genting: cool year-round. Kota Kinabalu: January–April for sea activities and the mountain.',
          'Kuala Lumpur: bila-bila masa. Langkawi & Penang: Disember–Mac. Cameron Highlands & Genting: sejuk sepanjang tahun. Kota Kinabalu: Januari–April untuk aktiviti laut dan pendakian.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل العام كله مناسب لزيارة ماليزيا؟',
          'Is Malaysia good to visit all year?',
          'Adakah Malaysia sesuai dilawati sepanjang tahun?'
        ),
        a: L(
          'نعم، لكن الشواطئ والألعاب الخارجية أفضل خارج موسم الأمطار الغزيرة.',
          'Yes, but beaches and outdoor activities are better outside the heavy rain season.',
          'Ya, tetapi pantai dan aktiviti luar lebih baik di luar musim hujan lebat.'
        )
      }
    ]
  },
  {
    slug: 'halal-food-guide-malaysia',
    title: L(
      'دليل الطعام الحلال في ماليزيا',
      'Malaysia halal food guide',
      'Panduan makanan halal Malaysia'
    ),
    excerpt: L(
      'أين تأكل حلال بأمان في كوالالمبور وبينانج ولنكاوي؟ أفضل المناطق والوجبات.',
      'Where to eat halal safely in Kuala Lumpur, Penang and Langkawi — the best areas and dishes.',
      'Di mana untuk makan halal dengan selamat di Kuala Lumpur, Penang dan Langkawi — kawasan dan hidangan terbaik.'
    ),
    date: '2026-11-18',
    readingMinutes: 4,
    cover: '/ecommerce/food.webp',
    tag: L('طعام حلال', 'Halal food', 'Makanan halal'),
    sections: [
      {
        heading: L(
          'شارع العرب في كوالالمبور',
          'Arab Street in Kuala Lumpur',
          'Jalan Arab di Kuala Lumpur'
        ),
        body: L(
          'منطقة بوكيت بينتانج تضم عشرات المطاعم العربية (مندي، شاورما، مشاوي) ومقاهي حلال. تبدأ الحركة بعد المغرب وتبقى مفتوحة حتى وقت متأخر.',
          'Bukit Bintang’s Arab Street has dozens of Arabic restaurants (mandi, shawarma, grills) and halal cafés. It comes alive after Maghrib and stays open late.',
          'Jalan Arab di Bukit Bintang mempunyai puluhan restoran Arab (mandi, shawarma, panggang) dan kafe halal. Ia meriah selepas Maghrib dan dibuka lewat malam.'
        )
      },
      {
        heading: L(
          'مطاعم محلية حلال 100%',
          '100% halal local restaurants',
          'Restoran tempatan 100% halal'
        ),
        body: L(
          'ابحثوا عن شعار Halal Malaysia الرسمي على واجهة المطعم، أو اختاروا مطاعم يملكها مسلمون مثل مطاعم الملايو والهندية المسلمة.',
          'Look for the official Halal Malaysia logo on the storefront, or choose Muslim-owned Malay and Indian-Muslim restaurants.',
          'Cari logo rasmi Halal Malaysia di hadapan kedai, atau pilih restoran milik Muslim seperti restoran Melayu dan India Muslim.'
        )
      },
      {
        heading: L('في بينانج ولنكاوي', 'In Penang and Langkawi', 'Di Penang dan Langkawi'),
        body: L(
          'بينانج تشتهر بمطاعم ناسي كاندار والمأكولات الحلال في جورج تاون، ولنكاوي فيها مطاعم حلال على الشاطئ وأسواق ليلية متنوعة.',
          'Penang is famous for nasi kandar and halal food in George Town; Langkawi has halal beach restaurants and night markets.',
          'Penang terkenal dengan nasi kandar dan makanan halal di George Town; Langkawi mempunyai restoran halal di pantai dan pasar malam.'
        )
      }
    ]
  },
  {
    slug: 'langkawi-honeymoon-guide',
    title: L('دليل شهر العسل في لنكاوي', 'Langkawi honeymoon guide', 'Panduan bulan madu Langkawi'),
    excerpt: L(
      'أفضل المنتجعات، الأنشطة الرومانسية، ونصائح لتجربة لا تُنسى.',
      'The best resorts, romantic activities and tips for an unforgettable trip.',
      'Resort terbaik, aktiviti romantik dan tip untuk percutian yang tidak terlupakan.'
    ),
    date: '2026-11-02',
    readingMinutes: 6,
    cover: '/travel/dest-langkawi.jpg',
    tag: L('شهر العسل', 'Honeymoon', 'Bulan madu'),
    sections: [
      {
        heading: L(
          'أفضل وقت ومدة الإقامة',
          'Best time and how long',
          'Masa terbaik dan tempoh tinggal'
        ),
        body: L(
          'ديسمبر–مارس هو الموسم الأفضل للشواطئ. خمس ليالٍ تكفي للاستمتاع بالشاطئ والتلفريك وجولة الجزر.',
          'December–March is the best beach season. Five nights is enough for the beach, cable car and island hopping.',
          'Disember–Mac ialah musim pantai terbaik. Lima malam cukup untuk pantai, kereta kabel dan pulau berdekatan.'
        )
      },
      {
        heading: L('أفكار رومانسية', 'Romantic ideas', 'Idea romantik'),
        body: L(
          'عشاء على الشاطئ، جولة غروب في القارب، جلسة تصوير عند جسر السماء، وسبا للزوجين — كلها يمكن ترتيبها مسبقًا.',
          'Beach dinner, a sunset boat cruise, a photo session at the Sky Bridge and a couples’ spa — all can be arranged in advance.',
          'Makan malam di pantai, pelayaran matahari terbenam, sesi foto di Sky Bridge dan spa pasangan — semua boleh diatur lebih awal.'
        )
      }
    ]
  },
  {
    slug: 'kuala-lumpur-family-itinerary',
    title: L(
      'برنامج عائلي في كوالالمبور لمدة 5 أيام',
      '5-day Kuala Lumpur family itinerary',
      'Itinerari keluarga Kuala Lumpur 5 hari'
    ),
    excerpt: L(
      'خطة عملية تجمع أهم المعالم والأنشطة العائلية مع وقت للراحة والتسوق.',
      'A practical plan covering the top sights and family activities with time to rest and shop.',
      'Pelan praktikal meliputi tarikan utama dan aktiviti keluarga dengan masa untuk berehat dan membeli-belah.'
    ),
    date: '2026-10-12',
    readingMinutes: 7,
    cover: '/travel/dest-kl.jpg',
    tag: L('برامج', 'Itineraries', 'Itinerari'),
    sections: [
      {
        heading: L(
          'اليوم الأول: الوصول والراحة',
          'Day 1: arrival and rest',
          'Hari 1: ketibaan dan rehat'
        ),
        body: L(
          'الاستقبال في المطار والنقل إلى الفندق في بوكيت بينتانج أو KLCC، ثم جولة مسائية قصيرة حول أبراج بتروناس ونافورة KLCC.',
          'Airport pickup and transfer to a Bukit Bintang or KLCC hotel, then a short evening walk around the Petronas Towers and the KLCC fountains.',
          'Sambutan lapangan terbang dan pemindahan ke hotel Bukit Bintang atau KLCC, kemudian berjalan petang di sekitar Menara Petronas dan air pancut KLCC.'
        )
      },
      {
        heading: L(
          'اليوم الثاني: المعالم الرئيسية',
          'Day 2: the main sights',
          'Hari 2: tarikan utama'
        ),
        body: L(
          'جولة المدينة: برج KL، ميدان مرديكا، مسجد جامع، وشارع العرب للغداء. المساء للتسوق في بافيليون.',
          'City tour: KL Tower, Merdeka Square, Jamek Mosque and lunch on Arab Street. Evening shopping at Pavilion.',
          'Lawatan bandar: Menara KL, Dataran Merdeka, Masjid Jamek dan makan tengah hari di Jalan Arab. Membeli-belah petang di Pavilion.'
        )
      },
      {
        heading: L(
          'اليوم الثالث: باتو كايفز وجنتنج',
          'Day 3: Batu Caves and Genting',
          'Hari 3: Batu Caves dan Genting'
        ),
        body: L(
          'صباحًا: كهوف باتو. ثم الذهاب إلى جنتنج هايلاند بالتلفريك والاستمتاع بمدينة الألعاب.',
          'Morning at Batu Caves, then off to Genting Highlands by cable car for the theme parks.',
          'Pagi di Batu Caves, kemudian ke Genting Highlands dengan kereta kabel untuk taman tema.'
        )
      },
      {
        heading: L(
          'اليوم الرابع: يوم حر أو جولة إضافية',
          'Day 4: free day or an optional tour',
          'Hari 4: hari bebas atau lawatan tambahan'
        ),
        body: L(
          'يوم حر للتسوق في سوريا KLCC وميد فالي، أو جولة إلى مولاكا التاريخية لمن يحب.',
          'A free day for Suria KLCC and Mid Valley shopping, or a day trip to historic Malacca.',
          'Hari bebas untuk membeli-belah di Suria KLCC dan Mid Valley, atau lawatan ke Melaka bersejarah.'
        )
      },
      {
        heading: L('اليوم الخامس: المغادرة', 'Day 5: departure', 'Hari 5: berlepas'),
        body: L(
          'فطور، تسوق أخير، ثم النقل الخاص إلى المطار مع مساعدتنا حتى باب المغادرة.',
          'Breakfast, last-minute shopping, then the private transfer to the airport.',
          'Sarapan, membeli-belah terakhir, kemudian pemindahan persendirian ke lapangan terbang.'
        )
      }
    ]
  },
  {
    slug: 'malaysia-visa-guidance',
    title: L(
      'تأشيرة ماليزيا: إرشادات للمسافرين العرب',
      'Malaysia visa guidance for Arab travellers',
      'Panduan visa Malaysia untuk pelancong Arab'
    ),
    excerpt: L(
      'إعفاءات الخليجيين، متطلبات التأشيرة الإلكترونية، ونصائح قبل التقديم.',
      'Gulf exemptions, eVisa requirements and tips before applying.',
      'Pengecualian Teluk, syarat eVisa dan tip sebelum memohon.'
    ),
    date: '2026-09-25',
    readingMinutes: 4,
    cover: '/travel/hero-kl.jpg',
    tag: L('تأشيرات', 'Visas', 'Visa'),
    sections: [
      {
        heading: L('الإعفاءات والقيود', 'Exemptions and rules', 'Pengecualian dan peraturan'),
        body: L(
          'معظم مواطني مجلس التعاون الخليجي يدخلون ماليزيا بدون تأشيرة لمدة تصل إلى 90 يومًا. بعض الجنسيات الأخرى تحتاج تأشيرة إلكترونية eVisa أو Visa on Arrival — تحققوا دائمًا من أحدث الشروط عبر السفارة الماليزية.',
          'Most GCC citizens enter Malaysia visa-free for up to 90 days. Other nationalities may need an eVisa or visa on arrival — always confirm the latest rules with the Malaysian embassy.',
          'Kebanyakan warganegara GCC masuk ke Malaysia tanpa visa sehingga 90 hari. Warganegara lain mungkin memerlukan eVisa atau visa on arrival — sentiasa sahkan peraturan terkini dengan kedutaan Malaysia.'
        )
      },
      {
        heading: L('متطلبات التأشيرة الإلكترونية', 'eVisa requirements', 'Syarat eVisa'),
        body: L(
          'صورة جواز سفر، صورة شخصية، حجز فندقي، تذكرة ذهاب وعودة، وإثبات مالي — تُقدم عبر البوابة الرسمية قبل السفر بوقت كافٍ.',
          'Passport scan, photo, hotel booking, return ticket and proof of funds — apply on the official portal well before travel.',
          'Imbasan pasport, foto, tempahan hotel, tiket balik dan bukti kewangan — mohon di portal rasmi jauh sebelum perjalanan.'
        )
      }
    ]
  },
  {
    slug: 'thailand-halal-travel',
    title: L(
      'السفر الحلال إلى تايلاند: بانكوك وبوكيت',
      'Halal travel to Thailand: Bangkok and Phuket',
      'Perjalanan halal ke Thailand: Bangkok dan Phuket'
    ),
    excerpt: L(
      'أفضل الأحياء الحلال، المطاعم، والأنشطة العائلية في تايلاند.',
      'The best halal neighbourhoods, restaurants and family activities in Thailand.',
      'Kawasan halal terbaik, restoran dan aktiviti keluarga di Thailand.'
    ),
    date: '2026-08-30',
    readingMinutes: 5,
    cover: '/travel/dest-penang.jpg',
    tag: L('تايلاند', 'Thailand', 'Thailand'),
    sections: [
      {
        heading: L(
          'أحياء ومطاعم حلال',
          'Halal neighbourhoods and restaurants',
          'Kawasan dan restoran halal'
        ),
        body: L(
          'في بانكوك، تتركز المطاعم الحلال حول مسجد هارون والمناطق القريبة من سيام. في بوكيت، توجد مطاعم حلال في باتونغ وكامالا وعلى الشواطئ.',
          'In Bangkok, halal restaurants cluster around Haroon Mosque and near Siam. In Phuket, halal restaurants can be found in Patong, Kamala and along the beaches.',
          'Di Bangkok, restoran halal tertumpu di sekitar Masjid Haroon dan berhampiran Siam. Di Phuket, restoran halal terdapat di Patong, Kamala dan sepanjang pantai.'
        )
      },
      {
        heading: L('نصائح للعائلات', 'Family tips', 'Tip untuk keluarga'),
        body: L(
          'احملوا معكم خريطة المطاعم الحلال، واختاروا الفنادق القريبة من المجمعات التجارية لتسهيل التنقل.',
          'Save a map of halal restaurants and pick hotels close to shopping complexes for easy transport.',
          'Simpan peta restoran halal dan pilih hotel berhampiran pusat beli-belah untuk pergerakan mudah.'
        )
      }
    ]
  }
];

export const OFFERS: readonly Offer[] = [
  {
    slug: 'malaysia-family-7-nights',
    country: 'malaysia',
    title: L(
      'عرض ماليزيا العائلي – 8 أيام / 7 ليالٍ',
      'Malaysia family offer – 8 days / 7 nights',
      'Tawaran keluarga Malaysia – 8 hari / 7 malam'
    ),
    nights: 7,
    priceFrom: 4900,
    description: L(
      'سيلانجور وبينانج وكوالالمبور مع فنادق عائلية وسائق خاص وجولات مختارة — عرض مثالي لأول زيارة.',
      'Selangor, Penang and Kuala Lumpur with family hotels, a private driver and selected tours — ideal for a first visit.',
      'Selangor, Penang dan Kuala Lumpur dengan hotel keluarga, pemandu persendirian dan lawatan terpilih — sesuai untuk lawatan pertama.'
    ),
    includes: [
      L('طيران', 'Flights', 'Penerbangan'),
      L('فنادق عائلية', 'Family hotels', 'Hotel keluarga'),
      L('سائق خاص وجولات', 'Private driver and tours', 'Pemandu persendirian dan lawatan'),
      L('استقبال من المطار', 'Airport pickup', 'Sambutan lapangan terbang')
    ],
    image: '/travel/dest-kl.jpg',
    packageId: 'malaysia-0',
    badge: L('الأكثر حجزًا', 'Best seller', 'Paling laris')
  },
  {
    slug: 'malaysia-honeymoon-langkawi',
    country: 'malaysia',
    title: L(
      'شهر العسل في لنكاوي – 8 أيام / 7 ليالٍ',
      'Langkawi honeymoon – 8 days / 7 nights',
      'Bulan madu Langkawi – 8 hari / 7 malam'
    ),
    nights: 7,
    priceFrom: 5900,
    description: L(
      'سيلانجور ولنكاوي وكوالالمبور: منتجع على الشاطئ، جولات رومانسية، وسيارة خاصة.',
      'Selangor, Langkawi and Kuala Lumpur: beach resort, romantic tours and a private car.',
      'Selangor, Langkawi dan Kuala Lumpur: resort pantai, lawatan romantik dan kereta persendirian.'
    ),
    includes: [
      L('طيران', 'Flights', 'Penerbangan'),
      L('منتجع شاطئي', 'Beach resort', 'Resort pantai'),
      L('سائق خاص وجولات', 'Private driver and tours', 'Pemandu persendirian dan lawatan')
    ],
    image: '/travel/dest-langkawi.jpg',
    packageId: 'malaysia-1',
    badge: L('شهر عسل', 'Honeymoon', 'Bulan madu')
  },
  {
    slug: 'malaysia-comprehensive-9-nights',
    country: 'malaysia',
    title: L(
      'الباقة الشاملة – 10 أيام / 9 ليالٍ',
      'The comprehensive package – 10 days / 9 nights',
      'Pakej lengkap – 10 hari / 9 malam'
    ),
    nights: 9,
    priceFrom: 7900,
    description: L(
      'سيلانجور ولنكاوي وبينانج وكوالالمبور — أوسع برنامج لاستكشاف ماليزيا.',
      'Selangor, Langkawi, Penang and Kuala Lumpur — our widest Malaysia programme.',
      'Selangor, Langkawi, Penang dan Kuala Lumpur — program Malaysia paling luas.'
    ),
    includes: [
      L('طيران', 'Flights', 'Penerbangan'),
      L('فنادق', 'Hotels', 'Hotel'),
      L('جولات يومية', 'Daily tours', 'Lawatan harian'),
      L('سائق خاص', 'Private driver', 'Pemandu persendirian')
    ],
    image: '/travel/dest-penang.jpg',
    packageId: 'malaysia-2',
    badge: L('شامل', 'All-inclusive', 'Semua termasuk')
  },
  {
    slug: 'thailand-family-7-nights',
    country: 'thailand',
    title: L(
      'تايلاند للعائلة – 8 أيام / 7 ليالٍ',
      'Thailand for families – 8 days / 7 nights',
      'Thailand untuk keluarga – 8 hari / 7 malam'
    ),
    nights: 7,
    priceFrom: 5199,
    description: L(
      'بانكوك وبوكيت مع جولات مختارة وفنادق مناسبة للعائلات.',
      'Bangkok and Phuket with selected tours and family-friendly hotels.',
      'Bangkok dan Phuket dengan lawatan terpilih dan hotel mesra keluarga.'
    ),
    includes: [
      L('طيران', 'Flights', 'Penerbangan'),
      L('فنادق', 'Hotels', 'Hotel'),
      L('جولات', 'Tours', 'Lawatan')
    ],
    image: '/travel/dest-penang.jpg',
    packageId: 'thailand-0'
  },
  {
    slug: 'indonesia-bali-7-nights',
    country: 'indonesia',
    title: L(
      'إندونيسيا: جاكرتا وبالي – 8 أيام / 7 ليالٍ',
      'Indonesia: Jakarta and Bali – 8 days / 7 nights',
      'Indonesia: Jakarta dan Bali – 8 hari / 7 malam'
    ),
    nights: 7,
    priceFrom: 5299,
    description: L(
      'جاكرتا وبالي مع جولات طبيعية وفنادق مختارة.',
      'Jakarta and Bali with nature tours and selected hotels.',
      'Jakarta dan Bali dengan lawatan alam dan hotel terpilih.'
    ),
    includes: [
      L('طيران', 'Flights', 'Penerbangan'),
      L('فنادق', 'Hotels', 'Hotel'),
      L('جولات', 'Tours', 'Lawatan')
    ],
    image: '/travel/dest-borneo.jpg',
    packageId: 'indonesia-0'
  },
  {
    slug: 'singapore-city-break',
    country: 'singapore',
    title: L(
      'سنغافورة – 5 أيام / 4 ليالٍ',
      'Singapore – 5 days / 4 nights',
      'Singapura – 5 hari / 4 malam'
    ),
    nights: 4,
    priceFrom: 5699,
    description: L(
      'إقامة في قلب المدينة وجولات إلى عين سنغافورة وحدائق الخليج وسنتوسا.',
      'A central stay with tours to the Singapore Flyer, Gardens by the Bay and Sentosa.',
      'Penginapan pusat dengan lawatan ke Singapore Flyer, Gardens by the Bay dan Sentosa.'
    ),
    includes: [
      L('طيران', 'Flights', 'Penerbangan'),
      L('فندق', 'Hotel', 'Hotel'),
      L('جولات', 'Tours', 'Lawatan')
    ],
    image: '/travel/hero-kl.jpg',
    packageId: 'singapore-0'
  },
  {
    slug: 'turkey-cappadocia',
    country: 'turkey',
    title: L(
      'تركيا: إسطنبول وكابادوكيا – 4 أيام / 3 ليالٍ',
      'Turkey: Istanbul and Cappadocia – 4 days / 3 nights',
      'Turki: Istanbul dan Cappadocia – 4 hari / 3 malam'
    ),
    nights: 3,
    priceFrom: 3200,
    description: L(
      'أفضل تجربة تركية قصيرة: مناطيد كابادوكيا ومعالم إسطنبول.',
      'The best short Turkey trip: Cappadocia balloons and Istanbul’s landmarks.',
      'Perjalanan Turki singkat terbaik: belon Cappadocia dan tarikan Istanbul.'
    ),
    includes: [
      L('فندق', 'Hotel', 'Hotel'),
      L('جولات', 'Tours', 'Lawatan'),
      L('طيران داخلي', 'Domestic flight', 'Penerbangan domestik')
    ],
    image: '/travel/dest-langkawi.jpg',
    packageId: 'turkey-2'
  },
  {
    slug: 'maldives-honeymoon',
    country: 'maldives',
    title: L(
      'المالديف لشهر العسل – 5 ليالٍ',
      'Maldives honeymoon – 5 nights',
      'Bulan madu Maldives – 5 malam'
    ),
    nights: 5,
    priceFrom: 0,
    description: L(
      'منتجع فيَلّات مائية مع طيران مائي وخيارات نصف إقامة كاملة — اطلبوا عرضًا مخصصًا.',
      'Overwater villa resort with seaplane transfer and half/full-board options — request a tailored quote.',
      'Resort vila atas air dengan pemindahan kapal terbang laut dan pilihan separuh/full board — minta sebut harga.'
    ),
    includes: [
      L('منتجع فيَلّات', 'Overwater resort', 'Resort atas air'),
      L('طيران مائي', 'Seaplane transfer', 'Pemindahan kapal terbang laut'),
      L('إفطار وعشاء', 'Half board', 'Separuh board')
    ],
    image: '/travel/dest-langkawi.jpg',
    badge: L('عرض مخصص', 'Tailored quote', 'Sebut harga khas')
  },
  {
    slug: 'sri-lanka-family',
    country: 'sri-lanka',
    title: L(
      'سريلانكا العائلية – 7 ليالٍ',
      'Sri Lanka family trip – 7 nights',
      'Lawatan keluarga Sri Lanka – 7 malam'
    ),
    nights: 7,
    priceFrom: 0,
    description: L(
      'كاندي وكولومبو مع مزارع الشاي ومحميات الفيلة — عرض يُفصّل حسب الطلب.',
      'Kandy and Colombo with tea estates and elephant sanctuaries — quoted on request.',
      'Kandy dan Colombo dengan ladang teh dan santuari gajah — sebut harga atas permintaan.'
    ),
    includes: [
      L('فنادق', 'Hotels', 'Hotel'),
      L('سيارة خاصة', 'Private car', 'Kereta persendirian'),
      L('جولات', 'Tours', 'Lawatan')
    ],
    image: '/travel/dest-borneo.jpg',
    badge: L('عرض مخصص', 'Tailored quote', 'Sebut harga khas')
  },
  {
    slug: 'vietnam-discovery',
    country: 'vietnam',
    title: L(
      'اكتشاف فيتنام – 7 ليالٍ',
      'Vietnam discovery – 7 nights',
      'Penemuan Vietnam – 7 malam'
    ),
    nights: 7,
    priceFrom: 0,
    description: L(
      'هانوي وخليج هالونغ وهوي أن — عرض مخصص حسب عدد الأيام والفنادق.',
      'Hanoi, Halong Bay and Hoi An — tailored to your dates and hotels.',
      'Hanoi, Teluk Halong dan Hoi An — disesuaikan dengan tarikh dan hotel anda.'
    ),
    includes: [
      L('فنادق', 'Hotels', 'Hotel'),
      L('جولات', 'Tours', 'Lawatan'),
      L('نقل خاص', 'Private transport', 'Pengangkutan persendirian')
    ],
    image: '/travel/dest-penang.jpg',
    badge: L('عرض مخصص', 'Tailored quote', 'Sebut harga khas')
  },
  {
    slug: 'egypt-cairo-red-sea',
    country: 'egypt',
    title: L(
      'مصر: القاهرة والبحر الأحمر – 7 ليالٍ',
      'Egypt: Cairo and the Red Sea – 7 nights',
      'Mesir: Kaherah dan Laut Merah – 7 malam'
    ),
    nights: 7,
    priceFrom: 0,
    description: L(
      'الأهرامات في القاهرة ثم شواطئ شرم الشيخ — عرض يُفصّل حسب الطلب.',
      'The pyramids in Cairo then the beaches of Sharm El Sheikh — quoted on request.',
      'Piramid di Kaherah kemudian pantai Sharm El Sheikh — sebut harga atas permintaan.'
    ),
    includes: [
      L('فنادق', 'Hotels', 'Hotel'),
      L('جولات', 'Tours', 'Lawatan'),
      L('نقل خاص', 'Private transport', 'Pengangkutan persendirian')
    ],
    image: '/travel/dest-kl.jpg',
    badge: L('عرض مخصص', 'Tailored quote', 'Sebut harga khas')
  },
  {
    slug: 'china-highlights',
    country: 'china',
    title: L(
      'الصين: بكين وشنغهاي – 7 ليالٍ',
      'China: Beijing and Shanghai – 7 nights',
      'China: Beijing dan Shanghai – 7 malam'
    ),
    nights: 7,
    priceFrom: 0,
    description: L(
      'سور الصين العظيم وأفق شنغهاي مع مرشد عربي — عرض مخصص.',
      'The Great Wall and Shanghai’s skyline with an Arabic-speaking guide — tailored quote.',
      'Tembok Besar dan langit Shanghai dengan pemandu berbahasa Arab — sebut harga khas.'
    ),
    includes: [
      L('فنادق', 'Hotels', 'Hotel'),
      L('مرشد', 'Guide', 'Pemandu'),
      L('جولات', 'Tours', 'Lawatan')
    ],
    image: '/travel/dest-kl.jpg',
    badge: L('عرض مخصص', 'Tailored quote', 'Sebut harga khas')
  },
  {
    slug: 'london-family',
    country: 'united-kingdom',
    title: L(
      'لندن العائلية – 5 ليالٍ',
      'London for families – 5 nights',
      'London untuk keluarga – 5 malam'
    ),
    nights: 5,
    priceFrom: 0,
    description: L(
      'فنادق وسط لندن وجولات للمتاحف والمعالم — عرض حسب الطلب.',
      'Central London hotels and museum and landmark tours — quoted on request.',
      'Hotel pusat London dan lawatan muzium serta tarikan — sebut harga atas permintaan.'
    ),
    includes: [
      L('فنادق', 'Hotels', 'Hotel'),
      L('جولات', 'Tours', 'Lawatan'),
      L('نقل', 'Transfers', 'Pemindahan')
    ],
    image: '/travel/hero-kl.jpg',
    badge: L('عرض مخصص', 'Tailored quote', 'Sebut harga khas')
  },
  {
    slug: 'russia-culture',
    country: 'russia',
    title: L(
      'روسيا الثقافية: موسكو وسانت بطرسبرغ – 6 ليالٍ',
      'Cultural Russia: Moscow and St Petersburg – 6 nights',
      'Rusia budaya: Moscow dan St Petersburg – 6 malam'
    ),
    nights: 6,
    priceFrom: 0,
    description: L(
      'الساحة الحمراء ومتحف الإرميتاج مع مرشد — عرض مخصص.',
      'Red Square and the Hermitage with a guide — tailored quote.',
      'Red Square dan Hermitage dengan pemandu — sebut harga khas.'
    ),
    includes: [
      L('فنادق', 'Hotels', 'Hotel'),
      L('مرشد', 'Guide', 'Pemandu'),
      L('جولات', 'Tours', 'Lawatan')
    ],
    image: '/travel/dest-borneo.jpg',
    badge: L('عرض مخصص', 'Tailored quote', 'Sebut harga khas')
  }
];
