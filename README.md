# منصة «مرسال» — كل احتياجات بيتك تصل إلى بابك

> توثيق وحدة **المصادقة (JWT)** و**الدفع الإلكتروني عبر المحافظ الرقمية** و**متابعة وإدارة حالة الطلب** المبنية وفق وثيقة مواصفات المتطلبات (`Mersal_SRS.md`) ومعمارية **Clean Architecture**.

## نظرة عامة

**«مرسال»** منصة إلكترونية تعمل كوسيط بين العملاء والتجار وخدمات التوصيل لطلب الاحتياجات الغذائية والمنزلية اليومية. يغطي التنفيذ الحالي في هذا المستودع الوحدات التالية:

1. **وحدة الهوية والمصادقة (Identity & JWT)** — `FR-01`، `FR-02`، `NFR 4.2`:
   - تسجيل حساب عميل جديد برقم الهاتف (والبريد الإلكتروني اختيارياً) مع تشفير كلمة المرور بـ `bcryptjs`.
   - تسجيل الدخول برقم الهاتف **أو** البريد الإلكتروني مع إصدار **Access Token (JWT)** وتخزين **Refresh Token** في `HttpOnly Cookie` مع التدوير وإلغاء الجلسة عند تسجيل الخروج.
   - حماية المسارات بنظام الصلاحيات (`RBAC`) للأدوار الأربعة: `CUSTOMER`، `MERCHANT`، `DELIVERY_PERSON`، `ADMIN`.
2. **وحدة الدفع الإلكتروني بالمحافظ الرقمية** — `FR-09`، `UC-03`، `BR-04`:
   - دعم المحافظ الرقمية اليمنية المعتمدة فقط: **محفظة جيب (Jeeb)**، **كاش (الكريمي)**، **ون كاش (One Cash)**، **فلوسك (الأمل)**.
   - التحقق من نتيجة المعاملة (**نجاح / فشل / قيد الانتظار**) عبر الخادم، ولا يُعتبر الطلب مدفوعاً إلا بعد تأكيد نجاح المعاملة من مزود المحفظة.
   - دعم إعادة المحاولة وعرض سجل محاولات الدفع عند الفشل.
3. **وحدة متابعة وإدارة حالة الطلب** — `FR-11`، `FR-07`، `FR-10`، `UC-02`:
   - دعم الحالات الست المعتمدة في SRS:
     `قيد المراجعة` ← `تم قبول الطلب` ← `قيد التجهيز` ← `خرج للتوصيل` ← `تم التسليم` (أو `ملغي`).
   - خط زمني بصري متجاوب (أفقي على سطح المكتب وعمودي على الجوال) بتصميم RTL عربي متوافق مع نظام تصميم Stitch.
   - تحديث الحالة حسب الصلاحيات مع تسجيل سجل تاريخي كامل (`ORDER_STATUS_HISTORY`) ومزامنة تلقائية كل 15 ثانية للطلبات النشطة.

---

## المعمارية والتقنيات

| الطبقة | التقنية |
| :--- | :--- |
| **الواجهة الأمامية (Frontend)** | React 19 + TypeScript + Vite + React Router 7 (عربي RTL) |
| **الواجهة الخلفية (Backend)** | NestJS 11 + TypeScript (**Clean Architecture**) |
| **قاعدة البيانات وORM** | PostgreSQL + Prisma 6 |
| **الأمان والمصادقة** | Passport JWT (`Access` + `HttpOnly Refresh Cookie`) + `bcryptjs` + `@nestjs/throttler` |
| **الاختبارات** | Jest + `ts-jest` + Supertest |

```mermaid
flowchart LR
    UI["Frontend — React + TypeScript (RTL)"] -->|"HTTP / REST (/api)"| API["Backend — NestJS (Clean Architecture)"]
    API -->|"Prisma ORM"| DB[("PostgreSQL")]
    API -->|"PaymentProviderGateway"| WALLET["مزود المحفظة الرقمية (Sandbox / جيب)"]
```

---

## هيكل المستودع

```text
project_gitgrope/
├── frontend/                         # تطبيق React + TypeScript (عربي RTL)
│   └── src/
│       ├── app/                      # التوجيه (AppRouter) والتخطيطات
│       ├── features/
│       │   ├── authentication/       # صفحات وخدمات تسجيل الدخول وإنشاء الحساب
│       │   ├── payments/             # الدفع الإلكتروني بالمحافظ الرقمية
│       │   ├── order-tracking/       # قائمة الطلبات، الخط الزمني، وتحديث الحالة
│       │   └── payments-tracking.css # متغيرات وأنماط نظام التصميم (Stitch)
│       └── services/api/             # عميل HTTP موحد
├── backend/                          # تطبيق NestJS + Prisma (Clean Architecture)
│   ├── prisma/
│   │   ├── schema.prisma             # نماذج قاعدة البيانات (6 جداول)
│   │   └── seed.ts                   # بيانات تجريبية لبيئة التطوير
│   ├── src/
│   │   ├── domain/                   # الكيانات، التعدادات، الاستثناءات، القواعد
│   │   ├── application/              # حالات الاستخدام، الواجهات (Ports)، DTOs
│   │   ├── infrastructure/           # Prisma، الأمان (JWT/bcrypt)، محول المحفظة التجريبي
│   │   └── presentation/             # Controllers، Guards، Decorators، Filters، DTOs
│   └── test/                         # اختبارات E2E
├── docs/
│   ├── PROJECT_DOCUMENTATION.md      # التوثيق الفني الشامل للمشروع
│   ├── api/
│   │   ├── auth.md                   # توثيق نقاط نهاية المصادقة (JWT)
│   │   └── payments-and-order-tracking.md # توثيق نقاط الدفع ومتابعة الطلب
│   └── database/
│       └── schema.md                 # توثيق مخطط قاعدة البيانات الفعلي
├── payment_and_order_tracking/       # نموذج Dart أولي (مرجعي)
├── Mersal_SRS.md                     # وثيقة مواصفات متطلبات البرمجيات
├── 01-Use-Case.md                    # مخطط حالات الاستخدام (Mermaid)
├── 02-ERD.md                         # مخطط الكيانات والعلاقات (Mermaid)
└── Mersal_Payment_Tracking_Foundation_Phase.md # دليل المرحلة التأسيسية
```

