# منصة مرسال (Mersal)

منصة إلكترونية لطلب الاحتياجات الغذائية والمنزلية اليومية، مبنية وفق وثيقة [Mersal_SRS.md](./Mersal_SRS.md) ومخططي [01-Use-Case.md](./01-Use-Case.md) و[02-ERD.md](./02-ERD.md).

يتضمن هذا الفرع (`feature/abrar-cart`):
- **وحدة الهوية والمصادقة (FR-01, FR-02):** تسجيل العملاء والتجار، تسجيل الدخول بالهاتف أو البريد الإلكتروني، تشفير كلمات المرور عبر `bcrypt` (`bcryptjs`)، وإصدار/التحقق من رموز **JWT** وحماية المسارات حسب الدور (`CUSTOMER` / `MERCHANT`).
- **وحدة سلة المشتريات وإدارة الطلبات (FR-05, FR-06, FR-07, FR-11):** إضافة المنتجات، تعديل الكميات، الحذف، الحساب التلقائي للإجمالي، إنشاء طلب شراء وإرساله للتاجر، قبول/رفض الطلب مع السبب، ومتابعة الحالة، إضافةً إلى عرض وبحث المنتجات (FR-03, FR-04).

## التقنيات المستخدمة
- **Frontend:** React + TypeScript + Vite (واجهة عربية كاملة RTL)
- **Backend:** NestJS + TypeScript (Clean Architecture)
- **Auth & Security:** JWT (`jsonwebtoken`) + `bcryptjs` + RBAC Guards
- **Database & ORM:** PostgreSQL + Prisma
- **Testing:** Vitest

## هيكل المشروع
```text
project_gitgrope/
├── frontend/                  # تطبيق React + TypeScript
│   └── src/
│       ├── app/               # الإعدادات العامة والتخطيط ومزود جلسة JWT
│       ├── components/        # المكونات المشتركة وعناصر الواجهة
│       ├── features/
│       │   ├── auth/          # تسجيل الدخول وإنشاء حساب (عميل / تاجر)
│       │   ├── catalog/       # عرض المنتجات والبحث (FR-03, FR-04)
│       │   ├── cart/          # سلة المشتريات وإتمام الطلب (FR-05, FR-06)
│       │   └── orders/        # متابعة طلبات العميل ولوحة طلبات التاجر (FR-07, FR-11)
│       ├── services/api/      # عميل HTTP موحد يرفق Authorization: Bearer <JWT>
│       └── utils/             # دوال التنسيق
├── backend/                   # تطبيق NestJS + TypeScript (Clean Architecture)
│   ├── prisma/
│   │   ├── schema.prisma      # مخطط قاعدة البيانات المطابق لـ 02-ERD.md
│   │   └── seed.ts            # بيانات تجريبية بكلمات مرور مشفرة بـ bcrypt
│   ├── src/
│   │   ├── domain/            # الكيانات والـ Enums والاستثناءات (TypeScript نقي)
│   │   ├── application/       # حالات الاستخدام وواجهات المستودعات والأمان والـ DTOs
│   │   ├── infrastructure/    # PrismaService، مستودعات DB، bcrypt، وJWT
│   │   └── presentation/      # Controllers، DTOs، JwtAuthGuard، RolesGuard، Filter
│   └── test/                  # اختبارات الوحدة (Domain, Auth, Cart & Orders)
└── docs/api/cart-and-orders.md
```

## إعداد متغيرات البيئة

### Backend (`backend/.env`)
```env
PORT=3000
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/mersal_db?schema=public"
CORS_ORIGIN="http://localhost:5173"
JWT_SECRET="CHANGE_ME_TO_A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARS"
JWT_EXPIRES_IN="7d"
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## تشغيل المشروع

### 1. الخادم الخلفي (Backend)
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init_mersal
npm run prisma:seed
npm run start:dev
```
سيعمل الخادم على: `http://localhost:3000/api`

### 2. الواجهة الأمامية (Frontend)
في طرفية منفصلة:
```bash
cd frontend
npm install
npm run dev
```
ستعمل الواجهة على: `http://localhost:5173`

### 3. الاختبارات والبناء
```bash
# اختبار وبناء Backend
cd backend
npm test
npm run build

# بناء Frontend
cd frontend
npm run build
```

## الحسابات التجريبية (من `prisma/seed.ts`)
| الدور | الاسم | الهاتف | البريد الإلكتروني | كلمة المرور |
| :--- | :--- | :--- | :--- | :--- |
| عميل (`CUSTOMER`) | أبرار السلمي | `777100001` | `abrar@mersal.local` | `Customer@123` |
| تاجر (`MERCHANT`) | تموينات الخير | `777200001` | `alkhair@mersal.local` | `Merchant@123` |
| تاجر (`MERCHANT`) | أسواق البركة المنزلية | `777200002` | `albaraka@mersal.local` | `Merchant@123` |
