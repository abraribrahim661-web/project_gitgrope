import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../authentication/hooks/use-auth';
import '../../payments-tracking.css';
import { PaymentStatusBanner } from '../components/payment-status-banner';
import { PaymentSummaryCard } from '../components/payment-summary-card';
import { WalletSelector } from '../components/wallet-selector';
import {
  fetchOrderPayments,
  fetchPaymentMethods,
  initiateDigitalWalletPayment,
  verifyDigitalWalletPayment,
} from '../services/payment-api';
import type {
  OrderPaymentSummary,
  PaymentMethodCode,
  PaymentMethodInfo,
  PaymentView,
} from '../types/payment.types';
import {
  formatYemeniRial,
  normalizeWalletPhone,
  validateWalletPhone,
} from '../validation/payment-validation';

export function PaymentPage() {
  const { orderId: orderIdParam } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { account, authorizedRequest } = useAuth();
  const orderId = Number(orderIdParam);

  const [methods, setMethods] = useState<PaymentMethodInfo[]>([]);
  const [summary, setSummary] = useState<OrderPaymentSummary | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodCode>('JEEB');
  const [walletPhone, setWalletPhone] = useState<string>(account?.phone ?? '');
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [lastResult, setLastResult] = useState<PaymentView | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [processingStep, setProcessingStep] = useState<'idle' | 'initiating' | 'verifying'>(
    'idle',
  );
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!Number.isInteger(orderId) || orderId <= 0) {
      setError('رقم الطلب غير صحيح');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [methodsList, orderSummary] = await Promise.all([
        fetchPaymentMethods(),
        fetchOrderPayments(authorizedRequest, orderId),
      ]);
      setMethods(methodsList);
      setSummary(orderSummary);
      if (orderSummary.latestPayment) {
        setLastResult(orderSummary.latestPayment);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحميل بيانات الدفع الإلكتروني',
      );
    } finally {
      setLoading(false);
    }
  }, [authorizedRequest, orderId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleConfirmPayment() {
    if (!summary || summary.isPaid || summary.orderStatus === 'CANCELLED') {
      return;
    }

    setError(null);
    const phoneError = validateWalletPhone(walletPhone);
    if (phoneError) {
      setError(phoneError);
      return;
    }

    try {
      // Step 1: Initiate payment transaction on the backend (server enforces order total)
      setProcessingStep('initiating');
      const initiated = await initiateDigitalWalletPayment(authorizedRequest, {
        orderId: summary.orderId,
        paymentMethod: selectedMethod,
        walletPhone: normalizeWalletPhone(walletPhone),
        transactionRef: transactionRef.trim() || undefined,
      });
      setLastResult(initiated);

      // Step 2: Verify transaction result with the payment provider adapter (FR-09)
      setProcessingStep('verifying');
      const verified = await verifyDigitalWalletPayment(
        authorizedRequest,
        initiated.transactionRef,
      );
      setLastResult(verified);

      // Refresh authoritative order payment summary from the backend
      const refreshed = await fetchOrderPayments(authorizedRequest, summary.orderId);
      setSummary(refreshed);
      if (verified.paymentStatus === 'FAILED') {
        setTransactionRef('');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'حدث خطأ أثناء معالجة عملية الدفع',
      );
    } finally {
      setProcessingStep('idle');
    }
  }

  const isProcessing = processingStep !== 'idle';
  const canPay =
    Boolean(summary) &&
    !summary?.isPaid &&
    summary?.orderStatus !== 'CANCELLED' &&
    summary?.orderStatus !== 'DELIVERED';

  return (
    <div className="mt-shell">
      <header className="mt-header">
        <div className="mt-header-inner mt-narrow">
          <div className="mt-header-start">
            <button
              type="button"
              className="mt-back-btn"
              aria-label="رجوع"
              onClick={() => navigate(-1)}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 22 }}>
                arrow_forward
              </span>
            </button>
            <h1 className="mt-header-title">الدفع الإلكتروني</h1>
          </div>
          <span className="mt-pill mt-pill-secure">
            <span
              className="material-symbols-outlined mt-icon-fill"
              style={{ fontSize: 14 }}
            >
              lock
            </span>
            <span>دفع آمن</span>
          </span>
        </div>
      </header>

      <main className="mt-main mt-narrow">
        {loading ? (
          <div className="mt-card mt-empty">
            <span
              className="material-symbols-outlined mt-spin-fast"
              style={{ fontSize: 32, color: 'var(--mt-primary)' }}
            >
              progress_activity
            </span>
            <span>جارٍ تحميل بيانات الطلب والمحافظ المتاحة...</span>
          </div>
        ) : !summary ? (
          <div className="mt-card mt-empty">
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 36, color: 'var(--mt-error)' }}
            >
              error
            </span>
            <span>{error ?? 'الطلب غير موجود'}</span>
            <Link to="/orders" className="mt-btn mt-btn-secondary mt-btn-sm">
              العودة إلى طلباتي
            </Link>
          </div>
        ) : (
          <>
            <PaymentSummaryCard summary={summary} />

            {error && (
              <div className="mt-banner mt-banner-error" role="alert">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  warning
                </span>
                <p>{error}</p>
              </div>
            )}

            {lastResult && (
              <PaymentStatusBanner
                orderId={summary.orderId}
                payment={lastResult}
                onRetry={
                  lastResult.paymentStatus === 'FAILED'
                    ? () => {
                        setLastResult(null);
                        setError(null);
                      }
                    : undefined
                }
              />
            )}

            {canPay ? (
              <WalletSelector
                methods={methods}
                selectedMethod={selectedMethod}
                onSelectMethod={setSelectedMethod}
                walletPhone={walletPhone}
                onWalletPhoneChange={setWalletPhone}
                transactionRef={transactionRef}
                onTransactionRefChange={setTransactionRef}
                isSandboxProvider={summary.isSandboxProvider}
                disabled={isProcessing}
              />
            ) : (
              !summary.isPaid && (
                <div className="mt-banner mt-banner-warning">
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                    block
                  </span>
                  <p>
                    لا يمكن تنفيذ عملية دفع لهذا الطلب لأن حالته الحالية:{' '}
                    <strong>{summary.orderStatusLabelAr}</strong>.
                  </p>
                </div>
              )
            )}

            {/* Payment Attempts History */}
            {summary.attempts.length > 0 && (
              <section className="mt-card" aria-label="سجل محاولات الدفع">
                <div className="mt-section-head" style={{ marginBottom: 10 }}>
                  <h2>سجل محاولات الدفع ({summary.attempts.length})</h2>
                  <span>موثّق من الخادم</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {summary.attempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="mt-card-soft"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>
                          {attempt.paymentMethodLabelAr}
                        </div>
                        <div
                          style={{ fontSize: 11, color: 'var(--mt-on-surface-variant)' }}
                          className="mt-num"
                        >
                          المرجع: <span dir="ltr">#{attempt.transactionRef}</span> •{' '}
                          {new Date(attempt.createdAt).toLocaleString('ar-YE')}
                        </div>
                      </div>
                      <span
                        className={`mt-pill ${
                          attempt.paymentStatus === 'SUCCESS'
                            ? 'mt-pill-success'
                            : attempt.paymentStatus === 'FAILED'
                              ? 'mt-pill-error'
                              : 'mt-pill-warning'
                        }`}
                      >
                        {attempt.paymentStatusLabelAr}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {summary && canPay && (
        <footer className="mt-sticky-footer">
          <div className="mt-sticky-footer-inner">
            <button
              type="button"
              className="mt-btn mt-btn-primary mt-btn-block"
              disabled={isProcessing}
              onClick={() => void handleConfirmPayment()}
            >
              {isProcessing ? (
                <>
                  <span
                    className="material-symbols-outlined mt-spin-fast"
                    style={{ fontSize: 19 }}
                  >
                    progress_activity
                  </span>
                  <span>
                    {processingStep === 'initiating'
                      ? 'جارٍ إرسال الطلب لمزود المحفظة...'
                      : 'جارٍ التحقق من نتيجة المعاملة...'}
                  </span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 19 }}>
                    lock
                  </span>
                  <span className="mt-num">
                    تأكيد ودفع {formatYemeniRial(summary.orderTotal)} ر.ي الآن
                  </span>
                </>
              )}
            </button>
            <p className="mt-footnote">
              تُعتمد حالة الدفع فقط بعد التحقق الفعلي من مزود الخدمة عبر الخادم
            </p>
          </div>
        </footer>
      )}
    </div>
  );
}
