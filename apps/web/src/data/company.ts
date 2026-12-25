// Company facts used by the website and the assistant's knowledge vault.

export const COMPANY = {
  name: 'NorthStars by Alyafie Group',
  nameAr: 'نورث ستارز من مجموعة اليافعي',
  website: 'https://northstars.my',
  ceo: {
    name: 'Yusof Nasir Al-Gharamah',
    title: 'Founder & CEO',
    titleAr: 'المؤسس والرئيس التنفيذي',
    email: 'yusof@northstars.my'
  },
  supremeLeaders: ['Maryam Nasir', 'Yusof Nasir'],
  whatsapp: '+60 11-5782 9925',
  whatsappLink: 'https://wa.me/601157829925',
  address: '12th Floor, KLCC Tower, Jalan Ampang, 50450 Kuala Lumpur, Malaysia',
  addressAr: 'الطابق 12، برج KLCC، جالان أمبانج، 50450 كوالالمبور، ماليزيا',
  businesses: {
    travel: { name: 'NorthStar Travel', nameAr: 'نورث ستار للسياحة والسفر' },
    medical: {
      name: 'Al-Gharamah Medical Tourism',
      nameAr: 'الغرامة للسياحة العلاجية'
    },
    ecommerce: { name: 'NorthStar eCommerce', nameAr: 'المتجر الإلكتروني' },
    ventures: {
      name: 'NorthStar Ventures & Second Home',
      nameAr: 'الاستثمار والأعمال والسكن الثاني'
    }
  }
} as const;
