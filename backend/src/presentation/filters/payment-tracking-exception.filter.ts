import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import {
  DuplicateTransactionRefException,
  InvalidOrderTransitionException,
  OrderCancelledException,
  OrderNotFoundException,
  PaymentAccessDeniedException,
  PaymentAlreadyCompletedException,
  PaymentNotFoundException,
} from '../../domain/exceptions/payment-tracking.exceptions';

@Catch(
  OrderNotFoundException,
  PaymentNotFoundException,
  PaymentAccessDeniedException,
  InvalidOrderTransitionException,
  PaymentAlreadyCompletedException,
  OrderCancelledException,
  DuplicateTransactionRefException,
)
export class PaymentTrackingExceptionFilter implements ExceptionFilter {
  catch(exception: Error, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    let status = HttpStatus.BAD_REQUEST;
    let message = exception.message;

    if (exception instanceof OrderNotFoundException) {
      status = HttpStatus.NOT_FOUND;
      message = 'الطلب غير موجود';
    } else if (exception instanceof PaymentNotFoundException) {
      status = HttpStatus.NOT_FOUND;
      message = 'عملية الدفع غير موجودة';
    } else if (exception instanceof PaymentAccessDeniedException) {
      status = HttpStatus.FORBIDDEN;
      message = 'ليس لديك صلاحية للوصول إلى هذا الطلب أو تنفيذ هذا الإجراء';
    } else if (exception instanceof PaymentAlreadyCompletedException) {
      status = HttpStatus.CONFLICT;
      message = 'تم تأكيد دفع هذا الطلب مسبقاً';
    } else if (exception instanceof OrderCancelledException) {
      status = HttpStatus.CONFLICT;
      message = 'لا يمكن تنفيذ عملية دفع لطلب ملغي أو مسلم مسبقاً';
    } else if (exception instanceof DuplicateTransactionRefException) {
      status = HttpStatus.CONFLICT;
      message = 'رقم العملية المرجعي مستخدم مسبقاً، يرجى استخدام مرجع جديد أو تركه فارغاً';
    } else if (exception instanceof InvalidOrderTransitionException) {
      status = HttpStatus.BAD_REQUEST;
      message = exception.message;
    }

    response.status(status).json({
      statusCode: status,
      error: exception.name,
      message,
    });
  }
}
