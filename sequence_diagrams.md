# مخططات التسلسل الكاملة لمنصة مرسال (Complete Sequence Diagrams)

يحتوي هذا الملف على جميع **مخططات التسلسل (Sequence Diagrams)** المفصلة والشاملة لكافة المتطلبات الوظيفية (FR-01 إلى FR-12) وحالات الاستخدام (UC-01 إلى UC-03) ودورة حياة الطلب الكاملة في منصة **مرسال**، مكتوبة بصيغة **PlantUML**.

---

## 0. مخطط التسلسل العام الشامل لدورة حياة الطلب (End-to-End Order Sequence)
يوضح هذا المخطط التفاعل الزمني الكامل بين جميع أطراف النظام (العميل، التاجر، مزود الدفع، مسؤول التوصيل، والنظام) من بداية الطلب حتى التسليم.

```plantuml
@startuml
title مخطط التسلسل العام الشامل لدورة حياة الطلب في منصة مرسال
actor "العميل (Customer)" as Customer
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB
actor "التاجر (Merchant)" as Merchant
participant "مزود الدفع (مثل جيب)" as Payment
actor "مسؤول التوصيل (Delivery)" as Delivery

Customer -> System : 1. تصفح المنتجات وإضافتها للسلة وتأكيد الطلب
System -> DB : 2. حفظ الطلب برقم خاص (قيد المراجعة)
DB --> System : 3. تأكيد الحفظ
System -> Merchant : 4. إشعار بوصول طلب جديد

Merchant -> System : 5. مراجعة الطلب وقبوله
System -> DB : 6. تحديث حالة الطلب (تم قبول الطلب)
System -> Customer : 7. إشعار بقبول الطلب وتوجيهه للدفع

Customer -> Payment : 8. تنفيذ الدفع الإلكتروني عبر المحفظة
Payment --> System : 9. تأكيد نجاح عملية الدفع
System -> DB : 10. تحديث حالة الدفع (مدفوع)
System -> Merchant : 11. إشعار بتأكيد الدفع لبدء التجهيز

Merchant -> System : 12. تجهيز الطلب وتسليمه للتوصيل
System -> DB : 13. تحديث الحالة (خرج للتوصيل)
System -> Delivery : 14. إرسال تفاصيل الطلب وعنوان العميل
System -> Customer : 15. إشعار بخروج الطلب للتوصيل

Delivery -> System : 16. تأكيد تسليم الطلب للعميل
System -> DB : 17. تحديث الحالة النهائية (تم التسليم)
System -> Customer : 18. إشعار بإتمام التسليم بنجاح
@enduml
```

---

## 1. مخطط التسلسل: إنشاء حساب جديد (FR-01)
```plantuml
@startuml
title مخطط التسلسل: إنشاء حساب جديد (FR-01)
actor "المستخدم (عميل / تاجر)" as User
participant "واجهة التسجيل (Register UI)" as UI
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB

User -> UI : 1. إدخال الاسم، رقم الهاتف، البريد، كلمة المرور، ونوع الحساب
UI -> System : 2. إرسال طلب إنشاء حساب
System -> System : 3. التحقق من صحة صيغة المدخلات
System -> DB : 4. فحص عدم تكرار رقم الهاتف أو البريد الإلكتروني
DB --> System : 5. نتيجة الفحص

alt البيانات صحيحة وغير مكررة
    System -> System : 6a. تشفير كلمة المرور
    System -> DB : 7a. حفظ بيانات الحساب الجديد والصلاحيات
    DB --> System : 8a. تأكيد إنشاء الحساب
    System --> UI : 9a. عرض رسالة نجاح التسجيل وتوجيهه للرئيسية
else البيانات غير صحيحة أو مكررة
    System --> UI : 6b. إظهار رسالة خطأ (البيانات مستخدمة مسبقاً أو غير صالحة)
end
@enduml
```

---

