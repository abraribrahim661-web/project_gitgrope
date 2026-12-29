# توثيق واجهة برمجة التطبيقات (API) — الهوية (JWT) وسلة المشتريات والطلبات (مرسال)

Base URL: `http://localhost:3000/api`

المسارات المحمية تتطلب تمرير الترويسة:
```http
Authorization: Bearer <accessToken>
```

## 1. الهوية والمصادقة (FR-01, FR-02, C3)
- `POST /auth/register` — *(محدد بمعدل طلبات `429`)* إنشاء حساب جديد (عميل `CUSTOMER` أو تاجر `MERCHANT`) مع تشفير كلمة المرور عبر `bcrypt` وإرجاع JWT.
  - الجسم: `{ name, phone, email?, password, accountType? }`
- `POST /auth/login` — *(محدد بمعدل طلبات `429`)* تسجيل الدخول برقم الهاتف أو البريد الإلكتروني وكلمة المرور وإرجاع JWT.
  - الجسم: `{ identifier, password }`
- `GET /auth/me` — *(محمي بـ JWT)* جلب بيانات المستخدم الحالي.
- `PATCH /auth/me` — *(محمي بـ JWT)* تحديث الاسم والبريد الإلكتروني للحساب الحالي (`{ name, email? }`).
- `PATCH /auth/me/password` — *(محمي بـ JWT)* تغيير كلمة المرور بعد التحقق من الحالية (`{ currentPassword, newPassword }`).

## 2. المنتجات (FR-03, FR-04)
- `GET /products?search=&categoryId=&merchantId=` — *(عام)* عرض المنتجات المتاحة والبحث بالاسم أو القسم.

## 3. سلة المشتريات (FR-05) — *(محمي: `CUSTOMER` فقط)*
- `GET /cart` — جلب سلة العميل الحالية مع الإجمالي التلقائي ومجموع كل تاجر.
- `POST /cart/items` — إضافة منتج إلى السلة (`{ productId, quantity }`).
- `PATCH /cart/items/:itemId` — تعديل كمية عنصر في السلة (`{ quantity }`).
- `DELETE /cart/items/:itemId` — حذف منتج من السلة.
- `DELETE /cart` — إفراغ السلة.

## 4. عناوين التوصيل — *(محمي: `CUSTOMER` فقط)*
- `GET /addresses` — عرض عناوين العميل المحفوظة.
- `POST /addresses` — إضافة عنوان توصيل جديد (`{ addressDetails }`).

## 5. طلبات الشراء — العميل (FR-06, FR-11) — *(محمي: JWT)*
- `POST /orders` — *(`CUSTOMER`)* إنشاء طلب (أو طلب لكل تاجر عند تعدد التجار في السلة) وإرساله للتاجر وتفريغ السلة ذرياً.
  - الجسم: `{ addressId?, addressDetails?, contactPhone?, paymentMethod }`
  - `paymentMethod`: `JAIB_WALLET` | `DIGITAL_WALLET` | `CASH_ON_DELIVERY`
- `GET /orders` — *(`CUSTOMER`)* عرض طلبات العميل مع تفاصيلها وحالاتها.
- `GET /orders/:id` — *(JWT + تحقق ملكية)* عرض تفاصيل طلب محدد.
- `POST /orders/:id/cancel` — *(`CUSTOMER`)* إلغاء الطلب ما دام في حالة `PENDING_REVIEW`.

## 6. طلبات الشراء — التاجر (FR-07) — *(محمي: `MERCHANT` أو `ADMIN`)*
- `GET /merchant/orders` — عرض الطلبات الواردة للتاجر.
- `POST /merchant/orders/:id/accept` — قبول الطلب وخصم الكميات المتاحة ذرياً داخل Transaction.
- `POST /merchant/orders/:id/reject` — رفض الطلب مع سبب إجباري (`{ reason }`).
- `PATCH /merchant/orders/:id/status` — تحديث حالة الطلب (`PREPARING` | `OUT_FOR_DELIVERY` | `DELIVERED` | `CANCELLED`).

## 7. الإشعارات — *(محمي: `CUSTOMER` فقط)*
- `GET /notifications` — عرض إشعارات الطلبات للعميل.
