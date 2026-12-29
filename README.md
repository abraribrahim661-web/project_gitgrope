# Mersal — مرسال

منصة تجارة إلكترونية لخدمات المنتجات الغذائية والمنزلية، مبنية باستخدام React وNestJS وPostgreSQL وPrisma.
يدعم التاجر إدخال رابط HTTPS للصورة؛ رفع ملفات الصور إلى تخزين سحابي غير مفعّل.

## المكونات

- `frontend/`: واجهة React وTypeScript.
- `backend/`: واجهة NestJS وREST APIs.
- `backend/prisma/schema.prisma`: مخطط قاعدة البيانات.
- `01-Use-Case.md`: مخطط حالات الاستخدام.
- `02-ERD.md`: مخطط الكيانات والعلاقات.
- `Mersal_SRS.md`: وثيقة المتطلبات.
- `Project-Proposal.md`: مقترح المشروع ونطاقه وخطته ومخاطره.
- `03-System-Architecture.md`: طبقات النظام والمعمارية.
- `04-Order-Sequence.md`: تسلسل الطلب والتوصيل.
- `API-Documentation.md`: مرجع تفصيلي لواجهات REST.
- `05-SDLC-Plan.md`: مراحل التطوير وقوائم قبول FR-05 وFR-06.
- `postman/`: Collection وEnvironment للاستيراد في Postman.

## المتطلبات

- Node.js 26 أو إصدار LTS حديث.
- PostgreSQL 17 أو أحدث.
- npm.

## إعداد قاعدة البيانات

أنشئ قاعدة البيانات:

```sql
CREATE DATABASE mersal_db;
```

انسخ ملف البيئة، واضبط كلمة مرور PostgreSQL المحلية:

```bash
cd backend
copy .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm run start:dev
```

الخادم: `http://localhost:3000/api`

## تشغيل الواجهة الأمامية

```bash
cd frontend
npm install
npm run dev
```

الواجهة: `http://localhost:5173`

## REST APIs

كل المسارات مسبوقة بـ `/api`. سجّل الدخول عبر `POST /auth/login` وأرسل
`Authorization: Bearer <accessToken>` إلى المسارات المحمية. هوية المستخدم ودوره
يُستخرجان من الرمز؛ لا ترسل `customerId` أو `merchantId` في الاستعلام.

| الطريقة | المسار | الوصول |
|---|---|---|
| `POST` | `/auth/register` | عام |
| `POST` | `/auth/login` | عام |
| `GET` | `/products?search=&categoryId=` | عام؛ يبحث النص في اسم المنتج والقسم |
| `GET` | `/products/categories` | عام |
| `GET` | `/products/:id` | عام |
| `GET` | `/products/mine` | تاجر |
| `POST` | `/products` | تاجر |
| `PATCH` | `/products/:id` | تاجر المالك |
| `PATCH` | `/products/:id/deactivate` | تاجر المالك |
| `GET` | `/cart` | عميل |
| `POST` | `/cart/items` | عميل؛ `{ "productId": 1, "quantity": 1 }` |
| `PATCH` | `/cart/items/:itemId` | عميل؛ `{ "quantity": 2 }` |
| `DELETE` | `/cart/items/:itemId` | عميل |
| `POST` | `/orders` | عميل؛ `{ "addressId": 1 }` |
| `GET` | `/orders/customer` | عميل |
| `GET` | `/orders/merchant` | تاجر |
| `PATCH` | `/orders/:id/status` | تاجر؛ `{ "status": "ACCEPTED" }` |
| `POST` | `/payments` | عميل؛ تحصيل عند الاستلام `{ "orderId": 1, "method": "CASH_ON_DELIVERY" }` |
| `GET` | `/notifications` | الحساب الحالي |
| `PATCH` | `/notifications/:id/read` | مستلم الإشعار |
| `POST` | `/deliveries` | مدير؛ إسناد طلب لمندوب |
| `GET` | `/deliveries/people` | مدير |
| `GET` | `/deliveries/available-orders` | مدير؛ الطلبات الجاهزة غير المسندة |
| `GET` | `/deliveries/mine` | مندوب |
| `GET` | `/deliveries/order/:orderId` | الأطراف المخولة |
| `PATCH` | `/deliveries/:id/status` | مندوب الطلب أو مدير |

إنشاء الطلب يقسم العناصر حسب التاجر، ويتحقق من المخزون داخل معاملة قاعدة بيانات
ويخصم الكميات عند نجاح الطلب، ويسجل الدفع النقدي عند الاستلام كـ `PENDING`.
يتحول التحصيل إلى `PAID` عند تأكيد التسليم، أو `CANCELLED` عند إلغاء/رفض الطلب.
لا توجد بوابة دفع إلكتروني متصلة.

للتطوير المحلي فقط، ينشئ seed حساب عميل `777000000` وحساب تاجر `777111111`،
وكلمة مرور كليهما `MersalDemoPass123`. لا تستخدم بيانات seed في بيئة إنتاج.
حسابات المدير ومندوب التوصيل لا يمكن إنشاؤها من التسجيل العام، ويجب تجهيزها
بواسطة مسؤول قاعدة البيانات بعد التحقق من الحسابات المخولة.

## عرض المخططات

ملفات Mermaid تدعمها GitHub عند فتح ملفات Markdown مباشرة؛ مخطط حالات الاستخدام `flowchart`، ومخطط ERD بصيغة `erDiagram`.

## التحقق وPostman

```powershell
Set-Location backend
npm.cmd run build
npm.cmd test -- --runInBand
npx.cmd prisma validate
```

استورد ملفات `postman/` في Postman لتجربة المسارات. يتطلب التدفق الكامل عميلًا
تجريبيًا بسلة نظيفة؛ يحتاج قسم الإدارة حساب مدير ومندوبًا مجهزين محليًا.

يوجد GitHub Actions workflow في `.github/workflows/ci.yml` لتشغيل البناء
والاختبارات عند رفع المشروع إلى مستودع. يجب تثبيت Git محليًا وإضافة remote
مملوك للفريق قبل إنشاء المستودع أو النشر؛ لا يوجد Git/GitHub remote في بيئة العمل الحالية.
