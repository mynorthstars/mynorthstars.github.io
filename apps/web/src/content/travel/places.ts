import type { Hotel, L10n, Poi } from './types';

const L = (ar: string, en: string, ms: string): L10n => ({ ar, en, ms });

/* -------------------------------------------------------------------------- */
/*  ATTRACTIONS                                                               */
/* -------------------------------------------------------------------------- */

export const ATTRACTIONS: readonly Poi[] = [
  {
    slug: 'petronas-twin-towers',
    type: 'attraction',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('أبراج بتروناس التوأم', 'Petronas Twin Towers', 'Menara Berkembar Petronas'),
    summary: L(
      'أيقونة كوالالمبور وأطول برجين توأمين في العالم.',
      'Kuala Lumpur’s icon and the world’s tallest twin towers.',
      'Ikon Kuala Lumpur dan menara berkembar tertinggi di dunia.'
    ),
    description: L(
      'برجان بارتفاع 452 مترًا يزينان أفق المدينة، مع جسر سماوي في الطابق 41 وقمة تطل على كوالالمبور من الطابق 86. تحيط بهما حديقة KLCC ونافورة راقصة ليلًا.',
      'The 452 m towers define the skyline, with a skybridge on floor 41 and an observation deck on floor 86. KLCC Park and its dancing fountains sit at their feet.',
      'Menara 452 m ini mencorakkan langit kota, dengan jambatan langit di tingkat 41 dan dek pemerhatian di tingkat 86. Taman KLCC dan air pancut menari terletak di bawahnya.'
    ),
    address: L(
      'مركز كوالالمبور التجاري (KLCC)، كوالالمبور',
      'KLCC, Kuala Lumpur',
      'KLCC, Kuala Lumpur'
    ),
    hours: L(
      'حديقة KLCC مفتوحة 24 ساعة؛ قاعة التذاكر 9 صباحًا–9 مساءً',
      'KLCC Park open 24h; ticket desk 9am–9pm',
      'Taman KLCC dibuka 24 jam; kaunter tiket 9 pagi–9 malam'
    ),
    price: L(
      'الدخول إلى القمة بتذكرة (احجزوا مسبقًا)',
      'Observation deck by timed ticket (book ahead)',
      'Dek pemerhatian dengan tiket (tempah awal)'
    ),
    tip: L(
      'أفضل وقت للصور عند الغروب من حديقة KLCC أو من برج KL.',
      'Best photos at sunset from KLCC Park or KL Tower.',
      'Gambar terbaik semasa matahari terbenam dari Taman KLCC atau Menara KL.'
    ),
    image: '/travel/dest-kl.jpg',
    lat: 3.1579,
    lng: 101.7116,
    packageId: 'malaysia-3'
  },
  {
    slug: 'batu-caves',
    type: 'attraction',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('كهوف باتو', 'Batu Caves', 'Batu Caves'),
    summary: L(
      'معبد هندوسي داخل كهوف جيرية مع تمثال ذهبي ضخم.',
      'Hindu temple in limestone caves with a giant golden statue.',
      'Kuil Hindu dalam gua batu kapur dengan patung emas gergasi.'
    ),
    description: L(
      'كهوف طبيعية على بعد 30 دقيقة من وسط كوالالمبور، تصعد إليها 272 درجة ملوّنة نحو المعبد. تجربة ثقافية سريعة ومثالية للعائلات.',
      'Natural caves 30 minutes from central KL, with 272 colourful steps up to the temple — an easy cultural half-day for families.',
      'Gua semula jadi 30 minit dari pusat KL, dengan 272 tangga berwarna menuju kuil — separuh hari budaya yang mudah untuk keluarga.'
    ),
    address: L(
      'Gombak، سلانجور (شمال كوالالمبور)',
      'Gombak, Selangor (north of KL)',
      'Gombak, Selangor (utara KL)'
    ),
    hours: L('يوميًا 6 صباحًا–9 مساءً', 'Daily 6am–9pm', 'Harian 6 pagi–9 malam'),
    price: L('الدخول مجاني', 'Free entry', 'Masuk percuma'),
    tip: L(
      'اذهبوا صباحًا قبل الحر والزحام، وارتدوا ملابس محتشمة.',
      'Go early before the heat and crowds; dress modestly.',
      'Pergi awal sebelum panas dan sesak; berpakaian sopan.'
    ),
    image: '/travel/dest-kl.jpg',
    lat: 3.2379,
    lng: 101.684
  },
  {
    slug: 'merdeka-square',
    type: 'attraction',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('ميدان مرديكا', 'Merdeka Square', 'Dataran Merdeka'),
    summary: L(
      'ساحة الاستقلال التاريخية في قلب المدينة.',
      'The historic independence square in the heart of the city.',
      'Dataran kemerdekaan bersejarah di tengah bandar.'
    ),
    description: L(
      'ساحة كبيرة تحيط بها مباني الاستعمار القديمة وبرج ساعة السلطان عبد الصمد، وفي الجهة المقابلة نهر كلانغ ومسجد جامع.',
      'A wide square framed by colonial buildings and the Sultan Abdul Samad clock tower, with the Klang River and Jamek Mosque opposite.',
      'Dataran luas dikelilingi bangunan kolonial dan menara jam Sultan Abdul Samad, dengan Sungai Klang dan Masjid Jamek bertentangan.'
    ),
    address: L('وسط مدينة كوالالمبور', 'Central Kuala Lumpur', 'Pusat Kuala Lumpur'),
    hours: L('مفتوح دائمًا', 'Open all day', 'Dibuka sepanjang masa'),
    price: L('مجاني', 'Free', 'Percuma'),
    image: '/travel/dest-kl.jpg',
    lat: 3.1479,
    lng: 101.6935
  },
  {
    slug: 'kl-tower',
    type: 'attraction',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('برج KL', 'KL Tower', 'Menara KL'),
    summary: L(
      'إطلالة 360 درجة على كوالالمبور.',
      'A 360° panorama over Kuala Lumpur.',
      'Panorama 360° Kuala Lumpur.'
    ),
    description: L(
      'برج اتصالات بارتفاع 421 مترًا مع طابق مشاهدة دوّار ومطعم. منظر مثالي لأبراج بتروناس عند الغروب.',
      'A 421 m telecom tower with a revolving observation deck and restaurant — the best view of the Petronas Towers at sunset.',
      'Menara telekomunikasi 421 m dengan dek pemerhatian berputar dan restoran — pemandangan terbaik Menara Petronas waktu matahari terbenam.'
    ),
    address: L('Bukit Nanas، كوالالمبور', 'Bukit Nanas, Kuala Lumpur', 'Bukit Nanas, Kuala Lumpur'),
    hours: L('يوميًا 9 صباحًا–10 مساءً', 'Daily 9am–10pm', 'Harian 9 pagi–10 malam'),
    price: L('تذكرة طابق المشاهدة', 'Observation deck ticket', 'Tiket dek pemerhatian'),
    image: '/travel/dest-kl.jpg',
    lat: 3.1528,
    lng: 101.7038
  },
  {
    slug: 'langkawi-sky-bridge',
    type: 'attraction',
    country: 'malaysia',
    city: 'langkawi',
    name: L('جسر السماء لنكاوي', 'Langkawi Sky Bridge', 'Jambatan Langit Langkawi'),
    summary: L(
      'جسر معلق منحني فوق غابات لنكاوي المطيرة.',
      'A curved suspension bridge above Langkawi’s rainforest.',
      'Jambatan gantung melengkung di atas hutan Langkawi.'
    ),
    description: L(
      'جسر بطول 125 مترًا على ارتفاع 660 مترًا فوق سطح البحر، يوصل إليه بالتلفريك مع إطلالات على الجزر والبحر.',
      'A 125 m bridge at 660 m above sea level, reached by cable car with views over the islands and sea.',
      'Jambatan 125 m pada ketinggian 660 m dari aras laut, dicapai melalui kereta kabel dengan pemandangan pulau dan laut.'
    ),
    address: L(
      'جبل مات شينتشانغ، لنكاوي',
      'Mount Mat Cincang, Langkawi',
      'Gunung Mat Cincang, Langkawi'
    ),
    hours: L('يوميًا 9:30 صباحًا–7 مساءً', 'Daily 9:30am–7pm', 'Harian 9:30 pagi–7 malam'),
    price: L(
      'تذكرة التلفريك + الجسر',
      'Cable car + bridge ticket',
      'Tiket kereta kabel + jambatan'
    ),
    tip: L(
      'احجزوا التذاكر أول الصباح لتفادي الطوابير.',
      'Book the first morning slot to avoid queues.',
      'Tempah slot pagi pertama untuk elak beratur.'
    ),
    image: '/travel/dest-langkawi.jpg',
    lat: 6.3869,
    lng: 99.6721,
    packageId: 'malaysia-5'
  },
  {
    slug: 'george-town',
    type: 'attraction',
    country: 'malaysia',
    city: 'penang',
    name: L('جورج تاون', 'George Town', 'George Town'),
    summary: L(
      'مدينة تراثية بفن الشوارع والمطاعم الحلال.',
      'Heritage town with street art and halal food.',
      'Bandar warisan dengan seni jalanan dan makanan halal.'
    ),
    description: L(
      'موقع تراث عالمي لليونسكو: بيوت الصينية التقليدية، جداريات الشوارع الشهيرة، ومقاهي ومطاعم في كل زاوية.',
      'A UNESCO World Heritage site: traditional shophouses, famous murals and cafés on every corner.',
      'Tapak Warisan Dunia UNESCO: rumah kedai tradisional, mural terkenal dan kafe di setiap sudut.'
    ),
    address: L('جزيرة بينانج', 'Penang Island', 'Pulau Penang'),
    hours: L('مفتوح دائمًا', 'Open all day', 'Dibuka sepanjang masa'),
    price: L(
      'مجاني (بعض المتاحف بتذكرة)',
      'Free (some museums ticketed)',
      'Percuma (sesetengah muzium bertiket)'
    ),
    image: '/travel/dest-penang.jpg',
    lat: 5.4141,
    lng: 100.329
  },
  {
    slug: 'penang-hill',
    type: 'attraction',
    country: 'malaysia',
    city: 'penang',
    name: L('تلة بينانج', 'Penang Hill', 'Bukit Penang'),
    summary: L(
      'قطار جبلي وإطلالة على الجزيرة بأكملها.',
      'A funicular railway and views over the whole island.',
      'Kereta api funikular dan pemandangan seluruh pulau.'
    ),
    description: L(
      'يصعد بكم قطار جبلي مائل إلى ارتفاع 833 مترًا حيث الهواء البارد والحدائق والمعبد. رائع مع الأطفال.',
      'A funicular climbs to 833 m where the air is cool, with gardens and a temple — great with children.',
      'Funicular mendaki ke 833 m dengan udara sejuk, taman dan kuil — sesuai untuk kanak-kanak.'
    ),
    address: L('Air Itam، بينانج', 'Air Itam, Penang', 'Air Itam, Penang'),
    hours: L('يوميًا 6:30 صباحًا–11 مساءً', 'Daily 6:30am–11pm', 'Harian 6:30 pagi–11 malam'),
    price: L('تذكرة القطار الجبلي', 'Funicular ticket', 'Tiket funikular'),
    image: '/travel/dest-penang.jpg',
    lat: 5.4147,
    lng: 100.2754
  },
  {
    slug: 'genting-skyworlds',
    type: 'attraction',
    country: 'malaysia',
    city: 'genting-highlands',
    name: L('جنتنج سكاي وورلدز', 'Genting SkyWorlds', 'Genting SkyWorlds'),
    summary: L(
      'مدينة ألعاب عصرية فوق الجبال.',
      'A modern theme park above the mountains.',
      'Taman tema moden di atas gunung.'
    ),
    description: L(
      'ألعاب ومغامرات لكل الأعمار مع أقسام للأطفال الصغار، وتلفريك وإطلالات جبلية باردة.',
      'Rides and adventures for all ages with a little-kids area, cable car and cool mountain views.',
      'Permainan dan pengembaraan untuk semua umur dengan kawasan kanak-kanak, kereta kabel dan pemandangan gunung yang sejuk.'
    ),
    address: L('جنتنج هايلاند، باهانج', 'Genting Highlands, Pahang', 'Genting Highlands, Pahang'),
    hours: L('يوميًا حسب الجدول الموسمي', 'Daily, seasonal hours', 'Harian, waktu bermusim'),
    price: L('تذكرة يوم كامل', 'Full-day ticket', 'Tiket sehari penuh'),
    image: '/travel/dest-kl.jpg',
    lat: 3.4232,
    lng: 101.7932
  },
  {
    slug: 'boh-tea-plantation',
    type: 'attraction',
    country: 'malaysia',
    city: 'cameron-highlands',
    name: L('مزارع شاي بوه', 'BOH Tea Plantation', 'Ladang Teh BOH'),
    summary: L(
      'مزارع شاي مدرجة ومقهى بإطلالة خضراء.',
      'Terraced tea gardens with a café and green views.',
      'Ladang teh berteres dengan kafe dan pemandangan hijau.'
    ),
    description: L(
      'أكبر مزارع الشاي في ماليزيا على تلال كاميرون: جولة في المصنع، مقهى بإطلالة، وشاي طازج.',
      'Malaysia’s largest tea estate in the Cameron Highlands: a factory tour, scenic café and fresh tea.',
      'Ladang teh terbesar Malaysia di Cameron Highlands: lawatan kilang, kafe berpanorama dan teh segar.'
    ),
    address: L('تلال كاميرون، باهانج', 'Cameron Highlands, Pahang', 'Cameron Highlands, Pahang'),
    hours: L(
      'يوميًا 8:30 صباحًا–4:30 مساءً (الثلاثاء مغلق)',
      'Daily 8:30am–4:30pm (closed Tuesdays)',
      'Harian 8:30 pagi–4:30 petang (Selasa tutup)'
    ),
    price: L('الدخول مجاني', 'Free entry', 'Masuk percuma'),
    image: '/travel/dest-borneo.jpg',
    lat: 4.5313,
    lng: 101.3789
  },
  {
    slug: 'kinabalu-park',
    type: 'attraction',
    country: 'malaysia',
    city: 'kota-kinabalu',
    name: L('حديقة جبل كينابالو', 'Kinabalu National Park', 'Taman Negara Kinabalu'),
    summary: L(
      'أول موقع تراث عالمي في ماليزيا.',
      'Malaysia’s first UNESCO World Heritage site.',
      'Tapak Warisan Dunia UNESCO pertama Malaysia.'
    ),
    description: L(
      'غابات جبلية حول أعلى قمة في ماليزيا: ممرات مشي، نباتات نادرة، وإطلالات مذهلة.',
      'Mountain forests around Malaysia’s highest peak: walking trails, rare plants and stunning views.',
      'Hutan gunung di sekitar puncak tertinggi Malaysia: denai, tumbuhan nadir dan pemandangan memukau.'
    ),
    address: L('رانون، صباح', 'Ranau, Sabah', 'Ranau, Sabah'),
    hours: L('يوميًا 7 صباحًا–5 مساءً', 'Daily 7am–5pm', 'Harian 7 pagi–5 petang'),
    price: L('تذكرة دخول الحديقة', 'Park entry ticket', 'Tiket masuk taman'),
    image: '/travel/dest-borneo.jpg',
    lat: 6.0167,
    lng: 116.55
  },
  {
    slug: 'ubud-rice-terraces',
    type: 'attraction',
    country: 'indonesia',
    city: 'bali',
    name: L('تلال أرز أوبود', 'Ubud Rice Terraces', 'Teres Padi Ubud'),
    summary: L(
      'مدرجات أرز خضراء وأدغال استوائية.',
      'Green rice terraces and tropical jungle.',
      'Teres padi hijau dan hutan tropika.'
    ),
    description: L(
      'تلال تيغالالانغ الشهيرة: مشي بين المدرجات، جلسات تصوير، ومقاهي تطل على الأرز.',
      'The famous Tegallalang terraces: a walk through the paddies, photo spots and cafés overlooking the rice.',
      'Teres Tegallalang terkenal: berjalan antara sawah, tempat bergambar dan kafe menghadap sawah.'
    ),
    address: L('أوبود، بالي', 'Ubud, Bali', 'Ubud, Bali'),
    hours: L('يوميًا 7 صباحًا–6 مساءً', 'Daily 7am–6pm', 'Harian 7 pagi–6 petang'),
    price: L('تذكرة رمزية', 'Small entrance fee', 'Bayaran masuk kecil'),
    image: '/travel/dest-borneo.jpg',
    lat: -8.4312,
    lng: 115.2789
  },
  {
    slug: 'tanah-lot',
    type: 'attraction',
    country: 'indonesia',
    city: 'bali',
    name: L('معبد تانا لوت', 'Tanah Lot Temple', 'Kuil Tanah Lot'),
    summary: L(
      'معبد على صخرة في البحر عند الغروب.',
      'A sea temple on a rock at sunset.',
      'Kuil di atas batu di laut waktu matahari terbenam.'
    ),
    description: L(
      'من أشهر معابد بالي، يقع على صخرة في المحيط ويقدم أغرب إطلالة للغروب.',
      'One of Bali’s best-known temples, perched on a rock with a spectacular sunset.',
      'Antara kuil paling terkenal di Bali, terletak di atas batu dengan matahari terbenam yang hebat.'
    ),
    address: L('تابانان، بالي', 'Tabanan, Bali', 'Tabanan, Bali'),
    hours: L('يوميًا 7 صباحًا–7 مساءً', 'Daily 7am–7pm', 'Harian 7 pagi–7 malam'),
    price: L('تذكرة دخول', 'Entry ticket', 'Tiket masuk'),
    image: '/travel/dest-langkawi.jpg',
    lat: -8.6212,
    lng: 115.0868
  },
  {
    slug: 'grand-palace-bangkok',
    type: 'attraction',
    country: 'thailand',
    city: 'bangkok',
    name: L('القصر الكبير في بانكوك', 'Grand Palace Bangkok', 'Grand Palace Bangkok'),
    summary: L(
      'مجمع القصور الملكية والمعابد الذهبية.',
      'The royal palace complex and golden temples.',
      'Kompleks istana diraja dan kuil emas.'
    ),
    description: L(
      'مجمع تاريخي مهيب يضم معبد Emerald Buddha — من أهم معالم بانكوك.',
      'A magnificent historic complex home to the Emerald Buddha — Bangkok’s must-see.',
      'Kompleks bersejarah megah menempatkan Buddha Zamrud — tarikan wajib Bangkok.'
    ),
    address: L('Phra Nakhon، بانكوك', 'Phra Nakhon, Bangkok', 'Phra Nakhon, Bangkok'),
    hours: L('يوميًا 8:30 صباحًا–3:30 مساءً', 'Daily 8:30am–3:30pm', 'Harian 8:30 pagi–3:30 petang'),
    price: L('تذكرة دخول', 'Entry ticket', 'Tiket masuk'),
    tip: L(
      'اللباس المحتشم مطلوب (أكتاف ورُكب مغطاة).',
      'Modest dress required (shoulders and knees covered).',
      'Pakaian sopan diperlukan (bahu dan lutut ditutup).'
    ),
    image: '/travel/dest-penang.jpg',
    lat: 13.75,
    lng: 100.4913
  },
  {
    slug: 'phi-phi-islands',
    type: 'attraction',
    country: 'thailand',
    city: 'phuket',
    name: L('جزر فاي فاي', 'Phi Phi Islands', 'Pulau Phi Phi'),
    summary: L(
      'جزر تايلاند الشهيرة برحلات القوارب.',
      'Thailand’s famous boat-trip islands.',
      'Pulau lawatan bot terkenal Thailand.'
    ),
    description: L(
      'رحلة بحرية يوم كامل بين الجزر البيضاء والكهوف والشعاب المرجانية.',
      'A full-day boat trip between white islets, caves and coral reefs.',
      'Lawatan bot sehari penuh antara pulau putih, gua dan terumbu karang.'
    ),
    address: L(
      'خليج فانغ نغا، قبالة بوكيت',
      'Phang Nga Bay, off Phuket',
      'Teluk Phang Nga, luar Phuket'
    ),
    hours: L(
      'رحلات صباحية حسب المنظم',
      'Morning trips per operator',
      'Lawatan pagi mengikut pengendali'
    ),
    price: L('تختلف حسب الباقة', 'Varies by tour', 'Berbeza mengikut lawatan'),
    image: '/travel/dest-langkawi.jpg',
    lat: 7.7407,
    lng: 98.7784
  },
  {
    slug: 'doi-suthep-temple',
    type: 'attraction',
    country: 'thailand',
    city: 'chiang-mai',
    name: L('معبد دوي سوتيب', 'Doi Suthep Temple', 'Kuil Doi Suthep'),
    summary: L(
      'معبد ذهبي على قمة جبل يطل على شيانغ ماي.',
      'A golden mountaintop temple above Chiang Mai.',
      'Kuil emas di puncak gunung di atas Chiang Mai.'
    ),
    description: L(
      'معبد بوذي مهم يقع على ارتفاع 1,073 مترًا مع إطلالة شاملة على المدينة.',
      'A revered Buddhist temple at 1,073 m with panoramic city views.',
      'Kuil Buddha penting pada ketinggian 1,073 m dengan pemandangan penuh bandar.'
    ),
    address: L('دوي سوتيب، شيانغ ماي', 'Doi Suthep, Chiang Mai', 'Doi Suthep, Chiang Mai'),
    hours: L('يوميًا 6 صباحًا–8 مساءً', 'Daily 6am–8pm', 'Harian 6 pagi–8 malam'),
    price: L('تذكرة رمزية', 'Small entry fee', 'Bayaran masuk kecil'),
    image: '/travel/dest-borneo.jpg',
    lat: 18.8047,
    lng: 98.9216
  },
  {
    slug: 'gardens-by-the-bay',
    type: 'attraction',
    country: 'singapore',
    city: 'singapore-city',
    name: L('حدائق الخليج', 'Gardens by the Bay', 'Gardens by the Bay'),
    summary: L(
      'أشجار السوبر والبيوت الزجاجية في سنغافورة.',
      'Supertrees and glass conservatories in Singapore.',
      'Supertree dan rumah kaca di Singapura.'
    ),
    description: L(
      'حديقة مستقبلية ضخمة: غابة السوبرتري، قبة الزهور، وعرض الضوء والصوت ليلًا.',
      'A vast futuristic garden: the Supertree Grove, Flower Dome and the nightly light show.',
      'Taman futuristik luas: Supertree Grove, Flower Dome dan pertunjukan cahaya malam.'
    ),
    address: L('مارينا باي، سنغافورة', 'Marina Bay, Singapore', 'Marina Bay, Singapura'),
    hours: L('يوميًا 9 صباحًا–9 مساءً', 'Daily 9am–9pm', 'Harian 9 pagi–9 malam'),
    price: L(
      'القبة بتذكرة؛ الحديقة الخارجية مجانية',
      'Conservatories ticketed; outdoor gardens free',
      'Rumah kaca bertiket; taman luar percuma'
    ),
    image: '/travel/hero-kl.jpg',
    lat: 1.2816,
    lng: 103.8636
  },
  {
    slug: 'sentosa-island',
    type: 'attraction',
    country: 'singapore',
    city: 'singapore-city',
    name: L('جزيرة سنتوسا', 'Sentosa Island', 'Pulau Sentosa'),
    summary: L(
      'شواطئ ومدينة ملاهٍ ومغامرات عائلية.',
      'Beaches, theme parks and family adventures.',
      'Pantai, taman tema dan pengembaraan keluarga.'
    ),
    description: L(
      'جزيرة ترفيهية متكاملة: شواطئ، يونايفرسال ستوديوز، ألعاب مائية، وتلفريك.',
      'An all-in-one leisure island: beaches, Universal Studios, water parks and cable car.',
      'Pulau rekreasi lengkap: pantai, Universal Studios, taman air dan kereta kabel.'
    ),
    address: L('سنتوسا، سنغافورة', 'Sentosa, Singapore', 'Sentosa, Singapura'),
    hours: L(
      'مفتوحة 24 ساعة؛ المعالم بمواعيدها',
      'Open 24h; attractions have their own hours',
      'Dibuka 24 jam; tarikan ada waktu sendiri'
    ),
    price: L(
      'الدخول للجزيرة مجاني؛ المعالم بتذاكر',
      'Island entry free; attractions ticketed',
      'Masuk pulau percuma; tarikan bertiket'
    ),
    image: '/travel/hero-kl.jpg',
    lat: 1.2494,
    lng: 103.8303
  },
  {
    slug: 'hagia-sophia',
    type: 'attraction',
    country: 'turkey',
    city: 'istanbul',
    name: L('آيا صوفيا', 'Hagia Sophia', 'Hagia Sophia'),
    summary: L(
      'تحفة إسطنبول التاريخية.',
      'Istanbul’s historic masterpiece.',
      'Karya agung bersejarah Istanbul.'
    ),
    description: L(
      'مبنى يعود لأكثر من 1,500 عام ويجمع بين التاريخ الإسلامي والبيزنطي في قلب السلطان أحمد.',
      'A 1,500-year-old monument blending Islamic and Byzantine history in Sultanahmet.',
      'Monumen berusia 1,500 tahun menggabungkan sejarah Islam dan Byzantine di Sultanahmet.'
    ),
    address: L('السلطان أحمد، إسطنبول', 'Sultanahmet, Istanbul', 'Sultanahmet, Istanbul'),
    hours: L(
      'يوميًا (تختلف المواعيد للمصلين)',
      'Daily (prayer times vary)',
      'Harian (waktu solat berbeza)'
    ),
    price: L('تذكرة دخول للزوار', 'Visitor ticket', 'Tiket pelawat'),
    image: '/travel/dest-langkawi.jpg',
    lat: 41.0086,
    lng: 28.9802
  },
  {
    slug: 'cappadocia-balloons',
    type: 'attraction',
    country: 'turkey',
    city: 'cappadocia',
    name: L('مناطيد كابادوكيا', 'Cappadocia Balloons', 'Belon Cappadocia'),
    summary: L(
      'رحلة المناطيد عند شروق الشمس.',
      'Sunrise hot-air balloon flight.',
      'Penerbangan belon udara panas waktu matahari terbit.'
    ),
    description: L(
      'أشهر تجربة في تركيا: عشرات المناطيد ترتفع فوق الوديان الصخرية عند الفجر.',
      'Turkey’s most famous experience: dozens of balloons rising over the rock valleys at dawn.',
      'Pengalaman paling terkenal di Turki: puluhan belon naik di atas lembah batu waktu subuh.'
    ),
    address: L('غوريم، كابادوكيا', 'Göreme, Cappadocia', 'Göreme, Cappadocia'),
    hours: L('قبل الشروق', 'Before sunrise', 'Sebelum matahari terbit'),
    price: L('تُحجز مسبقًا حسب الفئة', 'Pre-booked by category', 'Ditempah awal mengikut kategori'),
    image: '/travel/dest-kl.jpg',
    lat: 38.6431,
    lng: 34.8289
  },
  {
    slug: 'blue-mosque',
    type: 'attraction',
    country: 'turkey',
    city: 'istanbul',
    name: L('الجامع الأزرق', 'Blue Mosque', 'Masjid Biru'),
    summary: L(
      'جامع عثماني بست مآذن وقباب زرقاء.',
      'An Ottoman mosque with six minarets and blue domes.',
      'Masjid Uthmaniyyah dengan enam menara dan kubah biru.'
    ),
    description: L(
      'من أجمل مساجد إسطنبول، يواجه آيا صوفيا ويُعد محطة أساسية في أي جولة.',
      'Among Istanbul’s most beautiful mosques, facing Hagia Sophia and a must on any tour.',
      'Antara masjid tercantik Istanbul, bertentangan Hagia Sophia dan wajib dalam mana-mana lawatan.'
    ),
    address: L('السلطان أحمد، إسطنبول', 'Sultanahmet, Istanbul', 'Sultanahmet, Istanbul'),
    hours: L(
      'مفتوح للصلاة، يُغلق أوقات الصلاة',
      'Open, closed during prayer times',
      'Dibuka, ditutup pada waktu solat'
    ),
    price: L('مجاني', 'Free', 'Percuma'),
    image: '/travel/dest-langkawi.jpg',
    lat: 41.0054,
    lng: 28.9768
  },
  {
    slug: 'giza-pyramids',
    type: 'attraction',
    country: 'egypt',
    city: 'cairo',
    name: L('أهرامات الجيزة', 'Giza Pyramids', 'Piramid Giza'),
    summary: L(
      'آخر عجائب الدنيا السبع القديمة.',
      'The last surviving ancient wonder of the world.',
      'Keajaiban dunia purba terakhir yang tinggal.'
    ),
    description: L(
      'الهرم الأكبر وأبو الهول على هضبة الجيزة — تجربة تاريخية لا تُنسى.',
      'The Great Pyramid and the Sphinx on the Giza plateau — an unforgettable historic experience.',
      'Piramid Agung dan Sphinx di penara Giza — pengalaman bersejarah tidak terlupakan.'
    ),
    address: L('هضبة الجيزة، القاهرة', 'Giza Plateau, Cairo', 'Penara Giza, Kaherah'),
    hours: L('يوميًا 7 صباحًا–5 مساءً', 'Daily 7am–5pm', 'Harian 7 pagi–5 petang'),
    price: L(
      'تذاكر الدخول والمناطق الداخلية',
      'Entry and inner-chamber tickets',
      'Tiket masuk dan ruang dalam'
    ),
    image: '/travel/dest-kl.jpg',
    lat: 29.9792,
    lng: 31.1342
  },
  {
    slug: 'great-wall',
    type: 'attraction',
    country: 'china',
    city: 'beijing',
    name: L('سور الصين العظيم', 'The Great Wall', 'Tembok Besar China'),
    summary: L(
      'أعظم إنجاز معماري في التاريخ.',
      'One of history’s greatest architectural feats.',
      'Salah satu kejayaan seni bina terhebat dalam sejarah.'
    ),
    description: L(
      'يمتد آلاف الكيلومترات، وأشهر أقسامه قريب من بكين (بادالينغ وميتيانيو).',
      'Stretching for thousands of kilometres, with its best sections near Beijing (Badaling and Mutianyu).',
      'Membentang beribu kilometer, dengan bahagian terbaik berhampiran Beijing (Badaling dan Mutianyu).'
    ),
    address: L('شمال بكين', 'North of Beijing', 'Utara Beijing'),
    hours: L('يوميًا 7:30 صباحًا–5:30 مساءً', 'Daily 7:30am–5:30pm', 'Harian 7:30 pagi–5:30 petang'),
    price: L('تذكرة + توصيل اختياري', 'Ticket + optional transfer', 'Tiket + pemindahan pilihan'),
    image: '/travel/dest-kl.jpg',
    lat: 40.4319,
    lng: 116.5704
  },
  {
    slug: 'the-bund',
    type: 'attraction',
    country: 'china',
    city: 'shanghai',
    name: L('ذا بوند', 'The Bund', 'The Bund'),
    summary: L(
      'واجهة شنغهاي الشهيرة وأفق بودونغ.',
      'Shanghai’s famous promenade and Pudong skyline.',
      'Promenade terkenal Shanghai dan langit Pudong.'
    ),
    description: L(
      'ممشى النهر مع مباني تاريخية في جهة وأبراج المستقبل في الجهة المقابلة.',
      'A riverside promenade with historic buildings on one side and futuristic towers opposite.',
      'Promenade tepi sungai dengan bangunan bersejarah di satu sisi dan menara futuristik bertentangan.'
    ),
    address: L('وسط شنغهاي', 'Central Shanghai', 'Pusat Shanghai'),
    hours: L('مفتوح دائمًا', 'Open all day', 'Dibuka sepanjang masa'),
    price: L('مجاني', 'Free', 'Percuma'),
    image: '/travel/dest-penang.jpg',
    lat: 31.2404,
    lng: 121.4903
  },
  {
    slug: 'big-ben',
    type: 'attraction',
    country: 'united-kingdom',
    city: 'london',
    name: L('بيغ بن وعين لندن', 'Big Ben & London Eye', 'Big Ben & London Eye'),
    summary: L(
      'معالم لندن الأيقونية على ضفاف التايمز.',
      'London’s iconic landmarks on the Thames.',
      'Mercu tanda London di tebing Thames.'
    ),
    description: L(
      'جولة مشي بين برج إليزابيث ومجلس البرلمان وعين لندن مع إطلالة على نهر التايمز.',
      'A walk between Elizabeth Tower, Parliament and the London Eye with Thames views.',
      'Perjalanan antara Menara Elizabeth, Parlimen dan London Eye dengan pemandangan Thames.'
    ),
    address: L('وستمنستر، لندن', 'Westminster, London', 'Westminster, London'),
    hours: L(
      'مفتوح دائمًا؛ عين لندن بتذاكر',
      'Open all day; London Eye ticketed',
      'Dibuka sepanjang masa; London Eye bertiket'
    ),
    price: L(
      'مجاني للتجول؛ تذاكر للعين',
      'Free to walk; Eye ticketed',
      'Percuma untuk berjalan; Eye bertiket'
    ),
    image: '/travel/hero-kl.jpg',
    lat: 51.5007,
    lng: -0.1246
  },
  {
    slug: 'red-square',
    type: 'attraction',
    country: 'russia',
    city: 'moscow',
    name: L('الساحة الحمراء', 'Red Square', 'Red Square'),
    summary: L(
      'قلب موسكو وكاتدرائية القديس باسيل.',
      'The heart of Moscow and St Basil’s Cathedral.',
      'Jantung Moscow dan Katedral St Basil.'
    ),
    description: L(
      'ساحة تاريخية تحيط بها الكرملين وكاتدرائية القديس باسيل ومتجر GUM.',
      'A historic square framed by the Kremlin, St Basil’s Cathedral and GUM department store.',
      'Dataran bersejarah dikelilingi Kremlin, Katedral St Basil dan GUM.'
    ),
    address: L('وسط موسكو', 'Central Moscow', 'Pusat Moscow'),
    hours: L('مفتوحة دائمًا', 'Open all day', 'Dibuka sepanjang masa'),
    price: L(
      'مجانية؛ المتحف الروسي بتذكرة',
      'Free; the State Museum is ticketed',
      'Percuma; Muzium Negara bertiket'
    ),
    image: '/travel/dest-kl.jpg',
    lat: 55.7539,
    lng: 37.6208
  },
  {
    slug: 'hermitage-museum',
    type: 'attraction',
    country: 'russia',
    city: 'st-petersburg',
    name: L('متحف الإرميتاج', 'The Hermitage Museum', 'Muzium Hermitage'),
    summary: L(
      'واحد من أكبر متاحف العالم في قصر الشتاء.',
      'One of the world’s greatest museums in the Winter Palace.',
      'Salah satu muzium terhebat dunia di Istana Musim Sejuk.'
    ),
    description: L(
      'أكثر من 3 ملايين قطعة فنية وتاريخية في قصور القياصرة — خصصوا له نصف يوم على الأقل.',
      'Over three million works of art in the tsars’ palaces — allow at least half a day.',
      'Lebih tiga juta karya seni di istana tsar — peruntukkan sekurang-kurangnya separuh hari.'
    ),
    address: L(
      'قصر الشتاء، سانت بطرسبرغ',
      'Winter Palace, St Petersburg',
      'Istana Musim Sejuk, St Petersburg'
    ),
    hours: L('الثلاثاء–الأحد 11 صباحًا–6 مساءً', 'Tue–Sun 11am–6pm', 'Selasa–Ahad 11 pagi–6 petang'),
    price: L('تذكرة دخول', 'Entry ticket', 'Tiket masuk'),
    image: '/travel/dest-langkawi.jpg',
    lat: 59.9398,
    lng: 30.3146
  }
];

