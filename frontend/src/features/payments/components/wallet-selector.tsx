import type { PaymentMethodCode, PaymentMethodInfo } from '../types/payment.types';

interface WalletSelectorProps {
  methods: PaymentMethodInfo[];
  selectedMethod: PaymentMethodCode;
  onSelectMethod: (code: PaymentMethodCode) => void;
  walletPhone: string;
  onWalletPhoneChange: (value: string) => void;
  transactionRef: string;
  onTransactionRefChange: (value: string) => void;
  isSandboxProvider: boolean;
  disabled?: boolean;
}

const OTHER_WALLET_DOT_COLORS: Record<string, string> = {
  CASH_KURAIMI: '#059669',
  ONE_CASH: '#2563eb',
  FLOOSAK: '#d97706',
};

export function WalletSelector({
  methods,
  selectedMethod,
  onSelectMethod,
  walletPhone,
  onWalletPhoneChange,
  transactionRef,
  onTransactionRefChange,
  isSandboxProvider,
  disabled,
}: WalletSelectorProps) {
  const jeebMethod = methods.find((m) => m.code === 'JEEB') ?? {
    code: 'JEEB' as PaymentMethodCode,
    nameAr: 'محفظة جيب الإلكترونية (Jeeb)',
    shortNameAr: 'محفظة جيب',
    descriptionAr: 'خصم فوري مباشر ومؤمن بنكياً بدون رسوم إضافية',
    recommended: true,
  };
  const otherWallets = methods.filter((m) => m.code !== 'JEEB');

  const isJeebSelected = selectedMethod === 'JEEB';
  const isOtherSelected = !isJeebSelected;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="mt-section-head">
        <h2>اختر وسيلة الدفع المناسبة</h2>
        <span>محافظ رقمية معتمدة في اليمن</span>
      </div>

      {/* Primary Option: Jeeb Wallet (Stitch 4 default selected) */}
      <div
        className={`mt-wallet-card ${isJeebSelected ? 'is-selected' : ''}`}
        role="radio"
        aria-checked={isJeebSelected}
        tabIndex={0}
        onClick={() => !disabled && onSelectMethod('JEEB')}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onSelectMethod('JEEB');
          }
        }}
      >
        <div className="mt-wallet-head">
          <div className="mt-wallet-info">
            <div className="mt-wallet-icon">
              <span
                className="material-symbols-outlined mt-icon-fill"
                style={{ fontSize: 22 }}
              >
                account_balance_wallet
              </span>
            </div>
            <div>
              <div className="mt-wallet-title-row">
                <span className="mt-wallet-title">{jeebMethod.nameAr}</span>
                <span className="mt-pill mt-pill-solid">
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: 12 }}
                  >
                    bolt
                  </span>
                  موصى بها وسريعة
                </span>
              </div>
              <p className="mt-wallet-desc">{jeebMethod.descriptionAr}</p>
            </div>
          </div>
          <span className="mt-radio-check">
            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
              check
            </span>
          </span>
        </div>

        {isJeebSelected && (
          <div
            className="mt-wallet-details"
            onClick={(e) => e.stopPropagation()}
          >
            <label className="mt-label" htmlFor="jeeb-wallet-phone">
              رقم حساب المحفظة / الهاتف
            </label>
            <div className="mt-input-wrap">
              <span className="material-symbols-outlined mt-input-icon">
                smartphone
              </span>
              <input
                id="jeeb-wallet-phone"
                className="mt-input has-icon mt-num"
                type="tel"
                dir="ltr"
                placeholder="77X XXX XXX"
                value={walletPhone}
                onChange={(e) => onWalletPhoneChange(e.target.value)}
                disabled={disabled}
              />
            </div>
            <p className="mt-helper">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: 14, color: 'var(--mt-primary-container)' }}
              >
                info
              </span>
              <span>
                سيتم إرسال الطلب والتحقق من نتيجة العملية عبر خادم المنصة قبل
                اعتماد حالة الدفع.
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Secondary Option: Other Yemeni Digital Wallets */}
      {otherWallets.length > 0 && (
        <div
          className={`mt-wallet-card ${isOtherSelected ? 'is-selected' : ''}`}
          role="radio"
          aria-checked={isOtherSelected}
          tabIndex={0}
          onClick={() => {
            if (!disabled && isJeebSelected) {
              onSelectMethod(otherWallets[0].code);
            }
          }}
          onKeyDown={(e) => {
            if (!disabled && isJeebSelected && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onSelectMethod(otherWallets[0].code);
            }
          }}
        >
          <div className="mt-wallet-head">
            <div className="mt-wallet-info">
              <div className="mt-wallet-icon is-muted">
                <span className="material-symbols-outlined" style={{ fontSize: 22 }}>
                  payments
                </span>
              </div>
              <div>
                <span className="mt-wallet-title">
                  المحافظ والبنوك الإلكترونية اليمنية الأخرى
                </span>
                <p className="mt-wallet-desc">
                  محفظة كاش (الكريمي)، ون كاش، أو فلوسك
                </p>
              </div>
            </div>
            <span className="mt-radio-check">
              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>
                check
              </span>
            </span>
          </div>

          {isOtherSelected && (
            <div
              className="mt-wallet-details"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mt-subwallet-grid">
                {otherWallets.map((wallet) => (
                  <button
                    key={wallet.code}
                    type="button"
                    disabled={disabled}
                    className={`mt-subwallet-btn ${
                      selectedMethod === wallet.code ? 'is-selected' : ''
                    }`}
                    onClick={() => onSelectMethod(wallet.code)}
                  >
                    <span
                      className="mt-subwallet-dot"
                      style={{
                        background:
                          OTHER_WALLET_DOT_COLORS[wallet.code] ?? '#16865b',
                      }}
                    />
                    <span>{wallet.shortNameAr}</span>
                  </button>
                ))}
              </div>

              <label className="mt-label" htmlFor="other-wallet-phone">
                أدخل رقم المشترك / المحفظة
              </label>
              <div className="mt-input-wrap">
                <span className="material-symbols-outlined mt-input-icon">
                  smartphone
                </span>
                <input
                  id="other-wallet-phone"
                  className="mt-input has-icon mt-num"
                  type="tel"
                  dir="ltr"
                  placeholder="77X XXX XXX"
                  value={walletPhone}
                  onChange={(e) => onWalletPhoneChange(e.target.value)}
                  disabled={disabled}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Optional Reference / Sandbox Note */}
      <div className="mt-card" style={{ padding: 14 }}>
        <label className="mt-label" htmlFor="wallet-tx-ref">
          الرقم المرجعي للمعاملة (اختياري)
        </label>
        <input
          id="wallet-tx-ref"
          className="mt-input mt-num"
          type="text"
          dir="ltr"
          placeholder="يُولّد تلقائياً عند تركه فارغاً"
          value={transactionRef}
          onChange={(e) => onTransactionRefChange(e.target.value)}
          disabled={disabled}
        />
        {isSandboxProvider && (
          <p className="mt-helper">
            <span
              className="material-symbols-outlined"
              style={{ fontSize: 14, color: 'var(--mt-tertiary)' }}
            >
              science
            </span>
            <span>
              وضع التحقق التجريبي (Sandbox): لاختبار فشل الدفع أدخل رقماً ينتهي بـ
              <strong dir="ltr">000</strong> أو مرجعاً يحتوي على{' '}
              <strong dir="ltr">FAIL</strong>.
            </span>
          </p>
        )}
      </div>

      {/* Digital-Wallet-Only Policy Banner (DESIGN.md & SRS) */}
      <div className="mt-banner mt-banner-trust">
        <span
          className="material-symbols-outlined mt-icon-fill"
          style={{ fontSize: 21, color: 'var(--mt-primary-container)' }}
        >
          security
        </span>
        <div>
          <h4>الدفع الرقمي الآمن والمعتمد 100%</h4>
          <p>
            لا يُعد الطلب مدفوعاً إلا بعد تأكيد نجاح المعاملة من مزود المحفظة
            عبر الخادم. جميع المعاملات مشفرة ومحمية، والدفع الإلكتروني هو القناة
            المعتمدة للطلبات.
          </p>
        </div>
      </div>
    </div>
  );
}
