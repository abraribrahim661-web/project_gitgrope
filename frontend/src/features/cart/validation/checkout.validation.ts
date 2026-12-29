export interface CheckoutFormState {
  addressMode: 'existing' | 'new';
  addressId?: number;
  addressDetails: string;
  contactPhone: string;
  paymentMethod: 'JAIB_WALLET' | 'DIGITAL_WALLET' | 'CASH_ON_DELIVERY';
}

export function validateCheckoutForm(form: CheckoutFormState): string | null {
  if (form.addressMode === 'existing') {
    if (!form.addressId) {
      return 'يرجى اختيار عنوان توصيل محفوظ أو إدخال عنوان جديد.';
    }
  } else {
    if (form.addressDetails.trim().length < 5) {
      return 'يرجى إدخال عنوان توصيل واضح ومفصل (5 أحرف على الأقل).';
    }
  }

  if (form.contactPhone.trim().length < 6) {
    return 'يرجى إدخال رقم هاتف صحيح للتواصل عند التوصيل.';
  }

  return null;
}
