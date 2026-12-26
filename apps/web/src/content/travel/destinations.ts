import type { City, Destination, L10n } from './types';

const L = (ar: string, en: string, ms: string): L10n => ({ ar, en, ms });

export const DESTINATIONS: readonly Destination[] = [
  {
    slug: 'malaysia',
    name: L('ماليزيا', 'Malaysia', 'Malaysia'),
    tagline: L(
      'وجهة العائلة الأولى في جنوب شرق آسيا',
      'Southeast Asia’s family favourite',
      'Pilihan utama keluarga di Asia Tenggara'
    ),
    intro: L(
      'ماليزيا تجمع بين أبراج كوالالمبور الحديثة، وجزر لنكاوي وبينانج، وغابات بورنيو المطيرة. وجهة مثالية للعائلات والأعراس بقيم ممتازة مقابل السعر وطعام حلال في كل مكان.',
      'Malaysia blends the modern skyline of Kuala Lumpur with Langkawi and Penang islands and the rainforests of Borneo — an excellent-value destination for families and honeymooners with halal food everywhere.',
      'Malaysia menggabungkan langit moden Kuala Lumpur dengan pulau Langkawi dan Penang serta hutan hujan Borneo — destinasi berbaloi untuk keluarga dan bulan madu dengan makanan halal di merata tempat.'
    ),
    bestTime: L(
      'من ديسمبر إلى مارس للشواطئ (لنكاوي وبينانج)، وكوالالمبور مناسبة طوال السنة. تجنّبوا ذروة رأس السنة وعيد الفطر إن أردتم أسعارًا أفضل.',
      'December–March for the beaches (Langkawi, Penang); Kuala Lumpur works year-round. Avoid the New Year and Eid peaks for better prices.',
      'Disember–Mac untuk pantai (Langkawi, Penang); Kuala Lumpur sesuai sepanjang tahun. Elakkan puncak Tahun Baru dan Aidilfitri untuk harga lebih baik.'
    ),
    gettingThere: L(
      'رحلات مباشرة إلى مطار KLIA من الرياض وجدة والدوحة ودبي والكويت، ومدة الطيران نحو 7–8 ساعات من الخليج. نستقبلكم في المطار بسيارة خاصة.',
      'Direct flights to KLIA from Riyadh, Jeddah, Doha, Dubai and Kuwait — about 7–8 hours from the Gulf. We meet you at the airport with a private car.',
      'Penerbangan terus ke KLIA dari Riyadh, Jeddah, Doha, Dubai dan Kuwait — kira-kira 7–8 jam dari Teluk. Kami menyambut anda di lapangan terbang dengan kereta persendirian.'
    ),
    currency: 'MYR',
    language: L(
      'الماليزية والإنجليزية (والعربية في المطاعم السياحية)',
      'Malay and English (Arabic spoken in tourist restaurants)',
      'Bahasa Melayu dan Inggeris (Arab dituturkan di restoran pelancong)'
    ),
    highlights: [
      {
        title: L('كوالالمبور', 'Kuala Lumpur', 'Kuala Lumpur'),
        body: L(
          'أبراج بتروناس، برج KL، التسوق والمطاعم العربية في شارع العرب.',
          'Petronas Towers, KL Tower, shopping and Arabic restaurants on Arab Street.',
          'Menara Petronas, Menara KL, membeli-belah dan restoran Arab di Jalan Arab.'
        )
      },
      {
        title: L('لنكاوي', 'Langkawi', 'Langkawi'),
        body: L(
          'جزيرة الشواطئ والمنتجعات المثالية لشهر العسل.',
          'Beach island and resorts made for honeymoons.',
          'Pulau pantai dan resort yang sesuai untuk bulan madu.'
        )
      },
      {
        title: L('بينانج', 'Penang', 'Penang'),
        body: L(
          'جورج تاون التراثية وأفضل طعام شعبي حلال في المنطقة.',
          'Heritage George Town and the region’s best halal street food.',
          'George Town warisan dan makanan halal terbaik di rantau ini.'
        )
      },
      {
        title: L('بورنيو وساباح', 'Borneo & Sabah', 'Borneo & Sabah'),
        body: L(
          'غابات مطيرة وحياة برية ومدينة كوتا كينابالو.',
          'Rainforests, wildlife and Kota Kinabalu.',
          'Hutan hujan, hidupan liar dan Kota Kinabalu.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل تأشيرة ماليزيا مطلوبة للخليجيين؟',
          'Do Gulf citizens need a visa for Malaysia?',
          'Adakah rakyat Teluk perlukan visa ke Malaysia?'
        ),
        a: L(
          'معظم مواطني دول الخليج يدخلون ماليزيا بدون تأشيرة لمدة تصل إلى 90 يومًا. تحققوا من أحدث الشروط قبل السفر وسنساعدكم عند الحجز.',
          'Most Gulf citizens enter visa-free for up to 90 days. Confirm current rules before travel — we can guide you at booking.',
          'Kebanyakan rakyat Teluk masuk tanpa visa sehingga 90 hari. Sahkan syarat terkini sebelum perjalanan — kami boleh membantu semasa tempahan.'
        )
      },
      {
        q: L(
          'هل الطعام الحلال متوفر في كل مكان؟',
          'Is halal food widely available?',
          'Adakah makanan halal mudah didapati?'
        ),
        a: L(
          'نعم، ماليزيا من أسهل الوجهات للطعام الحلال؛ نختار لكم المطاعم الحلال الموثوقة في كل برنامج.',
          'Yes — Malaysia is one of the easiest destinations for halal food, and we pick trusted halal restaurants for every itinerary.',
          'Ya — Malaysia antara destinasi paling mudah untuk makanan halal, dan kami pilih restoran halal dipercayai untuk setiap itinerari.'
        )
      }
    ],
    image: '/travel/dest-kl.jpg',
    bookable: true,
    hotels: 346,
    places: 116
  },
  {
    slug: 'indonesia',
    name: L('إندونيسيا', 'Indonesia', 'Indonesia'),
    tagline: L('بالي وبونشاك وجاكرتا', 'Bali, Puncak and Jakarta', 'Bali, Puncak dan Jakarta'),
    intro: L(
      'من شواطئ بالي ومعابدها إلى مزارع الشاي في بونشاك ومدينة جاكرتا الحيوية — إندونيسيا وجهة متنوعة للعائلات والأعراس.',
      'From Bali’s beaches and temples to the tea plantations of Puncak and the bustle of Jakarta, Indonesia is a varied destination for families and honeymooners.',
      'Dari pantai dan kuil Bali ke ladang teh Puncak dan kesibukan Jakarta, Indonesia destinasi pelbagai untuk keluarga dan pasangan.'
    ),
    bestTime: L(
      'مايو إلى سبتمبر (موسم الجفاف) أفضل للأنشطة الخارجية في بالي. جاكرتا وبونشاك مناسب أن يزورا طوال السنة.',
      'May–September (dry season) is best for Bali outdoors. Jakarta and Puncak work year-round.',
      'Mei–September (musim kering) terbaik untuk aktiviti luar di Bali. Jakarta dan Puncak sesuai sepanjang tahun.'
    ),
    gettingThere: L(
      'طيران مباشر إلى جاكرتا أو بالي من معظم مدن الخليج، أو عبر كوالالمبور (رحلة قصيرة).',
      'Direct flights to Jakarta or Bali from most Gulf cities, or via Kuala Lumpur (a short hop).',
      'Penerbangan terus ke Jakarta atau Bali dari kebanyakan bandar Teluk, atau melalui Kuala Lumpur (perjalanan singkat).'
    ),
    currency: 'IDR',
    language: L(
      'الإندونيسية والإنجليزية',
      'Indonesian and English',
      'Bahasa Indonesia dan Inggeris'
    ),
    highlights: [
      {
        title: L('بالي', 'Bali', 'Bali'),
        body: L(
          'شواطئ، معابد، مزارع أرز ومنتجعات لشهر العسل.',
          'Beaches, temples, rice terraces and honeymoon resorts.',
          'Pantai, kuil, teres padi dan resort bulan madu.'
        )
      },
      {
        title: L('بونشاك', 'Puncak', 'Puncak'),
        body: L(
          'هواء الجبل البارد ومزارع الشاي.',
          'Cool mountain air and tea plantations.',
          'Udara gunung yang sejuk dan ladang teh.'
        )
      },
      {
        title: L('جاكرتا', 'Jakarta', 'Jakarta'),
        body: L(
          'التسوق والمطاعم والأسواق الشعبية.',
          'Shopping, dining and bustling markets.',
          'Membeli-belah, restoran dan pasar yang meriah.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'كم تبعد إندونيسيا عن ماليزيا؟',
          'How far is Indonesia from Malaysia?',
          'Berapa jauh Indonesia dari Malaysia?'
        ),
        a: L(
          'رحلة طيران قصيرة (ساعتان تقريبًا) من كوالالمبور إلى جاكرتا أو بالي.',
          'A short flight of about two hours from Kuala Lumpur to Jakarta or Bali.',
          'Penerbangan singkat kira-kira dua jam dari Kuala Lumpur ke Jakarta atau Bali.'
        )
      }
    ],
    image: '/travel/dest-borneo.jpg',
    bookable: true,
    hotels: 300,
    places: 65
  },
  {
    slug: 'thailand',
    name: L('تايلاند', 'Thailand', 'Thailand'),
    tagline: L(
      'بانكوك وبوكيت وكرابي وشيانغ ماي',
      'Bangkok, Phuket, Krabi and Chiang Mai',
      'Bangkok, Phuket, Krabi dan Chiang Mai'
    ),
    intro: L(
      'تايلاند وجهة جذابة للعائلات والأعراس: معابد بانكوك، شواطئ بوكيت وكرابي، وأسواق تايلاند الشهيرة. ندلّكم على المطاعم الحلال وأماكن الجولات.',
      'Thailand is a draw for families and honeymooners: Bangkok temples, Phuket and Krabi beaches and famous markets, with plenty of halal dining.',
      'Thailand menarik untuk keluarga dan pasangan: kuil Bangkok, pantai Phuket dan Krabi serta pasar terkenal, dengan banyak pilihan makanan halal.'
    ),
    bestTime: L(
      'نوفمبر إلى أبريل هو الموسم الأفضل (جاف وأقل رطوبة).',
      'November–April is the best season (dry and less humid).',
      'November–April ialah musim terbaik (kering dan kurang lembap).'
    ),
    gettingThere: L(
      'رحلات مباشرة إلى بانكوك من مدن الخليج، ثم رحلة داخلية إلى بوكيت أو كرابي.',
      'Direct flights to Bangkok from Gulf cities, then a domestic hop to Phuket or Krabi.',
      'Penerbangan terus ke Bangkok dari bandar Teluk, kemudian penerbangan domestik ke Phuket atau Krabi.'
    ),
    currency: 'THB',
    language: L('التايلاندية والإنجليزية', 'Thai and English', 'Thai dan Inggeris'),
    highlights: [
      {
        title: L('بانكوك', 'Bangkok', 'Bangkok'),
        body: L(
          'القصر الكبير، وات أرون، والأسواق العائمة.',
          'Grand Palace, Wat Arun and the floating markets.',
          'Grand Palace, Wat Arun dan pasar terapung.'
        )
      },
      {
        title: L('بوكيت', 'Phuket', 'Phuket'),
        body: L(
          'شواطئ خلابة وجزر قريبة.',
          'Stunning beaches and nearby islands.',
          'Pantai memukau dan pulau berdekatan.'
        )
      },
      {
        title: L('شيانغ ماي', 'Chiang Mai', 'Chiang Mai'),
        body: L(
          'شمال تايلاند الثقافي والمعابد القديمة.',
          'Cultured north Thailand and ancient temples.',
          'Thailand utara yang berbudaya dan kuil lama.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل الطعام الحلال متوفر في تايلاند؟',
          'Is halal food available in Thailand?',
          'Adakah makanan halal tersedia di Thailand?'
        ),
        a: L(
          'نعم، في بانكوك وكرابي وبوكيت توجد مطاعم حلال كثيرة، وسنختار لكم الأفضل ضمن البرنامج.',
          'Yes — Bangkok, Krabi and Phuket have many halal restaurants and we pick the best for your itinerary.',
          'Ya — Bangkok, Krabi dan Phuket mempunyai banyak restoran halal dan kami pilih yang terbaik untuk itinerari anda.'
        )
      }
    ],
    image: '/travel/dest-penang.jpg',
    bookable: true,
    hotels: 354,
    places: 109
  },
  {
    slug: 'singapore',
    name: L('سنغافورة', 'Singapore', 'Singapura'),
    tagline: L(
      'المدينة الحديثة والحدائق والعائلة',
      'The modern city, gardens and family fun',
      'Bandar moden, taman dan keseronokan keluarga'
    ),
    intro: L(
      'سنغافورة وجهة مثالية للإقامة القصيرة: حدائق الخليج، جزيرة سنتوسا، والتسوق في أورشارد. نظيفة وسهلة التنقل للعائلات.',
      'Singapore is ideal for a short break: Gardens by the Bay, Sentosa, and Orchard Road shopping — clean, safe and easy for families.',
      'Singapura sesuai untuk percutian singkat: Gardens by the Bay, Sentosa dan membeli-belah di Orchard Road — bersih, selamat dan mudah untuk keluarga.'
    ),
    bestTime: L(
      'طوال السنة؛ الأمطار قصيرة ومتفرقة.',
      'Year-round; rain showers are short and scattered.',
      'Sepanjang tahun; hujan singkat dan berselerak.'
    ),
    gettingThere: L(
      'طيران مباشر إلى مطار تشانغي، أو جسر من جوهور (ماليزيا).',
      'Direct flights to Changi Airport, or a bridge crossing from Johor, Malaysia.',
      'Penerbangan terus ke Lapangan Terbang Changi, atau jambatan dari Johor, Malaysia.'
    ),
    currency: 'SGD',
    language: L(
      'الإنجليزية والملايوية والصينية',
      'English, Malay and Chinese',
      'Inggeris, Melayu dan Cina'
    ),
    highlights: [
      {
        title: L('حدائق الخليج', 'Gardens by the Bay', 'Gardens by the Bay'),
        body: L(
          'أشجار السوبر والبيوت الزجاجية المضاءة ليلًا.',
          'Supertrees and glass conservatories lit up at night.',
          'Supertree dan rumah kaca yang bercahaya pada waktu malam.'
        )
      },
      {
        title: L('سنتوسا', 'Sentosa', 'Sentosa'),
        body: L(
          'شواطئ ومدينة ملاهٍ ومغامرات عائلية.',
          'Beaches, theme park and family adventures.',
          'Pantai, taman tema dan pengembaraan keluarga.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'كم يومًا يكفي لزيارة سنغافورة؟',
          'How many days do I need in Singapore?',
          'Berapa hari diperlukan di Singapura?'
        ),
        a: L(
          '٣ إلى ٤ أيام تكفي لأهم المعالم، ويمكن ربطها مع ماليزيا بسهولة.',
          '3–4 days cover the highlights, and it pairs easily with Malaysia.',
          '3–4 hari mencukupi untuk tarikan utama, dan mudah digabungkan dengan Malaysia.'
        )
      }
    ],
    image: '/travel/hero-kl.jpg',
    bookable: true,
    hotels: 48,
    places: 18
  },
  {
    slug: 'turkey',
    name: L('تركيا', 'Turkey', 'Turki'),
    tagline: L(
      'اسطنبول وطرابزون وكابادوكيا',
      'Istanbul, Trabzon and Cappadocia',
      'Istanbul, Trabzon dan Cappadocia'
    ),
    intro: L(
      'تركيا وجهة عائلية محبوبة: إسطنبول التاريخية، مناظر طرابزون الخضراء، ومناطيد كابادوكيا الشهيرة.',
      'Turkey is a family favourite: historic Istanbul, the green landscapes of Trabzon and the famous Cappadocia balloons.',
      'Turki kegemaran keluarga: Istanbul bersejarah, pemandangan hijau Trabzon dan belon Cappadocia yang terkenal.'
    ),
    bestTime: L(
      'الربيع (أبريل–يونيو) والخريف (سبتمبر–نوفمبر) أفضل الأوقات للزيارة.',
      'Spring (April–June) and autumn (September–November) are best.',
      'Musim bunga (April–Jun) dan musim luruh (September–November) paling sesuai.'
    ),
    gettingThere: L(
      'رحلات مباشرة إلى إسطنبول من معظم مدن الخليج.',
      'Direct flights to Istanbul from most Gulf cities.',
      'Penerbangan terus ke Istanbul dari kebanyakan bandar Teluk.'
    ),
    currency: 'TRY',
    language: L('التركية والإنجليزية', 'Turkish and English', 'Turki dan Inggeris'),
    highlights: [
      {
        title: L('إسطنبول', 'Istanbul', 'Istanbul'),
        body: L(
          'آيا صوفيا، السلطان أحمد، والبوسفور.',
          'Hagia Sophia, Sultanahmet and the Bosphorus.',
          'Hagia Sophia, Sultanahmet dan Bosphorus.'
        )
      },
      {
        title: L('كابادوكيا', 'Cappadocia', 'Cappadocia'),
        body: L(
          'مناطيد الفجر والمدن الصخرية.',
          'Dawn hot-air balloons and rock-cut towns.',
          'Belon udara panas waktu subuh dan bandar batu.'
        )
      },
      {
        title: L('طرابزون', 'Trabzon', 'Trabzon'),
        body: L(
          'بحيرة أوزنجول والجبال الخضراء.',
          'Uzungöl lake and green mountains.',
          'Tasik Uzungöl dan gunung hijau.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل تحتاج تأشيرة لتركيا؟',
          'Do I need a visa for Turkey?',
          'Adakah visa diperlukan untuk Turki?'
        ),
        a: L(
          'معظم مواطني الخليج لا يحتاجون تأشيرة لتركيا لمدة تصل إلى 90 يومًا. تحققوا من الشروط الحالية قبل السفر.',
          'Most Gulf citizens travel visa-free for up to 90 days. Check current rules before travel.',
          'Kebanyakan rakyat Teluk masuk tanpa visa sehingga 90 hari. Sahkan syarat terkini sebelum perjalanan.'
        )
      }
    ],
    image: '/travel/dest-langkawi.jpg',
    bookable: true,
    hotels: 52,
    places: 65
  },
  {
    slug: 'maldives',
    name: L('المالديف', 'Maldives', 'Maldives'),
    tagline: L(
      'فيَلّات مائية وشهر عسل لا يُنسى',
      'Overwater villas and an unforgettable honeymoon',
      'Vila atas air dan bulan madu yang tidak terlupakan'
    ),
    intro: L(
      'جزر المالديف هي الوجهة الأيقونية لشهر العسل: فيَلّات فوق الماء، شعاب مرجانية، ومنتجعات عالمية. نرتب لكم المنتجع والطيران الداخلي والانتقالات.',
      'The Maldives is the iconic honeymoon destination: overwater villas, coral reefs and world-class resorts, with resort, seaplane transfer and domestic flights arranged for you.',
      'Maldives destinasi bulan madu ikonik: vila atas air, terumbu karang dan resort bertaraf dunia, dengan resort, pemindahan kapal terbang laut dan penerbangan domestik diuruskan untuk anda.'
    ),
    bestTime: L(
      'نوفمبر إلى أبريل هو الموسم الجاف والأفضل للزيارة.',
      'November–April is the dry and best season.',
      'November–April ialah musim kering dan terbaik.'
    ),
    gettingThere: L(
      'طيران مباشر إلى ماليه من دبي والدوحة، ثم طيران مائي أو قارب إلى المنتجع.',
      'Direct flights to Malé from Dubai and Doha, then a seaplane or speedboat to the resort.',
      'Penerbangan terus ke Malé dari Dubai dan Doha, kemudian kapal terbang laut atau bot laju ke resort.'
    ),
    currency: 'MVR / USD',
    language: L('الديفيهي والإنجليزية', 'Dhivehi and English', 'Dhivehi dan Inggeris'),
    highlights: [
      {
        title: L('منتجعات فوق الماء', 'Overwater resorts', 'Resort atas air'),
        body: L(
          'فيَلّات خاصة بشرفات تطل على المحيط.',
          'Private villas with ocean decks.',
          'Vila persendirian dengan dek laut.'
        )
      },
      {
        title: L('الشعاب المرجانية', 'Coral reefs', 'Terumbu karang'),
        body: L(
          'سباحة وغوص مع السلاحف وأسماك الشعاب.',
          'Snorkelling and diving with turtles and reef fish.',
          'Snorkel dan menyelam bersama penyu dan ikan karang.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'متى نحجز المالديف؟',
          'When should we book the Maldives?',
          'Bilakah perlu menempah Maldives?'
        ),
        a: L(
          'قبل 2–3 أشهر على الأقل، خاصة في موسم الذروة (ديسمبر–مارس) لأن المنتجعات تمتلئ بسرعة.',
          'At least 2–3 months ahead, especially in peak season (December–March), as resorts fill quickly.',
          'Sekurang-kurangnya 2–3 bulan lebih awal, terutamanya musim puncak (Disember–Mac), kerana resort cepat penuh.'
        )
      }
    ],
    image: '/travel/dest-langkawi.jpg',
    bookable: false,
    hotels: 25,
    places: 1
  },
  {
    slug: 'sri-lanka',
    name: L('سريلانكا', 'Sri Lanka', 'Sri Lanka'),
    tagline: L(
      'الشاي والفيلة والمعابد',
      'Tea country, elephants and temples',
      'Tanah teh, gajah dan kuil'
    ),
    intro: L(
      'سريلانكا جزيرة خضراء متنوعة: كاندي الجبلية، شواطئ الجنوب، ومحميات الفيلة. وجهة اقتصادية للعائلات ومحبي الطبيعة.',
      'Sri Lanka is a green, varied island: hill-country Kandy, southern beaches and elephant sanctuaries — great value for families and nature lovers.',
      'Sri Lanka pulau hijau yang pelbagai: Kandy di tanah tinggi, pantai selatan dan santuari gajah — berbaloi untuk keluarga dan pencinta alam.'
    ),
    bestTime: L(
      'ديسمبر إلى مارس للسواحل الغربية والجنوبية، ويونيو–سبتمبر للشرق.',
      'December–March for the west and south coasts; June–September for the east.',
      'Disember–Mac untuk pantai barat dan selatan; Jun–September untuk timur.'
    ),
    gettingThere: L(
      'طيران مباشر إلى كولومبو من مدن الخليج الرئيسية.',
      'Direct flights to Colombo from major Gulf cities.',
      'Penerbangan terus ke Colombo dari bandar utama Teluk.'
    ),
    currency: 'LKR',
    language: L(
      'السنهالية والتاميلية والإنجليزية',
      'Sinhala, Tamil and English',
      'Sinhala, Tamil dan Inggeris'
    ),
    highlights: [
      {
        title: L('كاندي', 'Kandy', 'Kandy'),
        body: L(
          'معبد سن Tooth ومزارع الشاي المحيطة.',
          'Temple of the Tooth and surrounding tea estates.',
          'Kuil Gigi Suci dan ladang teh di sekeliling.'
        )
      },
      {
        title: L('كولومبو', 'Colombo', 'Colombo'),
        body: L(
          'العاصمة والأسواق والمطاعم.',
          'The capital’s markets and dining.',
          'Pasar dan restoran ibu negara.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل تحتاج سريلانكا تأشيرة؟',
          'Does Sri Lanka require a visa?',
          'Adakah Sri Lanka memerlukan visa?'
        ),
        a: L(
          'نعم، تصدر تأشيرة إلكترونية (ETA) عبر الإنترنت قبل السفر. نساعدكم في الإجراء.',
          'Yes — an online ETA is issued before travel. We can assist with the process.',
          'Ya — ETA dalam talian dikeluarkan sebelum perjalanan. Kami boleh membantu prosesnya.'
        )
      }
    ],
    image: '/travel/dest-borneo.jpg',
    bookable: false,
    hotels: 106,
    places: 32
  },
  {
    slug: 'vietnam',
    name: L('فيتنام', 'Vietnam', 'Vietnam'),
    tagline: L(
      'هانوي وخليج هالونغ وهوي أن',
      'Hanoi, Halong Bay and Hoi An',
      'Hanoi, Teluk Halong dan Hoi An'
    ),
    intro: L(
      'فيتنام وجهة اقتصادية بمشاهد خلابة: خليج هالونغ، شوارع هانوي القديمة، وهوي أن التاريخية.',
      'Vietnam is an affordable destination of stunning scenery: Halong Bay, Hanoi’s Old Quarter and historic Hoi An.',
      'Vietnam destinasi berbaloi dengan pemandangan memukau: Teluk Halong, Kuarters Lama Hanoi dan Hoi An bersejarah.'
    ),
    bestTime: L(
      'الربيع (مارس–أبريل) والخريف (سبتمبر–نوفمبر) أفضل الأوقات.',
      'Spring (March–April) and autumn (September–November) are best.',
      'Musim bunga (Mac–April) dan musim luruh (September–November) terbaik.'
    ),
    gettingThere: L(
      'طيران إلى هانوي أو مدينة هو تشي منه عبر الخليج أو كوالالمبور.',
      'Flights to Hanoi or Ho Chi Minh City via the Gulf or Kuala Lumpur.',
      'Penerbangan ke Hanoi atau Ho Chi Minh City melalui Teluk atau Kuala Lumpur.'
    ),
    currency: 'VND',
    language: L('الفيتنامية والإنجليزية', 'Vietnamese and English', 'Vietnam dan Inggeris'),
    highlights: [
      {
        title: L('خليج هالونغ', 'Halong Bay', 'Teluk Halong'),
        body: L(
          'رحلة بالقارب بين الجزر الحجرية.',
          'A boat trip among limestone karsts.',
          'Perjalanan bot antara pulau batu kapur.'
        )
      },
      {
        title: L('هوي أن', 'Hoi An', 'Hoi An'),
        body: L(
          'البلدة القديمة والمصابيح والفوانيس.',
          'The lantern-lit ancient town.',
          'Bandar lama berlampu dan tanglung.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل الطعام الحلال متوفر في فيتنام؟',
          'Is halal food available in Vietnam?',
          'Adakah makanan halal tersedia di Vietnam?'
        ),
        a: L(
          'توجد مطاعم حلال في المدن الرئيسية، وسنختار لكم الأفضل ضمن البرنامج.',
          'Halal restaurants exist in the main cities, and we will pick the best for your trip.',
          'Restoran halal ada di bandar utama, dan kami akan pilih yang terbaik untuk perjalanan anda.'
        )
      }
    ],
    image: '/travel/dest-penang.jpg',
    bookable: false,
    hotels: 328,
    places: 224
  },
  {
    slug: 'egypt',
    name: L('مصر', 'Egypt', 'Mesir'),
    tagline: L(
      'الأهرامات والبحر الأحمر والنيل',
      'Pyramids, Red Sea and the Nile',
      'Piramid, Laut Merah dan Sungai Nil'
    ),
    intro: L(
      'مصر وجهة تاريخية عالمية: أهرامات الجيزة، شرم الشيخ والغردقة للغوص، والأقصر وأسوان للنيل.',
      'Egypt is a world-class historic destination: the Pyramids of Giza, Sharm El Sheikh and Hurghada for diving, and Luxor and Aswan on the Nile.',
      'Mesir destinasi bersejarah bertaraf dunia: Piramid Giza, Sharm El Sheikh dan Hurghada untuk menyelam, serta Luxor dan Aswan di Sungai Nil.'
    ),
    bestTime: L(
      'أكتوبر إلى أبريل للطقس المعتدل.',
      'October–April for milder weather.',
      'Oktober–April untuk cuaca sederhana.'
    ),
    gettingThere: L(
      'رحلات مباشرة إلى القاهرة من مدن الخليج.',
      'Direct flights to Cairo from Gulf cities.',
      'Penerbangan terus ke Kaherah dari bandar Teluk.'
    ),
    currency: 'EGP',
    language: L('العربية', 'Arabic', 'Arab'),
    highlights: [
      {
        title: L('القاهرة', 'Cairo', 'Kaherah'),
        body: L(
          'الأهرامات والمتحف المصري وخان الخليلي.',
          'The pyramids, Egyptian Museum and Khan El Khalili.',
          'Piramid, Muzium Mesir dan Khan El Khalili.'
        )
      },
      {
        title: L('شرم الشيخ', 'Sharm El Sheikh', 'Sharm El Sheikh'),
        body: L(
          'شواطئ وشعاب الغوص على البحر الأحمر.',
          'Red Sea beaches and dive reefs.',
          'Pantai dan terumbu menyelam Laut Merah.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'ما أفضل وقت لزيارة مصر؟',
          'When is the best time to visit Egypt?',
          'Bilakah masa terbaik melawat Mesir?'
        ),
        a: L(
          'من أكتوبر إلى أبريل حيث الطقس معتدل ومناسب للجولات Archaeological.',
          'October–April, when the weather is mild and comfortable for sightseeing.',
          'Oktober–April, apabila cuaca sederhana dan selesa untuk lawatan.'
        )
      }
    ],
    image: '/travel/dest-kl.jpg',
    bookable: false,
    hotels: 25,
    places: 35
  },
  {
    slug: 'china',
    name: L('الصين', 'China', 'China'),
    tagline: L(
      'بكين وشنغهاي وقوانزو',
      'Beijing, Shanghai and Guangzhou',
      'Beijing, Shanghai dan Guangzhou'
    ),
    intro: L(
      'الصين وجهة ضخمة تجمع بين التاريخ والحداثة: سور الصين العظيم في بكين، وأبراج شنغهاي، وأسواق قوانزو.',
      'China blends ancient history and modernity: the Great Wall in Beijing, Shanghai’s skyline and Guangzhou’s markets.',
      'China menggabungkan sejarah purba dan kemodenan: Tembok Besar di Beijing, langit Shanghai dan pasar Guangzhou.'
    ),
    bestTime: L(
      'الربيع (أبريل–مايو) والخريف (سبتمبر–أكتوبر).',
      'Spring (April–May) and autumn (September–October).',
      'Musim bunga (April–Mei) dan musim luruh (September–Oktober).'
    ),
    gettingThere: L(
      'طيران مباشر إلى بكين أو شنغهاي أو قوانزو من المدن الكبرى.',
      'Direct flights to Beijing, Shanghai or Guangzhou from major cities.',
      'Penerbangan terus ke Beijing, Shanghai atau Guangzhou dari bandar utama.'
    ),
    currency: 'CNY',
    language: L(
      'الصينية (الإنجليزية في الفنادق)',
      'Chinese (English in hotels)',
      'Cina (Inggeris di hotel)'
    ),
    highlights: [
      {
        title: L('بكين', 'Beijing', 'Beijing'),
        body: L(
          'سور الصين العظيم، المدينة المحرمة، وساحة تيانانمن.',
          'The Great Wall, Forbidden City and Tiananmen Square.',
          'Tembok Besar, Bandar Larangan dan Dataran Tiananmen.'
        )
      },
      {
        title: L('شنغهاي', 'Shanghai', 'Shanghai'),
        body: L(
          'الأبراج وذا بوند وحدائق يوي.',
          'Skyscrapers, The Bund and Yu Garden.',
          'Pencakar langit, The Bund dan Taman Yu.'
        )
      },
      {
        title: L('قوانزو', 'Guangzhou', 'Guangzhou'),
        body: L(
          'مركز التجارة والأسواق الكبرى.',
          'A trade hub with huge markets.',
          'Hab perdagangan dengan pasar besar.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل تأشيرة الصين مطلوبة؟',
          'Do I need a visa for China?',
          'Adakah visa China diperlukan?'
        ),
        a: L(
          'معظم الجنسيات تحتاج تأشيرة مسبقة، وبعض الدول لها إعفاءات قصيرة. تحققوا من السفارة الصينية قبل الحجز.',
          'Most nationalities need a visa in advance; some have short-stay exemptions. Check with the Chinese embassy before booking.',
          'Kebanyakan warganegara perlukan visa lebih awal; sesetengah mempunyai pengecualian tinggal singkat. Sahkan dengan kedutaan China sebelum menempah.'
        )
      }
    ],
    image: '/travel/dest-kl.jpg',
    bookable: false,
    hotels: 425,
    places: 125
  },
  {
    slug: 'united-kingdom',
    name: L('بريطانيا', 'United Kingdom', 'United Kingdom'),
    tagline: L(
      'لندن والعائلات والدراسة',
      'London, families and study trips',
      'London, keluarga dan lawatan belajar'
    ),
    intro: L(
      'لندن وجهة عائلية وثقافية: المتاحف المجانية، التسوق، والمسرح. مناسبة أيضًا للزيارات الدراسية وزيارة الأقارب.',
      'London is a family and culture destination: free museums, shopping and theatre — also popular for study visits and visiting relatives.',
      'London destinasi keluarga dan budaya: muzium percuma, membeli-belah dan teater — juga popular untuk lawatan belajar dan melawat saudara.'
    ),
    bestTime: L(
      'مايو إلى سبتمبر للطقس اللطيف.',
      'May–September for the mildest weather.',
      'Mei–September untuk cuaca paling sederhana.'
    ),
    gettingThere: L(
      'طيران مباشر إلى مطارات لندن من مدن الخليج.',
      'Direct flights to London airports from Gulf cities.',
      'Penerbangan terus ke lapangan terbang London dari bandar Teluk.'
    ),
    currency: 'GBP',
    language: L('الإنجليزية', 'English', 'Inggeris'),
    highlights: [
      {
        title: L('لندن', 'London', 'London'),
        body: L(
          'بيغ بن، عين لندن، المتحف البريطاني، والتسوق في أكسفورد ستريت.',
          'Big Ben, the London Eye, the British Museum and Oxford Street shopping.',
          'Big Ben, London Eye, Muzium British dan membeli-belah di Oxford Street.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل نحتاج تأشيرة لبريطانيا؟',
          'Do we need a UK visa?',
          'Adakah kita perlukan visa UK?'
        ),
        a: L(
          'نعم، معظم الزوار يحتاجون تأشيرة مسبقة. ننصح بالتقديم قبل 3 أشهر من السفر.',
          'Yes — most visitors need a visa in advance. Apply about three months before travel.',
          'Ya — kebanyakan pelawat perlukan visa lebih awal. Mohon kira-kira tiga bulan sebelum perjalanan.'
        )
      }
    ],
    image: '/travel/hero-kl.jpg',
    bookable: false,
    hotels: 19,
    places: 7
  },
  {
    slug: 'russia',
    name: L('روسيا', 'Russia', 'Rusia'),
    tagline: L('موسكو وسانت بطرسبرغ', 'Moscow and St Petersburg', 'Moscow dan St Petersburg'),
    intro: L(
      'روسيا وجهة ثقافية غنية: الساحة الحمراء والكرملين في موسكو، وقصور ومتاحف سانت بطرسبرغ.',
      'Russia is a rich cultural destination: Red Square and the Kremlin in Moscow, and the palaces and museums of St Petersburg.',
      'Rusia destinasi budaya yang kaya: Red Square dan Kremlin di Moscow, serta istana dan muzium St Petersburg.'
    ),
    bestTime: L(
      'يونيو إلى أغسطس للطقس الدافئ.',
      'June–August for warmer weather.',
      'Jun–August untuk cuaca lebih panas.'
    ),
    gettingThere: L(
      'طيران عبر اسطنبول أو دبي إلى موسكو.',
      'Flights to Moscow via Istanbul or Dubai.',
      'Penerbangan ke Moscow melalui Istanbul atau Dubai.'
    ),
    currency: 'RUB',
    language: L(
      'الروسية والإنجليزية في الفنادق',
      'Russian, English in hotels',
      'Rusia, Inggeris di hotel'
    ),
    highlights: [
      {
        title: L('موسكو', 'Moscow', 'Moscow'),
        body: L(
          'الساحة الحمراء، الكرملين، والمترو الفني.',
          'Red Square, the Kremlin and the ornate metro.',
          'Red Square, Kremlin dan metro yang berhias.'
        )
      },
      {
        title: L('سانت بطرسبرغ', 'St Petersburg', 'St Petersburg'),
        body: L(
          'متحف الإرميتاج وقصور القياصرة.',
          'The Hermitage and the tsars’ palaces.',
          'Hermitage dan istana tsar.'
        )
      }
    ],
    faqs: [
      {
        q: L(
          'هل أحتاج دعوة تأشيرة لروسيا؟',
          'Do I need a visa invitation for Russia?',
          'Adakah saya perlukan jemputan visa untuk Rusia?'
        ),
        a: L(
          'نعم لمعظم الجنسيات، ويمكن ترتيب الدعوة عبر شركات معتمدة. راسلونا قبل 6 أسابيع من السفر.',
          'Yes for most nationalities; an invitation can be arranged through licensed agencies. Contact us 6 weeks before travel.',
          'Ya untuk kebanyakan warganegara; jemputan boleh diatur melalui agensi berlesen. Hubungi kami 6 minggu sebelum perjalanan.'
        )
      }
    ],
    image: '/travel/dest-borneo.jpg',
    bookable: false,
    hotels: 23,
    places: 45
  }
];

