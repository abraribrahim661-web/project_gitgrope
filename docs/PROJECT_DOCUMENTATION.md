# التوثيق الفني الشامل — منصة «مرسال»
**وحدات الهوية (JWT)، الدفع الإلكتروني بالمحافظ الرقمية، ومتابعة وإدارة حالة الطلب**

---

## 1. ملخص المشروع
**منصة «مرسال»** هي منصة إلكترونية للتجارة والوساطة بين العملاء والتجار وخدمات التوصيل لطلب الاحتياجات الغذائية والمنزلية اليومية. يركز هذا التنفيذ على ثلاث ركائز أساسية مستخلصة من [Mersal_SRS.md](../Mersal_SRS.md):
1. **الهوية والمصادقة الآمنة (`FR-01`, `FR-02`, `NFR 4.2`)** عبر JWT و`HttpOnly Refresh Cookie`.
2. **الدفع الإلكتروني عبر المحافظ الرقمية (`FR-09`, `UC-03`, `BR-04`)** مثل محفظة جيب، مع التحقق الفعلي عبر الخادم.
3. **متابعة وتحديث حالة الطلب (`FR-11`, `FR-07`, `FR-10`, `UC-02`)** عبر 6 حالات معتمدة وخط زمني بصري عربي (RTL).

---

## 2. تتبع المتطلبات (SRS Traceability)

| رقم المتطلب | الوصف في SRS | التنفيذ في المشروع |
| :--- | :--- | :--- |
| `FR-01` | إنشاء حساب العميل (الاسم، الهاتف، بريد اختياري، كلمة مرور) | `RegisterAccountUseCase` + `POST /api/auth/register` + `RegisterPage` |
| `FR-02` | تسجيل الدخول بالهاتف أو البريد وكلمة المرور | `LoginUseCase` + `POST /api/auth/login` + `LoginPage` |
| `FR-07` | مراجعة التاجر للطلبات وقبولها أو رفضها مع توضيح السبب | `UpdateOrderStatusUseCase` + `StatusUpdatePanel` |
| `FR-09` | الدفع الإلكتروني بالمحافظ والتحقق قبل اعتبار الطلب مدفوعاً | `InitiatePaymentUseCase` + `VerifyPaymentUseCase` + `PaymentPage` |
| `FR-10` | إدارة التوصيل وتحديث الحالة حتى «تم التسليم» | صلاحية `DELIVERY_PERSON` في `computeAllowedNextStatuses` |
| `FR-11` | عرض آخر حالة للطلب ضمن الحالات الست المعتمدة | `OrdersListPage` + `OrderTrackingPage` + `OrderTimeline` |
| `NFR 4.2` | تشفير كلمات المرور، صلاحيات الأدوار، حماية الدفع | `bcryptjs`، `JwtAuthGuard`، `RolesGuard`، عزل `PaymentProviderGateway` |
| `NFR 4.3` | دعم العربية واتجاه RTL وسهولة الاستخدام على الجوال | `<html lang="ar" dir="rtl">` + خط `IBM Plex Sans Arabic` + CSS متجاوب |
| `NFR 4.4` | حفظ البيانات ومعالجة الأخطاء برسائل عربية واضحة | `ORDER_STATUS_HISTORY`، `PAYMENT`، وفلاتر الاستثناءات |

---

## 3. المعمارية الهندسية (Clean Architecture)

يُطبّق الخادم (`backend/`) معمارية **Clean Architecture** بحيث تشير الاعتماديات دائماً نحو الداخل (`Presentation → Application → Domain`) وتنفذ طبقة `Infrastructure` عقود الطبقات الداخلية عبر **Dependency Injection**:

```mermaid
flowchart TB
    P["Presentation Layer\n(Controllers, Guards, Decorators, Filters, Request DTOs)"]
    A["Application Layer\n(Use Cases, Interfaces / Ports, Output DTOs)"]
    D["Domain Layer\n(Entities, Enums, Exceptions, Business Rules)"]
    I["Infrastructure Layer\n(Prisma Repositories, Bcrypt, JWT, SandboxWalletAdapter)"]

    P --> A
    A --> D
    I -.->|"implements"| A
```

### أمثلة على فصل المسؤوليات
- `domain/entities/order-tracking.entity.ts`: يحتوي قاعدة **منع التقدم في الطلب قبل نجاح الدفع** وقاعدة **منع تعديل الحالات النهائية**.
- `application/interfaces/payment-provider.interface.ts`: يحدد عقد `PaymentProviderGateway` دون أي اعتماد على مزود محفظة معين أو HTTP.
- `infrastructure/payment-providers/sandbox-wallet.adapter.ts`: ينفذ العقد حالياً كمحول تجريبي، ويمكن استبداله بمحول **جيب (Jaib)** الحقيقي فور توفر بيانات الاعتماد دون تعديل `Domain` أو `Application`.

---

## 4. تدفقات العمليات الأساسية

### 4.1 تدفق الدفع الإلكتروني والتحقق (`FR-09`, `UC-03`)

```mermaid
sequenceDiagram
    actor C as العميل (React RTL)
    participant API as PaymentController
    participant UC as Initiate & Verify UseCases
    participant DB as PostgreSQL (Prisma)
    participant GW as PaymentProviderGateway

    C->>API: POST /api/payments/initiate { orderId, paymentMethod, walletPhone }
    API->>UC: InitiatePaymentUseCase (المبلغ يُقرأ من الطلب في DB)
    UC->>GW: initiatePayment(...)
    UC->>DB: حفظ محاولة الدفع بحالة PENDING
    API-->>C: 201 PaymentView (PENDING + transactionRef)

    C->>API: POST /api/payments/verify { transactionRef }
    API->>UC: VerifyPaymentUseCase
    UC->>GW: verifyTransaction(...)
    GW-->>UC: SUCCESS أو FAILED + رسالة المزود
    UC->>DB: تحديث Payment_Status و Verified_At
    API-->>C: 200 PaymentView (النتيجة المؤكدة)
```

