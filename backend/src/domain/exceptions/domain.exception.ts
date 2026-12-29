export class DomainException extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class EntityNotFoundException extends DomainException {
  constructor(message: string) {
    super(message, 'ENTITY_NOT_FOUND');
  }
}

export class ValidationDomainException extends DomainException {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR');
  }
}

export class InsufficientStockException extends DomainException {
  constructor(
    public readonly productName: string,
    public readonly availableQuantity: number,
    public readonly requestedQuantity: number,
  ) {
    super(
      availableQuantity <= 0
        ? `المنتج «${productName}» غير متوفر حالياً. يرجى تعديل السلة أو حذفه.`
        : `الكمية المطلوبة من «${productName}» (${requestedQuantity}) تتجاوز الكمية المتاحة (${availableQuantity}).`,
      'INSUFFICIENT_STOCK',
    );
  }
}

export class EmptyCartException extends DomainException {
  constructor() {
    super('سلة المشتريات فارغة. أضف منتجات قبل إرسال الطلب.', 'EMPTY_CART');
  }
}

export class InvalidOrderTransitionException extends DomainException {
  constructor(fromStatusLabel: string, toStatusLabel: string) {
    super(
      `لا يمكن تغيير حالة الطلب من «${fromStatusLabel}» إلى «${toStatusLabel}».`,
      'INVALID_ORDER_TRANSITION',
    );
  }
}

export class ForbiddenDomainException extends DomainException {
  constructor(message = 'ليس لديك صلاحية لتنفيذ هذا الإجراء.') {
    super(message, 'FORBIDDEN');
  }
}

export class UnauthorizedDomainException extends DomainException {
  constructor(message = 'بيانات تسجيل الدخول غير صحيحة أو انتهت صلاحية الجلسة.') {
    super(message, 'UNAUTHORIZED');
  }
}

export class ConflictDomainException extends DomainException {
  constructor(message: string) {
    super(message, 'CONFLICT');
  }
}
