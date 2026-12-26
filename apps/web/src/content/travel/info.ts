import type {
  Branch,
  Credential,
  InfoSection,
  L10n,
  TermsSection,
  VideoTestimonial
} from './types';

const L = (ar: string, en: string, ms: string): L10n => ({ ar, en, ms });

/* -------------------------------------------------------------------------- */
/*  PRACTICAL TRAVEL INFO                                                     */
/* -------------------------------------------------------------------------- */

export const PRACTICAL_INFO: readonly InfoSection[] = [
  {
    slug: 'transport',
    title: L('التنقل والمواصلات', 'Getting around', 'Pengangkutan'),
    intro: L(
      'وسائل التنقل في ماليزيا: قطارات ومترو أنفاق وحافلات وعبّارات وتطبيقات نقل. نرتّب لكم سيارة خاصة مع سائق في البرامج، وهذا دليل سريع لو أردتم التنقل بأنفسكم.',
      'Getting around Malaysia: trains, metro, buses, ferries and ride-hailing apps. Our packages include a private driver, and this is a quick guide if you travel independently.',
      'Pengangkutan di Malaysia: tren, metro, bas, feri dan aplikasi e-hailing. Pakej kami termasuk pemandu persendirian, dan ini panduan ringkas jika anda melancong sendiri.'
    ),
    items: [
      {
        title: L('قطار KLIA Ekspres', 'KLIA Ekspres', 'KLIA Ekspres'),
        body: L(
          'أسرع طريق من مطاري KLIA وKLIA2 إلى مركز المدينة (KL Sentral) في 28 دقيقة، كل 15–20 دقيقة.',
          'The fastest link from KLIA/KLIA2 to KL Sentral in 28 minutes, every 15–20 minutes.',
          'Pautan terpantas dari KLIA/KLIA2 ke KL Sentral dalam 28 minit, setiap 15–20 minit.'
        ),
        link: 'https://www.kliaekspres.com/',
        linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
      },
      {
        title: L(
          'مترو الأنفاق LRT / MRT / Monorail',
          'LRT / MRT / Monorail',
          'LRT / MRT / Monorail'
        ),
        body: L(
          'شبكة قطارات داخل كوالالمبور تغطي المعالم والمولات الرئيسية. اشتروا بطاقة Touch ’n Go أو استخدموا بطاقة بنكية بشرائح.',
          'Kuala Lumpur’s rail network covers the main sights and malls. Use a Touch ’n Go card or a contactless bank card.',
          'Rangkaian rel Kuala Lumpur meliputi tarikan dan pusat beli-belah utama. Gunakan kad Touch ’n Go atau kad bank tanpa sentuh.'
        )
      },
      {
        title: L('الحافلات والعبّارات', 'Buses and ferries', 'Bas dan feri'),
        body: L(
          'حافلات بين المدن من محطة TBS في كوالالمبور، وعبّارات إلى بينانج ولنكاوي. للجزر عادةً الطيران الداخلي أسرع.',
          'Intercity buses leave from KL’s TBS terminal; ferries serve Penang and Langkawi. Flights are usually faster for the islands.',
          'Bas antara bandar dari terminal TBS Kuala Lumpur; feri ke Penang dan Langkawi. Penerbangan biasanya lebih cepat ke pulau.'
        )
      },
      {
        title: L(
          'تطبيقات النقل وسيارة خاصة',
          'Ride-hailing and private cars',
          'E-hailing dan kereta persendirian'
        ),
        body: L(
          'Grab متوفر في المدن الكبرى وموثوق. في باقاتنا نوفر سيارة خاصة وسائقًا لراحتكم وخصوصية العائلة.',
          'Grab operates in the major cities and is reliable. Our packages include a private car and driver for the family’s comfort and privacy.',
          'Grab beroperasi di bandar utama dan boleh dipercayai. Pakej kami termasuk kereta dan pemandu persendirian untuk keselesaan dan privasi keluarga.'
        )
      }
    ]
  },
  {
    slug: 'airlines',
    title: L(
      'الطيران والرحلات الداخلية',
      'Airlines and domestic flights',
      'Penerbangan dan penerbangan domestik'
    ),
    intro: L(
      'معلومات سريعة عن المطارات والخطوط الجوية والرحلات الداخلية في ماليزيا والمنطقة.',
      'Quick information on airports, airlines and domestic flights in Malaysia and the region.',
      'Maklumat ringkas tentang lapangan terbang, syarikat penerbangan dan penerbangan domestik di Malaysia dan rantau ini.'
    ),
    items: [
      {
        title: L(
          'مطار كوالالمبور الدولي KLIA',
          'Kuala Lumpur International Airport (KLIA)',
          'Lapangan Terbang Antarabangsa Kuala Lumpur (KLIA)'
        ),
        body: L(
          'المطار الرئيسي (KLIA1) والصالة الثانية (KLIA2) للرحلات الاقتصادية. بينهما قطار وحافلات مجانية، والمسافة إلى وسط المدينة 45–60 دقيقة.',
          'The main terminal (KLIA1) and KLIA2 for low-cost carriers, linked by train and free shuttle; the city centre is 45–60 minutes away.',
          'Terminal utama (KLIA1) dan KLIA2 untuk penerbangan tambang rendah, dihubungkan dengan tren dan pengangkutan percuma; pusat bandar 45–60 minit jauhnya.'
        )
      },
      {
        title: L(
          'الخطوط الوطنية والاقتصادية',
          'Full-service and low-cost airlines',
          'Syarikat penerbangan penuh dan tambang rendah'
        ),
        body: L(
          'Malaysia Airlines وAirAsia وBatik Air أبرز الناقلين. احجزوا الرحلات الداخلية مبكرًا في العطل المدرسية للأسعار الأفضل.',
          'Malaysia Airlines, AirAsia and Batik Air are the main carriers. Book domestic flights early during school holidays for the best fares.',
          'Malaysia Airlines, AirAsia dan Batik Air ialah pengangkut utama. Tempah penerbangan domestik lebih awal semasa cuti sekolah untuk tambang terbaik.'
        )
      },
      {
        title: L('الوزن والأمتعة', 'Baggage allowances', 'Elaun bagasi'),
        body: L(
          'الرحلات الاقتصادية غالبًا 7 كجم كابينة + 20 كجم أمتعة مسجلة. زنوا حقائبكم قبل المطار أو اشتروا الأمتعة الإضافية أونلاين.',
          'Low-cost fares typically include 7 kg cabin + 20 kg checked. Weigh your bags before the airport or buy extra allowance online in advance.',
          'Tambang tambang rendah biasanya termasuk 7 kg kabin + 20 kg bagasi berdaftar. Timbang beg sebelum ke lapangan terbang atau beli elaun tambahan dalam talian.'
        )
      }
    ]
  },
  {
    slug: 'embassies',
    title: L(
      'السفارات العربية في ماليزيا',
      'Arab embassies in Malaysia',
      'Kedutaan Arab di Malaysia'
    ),
    intro: L(
      'روابط رسمية للسفارات العربية في كوالالمبور لمساعدتكم في حالات الطوارئ أو فقدان الجوازات. راسلونا إذا احتجتم توجيهًا.',
      'Official links for Arab embassies in Kuala Lumpur for emergencies or lost passports. Contact us if you need guidance.',
      'Pautan rasmi kedutaan Arab di Kuala Lumpur untuk kecemasan atau pasport hilang. Hubungi kami jika perlukan bimbingan.'
    ),
    items: [
      {
        title: L(
          'سفارة المملكة العربية السعودية',
          'Embassy of Saudi Arabia',
          'Kedutaan Arab Saudi'
        ),
        body: L(
          'لخدمات المواطنين السعوديين (جوازات، تصديقات، حالات طارئة).',
          'Services for Saudi citizens (passports, attestations, emergencies).',
          'Perkhidmatan untuk warganegara Saudi (pasport, pengesahan, kecemasan).'
        ),
        link: 'https://embassies.mofa.gov.sa/',
        linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
      },
      {
        title: L(
          'سفارة الإمارات العربية المتحدة',
          'Embassy of the United Arab Emirates',
          'Kedutaan Emiriah Arab Bersatu'
        ),
        body: L(
          'خدمات وثائق وشؤون المواطنين.',
          'Document and citizen services.',
          'Perkhidmatan dokumen dan warganegara.'
        ),
        link: 'https://www.mofa.gov.ae/',
        linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
      },
      {
        title: L('سفارة دولة قطر', 'Embassy of Qatar', 'Kedutaan Qatar'),
        body: L(
          'خدمات المواطنين والدعم القنصلي.',
          'Citizen services and consular support.',
          'Perkhidmatan warganegara dan sokongan konsular.'
        ),
        link: 'https://www.mofa.gov.qa/',
        linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
      },
      {
        title: L('سفارة دولة الكويت', 'Embassy of Kuwait', 'Kedutaan Kuwait'),
        body: L(
          'خدمات المواطنين والدعم القنصلي.',
          'Citizen services and consular support.',
          'Perkhidmatan warganegara dan sokongan konsular.'
        ),
        link: 'https://www.mofa.gov.kw/',
        linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
      },
      {
        title: L('سفارة سلطنة عمان', 'Embassy of Oman', 'Kedutaan Oman'),
        body: L(
          'خدمات المواطنين والدعم القنصلي.',
          'Citizen services and consular support.',
          'Perkhidmatan warganegara dan sokongan konsular.'
        ),
        link: 'https://www.fm.gov.om/',
        linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
      },
      {
        title: L('سفارة مملكة البحرين', 'Embassy of Bahrain', 'Kedutaan Bahrain'),
        body: L(
          'خدمات المواطنين والدعم القنصلي.',
          'Citizen services and consular support.',
          'Perkhidmatan warganegara dan sokongan konsular.'
        ),
        link: 'https://www.mofa.gov.bh/',
        linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
      },
      {
        title: L('سفارة جمهورية مصر العربية', 'Embassy of Egypt', 'Kedutaan Mesir'),
        body: L(
          'خدمات المواطنين والدعم القنصلي.',
          'Citizen services and consular support.',
          'Perkhidmatan warganegara dan sokongan konsular.'
        ),
        link: 'https://www.mfa.gov.eg/',
        linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
      }
    ]
  },
  {
    slug: 'phone-numbers',
    title: L(
      'أرقام هواتف مهمة في ماليزيا',
      'Useful phone numbers in Malaysia',
      'Nombor telefon penting di Malaysia'
    ),
    intro: L(
      'احفظوا هذه الأرقام أثناء رحلتكم في ماليزيا.',
      'Save these numbers during your trip to Malaysia.',
      'Simpan nombor ini semasa perjalanan anda di Malaysia.'
    ),
    items: [
      {
        title: L(
          'الطوارئ (الشرطة والإسعاف)',
          'Emergency (police and ambulance)',
          'Kecemasan (polis dan ambulans)'
        ),
        body: L(
          '999 — الرقم الموحّد للطوارئ.',
          '999 — the unified emergency number.',
          '999 — nombor kecemasan bersepadu.'
        )
      },
      {
        title: L('الدفاع المدني', 'Civil defence', 'Pertahanan awam'),
        body: L(
          '991 — الحرائق والإنقاذ.',
          '991 — fire and rescue.',
          '991 — kebakaran dan penyelamatan.'
        )
      },
      {
        title: L('الاستعلامات', 'Directory enquiries', 'Pertanyaan direktori'),
        body: L(
          '103 — الاستعلامات الهاتفية.',
          '103 — telephone directory.',
          '103 — direktori telefon.'
        )
      },
      {
        title: L('فريق نورث ستار', 'NorthStar team', 'Pasukan NorthStar'),
        body: L(
          'واتساب: +60 11-5782 9925 — متاحون لمساعدتكم على مدار اليوم.',
          'WhatsApp: +60 11-5782 9925 — we are here to help throughout your trip.',
          'WhatsApp: +60 11-5782 9925 — kami sedia membantu sepanjang perjalanan anda.'
        ),
        link: 'https://wa.me/601157829925'
      }
    ]
  },
  {
    slug: 'events',
    title: L(
      'الفعاليات والأعياد في ماليزيا',
      'Events and holidays in Malaysia',
      'Perayaan dan cuti di Malaysia'
    ),
    intro: L(
      'مواسم الأعياد تؤثر على الأسعار والازدحام — خططوا حولها.',
      'Holiday seasons affect prices and crowds — plan around them.',
      'Musim perayaan mempengaruhi harga dan kesesakan — rancang dengan sewajarnya.'
    ),
    items: [
      {
        title: L(
          'عيد الفطر وعيد الأضحى',
          'Eid al-Fitr and Eid al-Adha',
          'Aidilfitri dan Aidiladha'
        ),
        body: L(
          'أعياد رسمية في ماليزيا مع ازدحام على الرحلات والفنادق. اربطوا عطلتكم بها لتجربة ثقافية مميزة.',
          'Public holidays in Malaysia with heavy demand for flights and hotels. Pair your trip with them for a unique cultural experience.',
          'Cuti umum di Malaysia dengan permintaan tinggi untuk penerbangan dan hotel. Gabungkan perjalanan anda untuk pengalaman budaya unik.'
        )
      },
      {
        title: L(
          'اليوم الوطني (31 أغسطس)',
          'National Day (31 August)',
          'Hari Kebangsaan (31 Ogos)'
        ),
        body: L(
          'احتفالات Merdeka في كل الولايات مع عروض وفعاليات عائلية.',
          'Merdeka celebrations across every state with parades and family events.',
          'Sambutan Merdeka di setiap negeri dengan perarakan dan acara keluarga.'
        )
      },
      {
        title: L(
          'رأس السنة الصينية وديبافالي',
          'Chinese New Year and Deepavali',
          'Tahun Baru Cina dan Deepavali'
        ),
        body: L(
          'عطلات وطنية مبهجة يزداد فيها الطلب على الفنادق — احجزوا مبكرًا.',
          'Festive public holidays with rising hotel demand — book early.',
          'Cuti perayaan dengan permintaan hotel meningkat — tempah lebih awal.'
        )
      },
      {
        title: L('مبيعات نهاية العام', 'Year-end sales', 'Jualan hujung tahun'),
        body: L(
          'نوفمبر–ديسمبر موسم التخفيضات الكبرى في المولات الماليزية.',
          'November–December is the big sale season across Malaysian malls.',
          'November–Disember ialah musim jualan besar di pusat beli-belah Malaysia.'
        )
      }
    ]
  }
];

