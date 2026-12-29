export enum PaymentMethod {
  JEEB = 'JEEB',
  CASH_KURAIMI = 'CASH_KURAIMI',
  ONE_CASH = 'ONE_CASH',
  FLOOSAK = 'FLOOSAK',
}

export interface PaymentMethodInfo {
  code: PaymentMethod;
  nameAr: string;
  shortNameAr: string;
  descriptionAr: string;
  recommended: boolean;
}

export const DIGITAL_WALLET_METHODS: PaymentMethodInfo[] = [
  {
    code: PaymentMethod.JEEB,
    nameAr: 'محفظة جيب الإلكترونية (Jeeb)',
    shortNameAr: 'محفظة جيب',
    descriptionAr: 'خصم فوري مباشر ومؤمن بنكياً بدون رسوم إضافية',
    recommended: true,
  },
  {
    code: PaymentMethod.CASH_KURAIMI,
    nameAr: 'كاش (بنك الكريمي)',
    shortNameAr: 'كاش (الكريمي)',
    descriptionAr: 'دفع إلكتروني عبر حساب محفظة كاش من بنك الكريمي',
    recommended: false,
  },
  {
    code: PaymentMethod.ONE_CASH,
    nameAr: 'ون كاش (One Cash)',
    shortNameAr: 'ون كاش',
    descriptionAr: 'تحويل فوري وآمن عبر محفظة ون كاش',
    recommended: false,
  },
  {
    code: PaymentMethod.FLOOSAK,
    nameAr: 'فلوسك (الأمل)',
    shortNameAr: 'فلوسك',
    descriptionAr: 'سداد رقمي عبر محفظة فلوسك التابعة لبنك الأمل',
    recommended: false,
  },
];

export const PAYMENT_METHOD_LABELS_AR: Record<PaymentMethod, string> = {
  [PaymentMethod.JEEB]: 'محفظة جيب الإلكترونية',
  [PaymentMethod.CASH_KURAIMI]: 'كاش (الكريمي)',
  [PaymentMethod.ONE_CASH]: 'ون كاش (One Cash)',
  [PaymentMethod.FLOOSAK]: 'فلوسك (الأمل)',
};
