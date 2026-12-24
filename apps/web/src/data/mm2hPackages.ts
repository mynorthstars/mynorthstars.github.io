// MM2H (Malaysia My Second Home) pricing data for the Venture & Second Home page.
// Figures mirror MOTAC-standardized agent rates: RM 40,000 Silver & SEZ/SFZ,
// RM 55,000 Gold, RM 70,000 Platinum (main applicant), plus government fees.
//
// Only a MOTAC-licensed MM2H operator may submit applications directly. If the
// company is not yet licensed, these packages should be labelled as coordination
// with a licensed partner agency.

export interface Mm2hPackage {
  id: 'sez-sfz' | 'silver' | 'gold' | 'platinum';
  slug: string;
  name: string;
  name_ms: string;
  passLength: string;
  serviceFeeRm: number;
  govParticipationFeeRm: number;
  summary: string;
  summary_ms: string;
  includes: string[];
  highlighted?: boolean;
}

export interface Mm2hAddOn {
  id: string;
  title: string;
  priceLabel: string;
  detail: string;
}

export const MM2H_CONSULTATION = {
  title: 'Initial Eligibility Consultation',
  duration: '30 minutes (video call)',
  feeRm: 500,
  summary:
    'One-on-one session to pick the right tier (SEZ/SFZ, Silver, Gold, or Platinum), review USD fixed deposit and property budgets, and check family eligibility.',
  creditPolicy:
    'RM 500 is credited toward your full application package if you sign up within 30 days.',
};

export const MM2H_PACKAGES: Mm2hPackage[] = [
  {
    id: 'sez-sfz',
    slug: 'mm2h-sez-sfz-forest-city',
    name: 'SEZ / SFZ (Forest City)',
    name_ms: 'SEZ / SFZ (Forest City)',
    passLength: '10-Year Pass',
    serviceFeeRm: 40000,
    govParticipationFeeRm: 1000,
    summary:
      'For applicants aged 21+ investing in the Johor Special Economic / Financial Zone.',
    summary_ms:
      'Untuk pemohon berumur 21 tahun ke atas di Zon Ekonomi / Kewangan Khas Johor.',
    includes: [
      'Document preparation & submission',
      'Panel clinic medical check-up',
      'First-year medical insurance',
      'Visa fees & security bond handling',
    ],
  },
  {
    id: 'silver',
    slug: 'mm2h-silver-5-year',
    name: 'Silver',
    name_ms: 'Perak (Silver)',
    passLength: '5-Year Pass',
    serviceFeeRm: 40000,
    govParticipationFeeRm: 1000,
    summary:
      'Entry mainland tier (USD 150,000 fixed deposit and RM 600,000 minimum home).',
    summary_ms:
      'Peringkat asas Semenanjung (deposit tetap USD 150,000 dan rumah minimum RM 600,000).',
    includes: [
      'Document preparation & submission',
      'Panel clinic medical check-up',
      'First-year medical insurance',
      'Visa fees & security bond handling',
    ],
  },
  {
    id: 'gold',
    slug: 'mm2h-gold-15-year',
    name: 'Gold',
    name_ms: 'Emas (Gold)',
    passLength: '15-Year Pass',
    serviceFeeRm: 55000,
    govParticipationFeeRm: 3000,
    summary:
      'Long-stay mainland tier (USD 500,000 fixed deposit and RM 1,000,000 minimum home).',
    summary_ms:
      'Peringkat jangka panjang Semenanjung (deposit tetap USD 500,000 dan rumah minimum RM 1,000,000).',
    includes: [
      'Document preparation & submission',
      'Panel clinic medical check-up',
      'First-year medical insurance',
      'Visa fees & security bond handling',
    ],
    highlighted: true,
  },
  {
    id: 'platinum',
    slug: 'mm2h-platinum-20-year',
    name: 'Platinum',
    name_ms: 'Platinum',
    passLength: '20-Year Pass',
    serviceFeeRm: 70000,
    govParticipationFeeRm: 200000,
    summary:
      'Top mainland tier permitting work, business, and a foreign domestic helper.',
    summary_ms:
      'Peringkat tertinggi Semenanjung dengan kebenaran bekerja, berniaga dan pembantu rumah asing.',
    includes: [
      'Document preparation & submission',
      'Panel clinic medical check-up',
      'First-year medical insurance',
      'Visa fees & security bond handling',
    ],
  },
];

export const MM2H_ADD_ONS: Mm2hAddOn[] = [
  {
    id: 'dependent',
    title: 'Dependent application',
    priceLabel: 'RM 2,500 gov fee + handling',
    detail:
      'Per dependent government processing fee, plus RM 500/year pass fee, nationality-based visa fee, and agency handling fee (commonly RM 2,160 per additional dependent after the first).',
  },
  {
    id: 'property-support',
    title: 'Property purchase support',
    priceLabel: 'RM 3,500',
    detail:
      'Shortlisting qualifying homes, coordinating lawyer and stamp duty estimates, and tracking the 10-year hold rule.',
  },
  {
    id: 'arrival-settling',
    title: 'Arrival & settling-in add-on',
    priceLabel: 'RM 2,500',
    detail:
      'Airport pickup, local bank account opening for the USD fixed deposit, and panel clinic escort.',
  },
  {
    id: 'renewal',
    title: 'Pass renewal handling',
    priceLabel: 'RM 2,500',
    detail:
      'Service fee only; excludes official tier renewal fees of RM 300 to RM 5,000.',
  },
];
