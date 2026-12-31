# توثيق API الدفع الإلكتروني ومتابعة حالة الطلب

> المرجع الوظيفي: `FR-07`، `FR-09`، `FR-10`، `FR-11`، `UC-02`، `UC-03` في `Mersal_SRS.md`
> البادئة العامة: `/api`
> جميع المسارات محمية بـ `JwtAuthGuard` ما لم يُذكر خلاف ذلك.

---

## أولاً: وحدة الدفع الإلكتروني (`/api/payments`)

> **قاعدة أمنية ومعمارية:** يقتصر الدفع على **المحافظ الرقمية فقط** (الدفع عند الاستلام معطل حسب `DESIGN.md` وواجهات الخادم)، ويُعتمد المبلغ الفعلي للطلب من قاعدة البيانات على الخادم فقط، ولا يُعد الطلب مدفوعاً إلا بعد التحقق من نجاح المعاملة عبر `PaymentProviderGateway`.

### المحافظ الرقمية المدعومة (`PaymentMethod`)

| الرمز (`code`) | الاسم العربي | ملاحظة |
| :--- | :--- | :--- |
| `JEEB` | محفظة جيب الإلكترونية (Jeeb) | موصى بها (افتراضياً في الواجهة) |
| `CASH_KURAIMI` | كاش (بنك الكريمي) | مدعومة |
| `ONE_CASH` | ون كاش (One Cash) | مدعومة |
| `FLOOSAK` | فلوسك (الأمل) | مدعومة |

### 1. `GET /api/payments/methods` (عام)
يُرجع قائمة المحافظ الرقمية المعتمدة (`DIGITAL_WALLET_METHODS`).

### 2. `GET /api/payments/orders/:orderId` (محمي)
يُرجع ملخص حالة الدفع للطلب وسجل جميع المحاولات (`OrderPaymentSummaryDto`):
- `orderId`, `orderNumber`, `orderTotal`, `deliveryFee`, `district`, `itemCount`
- `orderStatus`, `orderStatusLabelAr`
- `paymentStatus` (`PENDING` | `SUCCESS` | `FAILED`), `paymentStatusLabelAr`, `isPaid`
- `isSandboxProvider`: هل يعمل الخادم حالياً على المحول التجريبي `SandboxDigitalWalletAdapter`
- `latestPayment`, `attempts[]`

### 3. `POST /api/payments/initiate` (محمي)
يُنشئ محاولة دفع جديدة بحالة مبدئية `PENDING` ويرسلها لمزود المحفظة.

**جسم الطلب (`InitiatePaymentRequestDto`):**
```json
{
  "orderId": 1,
  "paymentMethod": "JEEB",
  "walletPhone": "770000004",
  "transactionRef": "JEP-OPTIONAL-01"
}
```
- `walletPhone`: 9 إلى 15 رقماً (تُطبّع الأرقام الهندية والمسافات تلقائياً).
- `transactionRef`: اختياري (يُولّد تلقائياً عند تركه فارغاً).

**الاستجابة:** `201 Created` بكائن `PaymentViewDto`.

### 4. `POST /api/payments/verify` (محمي)
يتحقق فعلياً من نتيجة المعاملة لدى مزود المحفظة عبر `PaymentProviderGateway.verifyTransaction` ويحدّث حالة الدفع إلى `SUCCESS` أو `FAILED` مع حفظ `providerMessage` و`verifiedAt`.

**جسم الطلب (`VerifyPaymentRequestDto`):**
```json
{
  "transactionRef": "JEP-OPTIONAL-01"
}
```

**الاستجابة:** `200 OK` بكائن `PaymentViewDto` محدث.

### اختبار حالات الفشل في وضع `Sandbox`
عند استخدام `SandboxDigitalWalletAdapter` (قبل ربط بيانات جيب الحقيقية):
- رقم محفظة ينتهي بـ **`000`** ← فشل بسبب عدم كفاية الرصيد / الرفض.
- مرجع معاملة يحتوي على **`FAIL`** أو **`REJECT`** ← رفض المعاملة من مزود المحفظة.
- أي رقم هاتف ومرجع صالحين غير ذلك ← نجاح مؤكد (`SUCCESS`).