/* -------------------------------------------------------------------------- */
/*  RESTAURANTS                                                               */
/* -------------------------------------------------------------------------- */

export const RESTAURANTS: readonly Poi[] = [
  {
    slug: 'al-gharamah-restaurant',
    type: 'restaurant',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('مطعم الغرامة العربي', 'Al-Gharamah Arab Restaurant', 'Restoran Al-Gharamah Arab'),
    summary: L(
      'مأكولات عربية طازجة من مطعمنا في كوالالمبور.',
      'Fresh Arabic dishes from our own Kuala Lumpur kitchen.',
      'Hidangan Arab segar dari dapur kami di Kuala Lumpur.'
    ),
    description: L(
      'مندي ولحم مشوي ومقبلات عربية بلمسة ماليزية، من مطبخنا العائلي. التوصيل متاح لعدة مناطق داخل كوالالمبور.',
      'Mandi rice, grills and Arabic mezze with a Malaysian touch from our family kitchen, with delivery across several KL areas.',
      'Nasi mandi, daging bakar dan mezze Arab dengan sentuhan Malaysia dari dapur keluarga kami, dengan penghantaran di beberapa kawasan KL.'
    ),
    address: L('كوالالمبور، ماليزيا', 'Kuala Lumpur, Malaysia', 'Kuala Lumpur, Malaysia'),
    hours: L('يوميًا 11 صباحًا–11 مساءً', 'Daily 11am–11pm', 'Harian 11 pagi–11 malam'),
    price: L('متوسط', 'Mid-range', 'Harga sederhana'),
    image: '/ecommerce/restaurant-dish.webp',
    lat: 3.1578,
    lng: 101.7123
  },
  {
    slug: 'hadramawt-kuala-lumpur',
    type: 'restaurant',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('مطاعم حضرموت', 'Hadramawt Restaurants', 'Restoran Hadramawt'),
    summary: L(
      'مأكولات يمنية أصيلة ومندي شهي.',
      'Authentic Yemeni food and delicious mandi.',
      'Makanan Yaman asli dan mandi lazat.'
    ),
    description: L(
      'سلسلة مطاعم عربية معروفة في كوالالمبور تقدم المندي والمظبي والعصائر الطازجة، محبوبة لدى العائلات الخليجية.',
      'A well-known Arabic restaurant chain in Kuala Lumpur serving mandi, madhbi and fresh juices — popular with Gulf families.',
      'Rangkaian restoran Arab terkenal di Kuala Lumpur menghidangkan mandi, madhbi dan jus segar — popular dengan keluarga Teluk.'
    ),
    address: L(
      'مناطق متعددة في كوالالمبور',
      'Several KL locations',
      'Beberapa lokasi di Kuala Lumpur'
    ),
    hours: L('يوميًا 10 صباحًا–12 منتصف الليل', 'Daily 10am–midnight', 'Harian 10 pagi–tengah malam'),
    price: L('متوسط', 'Mid-range', 'Harga sederhana'),
    image: '/ecommerce/food.webp',
    lat: 3.1511,
    lng: 101.7126
  },
  {
    slug: 'arab-street-kl',
    type: 'restaurant',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('شارع العرب', 'Arab Street (Jalan Alor area)', 'Jalan Arab (kawasan Jalan Alor)'),
    summary: L(
      'مطاعم عربية ومقاهي حلال في قلب بوكيت بينتانج.',
      'Arabic restaurants and halal cafés in Bukit Bintang.',
      'Restoran Arab dan kafe halal di Bukit Bintang.'
    ),
    description: L(
      'منطقة حيوية بعشرات المطاعم العربية (شاورما، مشاوي، مأكولات بحرية) وتبعد خطوات من مولات بوكيت بينتانج.',
      'A lively area with dozens of Arabic restaurants (shawarma, grills, seafood), steps from the Bukit Bintang malls.',
      'Kawasan meriah dengan puluhan restoran Arab (shawarma, panggang, makanan laut), beberapa langkah dari pusat beli-belah Bukit Bintang.'
    ),
    address: L(
      'شارع العرب، بوكيت بينتانج، كوالالمبور',
      'Arab Street, Bukit Bintang, Kuala Lumpur',
      'Jalan Arab, Bukit Bintang, Kuala Lumpur'
    ),
    hours: L('حتى وقت متأخر ليلًا', 'Open late', 'Dibuka lewat malam'),
    price: L('متنوع', 'Varied', 'Pelbagai'),
    image: '/ecommerce/food.webp',
    lat: 3.1478,
    lng: 101.7103
  },
  {
    slug: 'halal-bangkok',
    type: 'restaurant',
    country: 'thailand',
    city: 'bangkok',
    name: L('مطاعم حلال في بانكوك', 'Halal dining in Bangkok', 'Makanan halal di Bangkok'),
    summary: L(
      'أفضل المناطق والمطاعم الحلال في بانكوك.',
      'The best halal areas and restaurants in Bangkok.',
      'Kawasan dan restoran halal terbaik di Bangkok.'
    ),
    description: L(
      'يتركز الطعام الحلال حول مسجد Haroon والمطاعم قرب سيام؛ نرشدكم لأفضل الخيارات المناسبة للعائلات.',
      'Halal food clusters around Haroon Mosque and near Siam; we guide you to the best family-friendly spots.',
      'Makanan halal tertumpu di sekitar Masjid Haroon dan berhampiran Siam; kami tunjukkan pilihan terbaik untuk keluarga.'
    ),
    address: L('بانكوك', 'Bangkok', 'Bangkok'),
    hours: L('حسب المطعم', 'Per restaurant', 'Mengikut restoran'),
    price: L('متنوع', 'Varied', 'Pelbagai'),
    image: '/ecommerce/food.webp',
    lat: 13.7456,
    lng: 100.5151
  },
  {
    slug: 'halal-istanbul',
    type: 'restaurant',
    country: 'turkey',
    city: 'istanbul',
    name: L('مطاعم إسطنبول الحلال', 'Istanbul halal dining', 'Makanan halal Istanbul'),
    summary: L(
      'مأكولات تركية حلال في كل مكان تقريبًا.',
      'Turkish food is almost entirely halal.',
      'Makanan Turki hampir keseluruhannya halal.'
    ),
    description: L(
      'من الكباب والمشاوي إلى الحلويات والبكلاوة، تجربة طعام غنية في مدن تركيا. ننصحكم بمناطق السلطان أحمد وشيشلي.',
      'From kebabs and grills to baklava, Turkish dining is rich — try the Sultanahmet and Şişli areas.',
      'Dari kebab dan daging bakar ke baklava, makanan Turki sangat kaya — cuba kawasan Sultanahmet dan Şişli.'
    ),
    address: L('إسطنبول', 'Istanbul', 'Istanbul'),
    hours: L('حسب المطعم', 'Per restaurant', 'Mengikut restoran'),
    price: L('متنوع', 'Varied', 'Pelbagai'),
    image: '/ecommerce/food.webp',
    lat: 41.0082,
    lng: 28.9784
  },
  {
    slug: 'abu-tarek-koshary',
    type: 'restaurant',
    country: 'egypt',
    city: 'cairo',
    name: L('أبو طارق كشري', 'Abu Tarek Koshary', 'Abu Tarek Koshary'),
    summary: L(
      'أشهر طبق مصري شعبي.',
      'Egypt’s beloved koshary dish.',
      'Hidangan koshary kegemaran Mesir.'
    ),
    description: L(
      'طبق الكشري الشهير — أرز وعدس ومكرونة — تجربة مصرية أصيلة بأسعار اقتصادية للعائلات.',
      'The famous koshary of rice, lentils and pasta — an authentic, affordable Egyptian family meal.',
      'Koshary terkenal dengan nasi, dal dan pasta — hidangan keluarga Mesir yang asli dan berpatutan.'
    ),
    address: L('وسط القاهرة', 'Central Cairo', 'Pusat Kaherah'),
    hours: L(
      'يوميًا من الصباح المتأخر حتى منتصف الليل',
      'Daily from late morning to midnight',
      'Harian dari lewat pagi hingga tengah malam'
    ),
    price: L('اقتصادي', 'Budget', 'Bajet'),
    image: '/ecommerce/food.webp',
    lat: 30.0478,
    lng: 31.2625
  }
];

