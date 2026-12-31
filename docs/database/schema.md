# توثيق قاعدة البيانات (`backend/prisma/schema.prisma`)

تستخدم المنصة قاعدة بيانات **PostgreSQL** عبر **Prisma ORM 6**. يوضح هذا المستند الجداول والعلاقات **المنفذة فعلياً** في النظام (المشتقة من `02-ERD.md` والموسّعة لدعم جلسات JWT الآمنة، وتعدد محاولات الدفع، وسجل تتبع الحالة التاريخي).

## مخطط الكيانات والعلاقات (ERD)

```mermaid
erDiagram
    ACCOUNT {
        int Account_ID PK
        string Name
        string Phone UK
        string Email UK "nullable"
        string Password_Hash
        AccountType Account_Type
        datetime Created_At
    }

    REFRESH_TOKEN {
        int Refresh_Token_ID PK
        int Account_ID FK
        string Token_Hash UK
        datetime Expires_At
        datetime Revoked_At "nullable"
        datetime Created_At
    }

    CUSTOMER_ORDER {
        int Order_ID PK
        string Order_Number UK
        int Customer_ID FK
        int Merchant_ID FK
        int Delivery_Person_ID FK "nullable"
        string Address_Details
        string District
        datetime Order_Date
        OrderStatus Order_Status
        decimal Order_Total
        decimal Delivery_Fee
        string Rejection_Reason "nullable"
        datetime Updated_At
    }

    ORDER_DETAIL {
        int Order_Detail_ID PK
        int Order_ID FK
        string Product_Name
        string Category_Name
        string Unit_Spec
        int Quantity
        decimal Unit_Price
    }

    PAYMENT {
        int Payment_ID PK
        int Order_ID FK
        decimal Amount
        PaymentMethod Payment_Method
        string Wallet_Phone
        string Transaction_Ref UK
        PaymentStatus Payment_Status
        string Provider_Message "nullable"
        datetime Verified_At "nullable"
        datetime Created_At
        datetime Updated_At
    }

    ORDER_STATUS_HISTORY {
        int History_ID PK
        int Order_ID FK
        OrderStatus Order_Status
        string Note "nullable"
        int Changed_By_Account_ID FK "nullable"
        datetime Created_At
    }

    ACCOUNT ||--o{ REFRESH_TOKEN : "يملك جلسات"
    ACCOUNT ||--o{ CUSTOMER_ORDER : "العميل"
    ACCOUNT ||--o{ CUSTOMER_ORDER : "التاجر"
    ACCOUNT ||--o{ CUSTOMER_ORDER : "مندوب التوصيل"
    ACCOUNT ||--o{ ORDER_STATUS_HISTORY : "غيّر الحالة"
    CUSTOMER_ORDER ||--|{ ORDER_DETAIL : "يحتوي أصنافاً"
    CUSTOMER_ORDER ||--o{ PAYMENT : "له محاولات دفع"
    CUSTOMER_ORDER ||--o{ ORDER_STATUS_HISTORY : "سجل الحالات"
```

---

## التعدادات (Enums)

| الاسم | القيم |
| :--- | :--- |
| `AccountType` | `CUSTOMER`, `MERCHANT`, `DELIVERY_PERSON`, `ADMIN` |
| `PaymentStatus` | `PENDING`, `SUCCESS`, `FAILED` |
| `PaymentMethod` | `JEEB`, `CASH_KURAIMI`, `ONE_CASH`, `FLOOSAK` |
| `OrderStatus` | `PENDING_REVIEW`, `ACCEPTED`, `PREPARING`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED` |

---

## أبرز الفهارس وقواعد الحذف

- `ACCOUNT`: قيود تفرد (`UNIQUE`) على `Phone` و`Email` (تسمح PostgreSQL بتكرار `NULL` للبريد الاختياري).
- `REFRESH_TOKEN`: فهرس على `Account_ID`، تفرد على `Token_Hash`، وحذف متسلسل (`onDelete: Cascade`) عند حذف الحساب.
- `CUSTOMER_ORDER`: فهارس على `Customer_ID`، `Merchant_ID`، `Delivery_Person_ID`، و`Order_Status`؛ وتفرد على `Order_Number`.
- `PAYMENT`: علاقة `1 : 0..*` مع الطلب لدعم إعادة المحاولة بعد فشل الدفع (`UC-03`)، مع تفرد على `Transaction_Ref` وفهارس على `Order_ID` و`Payment_Status`.
- `ORDER_STATUS_HISTORY`: فهرس مركب على `(Order_ID, Created_At)` لعرض الخط الزمني بالترتيب الزمني؛ ويُضبط `Changed_By_Account_ID` إلى `SetNull` إذا حُذف الحساب حفاظاً على السجل التاريخي.

---

## البيانات التجريبية (`backend/prisma/seed.ts`)

يُستخدم الأمر `npm run prisma:seed` **في بيئة التطوير فقط** (يرفض العمل عند `NODE_ENV=production` ويتطلب تعيين `SEED_DEFAULT_PASSWORD` في `backend/.env` بطول 8 أحرف على الأقل):

- **4 حسابات تجريبية:**
  - `ADMIN`: `770000001` (`admin@mersal.local`)
  - `MERCHANT`: `770000002` (`merchant@mersal.local`) — بقالة البركة التموينية
  - `DELIVERY_PERSON`: `770000003` (`delivery@mersal.local`) — أحمد الكبسي
  - `CUSTOMER`: `770000004` (`customer@mersal.local`) — عبدالرحمن الشامي
- **3 طلبات تجريبية (صنعاء - حي الدائري):**
  - `ORD-7402`: `PREPARING` — مدفوع بنجاح عبر محفظة جيب (`JEP-98213-YE`).
  - `ORD-7405`: `PENDING_REVIEW` — بانتظار الدفع الإلكتروني (`9,700 ر.ي`).
  - `ORD-7389`: `DELIVERED` — طلب مكتمل ومدفوع تاريخياً (`5,400 ر.ي`).