/* -------------------------------------------------------------------------- */
/*  COMPANY CREDENTIALS / BRANCHES                                            */
/* -------------------------------------------------------------------------- */

/**
 * License values are intentionally empty until the owner supplies the real
 * numbers (see PENDING.md #3). The page hides any row with an empty value or
 * shows "قيد التحديث" only when `note` says so — never a placeholder number.
 */
export const CREDENTIALS: readonly Credential[] = [
  {
    label: L(
      'وزارة السياحة والفنون والثقافة الماليزية (MOTAC)',
      'Ministry of Tourism, Arts and Culture (MOTAC)',
      'Kementerian Pelancongan, Seni dan Budaya (MOTAC)'
    ),
    value: '',
    note: L(
      'يُضاف رقم الترخيص الرسمي فور استلامه من الإدارة.',
      'The official licence number is added once supplied by management.',
      'Nombor lesen rasmi ditambah sebaik diterima daripada pengurusan.'
    ),
    link: 'https://www.motac.gov.my/',
    linkLabel: L('بوابة الوزارة', 'Ministry portal', 'Portal kementerian')
  },
  {
    label: L('هيئة السياحة الماليزية (Tourism Malaysia)', 'Tourism Malaysia', 'Tourism Malaysia'),
    value: '',
    note: L(
      'تسجيل الوكالة السياحية.',
      'Travel agency registration.',
      'Pendaftaran agensi pelancongan.'
    ),
    link: 'https://www.malaysia.travel/',
    linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
  },
  {
    label: L(
      'جمعية وكلاء السفر الماليزية (MATTA)',
      'Malaysian Association of Tour and Travel Agents (MATTA)',
      'Persatuan Ejen Pelancongan dan Pengembaraan Malaysia (MATTA)'
    ),
    value: '',
    note: L(
      'يُضاف رقم العضوية فور صدوره.',
      'The membership number is added once issued.',
      'Nombor keahlian ditambah sebaik dikeluarkan.'
    ),
    link: 'https://matta.org.my/',
    linkLabel: L('الموقع الرسمي', 'Official site', 'Laman rasmi')
  }
];

