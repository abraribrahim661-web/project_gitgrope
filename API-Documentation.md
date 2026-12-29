# توثيق REST API — مرسال

Base URL المحلي: `http://localhost:3000/api`

المحتوى JSON. المسارات الخاصة تتطلب:

```http
Authorization: Bearer <accessToken>
Content-Type: application/json
```

الهوية والصلاحية تستخرجان من التوكن؛ لا ترسل معرف العميل أو التاجر كمعامل
صلاحية. أخطاء التحقق ترجع `400`، التوثيق `401`، الدور/الملكية غير المسموحة
`403`، والعنصر غير الموجود `404`.

## المصادقة

### `POST /auth/register`

جسم التسجيل:

```json
{
  "name": "اسم المستخدم",
  "phone": "777222333",
  "email": "user@example.test",
  "password": "AtLeast10Chars",
  "accountType": "CUSTOMER",
  "addressDetails": "عنوان التوصيل (مطلوب للعميل)"
}
```

نوع الحساب العام المسموح `CUSTOMER` أو `MERCHANT` فقط.

### `POST /auth/login`

`{ "identifier": "الهاتف أو البريد", "password": "..." }`

الاستجابة تتضمن `user` و`accessToken`. عمر الرمز ساعة.

## المنتجات والأقسام

| Method | Path | الوصول |
|---|---|---|
| GET | `/products?search=rice&categoryId=1` | عام |
| GET | `/products/categories` | عام |
| GET | `/products/:id` | عام |
| GET | `/products/mine` | تاجر |
| POST | `/products` | تاجر |
| PATCH | `/products/:id` | التاجر المالك |
| PATCH | `/products/:id/deactivate` | التاجر المالك |

جسم الإنشاء/التعديل يقبل `categoryId`, `name`, `description`, `imageUrl`,
`price`, `availableQuantity`. رابط الصورة اختياري ويجب أن يكون HTTPS. الإخفاء
soft delete عبر deactivate للمحافظة على مراجع الطلبات السابقة.

## السلة

| Method | Path | الوصول |
|---|---|---|
| GET | `/cart` | عميل |
| POST | `/cart/items` | عميل |
| PATCH | `/cart/items/:itemId` | عميل |
| DELETE | `/cart/items/:itemId` | عميل |

```json
POST /cart/items
{ "productId": 1, "quantity": 2 }

PATCH /cart/items/15
{ "quantity": 3 }
```

تتضمن استجابة السلة `items` و`total` المحسوبين من أسعار قاعدة البيانات. الكمية
يجب أن تكون عددًا صحيحًا موجبًا ومخزون المنتج كافيًا.

## الطلبات والدفع عند الاستلام

| Method | Path | الوصول |
|---|---|---|
| POST | `/orders` | عميل |
| GET | `/orders/customer` | عميل |
| GET | `/orders/merchant` | تاجر |
| PATCH | `/orders/:id/status` | التاجر المالك |
| POST | `/payments` | عميل صاحب الطلب |

إنشاء طلب:

```json
{ "addressId": 1 }
```

يقسم الخادم منتجات السلة حسب التجار، وينشئ طلبًا لكل تاجر مع `orderNumber`
فريد وتفاصيل سعرها محفوظ وقت الشراء، ثم يخصم المخزون ضمن معاملة واحدة. حالة
الدفع عند الإنشاء `PENDING` وطريقته `CASH_ON_DELIVERY`.

حالات التاجر:

```text
PENDING -> ACCEPTED -> PREPARING
PENDING -> REJECTED
ACCEPTED/PREPARING -> CANCELLED
```

الرفض يتطلب `rejectionReason`. الرفض والإلغاء يعيدان المخزون ويلغيان تحصيل
COD المعلق. مسار `/payments` يقبل:
`{ "orderId": 1, "method": "CASH_ON_DELIVERY" }` ويعيد نفس عملية COD عند
إعادة الطلب، ولا يحاكي بوابة إلكترونية. المندوب يؤكد التسليم فيتحول الطلب إلى
`DELIVERED` والتحصيل إلى `PAID`.

## الإشعارات

| Method | Path | الوصول |
|---|---|---|
| GET | `/notifications` | الحساب المسجل |
| PATCH | `/notifications/:id/read` | مستلم الإشعار فقط |

تُنشأ إشعارات داخل قاعدة البيانات للتاجر عند وصول طلب، وللعميل عند انتقال حالة
الطلب أو إسناد التوصيل، وللمندوب عند إسناد الطلب. يعرض التطبيق آخر 10 إشعارات
ويتيح تحديد الإشعار كمقروء. الإشعارات حاليًا داخل التطبيق فقط؛ لا يوجد Push أو
SMS أو بريد إلكتروني.

## التوصيل والإسناد

| Method | Path | الوصول |
|---|---|---|
| GET | `/deliveries/people` | مدير |
| GET | `/deliveries/available-orders` | مدير |
| POST | `/deliveries` | مدير |
| GET | `/deliveries/mine` | مندوب |
| GET | `/deliveries/order/:orderId` | أطراف الطلب المخولة |
| PATCH | `/deliveries/:id/status` | المندوب المسند أو مدير |

إسناد الطلب:

```json
{ "orderId": 10, "deliveryPersonId": 4 }
```

لا يمكن الإسناد إلا لطلب `PREPARING`. حالات التوصيل:
`ASSIGNED -> OUT_FOR_DELIVERY -> DELIVERED`، أو `CANCELLED`.

## متطلبات Postman

استورد `postman/Mersal.postman_collection.json`، وأنشئ Environment من
`postman/Mersal.Local.postman_environment.json`، ثم شغّل الخادم وقاعدة البيانات
المحليين. حسابات التجربة موجودة في README. المدير والمندوب يحتاجان حسابين
مجهزين إداريًا قبل تجربة إدارة التوصيل. استخدم عميلًا تجريبيًا نظيف السلة عند
إعادة تشغيل سيناريو إنشاء الطلب لتجنب تحويل كل عناصر السلة الحالية إلى طلبات.