### 4.2 دورة حياة حالة الطلب (`FR-11`)

```mermaid
stateDiagram-v2
    [*] --> PENDING_REVIEW: إنشاء الطلب
    PENDING_REVIEW --> ACCEPTED: دفع موثق + صلاحية تاجر/مدير
    ACCEPTED --> PREPARING: تاجر/مدير
    PREPARING --> OUT_FOR_DELIVERY: تاجر/مندوب/مدير
    OUT_FOR_DELIVERY --> DELIVERED: مندوب/مدير

    PENDING_REVIEW --> CANCELLED: عميل/تاجر/مدير
    ACCEPTED --> CANCELLED: عميل/تاجر/مدير
    PREPARING --> CANCELLED: عميل/تاجر/مدير
    OUT_FOR_DELIVERY --> CANCELLED: تاجر/مدير

    DELIVERED --> [*]
    CANCELLED --> [*]
```

---

## 5. تصميم الأمان

1. **تشفير كلمات المرور:** `bcryptjs` بمعامل تكلفة `12`، ولا يُرجع `passwordHash` في أي استجابة API.
2. **إدارة جلسات JWT:**
   - `accessToken` في الذاكرة فقط (لا يُخزن في `localStorage`).
   - `refreshToken` محفوظ مشفراً في قاعدة البيانات ويُرسل في `HttpOnly Cookie` مع التدوير عند كل تجديد.
   - التحقق من `JWT_ACCESS_SECRET` عند بدء الخادم (بطول 32 حرفاً على الأقل) وإيقاف الإقلاع إذا كان مفقوداً.
3. **حماية الإدخال والصلاحيات:**
   - `ValidationPipe` عالمي (`whitelist`, `forbidNonWhitelisted`, `transform`).
   - `ThrottlerGuard` عالمي (60/دقيقة) وحدود أشد على `/auth/register` (5/دقيقة) و`/auth/login` (10/دقيقة).
   - `JwtAuthGuard` و`RolesGuard` عالميان؛ المسارات محمية افتراضياً إلا الموسومة بـ `@Public()`.
4. **أمان الدفع الإلكتروني:**
   - رفض تمرير السعر من الواجهة الأمامية (يُؤخذ `orderTotal` من قاعدة البيانات).
   - إبقاء جميع مفاتيح مزود المحفظة وقاعدة البيانات في `backend/.env` فقط.

---

## 6. الواجهة الأمامية (React RTL + نظام تصميم Stitch)

- **الهوية البصرية:** متغيرات CSS محصورة داخل `.mt-shell` في `frontend/src/features/payments-tracking.css` مبنية على `DESIGN.md`:
  - الأخضر الأساسي: `#006b46` / `#16865b` / `#0c593c`
  - الخلفيات والأسطح: `#f9f9ff` / `#f1f3ff` / `#ffffff`
  - التحذير: `#865100` / `#ffdcbb`، الخطأ: `#ba1a1a` / `#ffdad6`
  - الخط: `IBM Plex Sans Arabic` مع `tabular-nums` للأرقام والأسعار والرموز المرجعية، وأيقونات `Material Symbols Outlined`.
- **المكونات الأساسية في `features/payments/`:** `PaymentPage`, `PaymentSummaryCard`, `WalletSelector`, `PaymentStatusBanner`.
- **المكونات الأساسية في `features/order-tracking/`:** `OrdersListPage`, `OrderTrackingPage`, `OrderTimeline` (أفقي على سطح المكتب ≥768px وعمودي على الجوال), `OrderItemsCard`, `OrderStatusBadge`, `StatusUpdatePanel`.
- **المزامنة الفورية:** تستعلم صفحتا `/orders` و`/orders/:orderId` تلقائياً عن آخر حالة من الخادم كل **15 ثانية** طالما الطلب غير نهائي وعلامة التبويب مرئية.

---

## 7. الاختبارات وحالة التحقق

تم التحقق من:
- **الواجهة الخلفية (`backend/`):** 10 حزم اختبار وحدة (**40 اختباراً ناجحاً** عبر `jest --runInBand`) تغطي حالات استخدام المصادقة، إعدادات JWT، `BcryptPasswordHasher`، `JwtTokenService`، `JwtStrategy`، `JwtAuthGuard`، `RolesGuard`، `AuthExceptionFilter`، `PrismaAccountRepository`، وأدوات الكوكي.
- **الواجهة الأمامية (`frontend/`):** بناء الإنتاج (`tsc -b && vite build`) ناجح بدون أخطاء TypeScript.
- **اختبارات E2E (`backend/test/auth.e2e-spec.ts`):** مهيّأة للتشغيل عبر `npm run test:e2e` مع قاعدة بيانات PostgreSQL نشطة.

---

## 8. الخطوات المستقبلية الموصى بها
1. استبدال `SandboxDigitalWalletAdapter` بمحول **جيب (Jaib)** الفعلي عند استلام بيانات الاعتماد وتوثيق API الرسمي من المزود.
2. إضافة Webhook موقّع (`JAIB_WEBHOOK_SECRET`) للتحقق غير المتزامن من حالات الدفع المعلقة.
3. إضافة اختبارات وحدة مخصصة لحالات استخدام الدفع وتتبع الطلب (`InitiatePaymentUseCase`, `VerifyPaymentUseCase`, `UpdateOrderStatusUseCase`).
4. دمج الوحدات الأخرى في SRS (المنتجات، السلة، الإشعارات، لوحة المدير).