## 2. مخطط التسلسل: تسجيل الدخول (FR-02)
```plantuml
@startuml
title مخطط التسلسل: تسجيل الدخول (FR-02)
actor "المستخدم" as User
participant "واجهة الدخول (Login UI)" as UI
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB

User -> UI : 1. إدخال رقم الهاتف أو البريد الإلكتروني وكلمة المرور
UI -> System : 2. طلب المصادقة وتسجيل الدخول
System -> DB : 3. استعلام عن بيانات المستخدم
DB --> System : 4. استرجاع بيانات الحساب وكلمة المرور المشفرة

alt البيانات صحيحة والحساب نشط
    System -> System : 5a. إنشاء جلسة عمل وتحديد الصلاحيات
    System --> UI : 6a. فتح الحساب وتوجيهه للواجهة المخصصة (عميل/تاجر/مدير)
else البيانات خاطئة أو الحساب موقوف
    System --> UI : 5b. رفض الدخول وإظهار رسالة تنبيه مناسبة
end
@enduml
```

---

## 3. مخطط التسلسل: عرض المنتجات والبحث عنها (FR-03 & FR-04)
```plantuml
@startuml
title مخطط التسلسل: عرض المنتجات والبحث عنها (FR-03 & FR-04)
actor "العميل (Customer)" as Customer
participant "واجهة المنتجات (Products UI)" as UI
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB

== عرض المنتجات حسب القسم (FR-03) ==
Customer -> UI : 1. طلب عرض المنتجات أو اختيار قسم معين
UI -> System : 2. جلب المنتجات المتاحة في القسم
System -> DB : 3. استعلام عن المنتجات المسجلة والمتاحة
DB --> System : 4. قائمة المنتجات (الصور، الأسعار، الكميات)
System --> UI : 5. عرض قائمة المنتجات للعميل

== البحث عن منتج (FR-04) ==
Customer -> UI : 6. إدخال اسم المنتج أو كلمة البحث
UI -> System : 7. إرسال استعلام البحث
System -> DB : 8. البحث في قاعدة بيانات المنتجات
DB --> System : 9. النتائج المطابقة لعبارة البحث
alt توجد نتائج مطابقة
    System --> UI : 10a. عرض المنتجات المطابقة
else لا توجد نتائج
    System --> UI : 10b. إظهار رسالة "لا توجد نتائج مطابقة"
end
@enduml
```

---

## 4. مخطط التسلسل: إدارة سلة المشتريات (FR-05)
```plantuml
@startuml
title مخطط التسلسل: إدارة سلة المشتريات (FR-05)
actor "العميل (Customer)" as Customer
participant "واجهة السلة (Cart UI)" as UI
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB

Customer -> UI : 1. إضافة منتج للسلة / تعديل الكمية / حذف منتج
UI -> System : 2. إرسال تحديث السلة (المنتج والكمية)
System -> DB : 3. التحقق من توفر الكمية المطلوبة
DB --> System : 4. تأكيد التوفر
System -> System : 5. تحديث محتويات السلة وإعادة حساب إجمالي الأسعار تلقائياً
System -> DB : 6. حفظ بيانات السلة المحدثة
DB --> System : 7. تأكيد الحفظ
System --> UI : 8. عرض السلة المحدثة والمبلغ الإجمالي الجديد
@enduml
```

---