---

## التشغيل السريع (محلياً)

### المتطلبات المسبقة
- **Node.js** (الإصدار 20 أو أحدث) و`npm`
- **PostgreSQL** قيد التشغيل محلياً

> **ملاحظة لمستخدمي Windows PowerShell:** إذا منع إعداد Execution Policy تشغيل `npm` أو `npx`، استخدم `npm.cmd` و`npx.cmd`.

### 1. إعداد ملفات البيئة
```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```
عدّل `backend\.env` بقيمك المحلية:
- `DATABASE_URL`: رابط اتصال PostgreSQL
- `JWT_ACCESS_SECRET`: نص عشوائي قوي **32 حرفاً على الأقل**
- `SEED_DEFAULT_PASSWORD` *(اختياري لبذر بيانات التطوير فقط)*: كلمة مرور من 8 أحرف على الأقل

> **تحذير أمني:** لا ترفع ملفات `.env` إلى Git، ولا تضع أي مفاتيح سرية أو بيانات قاعدة بيانات داخل `frontend\.env`.

### 2. تشغيل الواجهة الخلفية (Backend)
```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run prisma:seed      # اختياري: يضيف حسابات وطلبات تجريبية في بيئة التطوير فقط
npm run start:dev        # يعمل على http://localhost:3000/api
```

### 3. تشغيل الواجهة الأمامية (Frontend)
في طرفية جديدة:
```powershell
cd frontend
npm install
npm run dev              # يعمل على http://localhost:5173
```

---

## مسارات الواجهة الأمامية

| المسار | الصفحة | الوصول |
| :--- | :--- | :--- |
| `/login` | تسجيل الدخول | عام |
| `/register` | إنشاء حساب عميل جديد | عام |
| `/` | لوحة الحساب الرئيسية | يتطلب تسجيل دخول |
| `/orders` | قائمة الطلبات وتصفيتها حسب الحالة | يتطلب تسجيل دخول |
| `/orders/:orderId` | متابعة الطلب (الخط الزمني، التفاصيل، تحديث الحالة) | يتطلب تسجيل دخول |
| `/payments/:orderId` | الدفع الإلكتروني عبر المحافظ الرقمية | يتطلب تسجيل دخول |
| `/payments` | إعادة توجيه تلقائية إلى `/orders` | يتطلب تسجيل دخول |

---

## الاختبارات والبناء

```powershell
# اختبارات الواجهة الخلفية (Unit Tests)
cd backend
npm test -- --runInBand

# بناء الواجهة الخلفية للتحقق من TypeScript
npm run build

# اختبارات E2E (تتطلب إعداد قاعدة بيانات اختبار)
npm run test:e2e

# بناء الواجهة الأمامية للتحقق من TypeScript + Vite
cd ..\frontend
npm run build
```

---

## فهرس الوثائق التفصيلية

- [التوثيق الفني الشامل (`docs/PROJECT_DOCUMENTATION.md`)](docs/PROJECT_DOCUMENTATION.md)
- [توثيق API المصادقة وJWT (`docs/api/auth.md`)](docs/api/auth.md)
- [توثيق API الدفع الإلكتروني ومتابعة الطلب (`docs/api/payments-and-order-tracking.md`)](docs/api/payments-and-order-tracking.md)
- [توثيق قاعدة البيانات ومخطط Prisma (`docs/database/schema.md`)](docs/database/schema.md)
- [وثيقة متطلبات البرمجيات (`Mersal_SRS.md`)](Mersal_SRS.md)
- [مخطط حالات الاستخدام (`01-Use-Case.md`)](01-Use-Case.md)
- [مخطط الكيانات والعلاقات المرجعي (`02-ERD.md`)](02-ERD.md)
- [دليل المرحلة التأسيسية (`Mersal_Payment_Tracking_Foundation_Phase.md`)](Mersal_Payment_Tracking_Foundation_Phase.md)
- [مراجعة فجوات المتطلبات المقترحة (`docs/requirements/Mersal_Requirements_Gaps.md`)](docs/requirements/Mersal_Requirements_Gaps.md)