export const CITIES: readonly City[] = [
  // ---- Malaysia ----
  {
    slug: 'kuala-lumpur',
    country: 'malaysia',
    name: L('كوالالمبور', 'Kuala Lumpur', 'Kuala Lumpur'),
    tagline: L(
      'العاصمة النابضة بالتسوق والمطاعم العربية',
      'The capital of shopping and Arabic dining',
      'Ibu negara membeli-belah dan restoran Arab'
    ),
    intro: L(
      'كوالالمبور هي بوابة ماليزيا: أبراج بتروناس التوأم، برج KL، شارع العرب للمطاعم الحلال، ومولات عالمية في بوكيت بينتانج وKLCC.',
      'Kuala Lumpur is Malaysia’s gateway: the Petronas Twin Towers, KL Tower, the halal restaurants of Arab Street, and world-class malls in Bukit Bintang and KLCC.',
      'Kuala Lumpur ialah pintu masuk Malaysia: Menara Berkembar Petronas, Menara KL, restoran halal di Jalan Arab, dan pusat beli-belah di Bukit Bintang dan KLCC.'
    ),
    bestTime: L(
      'طوال السنة؛ الأمطار المطيرة قصيرة بعد الظهر.',
      'Year-round; afternoon showers are short.',
      'Sepanjang tahun; hujan petang adalah singkat.'
    ),
    gettingThere: L(
      'مطار KLIA على بعد 45–60 دقيقة بالسيارة، أو قطار KLIA Ekspres في 28 دقيقة.',
      'KLIA airport is 45–60 minutes by car, or 28 minutes by KLIA Ekspres train.',
      'Lapangan terbang KLIA 45–60 minit dengan kereta, atau 28 minit dengan tren KLIA Ekspres.'
    ),
    highlights: [
      L(
        'أبراج بتروناس التوأم وحديقة KLCC',
        'Petronas Twin Towers and KLCC Park',
        'Menara Berkembar Petronas dan Taman KLCC'
      ),
      L(
        'شارع العرب ومطاعم الشاورما والمندي',
        'Arab Street and its shawarma and mandi restaurants',
        'Jalan Arab dan restoran shawarma serta mandi'
      ),
      L(
        'مولات بوكيت بينتانج (بافيليون، لوت 10)',
        'Bukit Bintang malls (Pavilion, Lot 10)',
        'Pusat beli-belah Bukit Bintang (Pavilion, Lot 10)'
      ),
      L(
        'باتو كايفز ومعابد المدينة',
        'Batu Caves and the city temples',
        'Batu Caves dan kuil bandar'
      )
    ],
    faqs: [
      {
        q: L(
          'أين نسكن في كوالالمبور؟',
          'Where should we stay in Kuala Lumpur?',
          'Di manakah perlu menginap di Kuala Lumpur?'
        ),
        a: L(
          'بوكيت بينتانج للعائلات ومحبي التسوق، وKLCC للإطلالات والهدوء، وسونواي قريبة من المساجد والمطاعم العربية.',
          'Bukit Bintang for families and shoppers, KLCC for views and calm, and Sunway near mosques and Arabic restaurants.',
          'Bukit Bintang untuk keluarga dan pembeli, KLCC untuk pemandangan dan ketenangan, dan Sunway berdekatan masjid serta restoran Arab.'
        )
      }
    ],
    image: '/travel/dest-kl.jpg',
    lat: 3.139,
    lng: 101.6869
  },
  {
    slug: 'langkawi',
    country: 'malaysia',
    name: L('لنكاوي', 'Langkawi', 'Langkawi'),
    tagline: L(
      'جزيرة الشواطئ والمنتجعات والشهر العسل',
      'Beach island of resorts and honeymoons',
      'Pulau pantai, resort dan bulan madu'
    ),
    intro: L(
      'أرخبيل من 99 جزيرة في بحر أندامان: شواطئ بيضاء، جسر السماء، تلفريك، وطبيعة خلابة. الوجهة الأولى لشهر العسل في ماليزيا.',
      'An archipelago of 99 islands on the Andaman Sea: white beaches, the Sky Bridge, cable car and stunning nature — Malaysia’s top honeymoon island.',
      'Gugusan 99 pulau di Laut Andaman: pantai putih, Sky Bridge, kereta kabel dan alam semula jadi — pulau bulan madu utama Malaysia.'
    ),
    bestTime: L(
      'ديسمبر إلى مارس (موسم الجفاف).',
      'December–March (dry season).',
      'Disember–Mac (musim kering).'
    ),
    gettingThere: L(
      'رحلة داخلية قصيرة من كوالالمبور (ساعة)، أو العبارة من بينانج/كوالا بيرليس.',
      'A short 1-hour domestic flight from Kuala Lumpur, or ferry from Penang/Kuala Perlis.',
      'Penerbangan domestik singkat 1 jam dari Kuala Lumpur, atau feri dari Penang/Kuala Perlis.'
    ),
    highlights: [
      L(
        'جسر السماء لتلفريك لنكاوي',
        'Langkawi Sky Bridge and cable car',
        'Sky Bridge dan kereta kabel Langkawi'
      ),
      L(
        'شاطئ سننغ وسباق البحر',
        'Chenang Beach and island hopping',
        'Pantai Chenang dan pulau berdekatan'
      ),
      L('حملة تسوق معفاة من الضرائب', 'Duty-free shopping', 'Membeli-belah bebas cukai')
    ],
    faqs: [
      {
        q: L(
          'كم يومًا نحتاج في لنكاوي؟',
          'How many days do we need in Langkawi?',
          'Berapa hari diperlukan di Langkawi?'
        ),
        a: L(
          '٣–٤ أيام تكفي لأهم الشواطئ والأنشطة، ويمكن إضافة سنغافورة أو بينانج.',
          '3–4 days cover the main beaches and activities; Penang or Singapore can be added.',
          '3–4 hari mencukupi untuk pantai dan aktiviti utama; Penang atau Singapura boleh ditambah.'
        )
      }
    ],
    image: '/travel/dest-langkawi.jpg',
    lat: 6.3528,
    lng: 99.8004
  },
  {
    slug: 'penang',
    country: 'malaysia',
    name: L('بينانج', 'Penang', 'Penang'),
    tagline: L(
      'جورج تاون التاريخية وأفضل طعام شعبي',
      'Heritage George Town and street food',
      'George Town warisan dan makanan jalanan'
    ),
    intro: L(
      'بينانج جزيرة تجمع التراث والطعام والشواطئ: جورج تاون المسجلة عالميًا، فن الشوارع، وأشهر المأكولات الحلال في ماليزيا.',
      'Penang blends heritage, food and beaches: UNESCO-listed George Town, street art and Malaysia’s best halal street food.',
      'Penang menggabungkan warisan, makanan dan pantai: George Town diiktiraf UNESCO, seni jalanan dan makanan halal terbaik Malaysia.'
    ),
    bestTime: L(
      'من نوفمبر إلى أبريل؛ وباقي السنة مقبولة.',
      'November–April; the rest of the year is fine too.',
      'November–April; sepanjang tahun juga sesuai.'
    ),
    gettingThere: L(
      'طيران مباشر إلى مطار بينانج أو سيارة (4 ساعات) من كوالالمبور.',
      'Direct flights to Penang, or a 4-hour drive from Kuala Lumpur.',
      'Penerbangan terus ke Penang, atau pemanduan 4 jam dari Kuala Lumpur.'
    ),
    highlights: [
      L(
        'جورج تاون القديمة وفن الشوارع',
        'Old George Town and street art',
        'George Town lama dan seni jalanan'
      ),
      L('تلة بينانج والمعبد', 'Penang Hill and the temple', 'Bukit Penang dan kuil'),
      L('شواطئ باتو فرينجي', 'Batu Ferringhi beaches', 'Pantai Batu Ferringhi')
    ],
    faqs: [
      {
        q: L(
          'هل بينانج مناسبة للعائلات؟',
          'Is Penang family friendly?',
          'Adakah Penang sesuai untuk keluarga?'
        ),
        a: L(
          'نعم: طعام حلال متنوع، شواطئ هادئة، وجولات ثقافية قصيرة تناسب الأطفال.',
          'Yes: varied halal food, calm beaches and short cultural tours that suit children.',
          'Ya: pelbagai makanan halal, pantai tenang dan lawatan budaya singkat sesuai untuk kanak-kanak.'
        )
      }
    ],
    image: '/travel/dest-penang.jpg',
    lat: 5.4141,
    lng: 100.3288
  },
  {
    slug: 'genting-highlands',
    country: 'malaysia',
    name: L('جنتنج هايلاند', 'Genting Highlands', 'Genting Highlands'),
    tagline: L(
      'مدينة الألعاب فوق السحاب',
      'The theme park above the clouds',
      'Taman tema di atas awan'
    ),
    intro: L(
      'منتجع جبلي على بعد ساعة من كوالالمبور: مدينة ألعاب داخلية وخارجية، تلفريك، ومولات. مناسبة كرحلة يوم كامل للعائلة.',
      'A mountain resort an hour from Kuala Lumpur: indoor and outdoor theme parks, a cable car and malls — a perfect family day trip.',
      'Resort gunung sejam dari Kuala Lumpur: taman tema dalam dan luar, kereta kabel dan pusat beli-belah — sesuai untuk lawatan sehari keluarga.'
    ),
    bestTime: L(
      'طوال السنة؛ الجو بارد (15–22°م) خذوا معكم جاكيت.',
      'Year-round; it is cool (15–22°C) so bring a jacket.',
      'Sepanjang tahun; cuaca sejuk (15–22°C) jadi bawa jaket.'
    ),
    gettingThere: L(
      'سيارة أو باص من كوالالمبور (ساعة تقريبًا)، أو تلفريك من Awana.',
      'By car or bus from Kuala Lumpur (about an hour), or cable car from Awana.',
      'Dengan kereta atau bas dari Kuala Lumpur (kira-kira sejam), atau kereta kabel dari Awana.'
    ),
    highlights: [
      L('ألعاب جنتنج سكاي وورلد', 'Genting SkyWorlds rides', 'Permainan Genting SkyWorlds'),
      L(
        'التلفريك وإطلالات الجبال',
        'Cable car and mountain views',
        'Kereta kabel dan pemandangan gunung'
      ),
      L(
        'التسوق في Premium Outlets',
        'Shopping at Premium Outlets',
        'Membeli-belah di Premium Outlets'
      )
    ],
    faqs: [
      {
        q: L(
          'هل يكفي يوم واحد لجنتنج؟',
          'Is one day enough for Genting?',
          'Cukupkah sehari untuk Genting?'
        ),
        a: L(
          'نعم، يمكن زيارتها كرحلة يوم كامل من كوالالمبور مع التلفريك.',
          'Yes, a full-day trip from Kuala Lumpur including the cable car works well.',
          'Ya, lawatan sehari penuh dari Kuala Lumpur termasuk kereta kabel sesuai.'
        )
      }
    ],
    image: '/travel/dest-kl.jpg',
    lat: 3.4232,
    lng: 101.7932
  },
  {
    slug: 'cameron-highlands',
    country: 'malaysia',
    name: L('كاميرون هايلاند', 'Cameron Highlands', 'Cameron Highlands'),
    tagline: L(
      'مزارع الشاي والفراولة والجو البارد',
      'Tea plantations, strawberries and cool air',
      'Ladang teh, strawberi dan udara sejuk'
    ),
    intro: L(
      'مرتفعات خضراء في ولاية باهانج: مزارع الشاي المدرجة، حدائق الفراولة، وممرات المشي. مثالية للعائلات ومحبي الطبيعة.',
      'Green highlands in Pahang state: terraced tea plantations, strawberry farms and walking trails — ideal for families and nature lovers.',
      'Tanah tinggi hijau di negeri Pahang: ladang teh berteres, ladang strawberi dan denai berjalan — sesuai untuk keluarga dan pencinta alam.'
    ),
    bestTime: L(
      'طوال السنة؛ الطقس بارد منعش.',
      'Year-round; cool and refreshing.',
      'Sepanjang tahun; sejuk dan segar.'
    ),
    gettingThere: L(
      'سيارة خاصة من كوالالمبور (3.5–4 ساعات).',
      'A private car from Kuala Lumpur (3.5–4 hours).',
      'Kereta persendirian dari Kuala Lumpur (3.5–4 jam).'
    ),
    highlights: [
      L('مزارع شاي بوه', 'BOH tea plantations', 'Ladang teh BOH'),
      L('حدائق الفراولة والفراولة الطازجة', 'Strawberry farms', 'Ladang strawberi'),
      L('الممرات الخضراء والشلالات', 'Green trails and waterfalls', 'Denai hijau dan air terjun')
    ],
    faqs: [
      {
        q: L(
          'هل كاميرون مناسبة ليوم واحد؟',
          'Is Cameron suitable for a day trip?',
          'Sesuaikah Cameron untuk lawatan sehari?'
        ),
        a: L(
          'الأفضل ليلة واحدة على الأقل لاستكشاف المزارع والممرات براحة.',
          'At least one night is better to explore the farms and trails comfortably.',
          'Sekurang-kurangnya satu malam lebih baik untuk meneroka ladang dan denai dengan selesa.'
        )
      }
    ],
    image: '/travel/dest-borneo.jpg',
    lat: 4.47,
    lng: 101.38
  },
  {
    slug: 'kota-kinabalu',
    country: 'malaysia',
    name: L('كوتا كينابالو', 'Kota Kinabalu', 'Kota Kinabalu'),
    tagline: L(
      'بوابة جبل كينابالو والجزر والبحر',
      'Gateway to Mount Kinabalu, islands and sea',
      'Pintu masuk Gunung Kinabalu, pulau dan laut'
    ),
    intro: L(
      'عاصمة صباح على جزيرة بورنيو: جبل كينابالو، حدائق ومحميات الحياة البرية، وجزر رائعة للسباحة.',
      'Sabah’s capital on Borneo: Mount Kinabalu, wildlife sanctuaries and beautiful islands for swimming.',
      'Ibu negeri Sabah di Borneo: Gunung Kinabalu, santuari hidupan liar dan pulau indah untuk berenang.'
    ),
    bestTime: L(
      'يناير إلى أبريل للأنشطة البحرية.',
      'January–April for sea activities.',
      'Januari–April untuk aktiviti laut.'
    ),
    gettingThere: L(
      'طيران داخلي من كوالالمبور (2.5 ساعة).',
      'Domestic flights from Kuala Lumpur (2.5 hours).',
      'Penerbangan domestik dari Kuala Lumpur (2.5 jam).'
    ),
    highlights: [
      L('حديقة جبل كينابالو', 'Kinabalu National Park', 'Taman Negara Kinabalu'),
      L('جزر تونكو عبد الرحمن', 'Tunku Abdul Rahman islands', 'Pulau Tunku Abdul Rahman'),
      L('مركز سيبيلوك لإنسان الغاب', 'Sepilok orangutan centre', 'Pusat orang utan Sepilok')
    ],
    faqs: [
      {
        q: L(
          'متى أفضل وقت لتسلق جبل كينابالو؟',
          'When is the best time to climb Mount Kinabalu?',
          'Bilakah masa terbaik mendaki Gunung Kinabalu?'
        ),
        a: L(
          'من يناير إلى أبريل والموسم الجاف؛ الحجز قبل أشهر عبر المنظمين المعتمدين.',
          'January–April in the dry season; book months ahead through licensed operators.',
          'Januari–April pada musim kering; tempah beberapa bulan awal melalui pengendali berlesen.'
        )
      }
    ],
    image: '/travel/dest-borneo.jpg',
    lat: 5.9804,
    lng: 116.0735
  },
  // ---- Indonesia ----
  {
    slug: 'bali',
    country: 'indonesia',
    name: L('بالي', 'Bali', 'Bali'),
    tagline: L(
      'جزيرة المعابد والشواطئ والأرز',
      'Island of temples, beaches and rice terraces',
      'Pulau kuil, pantai dan teres padi'
    ),
    intro: L(
      'بالي جزيرة الأسطورة: أوبود الخضراء، معابد البحر، شواطئ سيمينياك، والمنتجعات الفاخرة.',
      'Bali is the island of legends: green Ubud, sea temples, Seminyak beaches and luxury resorts.',
      'Bali pulau legenda: Ubud hijau, kuil laut, pantai Seminyak dan resort mewah.'
    ),
    bestTime: L(
      'مايو إلى سبتمبر (الجفاف).',
      'May–September (dry season).',
      'Mei–September (musim kering).'
    ),
    gettingThere: L(
      'طيران مباشر إلى دنبار من مدن الخليج أو عبر كوالالمبور.',
      'Direct flights to Denpasar from Gulf cities or via Kuala Lumpur.',
      'Penerbangan terus ke Denpasar dari bandar Teluk atau melalui Kuala Lumpur.'
    ),
    highlights: [
      L(
        'تلال أرز تيغالالانغ في أوبود',
        'Tegallalang rice terraces in Ubud',
        'Teres padi Tegallalang di Ubud'
      ),
      L('معبد تانا لوت', 'Tanah Lot temple', 'Kuil Tanah Lot'),
      L('شاطئ سيمينياك', 'Seminyak beach', 'Pantai Seminyak')
    ],
    faqs: [
      {
        q: L(
          'هل بالي مناسبة لشهر العسل؟',
          'Is Bali good for honeymooners?',
          'Adakah Bali sesuai untuk bulan madu?'
        ),
        a: L(
          'نعم، من أكثر الوجهات شعبية لشهر العسل مع فيَلّات خاصة وحمامات سبا.',
          'Yes — one of the most popular honeymoon destinations with private villas and spas.',
          'Ya — antara destinasi bulan madu paling popular dengan vila persendirian dan spa.'
        )
      }
    ],
    image: '/travel/dest-borneo.jpg',
    lat: -8.4095,
    lng: 115.1889
  },
  {
    slug: 'jakarta',
    country: 'indonesia',
    name: L('جاكرتا', 'Jakarta', 'Jakarta'),
    tagline: L(
      'عاصمة إندونيسيا الحيوية',
      'Indonesia’s bustling capital',
      'Ibu negara Indonesia yang meriah'
    ),
    intro: L(
      'جاكرتا عاصمة التجارة والتسوق: مونزومنت ناسيونال، مولات ضخمة، ومناطق تاريخية.',
      'Jakarta is the capital of trade and shopping: the National Monument, huge malls and historic quarters.',
      'Jakarta ibu kepada perdagangan dan membeli-belah: Monumen Nasional, pusat beli-belah besar dan kawasan bersejarah.'
    ),
    bestTime: L(
      'يونيو إلى سبتمبر للموسم الجاف.',
      'June–September for the dry season.',
      'Jun–September untuk musim kering.'
    ),
    gettingThere: L(
      'طيران مباشر إلى مطار سوكارنو هاتا.',
      'Direct flights to Soekarno-Hatta airport.',
      'Penerbangan terus ke lapangan terbang Soekarno-Hatta.'
    ),
    highlights: [
      L('مونزومنت ناسيونال', 'National Monument', 'Monumen Nasional'),
      L('مولات جراند إندونيسيا', 'Grand Indonesia malls', 'Pusat beli-belah Grand Indonesia'),
      L('المدينة القديمة', 'The Old Town', 'Bandar Lama')
    ],
    faqs: [
      {
        q: L(
          'هل جاكرتا مناسبة كوجهة عائلية؟',
          'Is Jakarta good for families?',
          'Adakah Jakarta sesuai untuk keluarga?'
        ),
        a: L(
          'نعم لمحبي التسوق والمطاعم؛ للشواطئ والطبيعة فضّلوا بالي.',
          'Yes for shopping and dining; for beaches and nature, prefer Bali.',
          'Ya untuk membeli-belah dan restoran; untuk pantai dan alam, pilih Bali.'
        )
      }
    ],
    image: '/travel/dest-kl.jpg',
    lat: -6.2088,
    lng: 106.8456
  },
  {
    slug: 'bandung',
    country: 'indonesia',
    name: L('باندونج', 'Bandung', 'Bandung'),
    tagline: L(
      'مدينة الهواء البارد والتسوق',
      'Cool air and factory outlets',
      'Udara sejuk dan pusat beli-belah'
    ),
    intro: L(
      'باندونج وجهة إندونيسية محبوبة لهواء الجبل البارد، المزارع، والمقاهي الجميلة والتسوق.',
      'Bandung is a beloved Indonesian getaway: cool mountain air, farms, cafés and shopping.',
      'Bandung destinasi popular Indonesia: udara gunung sejuk, ladang, kafe dan membeli-belah.'
    ),
    bestTime: L('طوال السنة.', 'Year-round.', 'Sepanjang tahun.'),
    gettingThere: L(
      'قطار سريع (3 ساعات) من جاكرتا.',
      'A 3-hour fast train from Jakarta.',
      'Tren laju 3 jam dari Jakarta.'
    ),
    highlights: [
      L('فوهة بركان تانغكوبان بيراهو', 'Tangkuban Perahu crater', 'Kawah Tangkuban Perahu'),
      L('حدائق ومزارع الفراولة', 'Gardens and strawberry farms', 'Taman dan ladang strawberi'),
      L('التسوق في outlet', 'Outlet shopping', 'Membeli-belah di outlet')
    ],
    faqs: [
      {
        q: L(
          'كم تبعد باندونج عن جاكرتا؟',
          'How far is Bandung from Jakarta?',
          'Berapa jauh Bandung dari Jakarta?'
        ),
        a: L(
          'حوالي 3 ساعات بالقطار السريع.',
          'About 3 hours by fast train.',
          'Kira-kira 3 jam dengan tren laju.'
        )
      }
    ],
    image: '/travel/dest-penang.jpg',
    lat: -6.9175,
    lng: 107.6191
  },
  // ---- Thailand ----
  {
    slug: 'bangkok',
    country: 'thailand',
    name: L('بانكوك', 'Bangkok', 'Bangkok'),
    tagline: L(
      'المعابد والأسواق والمطاعم',
      'Temples, markets and dining',
      'Kuil, pasar dan restoran'
    ),
    intro: L(
      'بانكوك مدينة لا تنام: القصر الكبير، وات أرون، الأسواق العائمة، والتسوق في سيام. سهلة التنقل وساحرة بالليل.',
      'Bangkok never sleeps: the Grand Palace, Wat Arun, floating markets and Siam shopping. Easy to get around and magical at night.',
      'Bangkok tidak pernah tidur: Grand Palace, Wat Arun, pasar terapung dan membeli-belah di Siam. Mudah untuk bergerak dan memukau pada waktu malam.'
    ),
    bestTime: L(
      'نوفمبر إلى فبراير (أبرد وأجف).',
      'November–February (cooler and drier).',
      'November–Februari (lebih sejuk dan kering).'
    ),
    gettingThere: L(
      'طيران مباشر إلى مطار سوفارنابومي.',
      'Direct flights to Suvarnabhumi airport.',
      'Penerbangan terus ke lapangan terbang Suvarnabhumi.'
    ),
    highlights: [
      L('القصر الكبير ووات أرون', 'Grand Palace and Wat Arun', 'Grand Palace dan Wat Arun'),
      L('الأسواق العائمة', 'The floating markets', 'Pasar terapung'),
      L('سيام وأسواق الأقمشة', 'Siam and fabric markets', 'Siam dan pasar kain')
    ],
    faqs: [
      {
        q: L(
          'هل توجد مطاعم حلال في بانكوك؟',
          'Are there halal restaurants in Bangkok?',
          'Adakah restoran halal di Bangkok?'
        ),
        a: L(
          'نعم، تنتشر مطاعم حلال في مختلف الأحياء ونحيلكم إلى الأفضل.',
          'Yes, halal restaurants are spread across the city and we point you to the best.',
          'Ya, restoran halal tersebar di seluruh bandar dan kami tunjukkan yang terbaik.'
        )
      }
    ],
    image: '/travel/dest-penang.jpg',
    lat: 13.7563,
    lng: 100.5018
  },
  {
    slug: 'phuket',
    country: 'thailand',
    name: L('بوكيت', 'Phuket', 'Phuket'),
    tagline: L(
      'شواطئ تايلاند الكبرى',
      'Thailand’s largest beach island',
      'Pulau pantai terbesar Thailand'
    ),
    intro: L(
      'بوكيت أشهر جزر تايلاند: شواطئ رملية بيضاء، وخليج فانغ نغا، والجزر القريبة مثل فاي فاي.',
      'Phuket is Thailand’s best-known island: white sand beaches, Phang Nga Bay and nearby Phi Phi islands.',
      'Phuket pulau paling terkenal di Thailand: pantai berpasir putih, Teluk Phang Nga dan pulau Phi Phi berdekatan.'
    ),
    bestTime: L('نوفمبر إلى أبريل.', 'November–April.', 'November–April.'),
    gettingThere: L(
      'طيران مباشر أو رحلة داخلية من بانكوك.',
      'Direct flights or a domestic hop from Bangkok.',
      'Penerbangan terus atau domestik dari Bangkok.'
    ),
    highlights: [
      L('شاطئ باتونغ', 'Patong Beach', 'Pantai Patong'),
      L('رحلة فاي فاي بي', 'Phi Phi island trip', 'Lawatan pulau Phi Phi'),
      L('خليج فانغ نغا', 'Phang Nga Bay', 'Teluk Phang Nga')
    ],
    faqs: [
      {
        q: L(
          'ما أفضل شاطئ للعائلات في بوكيت؟',
          'Which beach is best for families in Phuket?',
          'Pantai mana terbaik untuk keluarga di Phuket?'
        ),
        a: L(
          'كارتا وكامالا هادئتان ومناسبتان للعائلات، وباتونغ للحياة الليلية.',
          'Kata and Kamala are quiet and family-friendly; Patong has the nightlife.',
          'Kata dan Kamala tenang serta mesra keluarga; Patong mempunyai kehidupan malam.'
        )
      }
    ],
    image: '/travel/dest-langkawi.jpg',
    lat: 7.8804,
    lng: 98.3923
  },
  {
    slug: 'chiang-mai',
    country: 'thailand',
    name: L('شيانغ ماي', 'Chiang Mai', 'Chiang Mai'),
    tagline: L(
      'شمال تايلاند الثقافي',
      'The cultural north of Thailand',
      'Utara Thailand yang berbudaya'
    ),
    intro: L(
      'شيانغ ماي مدينة المعابد القديمة والجبال: البلدة القديمة المسورة، معابد الذهب، والأسواق الليلية.',
      'Chiang Mai is a city of ancient temples and mountains: the walled Old City, golden temples and night markets.',
      'Chiang Mai bandar kuil lama dan gunung: Kota Lama bertembok, kuil emas dan pasar malam.'
    ),
    bestTime: L(
      'نوفمبر إلى فبراير (موسم الجفاف والبرودة).',
      'November–February (cool dry season).',
      'November–Februari (musim sejuk kering).'
    ),
    gettingThere: L(
      'رحلة داخلية ساعة من بانكوك.',
      'A one-hour domestic flight from Bangkok.',
      'Penerbangan domestik sejam dari Bangkok.'
    ),
    highlights: [
      L('البلدة القديمة المسورة', 'The walled Old City', 'Kota Lama bertembok'),
      L('معبد دوي سوتيب', 'Doi Suthep temple', 'Kuil Doi Suthep'),
      L('الأسواق الليلية', 'The night markets', 'Pasar malam')
    ],
    faqs: [
      {
        q: L(
          'متى أفضل وقت لزيارة شيانغ ماي؟',
          'When is the best time to visit Chiang Mai?',
          'Bilakah masa terbaik melawat Chiang Mai?'
        ),
        a: L(
          'من نوفمبر إلى فبراير للطقس البارد.',
          'November–February for cooler weather.',
          'November–Februari untuk cuaca lebih sejuk.'
        )
      }
    ],
    image: '/travel/dest-borneo.jpg',
    lat: 18.7883,
    lng: 98.9853
  },
  // ---- Singapore ----
  {
    slug: 'singapore-city',
    country: 'singapore',
    name: L('سنغافورة', 'Singapore', 'Singapura'),
    tagline: L('المدينة الحدائقية', 'The garden city', 'Bandar taman'),
    intro: L(
      'سنغافورة مدينة حديثة سهلة الاستكشاف: حدائق الخليج، مارينا باي ساندز، جزيرة سنتوسا، وأورشارد رود.',
      'Singapore is a modern, easy-to-explore city: Gardens by the Bay, Marina Bay Sands, Sentosa and Orchard Road.',
      'Singapura bandar moden yang mudah diterokai: Gardens by the Bay, Marina Bay Sands, Sentosa dan Orchard Road.'
    ),
    bestTime: L('طوال السنة.', 'Year-round.', 'Sepanjang tahun.'),
    gettingThere: L(
      'طيران مباشر إلى مطار تشانغي.',
      'Direct flights to Changi Airport.',
      'Penerbangan terus ke Lapangan Terbang Changi.'
    ),
    highlights: [
      L('حدائق الخليج', 'Gardens by the Bay', 'Gardens by the Bay'),
      L('سنتوسا', 'Sentosa', 'Sentosa'),
      L('أورشارد رود', 'Orchard Road', 'Orchard Road')
    ],
    faqs: [
      {
        q: L(
          'كيف نتنقل في سنغافورة؟',
          'How do we get around Singapore?',
          'Bagaimana untuk bergerak di Singapura?'
        ),
        a: L(
          'مترو MRT ممتاز ورخيص ويغطي كل المعالم.',
          'The MRT metro is excellent, cheap and covers every attraction.',
          'MRT sangat baik, murah dan meliputi semua tarikan.'
        )
      }
    ],
    image: '/travel/hero-kl.jpg',
    lat: 1.3521,
    lng: 103.8198
  },
  // ---- Turkey ----
  {
    slug: 'istanbul',
    country: 'turkey',
    name: L('إسطنبول', 'Istanbul', 'Istanbul'),
    tagline: L(
      'ملتقى التاريخ والثقافة',
      'Where history meets culture',
      'Tempat sejarah bertemu budaya'
    ),
    intro: L(
      'إسطنبول مدينة القارات: آيا صوفيا، الجامع الأزرق، البازار الكبير، وجولة البوسفور.',
      'Istanbul is the city of continents: Hagia Sophia, the Blue Mosque, the Grand Bazaar and a Bosphorus cruise.',
      'Istanbul bandar dua benua: Hagia Sophia, Masjid Biru, Grand Bazaar dan pelayaran Bosphorus.'
    ),
    bestTime: L(
      'أبريل–يونيو وسبتمبر–نوفمبر.',
      'April–June and September–November.',
      'April–Jun dan September–November.'
    ),
    gettingThere: L(
      'طيران مباشر إلى مطار إسطنبول.',
      'Direct flights to Istanbul Airport.',
      'Penerbangan terus ke Lapangan Terbang Istanbul.'
    ),
    highlights: [
      L(
        'آيا صوفيا والجامع الأزرق',
        'Hagia Sophia and the Blue Mosque',
        'Hagia Sophia dan Masjid Biru'
      ),
      L('البازار الكبير', 'The Grand Bazaar', 'Grand Bazaar'),
      L('رحلة البوسفور', 'Bosphorus cruise', 'Pelayaran Bosphorus')
    ],
    faqs: [
      {
        q: L(
          'كم يومًا نحتاج في إسطنبول؟',
          'How many days do we need in Istanbul?',
          'Berapa hari diperlukan di Istanbul?'
        ),
        a: L(
          '٣–٤ أيام لتغطية أهم المعالم والأسواق براحة.',
          '3–4 days to comfortably cover the main sights and markets.',
          '3–4 hari untuk meliputi tarikan dan pasar utama dengan selesa.'
        )
      }
    ],
    image: '/travel/dest-langkawi.jpg',
    lat: 41.0082,
    lng: 28.9784
  },
  {
    slug: 'cappadocia',
    country: 'turkey',
    name: L('كابادوكيا', 'Cappadocia', 'Cappadocia'),
    tagline: L(
      'أرض المناطيد والمدن الصخرية',
      'Land of balloons and cave cities',
      'Tanah belon dan bandar gua'
    ),
    intro: L(
      'كابادوكيا منطقة ساحرة في وسط تركيا: مناطيد الفجر، المساكن الكهفية، والأودية الصخرية.',
      'Cappadocia is a magical region in central Turkey: dawn balloons, cave dwellings and rock valleys.',
      'Cappadocia kawasan memukau di tengah Turki: belon waktu subuh, kediaman gua dan lembah batu.'
    ),
    bestTime: L(
      'أبريل–يونيو وسبتمبر–أكتوبر (الطقس مناسب للمناطيد).',
      'April–June and September–October (good balloon weather).',
      'April–Jun dan September–Oktober (cuaca baik untuk belon).'
    ),
    gettingThere: L(
      'رحلة داخلية من إسطنبول إلى كايسيري أو نفشهر (1.5 ساعة).',
      'A 1.5-hour domestic flight from Istanbul to Kayseri or Nevşehir.',
      'Penerbangan domestik 1.5 jam dari Istanbul ke Kayseri atau Nevşehir.'
    ),
    highlights: [
      L(
        'رحلة المناطيد عند الفجر',
        'Dawn hot-air balloon ride',
        'Penerbangan belon udara panas waktu subuh'
      ),
      L('مدينة غوريم', 'Göreme town', 'Bandar Göreme'),
      L('الوديان والكنائس الصخرية', 'Valleys and rock churches', 'Lembah dan gereja batu')
    ],
    faqs: [
      {
        q: L(
          'هل رحلة المناطيد مضمونة؟',
          'Is the balloon ride guaranteed?',
          'Adakah penerbangan belon dijamin?'
        ),
        a: L(
          'تُلغى الرحلات أحيانًا بسبب الرياح؛ نحجز لأول صباح متاح لزيادة الفرص.',
          'Flights can be cancelled for wind; we book the first available morning to maximise chances.',
          'Penerbangan boleh dibatalkan kerana angin; kami tempah pagi pertama yang tersedia untuk peluang terbaik.'
        )
      }
    ],
    image: '/travel/dest-kl.jpg',
    lat: 38.6431,
    lng: 34.8289
  },
  {
    slug: 'trabzon',
    country: 'turkey',
    name: L('طرابزون', 'Trabzon', 'Trabzon'),
    tagline: L(
      'جبال خضراء وبحيرة أوزنجول',
      'Green mountains and Uzungöl lake',
      'Gunung hijau dan tasik Uzungöl'
    ),
    intro: L(
      'طرابزون على البحر الأسود: بحيرة أوزنجول، الأديرة المعلقة، ومزارع الشاي.',
      'Trabzon on the Black Sea: Uzungöl lake, cliff monasteries and tea farms.',
      'Trabzon di Laut Hitam: tasik Uzungöl, biara di tebing dan ladang teh.'
    ),
    bestTime: L('مايو إلى سبتمبر.', 'May–September.', 'Mei–September.'),
    gettingThere: L(
      'طيران مباشر من إسطنبول إلى طرابزون.',
      'Direct flights from Istanbul to Trabzon.',
      'Penerbangan terus dari Istanbul ke Trabzon.'
    ),
    highlights: [
      L('بحيرة أوزنجول', 'Uzungöl lake', 'Tasik Uzungöl'),
      L('دير سوميلا', 'Sumela Monastery', 'Biara Sumela'),
      L('مزارع الشاي', 'Tea farms', 'Ladang teh')
    ],
    faqs: [
      {
        q: L(
          'كيف نتنقل في طرابزون؟',
          'How do we get around Trabzon?',
          'Bagaimana bergerak di Trabzon?'
        ),
        a: L(
          'الأفضل سيارة خاصة مع سائق؛ ننظمها لكم ضمن الباقة.',
          'A private car with a driver is best — we include it in the package.',
          'Kereta persendirian dengan pemandu paling baik — kami sertakan dalam pakej.'
        )
      }
    ],
    image: '/travel/dest-borneo.jpg',
    lat: 41.0027,
    lng: 39.7168
  },
  // ---- Maldives / Sri Lanka / Vietnam / Egypt / China / UK / Russia ----
  {
    slug: 'male',
    country: 'maldives',
    name: L('ماليه', 'Malé', 'Malé'),
    tagline: L(
      'عاصمة المالديف وبوابة المنتجعات',
      'The capital and resort gateway',
      'Ibu negara dan pintu masuk resort'
    ),
    intro: L(
      'ماليه محطة الانتقال إلى المنتجعات: أسواق محلية، ومطار قريب للطيران المائي.',
      'Malé is the transfer hub to the resorts: local markets and a nearby seaplane base.',
      'Malé hab pemindahan ke resort: pasar tempatan dan pangkalan kapal terbang laut berdekatan.'
    ),
    bestTime: L('نوفمبر إلى أبريل.', 'November–April.', 'November–April.'),
    gettingThere: L(
      'طيران مباشر إلى ماليه ثم قارب/طيران مائي للمنتجع.',
      'Direct flights to Malé then boat or seaplane to the resort.',
      'Penerbangan terus ke Malé kemudian bot atau kapal terbang laut ke resort.'
    ),
    highlights: [
      L('الأسواق المحلية', 'Local markets', 'Pasar tempatan'),
      L('الشعاب القريبة', 'Nearby reefs', 'Terumbu berdekatan')
    ],
    faqs: [],
    image: '/travel/dest-langkawi.jpg',
    lat: 4.1755,
    lng: 73.5093
  },
  {
    slug: 'colombo',
    country: 'sri-lanka',
    name: L('كولومبو', 'Colombo', 'Colombo'),
    tagline: L(
      'عاصمة سريلانكا التجارية',
      'Sri Lanka’s commercial capital',
      'Ibu negara komersial Sri Lanka'
    ),
    intro: L(
      'كولومبو مدينة ساحلية حيوية: الأسواق، المطاعم، والانطلاق إلى كاندي والشواطئ.',
      'Colombo is a lively coastal city: markets, dining and the launch point to Kandy and the beaches.',
      'Colombo bandar pantai yang meriah: pasar, restoran dan titik permulaan ke Kandy dan pantai.'
    ),
    bestTime: L('ديسمبر إلى مارس.', 'December–March.', 'Disember–Mac.'),
    gettingThere: L(
      'طيران مباشر إلى كولومبو.',
      'Direct flights to Colombo.',
      'Penerbangan terus ke Colombo.'
    ),
    highlights: [
      L('السوق المركزي', 'Central market', 'Pasar pusat'),
      L('الواجهة البحرية Galle Face', 'Galle Face seafront', 'Persisiran Galle Face')
    ],
    faqs: [],
    image: '/travel/dest-kl.jpg',
    lat: 6.9271,
    lng: 79.8612
  },
  {
    slug: 'kandy',
    country: 'sri-lanka',
    name: L('كاندي', 'Kandy', 'Kandy'),
    tagline: L(
      'مدينة معبد السن ومزارع الشاي',
      'City of the Temple of the Tooth and tea country',
      'Bandar Kuil Gigi Suci dan tanah teh'
    ),
    intro: L(
      'كاندي في المرتفعات الوسطى: بحيرة كاندي، معبد السن، ومزارع الشاي المحيطة.',
      'Kandy sits in the central highlands: Kandy Lake, the Temple of the Tooth and surrounding tea estates.',
      'Kandy di tanah tinggi tengah: Tasik Kandy, Kuil Gigi Suci dan ladang teh di sekeliling.'
    ),
    bestTime: L('ديسمبر إلى أبريل.', 'December–April.', 'Disember–April.'),
    gettingThere: L(
      'قطار جبلي جميل من كولومبو (3 ساعات).',
      'A scenic hill train from Colombo (3 hours).',
      'Tren bukit yang indah dari Colombo (3 jam).'
    ),
    highlights: [
      L('معبد السن', 'Temple of the Tooth', 'Kuil Gigi Suci'),
      L('بحيرة كاندي', 'Kandy Lake', 'Tasik Kandy')
    ],
    faqs: [],
    image: '/travel/dest-borneo.jpg',
    lat: 7.2906,
    lng: 80.6337
  },
  {
    slug: 'hanoi',
    country: 'vietnam',
    name: L('هانوي', 'Hanoi', 'Hanoi'),
    tagline: L(
      'العاصمة القديمة وخليج هالونغ',
      'Old capital and Halong Bay gateway',
      'Ibu negara lama dan pintu masuk Teluk Halong'
    ),
    intro: L(
      'هانوي مدينة البحيرات والبيوت القديمة: الحي القديم، بحيرة هوان كيم، والانطلاق لخليج هالونغ.',
      'Hanoi is a city of lakes and old houses: the Old Quarter, Hoan Kiem Lake and trips to Halong Bay.',
      'Hanoi bandar tasik dan rumah lama: Kuarters Lama, Tasik Hoan Kiem dan perjalanan ke Teluk Halong.'
    ),
    bestTime: L(
      'مارس–أبريل وسبتمبر–نوفمبر.',
      'March–April and September–November.',
      'Mac–April dan September–November.'
    ),
    gettingThere: L(
      'طيران إلى هانوي من كوالالمبور أو الخليج.',
      'Flights to Hanoi from Kuala Lumpur or the Gulf.',
      'Penerbangan ke Hanoi dari Kuala Lumpur atau Teluk.'
    ),
    highlights: [
      L('الحي القديم', 'The Old Quarter', 'Kuarters Lama'),
      L('بحيرة هوان كيم', 'Hoan Kiem Lake', 'Tasik Hoan Kiem')
    ],
    faqs: [],
    image: '/travel/dest-penang.jpg',
    lat: 21.0278,
    lng: 105.8342
  },
  {
    slug: 'ho-chi-minh-city',
    country: 'vietnam',
    name: L('مدينة هو تشي منه', 'Ho Chi Minh City', 'Ho Chi Minh City'),
    tagline: L('مدينة الجنوب النابضة', 'The bustling southern city', 'Bandar selatan yang meriah'),
    intro: L(
      'مدينة هو تشي منه مركز الأعمال والتاريخ: الأنهار، الأسواق، وأنفاق كو تشي.',
      'Ho Chi Minh City is the southern hub: rivers, markets and the Cu Chi tunnels.',
      'Ho Chi Minh City pusat selatan: sungai, pasar dan terowong Cu Chi.'
    ),
    bestTime: L('ديسمبر–أبريل.', 'December–April.', 'Disember–April.'),
    gettingThere: L(
      'طيران مباشر إلى مطار تان سون نات.',
      'Direct flights to Tan Son Nhat airport.',
      'Penerbangan terus ke lapangan terbang Tan Son Nhat.'
    ),
    highlights: [
      L('الأسواق الشعبية', 'Traditional markets', 'Pasar tradisional'),
      L('أنفاق كو تشي', 'Cu Chi tunnels', 'Terowong Cu Chi')
    ],
    faqs: [],
    image: '/travel/dest-kl.jpg',
    lat: 10.8231,
    lng: 106.6297
  },
  {
    slug: 'da-nang',
    country: 'vietnam',
    name: L('دا نانغ', 'Da Nang', 'Da Nang'),
    tagline: L('شواطئ وسط فيتنام', 'Central Vietnam beaches', 'Pantai tengah Vietnam'),
    intro: L(
      'دا نانغ مدينة الشواطئ: الجسر الذهبي، شواطئ الرمال، ومدينة هوي أن القديمة قريبة.',
      'Da Nang is the beach city: the Golden Bridge, sandy shores and nearby Hoi An.',
      'Da Nang bandar pantai: Jambatan Emas, pantai berpasir dan Hoi An berdekatan.'
    ),
    bestTime: L('فبراير–مايو.', 'February–May.', 'Februari–Mei.'),
    gettingThere: L(
      'طيران مباشر إلى دا نانغ.',
      'Direct flights to Da Nang.',
      'Penerbangan terus ke Da Nang.'
    ),
    highlights: [
      L('الجسر الذهبي', 'Golden Bridge', 'Jambatan Emas'),
      L('شاطئ مي خي', 'My Khe beach', 'Pantai My Khe')
    ],
    faqs: [],
    image: '/travel/dest-langkawi.jpg',
    lat: 16.0544,
    lng: 108.2022
  },
  {
    slug: 'cairo',
    country: 'egypt',
    name: L('القاهرة', 'Cairo', 'Kaherah'),
    tagline: L(
      'الأهرامات والمتحف والتاريخ',
      'Pyramids, museum and history',
      'Piramid, muzium dan sejarah'
    ),
    intro: L(
      'القاهرة مدينة الألف مأذنة: أهرامات الجيزة، المتحف المصري، وخان الخليلي.',
      'Cairo is the city of a thousand minarets: the Giza pyramids, Egyptian Museum and Khan El Khalili.',
      'Kaherah bandar seribu menara: piramid Giza, Muzium Mesir dan Khan El Khalili.'
    ),
    bestTime: L('أكتوبر–أبريل.', 'October–April.', 'Oktober–April.'),
    gettingThere: L(
      'طيران مباشر إلى مطار القاهرة.',
      'Direct flights to Cairo airport.',
      'Penerbangan terus ke lapangan terbang Kaherah.'
    ),
    highlights: [
      L('أهرامات الجيزة', 'Giza pyramids', 'Piramid Giza'),
      L('خان الخليلي', 'Khan El Khalili', 'Khan El Khalili')
    ],
    faqs: [],
    image: '/travel/dest-kl.jpg',
    lat: 30.0444,
    lng: 31.2357
  },
  {
    slug: 'sharm-el-sheikh',
    country: 'egypt',
    name: L('شرم الشيخ', 'Sharm El Sheikh', 'Sharm El Sheikh'),
    tagline: L(
      'شواطئ البحر الأحمر والغوص',
      'Red Sea beaches and diving',
      'Pantai Laut Merah dan menyelam'
    ),
    intro: L(
      'شرم الشيخ وجهة الغوص: شعاب مرجانية، شواطئ هادئة، ومحمية رأس محمد.',
      'Sharm El Sheikh is a diving destination: coral reefs, calm beaches and Ras Mohamed reserve.',
      'Sharm El Sheikh destinasi menyelam: terumbu karang, pantai tenang dan rizab Ras Mohamed.'
    ),
    bestTime: L('سبتمبر–يونيو.', 'September–June.', 'September–Jun.'),
    gettingThere: L(
      'طيران مباشر إلى مطار شرم الشيخ.',
      'Direct flights to Sharm El Sheikh airport.',
      'Penerbangan terus ke lapangan terbang Sharm El Sheikh.'
    ),
    highlights: [
      L('محمية رأس محمد', 'Ras Mohamed reserve', 'Rizab Ras Mohamed'),
      L('الغوص في الشعاب', 'Reef diving', 'Menyelam di terumbu')
    ],
    faqs: [],
    image: '/travel/dest-langkawi.jpg',
    lat: 27.9654,
    lng: 34.3618
  },
  {
    slug: 'beijing',
    country: 'china',
    name: L('بكين', 'Beijing', 'Beijing'),
    tagline: L(
      'سور الصين العظيم والمدينة المحرمة',
      'The Great Wall and the Forbidden City',
      'Tembok Besar dan Bandar Larangan'
    ),
    intro: L(
      'بكين عاصمة التاريخ الصيني: سور الصين العظيم، المدينة المحرمة، ومعابد السماء.',
      'Beijing is China’s historic capital: the Great Wall, the Forbidden City and the Temple of Heaven.',
      'Beijing ibu negara sejarah China: Tembok Besar, Bandar Larangan dan Kuil Syurga.'
    ),
    bestTime: L(
      'أبريل–مايو وسبتمبر–أكتوبر.',
      'April–May and September–October.',
      'April–Mei dan September–Oktober.'
    ),
    gettingThere: L(
      'طيران مباشر إلى بكين.',
      'Direct flights to Beijing.',
      'Penerbangan terus ke Beijing.'
    ),
    highlights: [
      L('سور الصين العظيم', 'The Great Wall', 'Tembok Besar'),
      L('المدينة المحرمة', 'The Forbidden City', 'Bandar Larangan')
    ],
    faqs: [],
    image: '/travel/dest-kl.jpg',
    lat: 39.9042,
    lng: 116.4074
  },
  {
    slug: 'shanghai',
    country: 'china',
    name: L('شنغهاي', 'Shanghai', 'Shanghai'),
    tagline: L(
      'أبراج المستقبل وذا بوند',
      'Futuristic towers and The Bund',
      'Menara masa depan dan The Bund'
    ),
    intro: L(
      'شنغهاي مدينة الحداثة: أبراج بودونغ، واجهة ذا بوند، وحدائق يوي.',
      'Shanghai is the modern metropolis: Pudong towers, The Bund promenade and Yu Garden.',
      'Shanghai metropolis moden: menara Pudong, promenade The Bund dan Taman Yu.'
    ),
    bestTime: L(
      'مارس–مايو وسبتمبر–نوفمبر.',
      'March–May and September–November.',
      'Mac–Mei dan September–November.'
    ),
    gettingThere: L(
      'طيران مباشر إلى شنغهاي.',
      'Direct flights to Shanghai.',
      'Penerbangan terus ke Shanghai.'
    ),
    highlights: [
      L('أبراج بودونغ', 'Pudong towers', 'Menara Pudong'),
      L('ذا بوند', 'The Bund', 'The Bund')
    ],
    faqs: [],
    image: '/travel/dest-penang.jpg',
    lat: 31.2304,
    lng: 121.4737
  },
  {
    slug: 'guangzhou',
    country: 'china',
    name: L('قوانزو', 'Guangzhou', 'Guangzhou'),
    tagline: L(
      'مدينة التجارة والأسواق',
      'The trade and markets city',
      'Bandar perdagangan dan pasar'
    ),
    intro: L(
      'قوانزو مركز تجاري عالمي: الأسواق الضخمة، معرض كانتون، ومأكولات جنوبية.',
      'Guangzhou is a global trade hub: massive markets, the Canton Fair and southern cuisine.',
      'Guangzhou hab perdagangan global: pasar besar, Pameran Canton dan masakan selatan.'
    ),
    bestTime: L(
      'أكتوبر–ديسمبر ومارس–مايو.',
      'October–December and March–May.',
      'Oktober–Disember dan Mac–Mei.'
    ),
    gettingThere: L(
      'طيران مباشر إلى قوانزو.',
      'Direct flights to Guangzhou.',
      'Penerbangan terus ke Guangzhou.'
    ),
    highlights: [
      L('الأسواق التجارية', 'Trade markets', 'Pasar perdagangan'),
      L('برج كانتون', 'Canton Tower', 'Menara Canton')
    ],
    faqs: [],
    image: '/travel/dest-kl.jpg',
    lat: 23.1291,
    lng: 113.2644
  },
  {
    slug: 'london',
    country: 'united-kingdom',
    name: L('لندن', 'London', 'London'),
    tagline: L(
      'المتاحف والتسوق والمسرح',
      'Museums, shopping and theatre',
      'Muzium, membeli-belah dan teater'
    ),
    intro: L(
      'لندن عاصمة الثقافة: المتحف البريطاني، بيغ بن، عين لندن، وأكسفورد ستريت.',
      'London is a culture capital: the British Museum, Big Ben, the London Eye and Oxford Street.',
      'London ibu budaya: Muzium British, Big Ben, London Eye dan Oxford Street.'
    ),
    bestTime: L('مايو–سبتمبر.', 'May–September.', 'Mei–September.'),
    gettingThere: L(
      'طيران مباشر إلى مطارات لندن.',
      'Direct flights to London airports.',
      'Penerbangan terus ke lapangan terbang London.'
    ),
    highlights: [
      L('عين لندن وبيغ بن', 'The London Eye and Big Ben', 'London Eye dan Big Ben'),
      L('المتحف البريطاني', 'The British Museum', 'Muzium British')
    ],
    faqs: [],
    image: '/travel/hero-kl.jpg',
    lat: 51.5072,
    lng: -0.1276
  },
  {
    slug: 'moscow',
    country: 'russia',
    name: L('موسكو', 'Moscow', 'Moscow'),
    tagline: L('الساحة الحمراء والكرملين', 'Red Square and the Kremlin', 'Red Square dan Kremlin'),
    intro: L(
      'موسكو عاصمة التاريخ الروسي: الساحة الحمراء، الكرملين، ومحطات المترو الفنية.',
      'Moscow is Russia’s historic capital: Red Square, the Kremlin and ornate metro stations.',
      'Moscow ibu negara sejarah Rusia: Red Square, Kremlin dan stesen metro berhias.'
    ),
    bestTime: L('مايو–سبتمبر.', 'May–September.', 'Mei–September.'),
    gettingThere: L(
      'طيران عبر اسطنبول أو دبي.',
      'Flights via Istanbul or Dubai.',
      'Penerbangan melalui Istanbul atau Dubai.'
    ),
    highlights: [
      L('الساحة الحمراء', 'Red Square', 'Red Square'),
      L('الكرملين', 'The Kremlin', 'Kremlin')
    ],
    faqs: [],
    image: '/travel/dest-kl.jpg',
    lat: 55.7558,
    lng: 37.6173
  },
  {
    slug: 'st-petersburg',
    country: 'russia',
    name: L('سانت بطرسبرغ', 'St Petersburg', 'St Petersburg'),
    tagline: L(
      'قصور القياصرة ومتاحف العالم',
      'Tsars’ palaces and world museums',
      'Istana tsar dan muzium dunia'
    ),
    intro: L(
      'سانت بطرسبرغ مدينة القنوات والقصور: متحف الإرميتاج، قصر بيترهوف، والليالي البيضاء.',
      'St Petersburg is a city of canals and palaces: the Hermitage, Peterhof and the White Nights.',
      'St Petersburg bandar terusan dan istana: Hermitage, Peterhof dan Malam Putih.'
    ),
    bestTime: L('يونيو–أغسطس.', 'June–August.', 'Jun–August.'),
    gettingThere: L(
      'قطار سريع من موسكو (4 ساعات).',
      'A 4-hour fast train from Moscow.',
      'Tren laju 4 jam dari Moscow.'
    ),
    highlights: [
      L('متحف الإرميتاج', 'The Hermitage', 'Hermitage'),
      L('قصر بيترهوف', 'Peterhof Palace', 'Istana Peterhof')
    ],
    faqs: [],
    image: '/travel/dest-langkawi.jpg',
    lat: 59.9343,
    lng: 30.3351
  }
];