## 5. مخطط التسلسل: إنشاء وتأكيد طلب شراء (FR-06 & UC-01)
```plantuml
@startuml
title مخطط التسلسل: إنشاء طلب شراء (FR-06 & UC-01)
actor "العميل (Customer)" as Customer
participant "واجهة الطلب (Checkout UI)" as UI
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB
actor "التاجر (Merchant)" as Merchant

Customer -> UI : 1. إدخال عنوان التوصيل ورقم الهاتف وتأكيد الطلب
UI -> System : 2. إرسال بيانات الطلب للتنفيذ
System -> DB : 3. التحقق النهائي من توفر المنتجات والكميات
DB --> System : 4. حالة توفر المنتجات

alt أحد المنتجات غير متوفر
    System --> UI : 5a. إظهار رسالة بعدم توفر المنتج وإتاحة تعديل الطلب
    Customer -> UI : 6a. تعديل الكمية أو حذف المنتج غير المتوفر
else جميع المنتجات متوفرة
    System -> DB : 5b. إنشاء وحفظ الطلب برقم خاص وحالة (قيد المراجعة)
    DB --> System : 6b. إرجاع رقم الطلب الخاص
    System -> Merchant : 7b. إرسال إشعار للتاجر بوصول طلب جديد
    System --> UI : 8b. تأكيد تسجيل الطلب بنجاح وعرض رقمه للعميل
end
@enduml
```

---

## 6. مخطط التسلسل: استقبال ومعالجة الطلبات لدى التاجر (FR-07 & UC-02)
```plantuml
@startuml
title مخطط التسلسل: استقبال ومعالجة الطلبات لدى التاجر (FR-07 & UC-02)
actor "التاجر (Merchant)" as Merchant
participant "واجهة التاجر (Merchant UI)" as UI
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB
actor "العميل (Customer)" as Customer

Merchant -> UI : 1. فتح قائمة الطلبات الواردة
UI -> System : 2. طلب جلب تفاصيل الطلبات الجديدة
System -> DB : 3. استعلام عن الطلبات
DB --> System : 4. قائمة الطلبات والمنتجات والكميات
System --> UI : 5. عرض تفاصيل الطلب للتاجر

Merchant -> UI : 6. مراجعة المنتجات والتأكد من توفرها
alt المنتجات متوفرة
    Merchant -> UI : 7a. قبول الطلب وتحديثه إلى (قيد التجهيز)
    UI -> System : 8a. إرسال قرار القبول وتحديث الحالة
    System -> DB : 9a. حفظ الحالة الجديدة (تم قبول الطلب / قيد التجهيز)
    System -> Customer : 10a. إرسال إشعار للعميل بقبول الطلب
else المنتجات غير متوفرة
    Merchant -> UI : 7b. رفض الطلب مع كتابة سبب الرفض
    UI -> System : 8b. إرسال قرار الرفض والسبب
    System -> DB : 9b. تحديث الحالة إلى (ملغي) وحفظ السبب
    System -> Customer : 10b. إرسال إشعار للعميل بالرفض وتوضيح السبب
end
@enduml
```

---

## 7. مخطط التسلسل: إدارة المنتجات لدى التاجر (FR-08)
```plantuml
@startuml
title مخطط التسلسل: إدارة المنتجات لدى التاجر (FR-08)
actor "التاجر (Merchant)" as Merchant
participant "لوحة التاجر (Merchant UI)" as UI
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB

Merchant -> UI : 1. اختيار إجراء (إضافة / تعديل / حذف منتج)
UI -> System : 2. إرسال بيانات المنتج (الاسم، الصورة، السعر، القسم، الكمية)
System -> System : 3. التحقق من صحة واكتمال البيانات
System -> DB : 4. تنفيذ العملية (Insert / Update / Delete) في جدول المنتجات
DB --> System : 5. تأكيد حفظ التعديلات
System --> UI : 6. تحديث قائمة المنتجات وعرض رسالة نجاح العملية
@enduml
```

---

