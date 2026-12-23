// Business locations and delivery details for the eCommerce sub-brands.
//
// Everything here is meant to be replaced with the real details – the
// coordinates default to Kuala Lumpur city centre. Edit this file (or move the
// values to the admin later) and the pages update.

export interface BusinessLocation {
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
  latitude: number;
  longitude: number;
  phone: string;
  whatsapp: string;
  hours: string;
}

export const GROCERY_STORE: BusinessLocation = {
  nameAr: 'مخزن وبقالة البنجرامة العربية',
  nameEn: 'Al-Bangurama Arab Food & Grocery',
  addressAr: 'كوالالمبور، ماليزيا',
  addressEn: 'Kuala Lumpur, Malaysia',
  latitude: 3.1578,
  longitude: 101.7123,
  phone: '+601157829925',
  whatsapp: 'https://wa.me/601157829925',
  hours: '10:00 – 22:00'
};

export const RESTAURANT: BusinessLocation = {
  nameAr: 'مطعم البنجرامة العربي',
  nameEn: 'Al-Bangurama Arab Restaurant',
  addressAr: 'كوالالمبور، ماليزيا',
  addressEn: 'Kuala Lumpur, Malaysia',
  latitude: 3.1578,
  longitude: 101.7123,
  phone: '+601157829925',
  whatsapp: 'https://wa.me/601157829925',
  hours: '11:00 – 23:00'
};

/** Areas the restaurant delivers to (replace with the real coverage). */
export const RESTAURANT_DELIVERY_AREAS = [
  'KLCC',
  'Bukit Bintang',
  'Ampang',
  'Mont Kiara',
  'Cheras'
];

/** Same-city motorbike delivery is offered inside this radius (km). */
export const INSTANT_DELIVERY_RADIUS_KM = 15;
