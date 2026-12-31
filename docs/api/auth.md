# توثيق API المصادقة والهوية (Identity & JWT)

> المرجع الوظيفي: `FR-01`، `FR-02`، `NFR 4.2` في `Mersal_SRS.md`
> البادئة العامة لجميع المسارات: `/api`

## آلية الجلسات (Access Token + HttpOnly Refresh Cookie)

- يُرجع الخادم **Access Token (JWT)** قصير العمر (`JWT_ACCESS_EXPIRES_IN`، افتراضياً `15m`) يُحفظ في ذاكرة تطبيق React فقط ويُرسل عبر الترويسة `Authorization: Bearer <accessToken>`.
- يُحفظ **Refresh Token** طويل العمر (`JWT_REFRESH_EXPIRES_IN`، افتراضياً `7d`) مشفراً (`hash`) في جدول `REFRESH_TOKEN` ويُرسل للمتصفح عبر كوكي آمن:
  - الاسم: `mersal_refresh_token`
  - الخصائص: `HttpOnly`, `SameSite=Lax`, `Path=/api/auth`, `Secure` (يتحكم بها `COOKIE_SECURE` أو `NODE_ENV=production`)
- عند استدعاء `/api/auth/refresh` يتم تدوير رمز التحديث وإلغاء الرمز السابق.

---

## نقاط النهاية (Endpoints)

### 1. `POST /api/auth/register` (عام — حد الطلبات: 5 / دقيقة)
ينشئ حساب **عميل (`CUSTOMER`)** فقط (`FR-01`). يرفض `ValidationPipe` أي حقول غير مسموحة (مثل تمرير `accountType`) برمز `400 Bad Request` لمنع تصعيد الصلاحيات.

**جسم الطلب (Request Body):**
```json
{
  "name": "أحمد علي",
  "phone": "777123456",
  "email": "ahmed@example.com",
  "password": "StrongPassword123"
}
```
*(ملاحظة: الحقل `email` اختياري.)*

**الاستجابات:**
- `201 Created`: يضبط كوكي `mersal_refresh_token` ويُرجع `{ "accessToken": "<jwt>", "account": { "id", "name", "phone", "email", "accountType", "createdAt" } }`
- `400 Bad Request`: خطأ تحقق أو وجود حقول غير مصرح بها
- `409 Conflict`: رقم الهاتف أو البريد الإلكتروني مسجل مسبقاً

---

### 2. `POST /api/auth/login` (عام — حد الطلبات: 10 / دقيقة)
يسجّل الدخول باستخدام **رقم الهاتف أو البريد الإلكتروني** وكلمة المرور (`FR-02`).

**جسم الطلب:**
```json
{
  "identifier": "777123456",
  "password": "StrongPassword123"
}
```

**الاستجابات:**
- `200 OK`: يضبط كوكي التحديث ويُرجع `{ "accessToken": "<jwt>", "account": { ... } }`
- `401 Unauthorized`: رسالة عامة (`بيانات تسجيل الدخول غير صحيحة`) لمنع كشف وجود الحساب

---

### 3. `POST /api/auth/refresh` (عام — حد الطلبات: 20 / دقيقة)
يجدّد الجلسة باستخدام كوكي `mersal_refresh_token` ويقوم بتدوير الرمز.

**الاستجابات:**
- `200 OK`: يضبط كوكي تحديث جديد ويُرجع `{ "accessToken": "<jwt>", "account": { ... } }`
- `401 Unauthorized`: الكوكي مفقود أو منتهي الصلاحية أو ملغي (ويتم مسح الكوكي)

---

### 4. `POST /api/auth/logout` (عام — حد الطلبات: 20 / دقيقة)
يلغي رمز التحديث الحالي في قاعدة البيانات ويمسح كوكي `mersal_refresh_token`.

**الاستجابة:**
- `204 No Content`

---

### 5. `GET /api/auth/me` (محمي — `Authorization: Bearer <accessToken>`)
يُرجع بيانات الحساب العام للمستخدم الحالي بدون `passwordHash`.

**الاستجابات:**
- `200 OK`: `{ "id", "name", "phone", "email", "accountType", "createdAt" }`
- `401 Unauthorized`: رمز الوصول مفقود أو غير صالح أو منتهي الصلاحية
- `404 Not Found`: الحساب غير موجود

---

### 6. `GET /api/health` (عام)
فحص جاهزية الخادم، يُرجع:
```json
{ "status": "ok", "service": "mersal-backend" }
```

---

## حماية المسارات والأدوار (`RBAC`)

الحراس `ThrottlerGuard` و`JwtAuthGuard` و`RolesGuard` مسجّلون عالمياً في `AppModule`. لذلك تكون **جميع المسارات محمية افتراضياً** ما لم تُوسم بـ `@Public()`.

```typescript
@Roles(AccountType.MERCHANT, AccountType.DELIVERY_PERSON, AccountType.ADMIN)
@Patch(':orderId/status')
updateStatus(@CurrentUser() user: AuthenticatedUser) {
  // ...
}
```

## محتوى JWT Claims
يحتوي `accessToken` على أقل قدر ممكن من البيانات فقط (بدون كلمة المرور أو بيانات شخصية):
- `sub`: معرف الحساب (`Account_ID`)
- `accountType`: `CUSTOMER` | `MERCHANT` | `DELIVERY_PERSON` | `ADMIN`
- `iss`: قيمة `JWT_ISSUER` (افتراضياً `mersal-api`)
- `aud`: قيمة `JWT_AUDIENCE` (افتراضياً `mersal-client`)
- `iat`, `exp`

## متغيرات البيئة المطلوبة (`backend/.env`)
| المتغير | الوصف | الافتراضي |
| :--- | :--- | :--- |
| `JWT_ACCESS_SECRET` | مفتاح التوقيع السري (**32 حرفاً على الأقل**، مطلوب عند الإقلاع) | — |
| `JWT_ACCESS_EXPIRES_IN` | مدة صلاحية Access Token (مثال: `15m`, `1h`) | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | مدة صلاحية Refresh Token (مثال: `7d`) | `7d` |
| `JWT_ISSUER` | مُصدِر الرمز | `mersal-api` |
| `JWT_AUDIENCE` | الجهة المستفيدة من الرمز | `mersal-client` |
| `COOKIE_SECURE` | تفعيل سمة `Secure` للكوكي | `true` في الإنتاج |
