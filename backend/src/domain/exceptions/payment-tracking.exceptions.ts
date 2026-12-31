export class OrderNotFoundException extends Error {
  constructor(message = 'Order not found') {
    super(message);
    this.name = 'OrderNotFoundException';
  }
}

export class PaymentNotFoundException extends Error {
  constructor(message = 'Payment transaction not found') {
    super(message);
    this.name = 'PaymentNotFoundException';
  }
}

export class PaymentAccessDeniedException extends Error {
  constructor(message = 'You do not have permission to access this order or payment') {
    super(message);
    this.name = 'PaymentAccessDeniedException';
  }
}

export class InvalidOrderTransitionException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidOrderTransitionException';
  }
}

export class PaymentAlreadyCompletedException extends Error {
  constructor(message = 'This order has already been paid') {
    super(message);
    this.name = 'PaymentAlreadyCompletedException';
  }
}

export class OrderCancelledException extends Error {
  constructor(message = 'Cannot process payment for a cancelled or delivered order') {
    super(message);
    this.name = 'OrderCancelledException';
  }
}

export class DuplicateTransactionRefException extends Error {
  constructor(message = 'A payment with this transaction reference already exists') {
    super(message);
    this.name = 'DuplicateTransactionRefException';
  }
}