---

## ثانياً: وحدة متابعة وإدارة حالة الطلب (`/api/orders`)

### حالات الطلب الست المعتمدة (`OrderStatus` — `FR-11`)

| الرمز | الاسم العربي | الانتقالات المسموحة |
| :--- | :--- | :--- |
| `PENDING_REVIEW` | قيد المراجعة | `ACCEPTED`، `CANCELLED` |
| `ACCEPTED` | تم قبول الطلب | `PREPARING`، `CANCELLED` |
| `PREPARING` | قيد التجهيز | `OUT_FOR_DELIVERY`، `CANCELLED` |
| `OUT_FOR_DELIVERY` | خرج للتوصيل | `DELIVERED`، `CANCELLED` |
| `DELIVERED` | تم التسليم | *(حالة نهائية)* |
| `CANCELLED` | ملغي | *(حالة نهائية)* |

> **شرط الدفع الموثّق:** لا يسمح نموذج المجال (`OrderTracking.canTransitionTo`) بالانتقال إلى `ACCEPTED` أو `PREPARING` أو `OUT_FOR_DELIVERY` أو `DELIVERED` ما لم تكن هناك عملية دفع موثّقة بحالة `SUCCESS`.

### صلاحيات تحديث الحالة حسب الدور

| الدور (`AccountType`) | الحالات التي يحق له التحديث إليها |
| :--- | :--- |
| `CUSTOMER` | `CANCELLED` فقط (قبل `OUT_FOR_DELIVERY`) عبر `/cancel` |
| `MERCHANT` | `ACCEPTED`، `PREPARING`، `OUT_FOR_DELIVERY`، `CANCELLED` |
| `DELIVERY_PERSON` | `OUT_FOR_DELIVERY`، `DELIVERED` |
| `ADMIN` | جميع الانتقالات المسموحة في دورة الحياة |

### 1. `GET /api/orders?status=<OrderStatus>` (محمي)
يُرجع قائمة الطلبات التي يملك المستخدم الحالي صلاحية رؤيتها، مع تصفية اختيارية حسب `status`.

### 2. `GET /api/orders/:orderId/tracking` (محمي)
يُرجع تفاصيل التتبع الكاملة للطلب (`OrderTrackingViewDto`):
- بيانات الطلب والعنوان والأصناف والإجمالي ورسوم التوصيل.
- حالة الدفع (`paymentStatus`, `isPaid`, `latestPayment`).
- بيانات العميل والتاجر ومندوب التوصيل.
- `allowedNextStatuses[]` و`canCustomerCancel` المحسوبين من الخادم.
- `statusHistory[]`: سجل التغييرات التاريخي بالوقت والملاحظة واسم من أجرى التحديث.

### 3. `PATCH /api/orders/:orderId/status` (محمي — `MERCHANT`, `DELIVERY_PERSON`, `ADMIN`)
يحدّث مرحلة الطلب مع التحقق من الصلاحية وتسلسل المراحل وشرط الدفع الموثق، ويسجل التحديث في `ORDER_STATUS_HISTORY`.

**جسم الطلب (`UpdateOrderStatusRequestDto`):**
```json
{
  "status": "PREPARING",
  "note": "تم تغليف الأصناف وجاهزة للمندوب",
  "rejectionReason": "يُستخدم عند CANCELLED فقط"
}
```

### 4. `POST /api/orders/:orderId/cancel` (محمي)
يسمح بإلغاء الطلب (مثلاً من العميل طالما `canCustomerCancel` صحيحاً) مع سبب اختياري.

**جسم الطلب (`CancelOrderRequestDto`):**
```json
{
  "reason": "تغيير موعد الاستلام"
}
```