/* -------------------------------------------------------------------------- */
/*  MALLS                                                                     */
/* -------------------------------------------------------------------------- */

export const MALLS: readonly Poi[] = [
  {
    slug: 'suria-klcc',
    type: 'mall',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('سوريا KLCC', 'Suria KLCC', 'Suria KLCC'),
    summary: L(
      'المول الفاخر تحت أبراج بتروناس.',
      'The upscale mall beneath the Petronas Towers.',
      'Pusat beli-belah mewah di bawah Menara Petronas.'
    ),
    description: L(
      'علامات عالمية ومطاعم ومقهى يطل على نافورة KLCC، مع سينما وحديقة.',
      'Global brands, restaurants overlooking the KLCC fountains, a cinema and the park.',
      'Jenama global, restoran menghadap air pancut KLCC, panggung wayang dan taman.'
    ),
    address: L('KLCC، كوالالمبور', 'KLCC, Kuala Lumpur', 'KLCC, Kuala Lumpur'),
    hours: L('يوميًا 10 صباحًا–10 مساءً', 'Daily 10am–10pm', 'Harian 10 pagi–10 malam'),
    image: '/travel/dest-kl.jpg',
    lat: 3.1579,
    lng: 101.7121
  },
  {
    slug: 'pavilion-kl',
    type: 'mall',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('بافيليون كوالالمبور', 'Pavilion Kuala Lumpur', 'Pavilion Kuala Lumpur'),
    summary: L(
      'وجهة التسوق الأولى في بوكيت بينتانج.',
      'Bukit Bintang’s number-one shopping address.',
      'Alamat membeli-belah utama Bukit Bintang.'
    ),
    description: L(
      'مئات المتاجر من الفاخر إلى الشعبي، مع شارع طعام ومطاعم عربية قريبة.',
      'Hundreds of stores from luxury to high street, a food street and Arabic restaurants nearby.',
      'Ratusan kedai dari mewah ke jalanan, jalan makanan dan restoran Arab berdekatan.'
    ),
    address: L(
      'بوكيت بينتانج، كوالالمبور',
      'Bukit Bintang, Kuala Lumpur',
      'Bukit Bintang, Kuala Lumpur'
    ),
    hours: L('يوميًا 10 صباحًا–10 مساءً', 'Daily 10am–10pm', 'Harian 10 pagi–10 malam'),
    image: '/travel/dest-kl.jpg',
    lat: 3.1487,
    lng: 101.7135
  },
  {
    slug: 'berjaya-times-square',
    type: 'mall',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('بيرجايا تايمز سكوير', 'Berjaya Times Square', 'Berjaya Times Square'),
    summary: L(
      'مول ضخم مع مدينة ألعاب داخلية.',
      'A huge mall with an indoor theme park.',
      'Pusat beli-belah besar dengan taman tema dalam bangunan.'
    ),
    description: L(
      'واحد من أكبر المولات في كوالالمبور ويضم مدينة ملاهٍ داخلية مناسبة للعائلات.',
      'One of KL’s biggest malls with an indoor theme park — great for families.',
      'Salah satu pusat beli-belah terbesar di KL dengan taman tema dalam bangunan — sesuai untuk keluarga.'
    ),
    address: L('إيمبي، كوالالمبور', 'Imbi, Kuala Lumpur', 'Imbi, Kuala Lumpur'),
    hours: L('يوميًا 10 صباحًا–10 مساءً', 'Daily 10am–10pm', 'Harian 10 pagi–10 malam'),
    image: '/travel/dest-penang.jpg',
    lat: 3.1424,
    lng: 101.7103
  },
  {
    slug: 'mid-valley-megamall',
    type: 'mall',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('ميد فالي ميجا مول', 'Mid Valley Megamall', 'Mid Valley Megamall'),
    summary: L(
      'مول عائلي ضخم بأسعار متنوعة.',
      'A huge family mall with varied prices.',
      'Pusat beli-belah keluarga besar dengan harga pelbagai.'
    ),
    description: L(
      'أكثر من 300 متجر ومطاعم وسينما، متصل بفندق ومركز مؤتمرات.',
      'Over 300 shops, restaurants and a cinema, linked to a hotel and convention centre.',
      'Lebih 300 kedai, restoran dan panggung wayang, bersambung dengan hotel dan pusat konvensyen.'
    ),
    address: L(
      'ميد فالي سيتي، كوالالمبور',
      'Mid Valley City, Kuala Lumpur',
      'Mid Valley City, Kuala Lumpur'
    ),
    hours: L('يوميًا 10 صباحًا–10 مساءً', 'Daily 10am–10pm', 'Harian 10 pagi–10 malam'),
    image: '/travel/dest-kl.jpg',
    lat: 3.1185,
    lng: 101.6771
  },
  {
    slug: 'centralworld-bangkok',
    type: 'mall',
    country: 'thailand',
    city: 'bangkok',
    name: L('سنترال وورلد بانكوك', 'CentralWorld Bangkok', 'CentralWorld Bangkok'),
    summary: L(
      'أحد أكبر المولات في جنوب شرق آسيا.',
      'One of Southeast Asia’s largest malls.',
      'Salah satu pusat beli-belah terbesar di Asia Tenggara.'
    ),
    description: L(
      'متاجر ومطاعم ومناطق ترفيهية في قلب بانكوك التجاري.',
      'Shops, dining and entertainment in the heart of commercial Bangkok.',
      'Kedai, restoran dan hiburan di tengah Bangkok komersial.'
    ),
    address: L('سيام، بانكوك', 'Siam, Bangkok', 'Siam, Bangkok'),
    hours: L('يوميًا 10 صباحًا–10 مساءً', 'Daily 10am–10pm', 'Harian 10 pagi–10 malam'),
    image: '/travel/dest-penang.jpg',
    lat: 13.7466,
    lng: 100.5394
  },
  {
    slug: 'shoppes-marina-bay-sands',
    type: 'mall',
    country: 'singapore',
    city: 'singapore-city',
    name: L(
      'شوبس مارينا باي ساندز',
      'The Shoppes at Marina Bay Sands',
      'The Shoppes at Marina Bay Sands'
    ),
    summary: L(
      'مول فاخر على واجهة مارينا باي.',
      'A luxury mall on the Marina Bay waterfront.',
      'Pusat beli-belah mewah di tepi Marina Bay.'
    ),
    description: L(
      'علامات فاخرة ومطاعم وقناة داخلية مع قارب، بجوار حدائق الخليج.',
      'Luxury brands, restaurants and an indoor canal with a boat, next to Gardens by the Bay.',
      'Jenama mewah, restoran dan terusan dalam bangunan dengan bot, bersebelahan Gardens by the Bay.'
    ),
    address: L('مارينا باي، سنغافورة', 'Marina Bay, Singapore', 'Marina Bay, Singapura'),
    hours: L('يوميًا 10:30 صباحًا–11 مساءً', 'Daily 10:30am–11pm', 'Harian 10:30 pagi–11 malam'),
    image: '/travel/hero-kl.jpg',
    lat: 1.2834,
    lng: 103.8607
  }
];

