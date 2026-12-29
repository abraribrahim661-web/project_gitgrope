# تسلسل إنشاء طلب شراء

```mermaid
sequenceDiagram
    autonumber
    actor Customer as العميل
    participant UI as React UI
    participant API as NestJS Presentation
    participant Auth as AuthGuard
    participant App as OrdersService
    participant DB as PostgreSQL / Prisma
    participant Merchant as لوحة التاجر
    participant Delivery as المندوب

    Customer->>UI: تأكيد السلة والعنوان
    UI->>API: POST /api/orders {addressId} + Bearer token
    API->>Auth: التحقق من التوكن والدور
    Auth-->>API: هوية العميل
    API->>App: create(customerId, addressId)
    App->>DB: قراءة السلة والمنتجات والعنوان
    DB-->>App: العناصر والأسعار والمخزون
    App->>App: التحقق وتقسيم العناصر حسب التاجر
    App->>DB: BEGIN transaction
    loop لكل تاجر
        App->>DB: إنشاء طلب ورقم MRS-UUID وتفاصيله ودفعة COD
        App->>DB: خصم المخزون بشرط الكمية المتاحة
        App->>DB: إنشاء إشعار داخل التطبيق للتاجر المستلم
    end
    App->>DB: تفريغ السلة ثم COMMIT
    DB-->>App: الطلبات المنشأة
    App-->>API: الطلبات مع الدفع المعلّق
    API-->>UI: 201 JSON
    UI-->>Customer: رقم الطلب وحالة الدفع عند الاستلام

    Merchant->>API: GET /api/notifications
    API-->>Merchant: إشعار الطلب الجديد داخل التطبيق
    Merchant->>API: GET /api/orders/merchant
    API-->>Merchant: الطلبات الواردة حسب التاجر
    Merchant->>API: PATCH /api/orders/:id/status (ACCEPTED/PREPARING)
    API-->>Merchant: الحالة المحدثة
    Note over Delivery,DB: المدير يسند طلب PREPARING إلى مندوب عبر POST /api/deliveries
    Delivery->>API: PATCH /api/deliveries/:id/status (OUT_FOR_DELIVERY)
    Delivery->>API: PATCH /api/deliveries/:id/status (DELIVERED)
    API->>DB: تحديث التوصيل والطلب وCOD إلى PAID في معاملة
    API->>DB: إشعار العميل بحالة التوصيل
    DB-->>API: تم التأكيد
    API-->>Delivery: 200 JSON
```

## مسارات الفشل

- توكن غير صالح أو مفقود: `401`.
- الدور ليس عميلًا أو العنوان ليس ملك العميل: `403` أو `400`.
- السلة فارغة أو منتج غير نشط/مخزونه لا يكفي: `400`؛ لا تُعتمد المعاملة
  ولا يُخصم جزء من المخزون.
- انتقال حالة غير مسموح: `400`؛ لا تتغير حالة الطلب.
- المدير/المندوب غير مخول: `403`.
