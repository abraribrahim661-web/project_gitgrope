# معمارية نظام مرسال

## النمط المعماري

مرسال تطبيق أحادي معياري (Modular Monolith): واجهة React تتصل بخادم NestJS عبر
REST، ويستخدم الخادم PostgreSQL عن طريق Prisma. وحدات NestJS تفصل المصادقة
والكتالوج والسلة والطلبات والدفع والتوصيل.

## الطبقات الأربع

```mermaid
flowchart TB
    Client["React Web UI"]
    subgraph Backend["NestJS REST API"]
        Presentation["Presentation Layer<br/>Controllers, Guards, DTO validation"]
        Application["Application Layer<br/>Use cases and orchestration services"]
        Domain["Domain Layer<br/>Order status policy and business rules"]
        Infrastructure["Infrastructure Layer<br/>PrismaService, PostgreSQL, migrations"]
        Presentation --> Application
        Application --> Domain
        Application --> Infrastructure
    end
    Database[("PostgreSQL")]
    Client -->|"HTTPS / JSON / Bearer token"| Presentation
    Infrastructure -->|"Prisma Client + pg adapter"| Database
```

## مسؤولية الطبقات ومواقعها

| الطبقة | المسؤولية | المواقع الحالية |
|---|---|---|
| Presentation | استقبال HTTP، التحقق من DTOs، المصادقة والأدوار، تحويل الاستجابة | `backend/src/**/**.controller.ts`, `backend/src/auth`, `backend/src/common/*.dto.ts` |
| Application | تنسيق حالات الاستخدام من دون منطق HTTP | `backend/src/**/**.service.ts` |
| Domain | قواعد الحالة والتسعير والتحقق وتقسيم الطلب المستقلة عن HTTP | `backend/src/orders/domain/` |
| Infrastructure | قاعدة البيانات ومهايئات Prisma والتهيئة | `backend/src/prisma`, `backend/prisma`, `backend/prisma.config.ts` |

تُستخدم الخدمات كطبقة تطبيق، وتفصل قواعد الطلب والتسعير والانتقالات إلى سياسات
مجال خالصة واختبارات وحدات. توفّر `PrismaService` طبقة الوصول للبيانات؛ بعض
خدمات التطبيق تعتمد عليها مباشرةً، لذلك لا تزال واجهات Repository الصريحة
لكل Aggregate تحسينًا معماريًا ممكنًا، وليست شرطًا لتشغيل الطبقات الأربع هنا.

## وحدات النظام

- **Auth:** تسجيل العميل/التاجر، تجزئة كلمة المرور، وإصدار Bearer token.
- **Products:** تصفح وبحث وفلاتر أقسام، وإدارة التاجر لمنتجاته وصور HTTPS.
- **Cart:** سلة واحدة لكل عميل، مع تحقق المخزون وحساب الإجمالي في الخادم.
- **Orders:** تقسيم الطلب حسب التاجر، رقم فريد، تفاصيل وأسعار ثابتة، وخصم مخزون ذري.
- **Payments:** الدفع عند الاستلام فقط؛ لا يوجد تحصيل إلكتروني.
- **Delivery:** إسناد الطلبات الجاهزة وتتبع المندوب إلى تأكيد التسليم.
- **Notifications:** إشعار داخل التطبيق للأطراف عند إنشاء الطلب أو انتقال حالته
  أو إسناد التوصيل؛ لا يوجد مزود Push/SMS/Email.

## ضوابط الثقة والاتساق

1. لا يرسل العميل `customerId` أو `merchantId` لاتخاذ قرار الصلاحية؛ الهوية من
   التوكن.
2. التحقق من DTO مفعّل عالميًا (`whitelist` و`transform`).
3. إجمالي السلة وسعر تفاصيل الطلب محسوبان من بيانات الخادم.
4. خصم المخزون وإنشاء الطلبات ضمن معاملة، مع شرط كمي ذري.
5. رفض الطلب أو إلغاؤه يعيد المخزون ويلغي تحصيل COD المعلّق.
6. لا تُحفظ بيانات بطاقات؛ لا توجد بوابة دفع إلكتروني متصلة.

## التشغيل والبيئات

- إعداد محلي: `.env` داخل backend (لا يُرفع إلى Git).
- PostgreSQL: migrations محفوظة داخل `backend/prisma/migrations`.
- الواجهة: `http://localhost:5173`.
- REST API: `http://localhost:3000/api`.
- قبل الإنتاج: توفير HTTPS، أسرار قوية ومدارة، بوابة دفع معتمدة إن لزم،
  مراقبة ونسخ احتياطي، واختبار صلاحيات شامل.