/* -------------------------------------------------------------------------- */
/*  HOTELS                                                                    */
/* -------------------------------------------------------------------------- */

export const HOTELS: readonly Hotel[] = [
  {
    slug: 'impiana-klcc',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('فندق إمبيانا KLCC', 'Impiana KLCC Hotel', 'Impiana KLCC Hotel'),
    area: L(
      'KLCC – على بعد خطوات من البرجين',
      'KLCC – steps from the Twin Towers',
      'KLCC – beberapa langkah dari Menara Berkembar'
    ),
    description: L(
      'فندق 4 نجوم مثالي للعائلات: موقع مركزي، غرف واسعة، وإفطار حلال.',
      'A family-friendly 4-star with a central location, spacious rooms and halal breakfast.',
      'Hotel 4 bintang mesra keluarga dengan lokasi pusat, bilik luas dan sarapan halal.'
    ),
    stars: 4,
    rooms: [
      {
        name: L('غرفة ديلوكس', 'Deluxe Room', 'Bilik Deluxe'),
        note: L(
          'سرير كبير أو سريران، إطلالة مدينة',
          'King or twin, city view',
          'King atau twin, pemandangan bandar'
        )
      },
      {
        name: L('غرفة كلوب', 'Club Room', 'Bilik Club'),
        note: L(
          'خدمات صالة كلوب مضافة',
          'Club lounge access included',
          'Akses lounge Club disertakan'
        )
      },
      {
        name: L('جناح عائلي', 'Family Suite', 'Suite Keluarga'),
        note: L('مناسب 4 أشخاص', 'Sleeps four', 'Muat empat orang')
      }
    ],
    nearby: [
      {
        type: 'mall',
        name: L('سوريا KLCC', 'Suria KLCC', 'Suria KLCC'),
        distance: L('5 دقائق مشي', '5 min walk', '5 minit berjalan')
      },
      {
        type: 'attraction',
        name: L('أبراج بتروناس', 'Petronas Towers', 'Menara Petronas'),
        distance: L('7 دقائق مشي', '7 min walk', '7 minit berjalan')
      },
      {
        type: 'restaurant',
        name: L('شارع العرب', 'Arab Street', 'Jalan Arab'),
        distance: L('10 دقائق بالسيارة', '10 min drive', '10 minit memandu')
      }
    ],
    image: '/travel/dest-kl.jpg',
    lat: 3.156,
    lng: 101.713,
    bookingNote: L(
      'يمكن ترتيب فندق مماثل أو أفضل حسب الباقة.',
      'A similar or better hotel can be arranged per package.',
      'Hotel serupa atau lebih baik boleh diatur mengikut pakej.'
    )
  },
  {
    slug: 'mandarin-oriental-kl',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L(
      'فندق ماندارين أورينتال',
      'Mandarin Oriental Kuala Lumpur',
      'Mandarin Oriental Kuala Lumpur'
    ),
    area: L('KLCC – بإطلالة على الحديقة', 'KLCC – overlooking the park', 'KLCC – menghadap taman'),
    description: L(
      'فندق 5 نجوم فاخر بين البرجين وحديقة KLCC مع مسبح وإطلالات مذهلة.',
      'A luxury 5-star between the towers and KLCC Park with a pool and stunning views.',
      'Hotel 5 bintang mewah antara menara dan Taman KLCC dengan kolam dan pemandangan memukau.'
    ),
    stars: 5,
    rooms: [
      {
        name: L('غرفة فاخرة', 'Deluxe Room', 'Bilik Deluxe'),
        note: L('إطلالة حديقة', 'Park view', 'Pemandangan taman')
      },
      {
        name: L('غرفة بإطلالة البرجين', 'Twin Towers View Room', 'Bilik Pemandangan Menara'),
        note: L('إطلالة مباشرة على البرجين', 'Direct tower view', 'Pemandangan terus menara')
      },
      {
        name: L('جناح', 'Suite', 'Suite'),
        note: L('مع غرفة معيشة', 'With living room', 'Dengan ruang tamu')
      }
    ],
    nearby: [
      {
        type: 'mall',
        name: L('سوريا KLCC', 'Suria KLCC', 'Suria KLCC'),
        distance: L('5 دقائق مشي', '5 min walk', '5 minit berjalan')
      },
      {
        type: 'attraction',
        name: L('حديقة KLCC', 'KLCC Park', 'Taman KLCC'),
        distance: L('دقيقتان مشي', '2 min walk', '2 minit berjalan')
      }
    ],
    image: '/travel/dest-kl.jpg',
    lat: 3.1576,
    lng: 101.716,
    bookingNote: L(
      'مثالي لشهر العسل — نرتب لك تزيين الغرفة عند الطلب.',
      'Ideal for honeymoons — room decorations on request.',
      'Sesuai untuk bulan madu — hiasan bilik atas permintaan.'
    )
  },
  {
    slug: 'traders-hotel-kl',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('فندق تريدرز كوالالمبور', 'Traders Hotel Kuala Lumpur', 'Traders Hotel Kuala Lumpur'),
    area: L(
      'KLCC – إطلالة مباشرة على البرجين',
      'KLCC – direct Twin Towers view',
      'KLCC – pemandangan langsung Menara Berkembar'
    ),
    description: L(
      'فندق 4 نجوم بإطلالة من أشهر إطلالات المدينة على أبراج بتروناس.',
      'A 4-star with one of the city’s best Petronas Towers views.',
      'Hotel 4 bintang dengan salah satu pemandangan Menara Petronas terbaik di bandar.'
    ),
    stars: 4,
    rooms: [
      {
        name: L(
          'غرفة ديلوكس بإطلالة البرجين',
          'Twin Towers View Deluxe',
          'Deluxe Pemandangan Menara'
        ),
        note: L('إطلالة مباشرة', 'Direct view', 'Pemandangan langsung')
      },
      {
        name: L('غرفة كلوب', 'Club Room', 'Bilik Club'),
        note: L('خدمات الصالة', 'Lounge access', 'Akses lounge')
      }
    ],
    nearby: [
      {
        type: 'mall',
        name: L('سوريا KLCC', 'Suria KLCC', 'Suria KLCC'),
        distance: L('10 دقائق مشي', '10 min walk', '10 minit berjalan')
      }
    ],
    image: '/travel/dest-kl.jpg',
    lat: 3.1546,
    lng: 101.7154,
    bookingNote: L(
      'اطلبوا غرفة بإطلالة البرجين عند الحجز.',
      'Request a tower-view room when booking.',
      'Minta bilik pemandangan menara semasa menempah.'
    )
  },
  {
    slug: 'shangri-la-kl',
    country: 'malaysia',
    city: 'kuala-lumpur',
    name: L('فندق شانغريلا كوالالمبور', 'Shangri-La Kuala Lumpur', 'Shangri-La Kuala Lumpur'),
    area: L(
      'وسط المدينة – قرب شارع العرب',
      'City centre – near Arab Street',
      'Pusat bandar – berhampiran Jalan Arab'
    ),
    description: L(
      'فندق 5 نجوم كلاسيكي بحدائق ومسبح وخدمة عائلية ممتازة.',
      'A classic 5-star with gardens, a pool and excellent family service.',
      'Hotel 5 bintang klasik dengan taman, kolam dan perkhidmatan keluarga cemerlang.'
    ),
    stars: 5,
    rooms: [
      {
        name: L('غرفة ديلوكس', 'Deluxe Room', 'Bilik Deluxe'),
        note: L('مساحة واسعة', 'Generous space', 'Ruang luas')
      },
      {
        name: L('جناح عائلي', 'Family Suite', 'Suite Keluarga'),
        note: L('مرتبطان بغرفتين', 'Connects to two rooms', 'Bersambung ke dua bilik')
      }
    ],
    nearby: [
      {
        type: 'restaurant',
        name: L('شارع العرب', 'Arab Street', 'Jalan Arab'),
        distance: L('5 دقائق مشي', '5 min walk', '5 minit berjalan')
      },
      {
        type: 'mall',
        name: L('بافيليون', 'Pavilion', 'Pavilion'),
        distance: L('12 دقيقة مشي', '12 min walk', '12 minit berjalan')
      }
    ],
    image: '/travel/dest-kl.jpg',
    lat: 3.1537,
    lng: 101.7075,
    bookingNote: L(
      'مناسب للعائلات — أسرّة إضافية للأطفال عند الطلب.',
      'Family-friendly — extra beds for children on request.',
      'Mesra keluarga — katil tambahan untuk kanak-kanak atas permintaan.'
    )
  },
  {
    slug: 'pelangi-beach-resort',
    country: 'malaysia',
    city: 'langkawi',
    name: L('منتجع شاطئ بيلانجي', 'Pelangi Beach Resort & Spa', 'Pelangi Beach Resort & Spa'),
    area: L('شاطئ تشينانغ، لنكاوي', 'Chenang Beach, Langkawi', 'Pantai Chenang, Langkawi'),
    description: L(
      'منتجع 5 نجوم على الشاطئ بأكواخ تقليدية ومساحات خضراء — مثالي للعائلات والأعراس.',
      'A 5-star beachfront resort with traditional chalets and gardens — great for families and honeymoons.',
      'Resort 5 bintang di tepi pantai dengan chalet tradisional dan taman — bagus untuk keluarga dan bulan madu.'
    ),
    stars: 5,
    rooms: [
      {
        name: L('شاليه بإطلالة الحديقة', 'Garden-view Chalet', 'Chalet Pemandangan Taman'),
        note: L('قريب من الشاطئ', 'Close to the beach', 'Dekat pantai')
      },
      {
        name: L('شاليه شاطئي', 'Beachfront Chalet', 'Chalet Tepi Pantai'),
        note: L('إطلالة مباشرة على البحر', 'Direct sea view', 'Pemandangan laut langsung')
      }
    ],
    nearby: [
      {
        type: 'attraction',
        name: L('تلفريك لنكاوي', 'Langkawi Cable Car', 'Kereta Kabel Langkawi'),
        distance: L('20 دقيقة بالسيارة', '20 min drive', '20 minit memandu')
      }
    ],
    image: '/travel/dest-langkawi.jpg',
    lat: 6.2974,
    lng: 99.7269,
    bookingNote: L(
      'مثالي لشهر العسل — نخبر المنتجع بالمناسبة.',
      'Ideal for honeymoons — we tell the resort the occasion.',
      'Sesuai untuk bulan madu — kami maklumkan majlis kepada resort.'
    )
  },
  {
    slug: 'westin-langkawi',
    country: 'malaysia',
    city: 'langkawi',
    name: L(
      'فندق ويستن لنكاوي',
      'The Westin Langkawi Resort & Spa',
      'The Westin Langkawi Resort & Spa'
    ),
    area: L('شاطئ باسير تينغا، لنكاوي', 'Pantai Tengah, Langkawi', 'Pantai Tengah, Langkawi'),
    description: L(
      'منتجع 5 نجوم هادئ على شاطئ خاص مع مسبح وإطلالات على البحر.',
      'A quiet 5-star on a private beach with a pool and sea views.',
      'Resort 5 bintang tenang di pantai persendirian dengan kolam dan pemandangan laut.'
    ),
    stars: 5,
    rooms: [
      {
        name: L('غرفة ديلوكس بإطلالة البحر', 'Sea-view Deluxe', 'Deluxe Pemandangan Laut'),
        note: L('شرفة واسعة', 'Large balcony', 'Balkoni luas')
      },
      {
        name: L('فيلا بمسبح خاص', 'Private Pool Villa', 'Vila Kolam Persendirian'),
        note: L('مسبح خاص', 'Private pool', 'Kolam persendirian')
      }
    ],
    nearby: [
      {
        type: 'attraction',
        name: L('جسر السماء', 'Sky Bridge', 'Sky Bridge'),
        distance: L('25 دقيقة بالسيارة', '25 min drive', '25 minit memandu')
      }
    ],
    image: '/travel/dest-langkawi.jpg',
    lat: 6.2972,
    lng: 99.7285,
    bookingNote: L(
      'إطلالات البحر تُحجز مبكرًا في موسم الذروة.',
      'Sea views book out early in peak season.',
      'Pemandangan laut cepat penuh pada musim puncak.'
    )
  },
  {
    slug: 'hard-rock-penang',
    country: 'malaysia',
    city: 'penang',
    name: L('فندق هارد روك بينانج', 'Hard Rock Hotel Penang', 'Hard Rock Hotel Penang'),
    area: L(
      'شاطئ باتو فرينجي، بينانج',
      'Batu Ferringhi Beach, Penang',
      'Pantai Batu Ferringhi, Penang'
    ),
    description: L(
      'فندق عائلي على الشاطئ بمسبح كبير وأنشطة للأطفال.',
      'A family beachfront hotel with a big pool and kids’ activities.',
      'Hotel keluarga di tepi pantai dengan kolam besar dan aktiviti kanak-kanak.'
    ),
    stars: 4,
    rooms: [
      {
        name: L('غرفة ديلوكس', 'Deluxe Room', 'Bilik Deluxe'),
        note: L('مناسبة للعائلة', 'Family friendly', 'Mesra keluarga')
      },
      {
        name: L('غرفة عائلية', 'Family Room', 'Bilik Keluarga'),
        note: L('تتسع لأربعة', 'Sleeps four', 'Muat empat orang')
      }
    ],
    nearby: [
      {
        type: 'attraction',
        name: L('جورج تاون', 'George Town', 'George Town'),
        distance: L('20 دقيقة بالسيارة', '20 min drive', '20 minit memandu')
      }
    ],
    image: '/travel/dest-penang.jpg',
    lat: 5.4678,
    lng: 100.2435,
    bookingNote: L(
      'الغرف العائلية تنفد سريعًا في العطل المدرسية.',
      'Family rooms sell fast during school holidays.',
      'Bilik keluarga cepat habis pada cuti sekolah.'
    )
  },
  {
    slug: 'shangri-la-bangkok',
    country: 'thailand',
    city: 'bangkok',
    name: L('فندق شانغريلا بانكوك', 'Shangri-La Bangkok', 'Shangri-La Bangkok'),
    area: L('نهر تشاو فرايا، بانكوك', 'Chao Phraya River, Bangkok', 'Sungai Chao Phraya, Bangkok'),
    description: L(
      'فندق 5 نجوم على ضفاف النهر مع إطلالات رائعة وقوارب مجانية.',
      'A 5-star riverside hotel with great views and free shuttle boats.',
      'Hotel 5 bintang di tepi sungai dengan pemandangan hebat dan bot percuma.'
    ),
    stars: 5,
    rooms: [
      {
        name: L('غرفة ديلوكس بإطلالة النهر', 'River-view Deluxe', 'Deluxe Pemandangan Sungai'),
        note: L('إطلالة النهر', 'River view', 'Pemandangan sungai')
      },
      {
        name: L('جناح', 'Suite', 'Suite'),
        note: L('يشمل خدمات الصالة', 'Lounge access', 'Akses lounge')
      }
    ],
    nearby: [
      {
        type: 'attraction',
        name: L('وات أرون', 'Wat Arun', 'Wat Arun'),
        distance: L('20 دقيقة بالقارب', '20 min by boat', '20 minit dengan bot')
      }
    ],
    image: '/travel/dest-penang.jpg',
    lat: 13.7243,
    lng: 100.5138,
    bookingNote: L(
      'موقع مثالي لجولات المعابد والقوارب.',
      'Perfect base for temple and river trips.',
      'Tapak sempurna untuk lawatan kuil dan sungai.'
    )
  },
  {
    slug: 'marina-bay-sands',
    country: 'singapore',
    city: 'singapore-city',
    name: L('مارينا باي ساندز', 'Marina Bay Sands', 'Marina Bay Sands'),
    area: L('مارينا باي، سنغافورة', 'Marina Bay, Singapore', 'Marina Bay, Singapura'),
    description: L(
      'أيقونة سنغافورة: مسبح لا نهائي على السطح ومولات ومطاعم.',
      'Singapore’s icon: an infinity pool on the roof, plus malls and dining.',
      'Ikon Singapura: kolam infiniti di bumbung, pusat beli-belah dan restoran.'
    ),
    stars: 5,
    rooms: [
      {
        name: L('غرفة ديلوكس', 'Deluxe Room', 'Bilik Deluxe'),
        note: L('إطلالة مدينة', 'City view', 'Pemandangan bandar')
      },
      {
        name: L('غرفة بإطلالة الخليج', 'Bay-view Room', 'Bilik Pemandangan Teluk'),
        note: L('إطلالة مارينا باي', 'Marina Bay view', 'Pemandangan Marina Bay')
      }
    ],
    nearby: [
      {
        type: 'mall',
        name: L(
          'شوبس مارينا باي ساندز',
          'Shoppes at Marina Bay Sands',
          'Shoppes at Marina Bay Sands'
        ),
        distance: L('داخل الفندق', 'In the hotel', 'Dalam hotel')
      },
      {
        type: 'attraction',
        name: L('حدائق الخليج', 'Gardens by the Bay', 'Gardens by the Bay'),
        distance: L('10 دقائق مشي', '10 min walk', '10 minit berjalan')
      }
    ],
    image: '/travel/hero-kl.jpg',
    lat: 1.2834,
    lng: 103.8607,
    bookingNote: L(
      'مسبح السطح متاح لنزلاء الفندق فقط.',
      'The rooftop pool is for hotel guests only.',
      'Kolam bumbung untuk tetamu hotel sahaja.'
    )
  },
  {
    slug: 'hilton-istanbul-bosphorus',
    country: 'turkey',
    city: 'istanbul',
    name: L(
      'فندق هيلتون إسطنبول البوسفور',
      'Hilton Istanbul Bosphorus',
      'Hilton Istanbul Bosphorus'
    ),
    area: L('شيشلي، إسطنبول', 'Şişli, Istanbul', 'Şişli, Istanbul'),
    description: L(
      'فندق 5 نجوم في قلب إسطنبول على مقربة من مناطق التسوق والمطاعم.',
      'A 5-star in the heart of Istanbul near shopping and dining.',
      'Hotel 5 bintang di tengah Istanbul dekat membeli-belah dan restoran.'
    ),
    stars: 5,
    rooms: [
      {
        name: L('غرفة ديلوكس', 'Deluxe Room', 'Bilik Deluxe'),
        note: L('إطلالة مدينة', 'City view', 'Pemandangan bandar')
      },
      {
        name: L('غرفة بإطلالة البوسفور', 'Bosphorus-view Room', 'Bilik Pemandangan Bosphorus'),
        note: L('إطلالة مضيق', 'Strait view', 'Pemandangan selat')
      }
    ],
    nearby: [
      {
        type: 'attraction',
        name: L('آيا صوفيا', 'Hagia Sophia', 'Hagia Sophia'),
        distance: L('20 دقيقة بالسيارة', '20 min drive', '20 minit memandu')
      }
    ],
    image: '/travel/dest-langkawi.jpg',
    lat: 41.045,
    lng: 28.992,
    bookingNote: L(
      'موقع مثالي لاستكشاف إسطنبول.',
      'A great base for exploring Istanbul.',
      'Tapak bagus untuk meneroka Istanbul.'
    )
  }
];
