# مخطط الكيانات والعلاقات (ERD)
##مرسال

```mermaid
erDiagram
    ACCOUNT {
        int Account_ID PK
        string Name
        string Phone
        string Email
        string Password_Hash
        string Account_Type
    }

    ADDRESS {
        int Address_ID PK
        int Customer_ID FK
        string Address_Details
        date Created_Date
    }

    SHOPPING_CART {
        int Cart_ID PK
        int Customer_ID FK
        date Created_Date
    }

    CART_ITEM {
        int Cart_Item_ID PK
        int Cart_ID FK
        int Product_ID FK
        int Quantity
    }

    CATEGORY {
        int Category_ID PK
        string Category_Name
    }

    PRODUCT {
        int Product_ID PK
        int Merchant_ID FK
        int Category_ID FK
        string Product_Name
        string Image
        decimal Price
        int Available_Quantity
    }

    CUSTOMER_ORDER {
        int Order_ID PK
        int Customer_ID FK
        int Merchant_ID FK
        int Address_ID FK
        date Order_Date
        string Order_Status
        decimal Order_Total
        string Rejection_Reason
    }

    ORDER_DETAIL {
        int Order_Detail_ID PK
        int Order_ID FK
        int Product_ID FK
        int Quantity
        decimal Unit_Price
    }

    PAYMENT {
        int Payment_ID PK
        int Order_ID FK
        decimal Amount
        string Payment_Method
        string Payment_Status
    }

    DELIVERY {
        int Delivery_ID PK
        int Order_ID FK
        int Delivery_Person_ID FK
        string Delivery_Status
        date Delivery_Date
    }

    NOTIFICATION {
        int Notification_ID PK
        int Customer_ID FK
        int Order_ID FK
        string Message
        date Notification_Date
        string Read_Status
    }

    ACCOUNT ||--o{ ADDRESS : "يمتلك"
    ACCOUNT ||--o| SHOPPING_CART : "لديه سلة"
    SHOPPING_CART ||--o{ CART_ITEM : "تحتوي"
    PRODUCT ||--o{ CART_ITEM : "يضاف إلى"
    ACCOUNT ||--o{ PRODUCT : "التاجر يعرض"
    CATEGORY ||--o{ PRODUCT : "يصنف"
    ACCOUNT ||--o{ CUSTOMER_ORDER : "العميل ينشئ"
    ACCOUNT ||--o{ CUSTOMER_ORDER : "التاجر يستقبل"
    ADDRESS ||--o{ CUSTOMER_ORDER : "عنوان التوصيل"
    CUSTOMER_ORDER ||--|{ ORDER_DETAIL : "يحتوي"
    PRODUCT ||--o{ ORDER_DETAIL : "يظهر في"
    CUSTOMER_ORDER ||--o| PAYMENT : "له عملية دفع"
    CUSTOMER_ORDER ||--o| DELIVERY : "له عملية توصيل"
    ACCOUNT ||--o{ DELIVERY : "مسؤول التوصيل ينفذ"
    ACCOUNT ||--o{ NOTIFICATION : "يتلقى"
    CUSTOMER_ORDER ||--o{ NOTIFICATION : "ينتج عنه"
```

## توضيحات التصميم
1. `ACCOUNT` كيان موحد، ويحدد الحقل `Account_Type` ما إذا كان الحساب عميلاً أو تاجراً أو مسؤول توصيل أو مدير منصة. هذا يتوافق مع وجود أدوار مختلفة في SRS دون تكرار بيانات الحساب.
2. تم تصحيح الخطأ الظاهر في الصورة: المفتاح في كيان العنوان هو `Address_ID` وليس `Cart_ID`.
3. `CUSTOMER_ORDER` هو اسم الجدول في الرسم لتجنب استخدام كلمة `ORDER` المحجوزة أو الملتبسة في بعض الأدوات؛ ويمثل طلب الشراء المذكور في SRS.
4. العلاقة بين الطلب وتفاصيله واحد إلى متعدد؛ والطلب يحتوي على عنصر واحد على الأقل.
5. الدفع والتوصيل اختياريان بالنسبة إلى الطلب عند الإنشاء، لذلك استخدمت علاقة صفر أو واحد لكل منهما. يمكن تعديلها إذا كانت سياسة النظام تسمح بمحاولات دفع متعددة أو شحنات متعددة للطلب.
6. يفترض الرسم وجود سلة واحدة نشطة لكل عميل، وعنوان واحد أو أكثر لكل عميل. هذه قرارات تصميمية ينبغي تثبيتها مع الفريق.
7. `Delivery_Person_ID` يشير إلى حساب مسؤول التوصيل في `ACCOUNT`، ويُميّز نوعه من خلال `Account_Type`.
8. أضيف `Address_ID` إلى الطلب لربط الطلب بعنوان التوصيل الذي يحدده العميل، وهو مطلوب في تدفق إنشاء الطلب في SRS.
9. حقول الكيانات مأخوذة من المخطط المرفق ومتطلبات SRS؛ الحقول الإضافية غير المذكورة صراحةً في SRS لم تُضف إلا عند الحاجة لتمثيل علاقة أو مفتاح أجنبي.
10. لتغطية إعادة المحاولة وسلامة الجلسات والتدقيق، أُضيفت كيانات تنفيذية مساندة إلى المخطط الفعلي: `PAYMENT` يرتبط بالطلب بعلاقة واحد إلى متعدد لمحاولات الدفع، و`REFRESH_TOKEN` لتدوير جلسات JWT، و`ORDER_STATUS_HISTORY` لحفظ سجل تغيير الحالة.
11. تفاصيل هذه التمديدات وقواعد الاعتماد والمسارات المفتوحة موثقة في [`docs/requirements/Mersal_Requirements_Gaps.md`](docs/requirements/Mersal_Requirements_Gaps.md).
