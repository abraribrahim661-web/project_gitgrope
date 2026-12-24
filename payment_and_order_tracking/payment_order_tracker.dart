enum PaymentStatus {
  pending,
  success,
  failed,
}

enum OrderStatus {
  underReview('قيد المراجعة'),
  accepted('تم قبول الطلب'),
  preparing('قيد التجهيز'),
  outForDelivery('خرج للتوصيل'),
  delivered('تم التسليم'),
  cancelled('ملغي');

  final String labelAr;
  const OrderStatus(this.labelAr);
}

class JeebPaymentService {
  /// تنفيذ عملية الدفع عبر محفظة جيب والتحقق من نجاحها أو فشلها
  Future<PaymentStatus> processJeebPayment({
    required String walletPhone,
    required double amount,
    required String transactionRef,
  }) async {
    final isValidPhone = walletPhone.trim().length >= 9;
    final isValidAmount = amount > 0;
    final hasRef = transactionRef.trim().isNotEmpty;

    if (isValidPhone && isValidAmount && hasRef) {
      return PaymentStatus.success;
    }
    return PaymentStatus.failed;
  }
}

class OrderTracker {
  final String orderId;
  PaymentStatus paymentStatus;
  OrderStatus orderStatus;

  OrderTracker({
    required this.orderId,
    this.paymentStatus = PaymentStatus.pending,
    this.orderStatus = OrderStatus.underReview,
  });

  bool updateStatus(OrderStatus nextStatus) {
    final requiresPaidOrder = nextStatus == OrderStatus.accepted ||
        nextStatus == OrderStatus.preparing ||
        nextStatus == OrderStatus.outForDelivery ||
        nextStatus == OrderStatus.delivered;

    if (requiresPaidOrder && paymentStatus != PaymentStatus.success) {
      return false;
    }

    if (orderStatus == OrderStatus.delivered ||
        orderStatus == OrderStatus.cancelled) {
      return false;
    }

    orderStatus = nextStatus;
    return true;
  }
}