export const BRANCHES: readonly Branch[] = [
  {
    name: L(
      'المركز الرئيسي – كوالالمبور',
      'Head Office – Kuala Lumpur',
      'Pejabat Utama – Kuala Lumpur'
    ),
    address: L(
      'الطابق 12، برج KLCC، جالان أمبانج، 50450 كوالالمبور، ماليزيا',
      '12th Floor, KLCC Tower, Jalan Ampang, 50450 Kuala Lumpur, Malaysia',
      'Tingkat 12, Menara KLCC, Jalan Ampang, 50450 Kuala Lumpur, Malaysia'
    ),
    phone: '+60182518164',
    hours: L(
      'الاثنين–السبت 9 صباحًا–6 مساءً (خدمة واتساب 24/7)',
      'Mon–Sat 9am–6pm (WhatsApp support 24/7)',
      'Isnin–Sabtu 9 pagi–6 petang (sokongan WhatsApp 24/7)'
    ),
    lat: 3.1579,
    lng: 101.7123
  }
];

/* -------------------------------------------------------------------------- */
/*  BOOKING TERMS (how to book, deposit, cancellation, bank details)          */
/* -------------------------------------------------------------------------- */

export const BOOKING_TERMS: readonly TermsSection[] = [
  {
    heading: L('طرق الحجز', 'How to book', 'Cara menempah'),
    body: L(
      'يمكنكم الحجز إلكترونيًا عبر الموقع (دفع آمن عبر Stripe) أو بإرسال طلب عبر واتساب أو البريد أو الاتصال هاتفيًا. سيتواصل معكم مستشار السفر خلال ساعات العمل لتأكيد التوفر.',
      'Book online through the site (secure Stripe payment) or send a request by WhatsApp, email or phone. A travel consultant will confirm availability during business hours.',
      'Tempah dalam talian melalui laman (pembayaran selamat Stripe) atau hantar permintaan melalui WhatsApp, e-mel atau telefon. Perunding pelancongan akan mengesahkan ketersediaan pada waktu pejabat.'
    ),
    bullets: [
      L('واتساب: +60 11-5782 9925', 'WhatsApp: +60 11-5782 9925', 'WhatsApp: +60 11-5782 9925'),
      L('الهاتف: +60 18-251 8164', 'Phone: +60 18-251 8164', 'Telefon: +60 18-251 8164'),
      L(
        'بريد المبيعات: t.sales@northstars.my',
        'Sales email: t.sales@northstars.my',
        'E-mel jualan: t.sales@northstars.my'
      )
    ]
  },
  {
    heading: L('الدفعة المقدمة وتأكيد الحجز', 'Deposit and confirmation', 'Deposit dan pengesahan'),
    body: L(
      'يشترط لتأكيد حجز البرامج والفنادق سداد دفعة مقدمة لا تقل عن 20% من قيمة الباقة (تُحتسب تلقائيًا وتُقرّب لأقرب 10 رنجت). أما تذاكر الطيران فتُسدد كاملة عند الحجز كونها غير قابلة للاسترداد بعد الإصدار.',
      'Programs and hotels are confirmed with a deposit of at least 20% of the package price (calculated automatically, rounded to the nearest RM 10). Flight tickets are paid in full at booking as they are non-refundable once issued.',
      'Program dan hotel disahkan dengan deposit sekurang-kurangnya 20% daripada harga pakej (dikira automatik, dibundarkan kepada RM 10 terdekat). Tiket penerbangan dibayar penuh semasa tempahan kerana tidak boleh dipulangkan selepas dikeluarkan.'
    ),
    bullets: [
      L(
        'بعد الدفع أرسلوا لنا صورة إشعار التحويل مع صور جوازات المسافرين وتذكرة الطيران الدولي (إن وجدت).',
        'After payment, send us the transfer receipt, passport copies and your international flight ticket (if any).',
        'Selepas pembayaran, hantar resit pemindahan, salinan pasport dan tiket penerbangan antarabangsa (jika ada).'
      ),
      L(
        'الأسعار بالرنغت الماليزي (MYR)؛ عرض الريال والدولار تقديري فقط.',
        'Prices are in Malaysian Ringgit (MYR); SAR/USD displays are indicative only.',
        'Harga dalam Ringgit Malaysia (MYR); paparan SAR/USD adalah anggaran sahaja.'
      )
    ]
  },
  {
    heading: L('سياسة الإلغاء والتعديل', 'Cancellation and changes', 'Pembatalan dan perubahan'),
    body: L(
      'تخضع الإلغاءات والتعديلات لشروط الفنادق والجهات الناقلة ومزودي الخدمة. قد تُطبّق رسوم إدارية بنسبة 5% من قيمة الخدمة، وتذاكر الطيران الداخلي الصادرة غير قابلة للاسترداد غالبًا. سنوضح لكم الشروط الدقيقة قبل تأكيد الحجز.',
      'Cancellations and changes follow the terms of the hotels, carriers and service providers. An administrative fee of 5% of the service value may apply, and issued domestic flight tickets are usually non-refundable. We will explain the exact terms before confirming your booking.',
      'Pembatalan dan perubahan mengikut syarat hotel, pengangkut dan penyedia perkhidmatan. Bayaran pentadbiran 5% daripada nilai perkhidmatan mungkin dikenakan, dan tiket penerbangan domestik yang dikeluarkan biasanya tidak boleh dipulangkan. Kami akan jelaskan syarat tepat sebelum mengesahkan tempahan.'
    ),
    bullets: [
      L(
        'فنادق: حسب سياسة كل فندق وقد تختلف من موسم لآخر.',
        'Hotels: per each hotel policy and season.',
        'Hotel: mengikut polisi setiap hotel dan musim.'
      ),
      L(
        'تذاكر الطيران: تخضع لشروط شركة الطيران.',
        'Flights: subject to the airline’s fare rules.',
        'Penerbangan: tertakluk kepada syarat syarikat penerbangan.'
      )
    ]
  },
  {
    heading: L('التحويل البنكي', 'Bank transfer', 'Pemindahan bank'),
    body: L(
      'للسداد بالتحويل البنكي (داخل ماليزيا) استخدموا بيانات الحساب التالية وأرسلوا لنا صورة الإشعار:',
      'For bank transfers within Malaysia, use the following account and send us the receipt:',
      'Untuk pemindahan bank dalam Malaysia, gunakan akaun berikut dan hantar resit:'
    ),
    bullets: [
      L('البنك: Maybank', 'Bank: Maybank', 'Bank: Maybank'),
      L(
        'اسم المستفيد: North Star Services',
        'Account name: North Star Services',
        'Nama akaun: North Star Services'
      ),
      L('رقم الحساب: 564427998055', 'Account number: 564427998055', 'Nombor akaun: 564427998055')
    ]
  }
];

/** Populated by the owner (see PENDING.md #7). Empty = the section is hidden. */
export const VIDEO_TESTIMONIALS: readonly VideoTestimonial[] = [];