## 8. مخطط التسلسل: الدفع الإلكتروني عبر المحافظ الرقمية (FR-09 & UC-03)
```plantuml
@startuml
title مخطط التسلسل: الدفع الإلكتروني (FR-09 & UC-03)
actor "العميل (Customer)" as Customer
participant "واجهة الدفع (Payment UI)" as UI
participant "النظام (System)" as System
participant "مزود خدمة الدفع (مثل جيب)" as PaymentGateway
database "قاعدة البيانات (DB)" as DB

Customer -> UI : 1. تأكيد الطلب واختيار الدفع الإلكتروني
UI -> System : 2. طلب تهيئة عملية الدفع
System --> UI : 3. عرض إجمالي المبلغ وتوجيهه لواجهة المحفظة الرقمية
Customer -> PaymentGateway : 4. إدخال بيانات المحفظة ورمز التأكيد وتنفيذ الدفع
PaymentGateway -> PaymentGateway : 5. التحقق من صحة البيانات وتوفر الرصيد

alt نجاح عملية الدفع
    PaymentGateway --> System : 6a. تأكيد نجاح الدفع ورقم المرجع (Success)
    System -> DB : 7a. تحديث حالة الطلب إلى (مدفوع) وحفظ سجل الدفع
    DB --> System : 8a. تأكيد الحفظ
    System --> UI : 9a. عرض رسالة تأكيد الدفع وإيصال العملية للعميل
else فشل عملية الدفع
    PaymentGateway --> System : 6b. إشعار فشل العملية (Failed)
    System --> UI : 7b. إظهار رسالة خطأ للعميل وخيار إعادة المحاولة أو تغيير الوسيلة
end
@enduml
```

---

## 9. مخطط التسلسل: إدارة التوصيل ومتابعة حالة الطلب (FR-10 & FR-11)
```plantuml
@startuml
title مخطط التسلسل: إدارة التوصيل ومتابعة حالة الطلب (FR-10 & FR-11)
actor "التاجر (Merchant)" as Merchant
actor "مسؤول التوصيل (Delivery)" as Delivery
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB
actor "العميل (Customer)" as Customer

== بدء التوصيل (FR-10) ==
Merchant -> System : 1. تسليم الطلب المجهز لمسؤول التوصيل
System -> DB : 2. تحديث حالة الطلب إلى (خرج للتوصيل)
System -> Delivery : 3. إرسال عنوان العميل ورقم الهاتف وتفاصيل الطلب
System -> Customer : 4. إرسال إشعار بخروج الطلب للتوصيل

== متابعة الطلب من قبل العميل (FR-11) ==
Customer -> System : 5. فتح صفحة متابعة الطلب
System -> DB : 6. استرجاع آخر حالة مسجلة للطلب
DB --> System : 7. الحالة الحالية (خرج للتوصيل)
System --> Customer : 8. عرض حالة الطلب للعميل

== إتمام التسليم (FR-10) ==
Delivery -> System : 9. تأكيد تسليم الطلب للعميل
System -> DB : 10. تحديث حالة الطلب إلى (تم التسليم)
DB --> System : 11. تأكيد التحديث
System -> Customer : 12. إرسال إشعار للعميل بإتمام التسليم بنجاح
@enduml
```

---

## 10. مخطط التسلسل: إدارة المنصة ومراقبة العمليات (FR-12)
```plantuml
@startuml
title مخطط التسلسل: إدارة المنصة ومراقبة العمليات (FR-12)
actor "مدير المنصة (Admin)" as Admin
participant "لوحة الإدارة (Admin UI)" as UI
participant "النظام (System)" as System
database "قاعدة البيانات (DB)" as DB

Admin -> UI : 1. طلب عرض البيانات (المستخدمين، التجار، المنتجات، الطلبات)
UI -> System : 2. جلب البيانات والتقارير
System -> DB : 3. استعلام شامل عن سجلات المنصة
DB --> System : 4. إرجاع البيانات والإحصائيات
System --> UI : 5. عرض التقارير والبيانات المحدثة للمدير

Admin -> UI : 6. تنفيذ إجراء إداري (تعديل صلاحيات / تفعيل أو إيقاف حساب / مراجعة طلب)
UI -> System : 7. إرسال التحديث الإداري
System -> DB : 8. حفظ التعديلات في قاعدة البيانات
DB --> System : 9. تأكيد تنفيذ التعديل
System --> UI : 10. عرض رسالة نجاح العملية الإدارية
@enduml
```
