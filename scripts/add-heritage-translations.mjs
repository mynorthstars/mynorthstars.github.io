// One-off: adds the heritage store strings to the EN and MS dictionaries.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const enPath = resolve(root, 'packages/i18n/dictionaries/en.json');
const msPath = resolve(root, 'packages/i18n/dictionaries/ms.json');

const pairs = [
  [
    'متجر التراث والحياة العربية',
    'Arabian Heritage & Lifestyle Store',
    'Arabian Heritage & Lifestyle Store'
  ],
  [
    'قسم جديد داخل NorthStar eCommerce: أزياء محتشمة ورجالية، مستلزمات صلاة، عطور عربية وهدايا مناسبات — نستوردها لكم من موردينا في الدول العربية.',
    "A new department inside NorthStar eCommerce: modest and men's wear, prayer essentials, Arabian fragrances and occasion gifts — sourced for you from our partners in Arab countries.",
    'Jabatan baharu dalam NorthStar eCommerce: pakaian sopan dan lelaki, keperluan solat, wangian Arab dan hadiah majlis — diimport untuk anda daripada rakan kami di negara Arab.'
  ],
  ['أزياء نسائية', "Women's wear", 'Fesyen wanita'],
  ['أزياء رجالية', "Men's wear", 'Fesyen lelaki'],
  ['مستلزمات الصلاة', 'Prayer essentials', 'Keperluan solat'],
  ['عطور وعناية', 'Fragrance & care', 'Wangian & penjagaan'],
  ['الأطفال والهدايا', 'Kids & gifts', 'Kanak-kanak & hadiah'],
  ['تصفح متجر التراث', 'Browse the heritage store', 'Layari kedai warisan'],
  [
    'منتجات من متجر التراث والحياة العربية',
    'Products from the Arabian Heritage & Lifestyle Store',
    'Produk dari Arabian Heritage & Lifestyle Store'
  ],
  [
    'أزياء محتشمة، أزياء رجالية تقليدية، مستلزمات صلاة، عطور عربية، وهدايا مناسبات — نستوردها لكم من موردينا في الدول العربية ونشحنها إلى جميع أنحاء ماليزيا.',
    'Modest wear, traditional menswear, prayer essentials, Arabian fragrances and occasion gifts — sourced from our partners in Arab countries and shipped across Malaysia.',
    'Pakaian sopan, pakaian tradisional lelaki, keperluan solat, wangian Arab dan hadiah majlis — diimport daripada rakan kami di negara Arab dan dihantar ke seluruh Malaysia.'
  ],
  ['تصفح الأقسام', 'Browse departments', 'Layari jabatan'],
  [
    'استيراد مباشر من موردينا',
    'Direct import from our suppliers',
    'Import terus daripada pembekal kami'
  ],
  ['قطع مختارة بعناية', 'Carefully selected pieces', 'Barangan pilihan'],
  [
    'صندوق هدايا عربي: سجادة صلاة ومسبحة ومصحف وعطر',
    'Arabian gift box: prayer mat, tasbih, Quran and attar',
    'Kotak hadiah Arab: sejadah, tasbih, Quran dan attar'
  ],
  ['قطعة', 'items', 'barangan'],
  ['متجر التراث', 'Heritage Store', 'Kedai Warisan'],
  [
    'من موردينا في الدول العربية',
    'From our partners in Arab countries',
    'Daripada rakan kami di negara Arab'
  ],
  [
    'نختار القطع من موردين معتمدين في السعودية والإمارات وتركيا والمغرب واليمن ومصر.',
    'We select pieces from trusted suppliers in Saudi Arabia, the UAE, Turkey, Morocco, Yemen and Egypt.',
    'Kami memilih barangan daripada pembekal dipercayai di Arab Saudi, UAE, Turki, Maghribi, Yaman dan Mesir.'
  ],
  ['تجهيز عند الطلب', 'Prepared to order', 'Disediakan mengikut pesanan'],
  [
    'بعد تأكيد الدفع نرتب الشراء والشحن من المورد، ونؤكد لكم مدة الوصول عبر واتساب.',
    'After payment we arrange the purchase and shipping from the supplier, and confirm the delivery window on WhatsApp.',
    'Selepas pembayaran kami menguruskan pembelian dan penghantaran daripada pembekal, dan mengesahkan tempoh ketibaan melalui WhatsApp.'
  ],
  ['توصيل داخل ماليزيا', 'Delivery in Malaysia', 'Penghantaran di Malaysia'],
  [
    'توصيل بدراجة نارية داخل المدينة وشحن وطني عبر PosLaju وDHL وFedEx.',
    'Motorbike delivery in the city and nationwide shipping with PosLaju, DHL and FedEx.',
    'Penghantaran motosikal dalam bandar dan penghantaran nasional melalui PosLaju, DHL dan FedEx.'
  ],
  [
    'أسعار القطع تشمل الاستيراد والتغليف. الشحن يُحسب عند الدفع.',
    'Prices include import and packaging. Shipping is calculated at checkout.',
    'Harga termasuk import dan pembungkusan. Penghantaran dikira semasa pembayaran.'
  ],
  [
    'أزياء محتشمة ورجالية، مستلزمات صلاة، عطور عربية وهدايا مناسبات — مستوردة من الدول العربية ومشحونة داخل ماليزيا.',
    "Modest and men's wear, prayer essentials, Arabian fragrances and occasion gifts — imported from Arab countries and shipped within Malaysia.",
    'Pakaian sopan dan lelaki, keperluan solat, wangian Arab dan hadiah majlis — diimport dari negara Arab dan dihantar dalam Malaysia.'
  ]
];

const en = JSON.parse(readFileSync(enPath, 'utf8'));
const ms = JSON.parse(readFileSync(msPath, 'utf8'));
for (const [ar, english, malay] of pairs) {
  en[ar] = english;
  ms[ar] = malay;
}
writeFileSync(enPath, JSON.stringify(en, null, 2) + '\n');
writeFileSync(msPath, JSON.stringify(ms, null, 2) + '\n');
console.log('Added', pairs.length, 'keys to en.json and ms.json');
