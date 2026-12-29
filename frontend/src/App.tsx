import { useEffect, useState } from 'react'

const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api'
const TOKEN_KEY = 'mersal_access_token'
const IDENTITY_KEY = 'mersal_identity'

type Product = {
  id: number
  categoryId: number
  name: string
  description?: string
  imageUrl?: string
  price: string
  availableQuantity: number
  isActive?: boolean
  category: { name: string }
}

type Notification = {
  id: number
  message: string
  readStatus: boolean
  createdAt: string
  order?: { orderNumber: string } | null
}

type Category = { id: number; name: string }

type Cart = {
  items: Array<{ id: number; quantity: number; product: Product }>
  total: number
}

type CustomerOrder = {
  id: number
  orderNumber: string
  status: string
  payments: Array<{ paymentMethod: string; status: string }>
}

type Identity = {
  id: number
  name?: string
  email?: string
  role: string
  addressId?: number
}

type MerchantOrder = {
  id: number
  orderNumber: string
  status: string
  orderTotal: string
  customer: { name: string }
  details: Array<{ quantity: number; product: { name: string } }>
}

type DeliveryAssignment = {
  id: number
  status: string
  order: {
    orderNumber: string
    customer: { name: string; phone: string }
    address: { addressDetails: string }
    details: Array<{ quantity: number; product: { name: string } }>
  }
}

type AdminDeliveryOrder = {
  id: number
  orderNumber: string
  customer: { name: string }
  merchant: { name: string }
}

type DeliveryPerson = { id: number; name: string; phone: string }

type AuthResponse = {
  accessToken: string
  user: {
    id: number
    name: string
    email?: string
    phone: string
    accountType: string
    addresses: Array<{ id: number; addressDetails: string }>
  }
}

type ApiErrorPayload = {
  message?: string | string[]
}

function getStoredIdentity(): Identity | null {
  const storedIdentity = sessionStorage.getItem(IDENTITY_KEY)
  if (!storedIdentity) return null

  try {
    return JSON.parse(storedIdentity) as Identity
  } catch {
    sessionStorage.removeItem(IDENTITY_KEY)
    return null
  }
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    PENDING: 'قيد الانتظار',
    ACCEPTED: 'مقبول',
    REJECTED: 'مرفوض',
    PREPARING: 'قيد التجهيز',
    OUT_FOR_DELIVERY: 'قيد التوصيل',
    DELIVERED: 'تم التسليم',
    CANCELLED: 'ملغي',
    ASSIGNED: 'مسند',
    PAID: 'تم التحصيل',
    FAILED: 'تعذر التحصيل',
    REFUNDED: 'مسترد',
  }
  return labels[status] ?? status
}

async function apiRequest<T>(path: string, init: RequestInit = {}, accessToken?: string): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  let response: Response
  try {
    response = await fetch(`${API}${path}`, { ...init, headers })
  } catch {
    throw new Error('تعذر الاتصال بالخادم. تحقق من اتصالك وحاول مجدداً.')
  }

  const responseText = await response.text()
  let data: unknown
  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      data = undefined
    }
  }

  if (!response.ok) {
    const payload = data as ApiErrorPayload | undefined
    const serverMessage = payload?.message
    const message = Array.isArray(serverMessage) ? serverMessage.join('، ') : serverMessage
    throw new Error(message || `تعذر إكمال الطلب (${response.status}).`)
  }

  return data as T
}

function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [cart, setCart] = useState<Cart>({ items: [], total: 0 })
  const [search, setSearch] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [message, setMessage] = useState('')
  const [messageIsError, setMessageIsError] = useState(false)
  const [accessToken, setAccessToken] = useState(() => sessionStorage.getItem(TOKEN_KEY))
  const [identity, setIdentity] = useState<Identity | null>(getStoredIdentity)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [authName, setAuthName] = useState('')
  const [authPhone, setAuthPhone] = useState('')
  const [authAddress, setAuthAddress] = useState('')
  const [authAccountType, setAuthAccountType] = useState<'CUSTOMER' | 'MERCHANT'>('CUSTOMER')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [merchantProducts, setMerchantProducts] = useState<Product[]>([])
  const [merchantOrders, setMerchantOrders] = useState<MerchantOrder[]>([])
  const [deliveryAssignments, setDeliveryAssignments] = useState<DeliveryAssignment[]>([])
  const [adminDeliveryOrders, setAdminDeliveryOrders] = useState<AdminDeliveryOrder[]>([])
  const [deliveryPeople, setDeliveryPeople] = useState<DeliveryPerson[]>([])
  const [newProductName, setNewProductName] = useState('')
  const [newProductPrice, setNewProductPrice] = useState('')
  const [newProductQuantity, setNewProductQuantity] = useState('')
  const [newProductImageUrl, setNewProductImageUrl] = useState('')
  const [newProductCategoryId, setNewProductCategoryId] = useState('')
  const [editingProductId, setEditingProductId] = useState<number | null>(null)
  const [selectedDeliveryOrderId, setSelectedDeliveryOrderId] = useState('')
  const [selectedDeliveryPersonId, setSelectedDeliveryPersonId] = useState('')

  const showError = (error: unknown, fallback: string) => {
    setMessage(errorMessage(error, fallback))
    setMessageIsError(true)
  }

  const loadProducts = async () => {
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (selectedCategoryId) params.set('categoryId', selectedCategoryId)
      const query = params.size ? `?${params.toString()}` : ''
      const [loadedProducts, loadedCategories] = await Promise.all([
        apiRequest<Product[]>(`/products${query}`),
        apiRequest<Category[]>('/products/categories'),
      ])
      setProducts(loadedProducts)
      setCategories(loadedCategories)
    } catch (error) {
      showError(error, 'تعذر تحميل المنتجات.')
    }
  }

  const loadCart = async (token: string) => {
    try {
      setCart(await apiRequest<Cart>('/cart', {}, token))
    } catch (error) {
      showError(error, 'تعذر تحميل السلة.')
    }
  }

  const loadOrders = async (token: string) => {
    try {
      setOrders(await apiRequest<CustomerOrder[]>('/orders/customer', {}, token))
    } catch (error) {
      showError(error, 'تعذر تحميل الطلبات.')
    }
  }

  const loadNotifications = async (token: string) => {
    try {
      setNotifications(await apiRequest<Notification[]>('/notifications', {}, token))
    } catch (error) {
      showError(error, 'تعذر تحميل الإشعارات.')
    }
  }

  const loadMerchantData = async (token: string) => {
    try {
      const [products, merchantOrders] = await Promise.all([
        apiRequest<Product[]>('/products/mine', {}, token),
        apiRequest<MerchantOrder[]>('/orders/merchant', {}, token),
      ])
      setMerchantProducts(products)
      setMerchantOrders(merchantOrders)
    } catch (error) {
      showError(error, 'تعذر تحميل بيانات التاجر.')
    }
  }

  const loadDeliveryAssignments = async (token: string) => {
    try {
      setDeliveryAssignments(await apiRequest<DeliveryAssignment[]>('/deliveries/mine', {}, token))
    } catch (error) {
      showError(error, 'تعذر تحميل مهام التوصيل.')
    }
  }

  const loadAdminDeliveryData = async (token: string) => {
    try {
      const [availableOrders, people] = await Promise.all([
        apiRequest<AdminDeliveryOrder[]>('/deliveries/available-orders', {}, token),
        apiRequest<DeliveryPerson[]>('/deliveries/people', {}, token),
      ])
      setAdminDeliveryOrders(availableOrders)
      setDeliveryPeople(people)
    } catch (error) {
      showError(error, 'تعذر تحميل بيانات إسناد التوصيل.')
    }
  }

  useEffect(() => {
    void loadProducts()
    if (accessToken && identity?.role === 'CUSTOMER') {
      void loadCart(accessToken)
      void loadOrders(accessToken)
      void loadNotifications(accessToken)
      setMerchantProducts([])
      setMerchantOrders([])
    } else if (accessToken && identity?.role === 'MERCHANT') {
      setCart({ items: [], total: 0 })
      setOrders([])
      void loadMerchantData(accessToken)
      void loadNotifications(accessToken)
      setDeliveryAssignments([])
    } else if (accessToken && identity?.role === 'DELIVERY') {
      setCart({ items: [], total: 0 })
      setOrders([])
      setMerchantProducts([])
      setMerchantOrders([])
      void loadDeliveryAssignments(accessToken)
      void loadNotifications(accessToken)
      setAdminDeliveryOrders([])
      setDeliveryPeople([])
    } else if (accessToken && identity?.role === 'ADMIN') {
      setCart({ items: [], total: 0 })
      setOrders([])
      setMerchantProducts([])
      setMerchantOrders([])
      setDeliveryAssignments([])
      void loadAdminDeliveryData(accessToken)
      void loadNotifications(accessToken)
    } else {
      setCart({ items: [], total: 0 })
      setOrders([])
      setDeliveryAssignments([])
      setAdminDeliveryOrders([])
      setDeliveryPeople([])
      setNotifications([])
    }
    // Identity is set atomically with the token on authentication changes.
  }, [accessToken, identity?.role])

  const submitAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthLoading(true)
    setMessage('')

    try {
      const isRegister = authMode === 'register'
      const payload = await apiRequest<AuthResponse>(`/auth/${isRegister ? 'register' : 'login'}`, {
        method: 'POST',
        body: JSON.stringify(isRegister
          ? {
              name: authName,
              phone: authPhone,
              addressDetails: authAddress,
              email: authEmail || undefined,
              password: authPassword,
              accountType: authAccountType,
            }
          : { identifier: authEmail, password: authPassword }),
      })

      if (!payload.accessToken || !payload.user) {
        throw new Error('استجابة المصادقة غير مكتملة. حاول مرة أخرى.')
      }

      const signedInUser: Identity = {
        id: payload.user.id,
        name: payload.user.name,
        email: payload.user.email,
        role: payload.user.accountType,
        addressId: payload.user.addresses[0]?.id,
      }
      sessionStorage.setItem(TOKEN_KEY, payload.accessToken)
      sessionStorage.setItem(IDENTITY_KEY, JSON.stringify(signedInUser))
      setIdentity(signedInUser)
      setAccessToken(payload.accessToken)
      setAuthPassword('')
      setMessage(isRegister ? 'تم إنشاء الحساب وتسجيل الدخول بنجاح.' : 'تم تسجيل الدخول بنجاح.')
      setMessageIsError(false)
    } catch (error) {
      showError(error, 'تعذر تسجيل الدخول. حاول مرة أخرى.')
    } finally {
      setAuthLoading(false)
    }
  }

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(IDENTITY_KEY)
    setAccessToken(null)
    setIdentity(null)
    setCart({ items: [], total: 0 })
    setOrders([])
    setMessage('تم تسجيل الخروج.')
    setMessageIsError(false)
  }

  const addToCart = async (productId: number) => {
    if (!accessToken) {
      setMessage('سجّل الدخول أولاً لإضافة المنتجات إلى السلة.')
      setMessageIsError(true)
      return
    }

    try {
      const data = await apiRequest<Cart>('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity: 1 }),
      }, accessToken)
      setCart(data)
      setMessage('تمت إضافة المنتج إلى السلة.')
      setMessageIsError(false)
    } catch (error) {
      showError(error, 'تعذر إضافة المنتج.')
    }
  }

  const removeItem = async (itemId: number) => {
    if (!accessToken) return

    try {
      await apiRequest<void>(`/cart/items/${itemId}`, { method: 'DELETE' }, accessToken)
      await loadCart(accessToken)
    } catch (error) {
      showError(error, 'تعذر حذف المنتج من السلة.')
    }
  }

  const setCartQuantity = async (itemId: number, quantity: number) => {
    if (!accessToken) return
    try {
      const updatedCart = await apiRequest<Cart>(`/cart/items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      }, accessToken)
      setCart(updatedCart)
    } catch (error) {
      showError(error, 'تعذر تعديل كمية المنتج.')
    }
  }

  const createOrder = async () => {
    if (!accessToken) return
    if (!identity?.addressId) {
      setMessage('أضف عنوان توصيل لحسابك قبل إنشاء الطلب.')
      setMessageIsError(true)
      return
    }
    try {
      const data = await apiRequest<CustomerOrder[]>('/orders', {
        method: 'POST',
        body: JSON.stringify({ addressId: identity.addressId }),
      }, accessToken)
      setMessage(`تم إنشاء الطلب ${data[0]?.orderNumber ?? ''}.`)
      setMessageIsError(false)
      await Promise.all([loadCart(accessToken), loadOrders(accessToken)])
      await loadNotifications(accessToken)
    } catch (error) {
      showError(error, 'تعذر إنشاء الطلب.')
    }
  }

  const createProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!accessToken) return
    const categoryId = Number(newProductCategoryId)
    if (!Number.isInteger(categoryId) || categoryId < 1) {
      setMessage('اختر قسمًا صالحًا للمنتج.')
      setMessageIsError(true)
      return
    }
    try {
      await apiRequest(editingProductId ? `/products/${editingProductId}` : '/products', {
        method: editingProductId ? 'PATCH' : 'POST',
        body: JSON.stringify({
          categoryId,
          name: newProductName,
          imageUrl: newProductImageUrl.trim() || undefined,
          price: Number(newProductPrice),
          availableQuantity: Number(newProductQuantity),
        }),
      }, accessToken)
      setNewProductName('')
      setNewProductPrice('')
      setNewProductQuantity('')
      setNewProductImageUrl('')
      setNewProductCategoryId('')
      setMessage(editingProductId ? 'تم تحديث المنتج.' : 'تمت إضافة المنتج.')
      setEditingProductId(null)
      setMessageIsError(false)
      await Promise.all([loadProducts(), loadMerchantData(accessToken)])
    } catch (error) {
      showError(error, 'تعذر إضافة المنتج.')
    }
  }

  const editProduct = (product: Product) => {
    setEditingProductId(product.id)
    setNewProductName(product.name)
    setNewProductPrice(String(Number(product.price)))
    setNewProductQuantity(String(product.availableQuantity))
    setNewProductImageUrl(product.imageUrl ?? '')
    setNewProductCategoryId(String(product.categoryId))
  }

  const cancelProductEdit = () => {
    setEditingProductId(null)
    setNewProductName('')
    setNewProductPrice('')
    setNewProductQuantity('')
    setNewProductImageUrl('')
    setNewProductCategoryId('')
  }

  const deactivateProduct = async (productId: number) => {
    if (!accessToken) return
    try {
      await apiRequest(`/products/${productId}/deactivate`, { method: 'PATCH' }, accessToken)
      setMessage('تم إلغاء نشر المنتج.')
      setMessageIsError(false)
      await Promise.all([loadProducts(), loadMerchantData(accessToken)])
    } catch (error) {
      showError(error, 'تعذر إلغاء نشر المنتج.')
    }
  }

  const updateMerchantOrder = async (orderId: number, status: 'ACCEPTED' | 'REJECTED' | 'PREPARING') => {
    if (!accessToken) return
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...(status === 'REJECTED' ? { rejectionReason: 'المنتجات غير متوفرة' } : {}) }),
      }, accessToken)
      setMessage('تم تحديث حالة الطلب.')
      setMessageIsError(false)
      await loadMerchantData(accessToken)
      await loadNotifications(accessToken)
    } catch (error) {
      showError(error, 'تعذر تحديث حالة الطلب.')
    }
  }

  const updateDeliveryStatus = async (deliveryId: number, status: 'OUT_FOR_DELIVERY' | 'DELIVERED') => {
    if (!accessToken) return
    try {
      await apiRequest(`/deliveries/${deliveryId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }, accessToken)
      setMessage(status === 'DELIVERED' ? 'تم تأكيد تسليم الطلب.' : 'تم بدء التوصيل.')
      setMessageIsError(false)
      await loadDeliveryAssignments(accessToken)
      await loadNotifications(accessToken)
    } catch (error) {
      showError(error, 'تعذر تحديث حالة التوصيل.')
    }
  }

  const assignDelivery = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!accessToken) return
    try {
      await apiRequest('/deliveries', {
        method: 'POST',
        body: JSON.stringify({
          orderId: Number(selectedDeliveryOrderId),
          deliveryPersonId: Number(selectedDeliveryPersonId),
        }),
      }, accessToken)
      setSelectedDeliveryOrderId('')
      setSelectedDeliveryPersonId('')
      setMessage('تم إسناد الطلب إلى مندوب التوصيل.')
      setMessageIsError(false)
      await loadAdminDeliveryData(accessToken)
      await loadNotifications(accessToken)
    } catch (error) {
      showError(error, 'تعذر إسناد الطلب.')
    }
  }

  const markNotificationRead = async (notificationId: number) => {
    if (!accessToken) return
    try {
      const updated = await apiRequest<Notification>(`/notifications/${notificationId}/read`, {
        method: 'PATCH',
      }, accessToken)
      setNotifications((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (error) {
      showError(error, 'تعذر تحديث الإشعار.')
    }
  }

  return (
    <div className="app" dir="rtl">
      <header>
        <div className="brand">مرسال</div>
        <div className="header-account">
          <div className="location">صنعاء — الدائري</div>
          {identity && (
            <div className="account-summary">
              <span>{identity.name || identity.email}</span>
              <button className="text-button" onClick={logout}>تسجيل الخروج</button>
            </div>
          )}
        </div>
      </header>
      <main>
        <section className="search-section">
          <div className="search-row">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث عن منتج أو قسم" />
            <select aria-label="تصفية حسب القسم" value={selectedCategoryId} onChange={(event) => setSelectedCategoryId(event.target.value)}>
              <option value="">كل الأقسام</option>
              {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
            </select>
            <button onClick={loadProducts}>بحث</button>
          </div>
          {message && <p className={`message${messageIsError ? ' message-error' : ''}`} role="status">{message}</p>}
        </section>

        {accessToken && notifications.length > 0 && (
          <section className="notifications" aria-label="الإشعارات">
            <div className="notification-heading">
              <h2>الإشعارات <span className="notification-count">{notifications.filter((item) => !item.readStatus).length}</span></h2>
              <button className="text-button" onClick={() => loadNotifications(accessToken)}>تحديث</button>
            </div>
            {notifications.slice(0, 10).map((notification) => (
              <article className={`notification${notification.readStatus ? ' notification-read' : ''}`} key={notification.id}>
                <span>{notification.message}</span>
                {!notification.readStatus && <button className="text-button" onClick={() => markNotificationRead(notification.id)}>تحديد كمقروء</button>}
              </article>
            ))}
          </section>
        )}

        {!accessToken && (
          <section className="auth-card" aria-labelledby="auth-heading">
            <h2 id="auth-heading">{authMode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</h2>
            <div className="auth-tabs" role="tablist" aria-label="نوع الحساب">
              <button
                className={authMode === 'login' ? 'active' : ''}
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                onClick={() => setAuthMode('login')}
              >دخول</button>
              <button
                className={authMode === 'register' ? 'active' : ''}
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => setAuthMode('register')}
              >حساب جديد</button>
            </div>
            <form className="auth-form" onSubmit={submitAuth}>
              {authMode === 'register' && (
                <>
                  <label>
                    نوع الحساب
                    <select value={authAccountType} onChange={(event) => setAuthAccountType(event.target.value as 'CUSTOMER' | 'MERCHANT')}>
                      <option value="CUSTOMER">عميل</option>
                      <option value="MERCHANT">تاجر</option>
                    </select>
                  </label>
                  <label>
                    الاسم
                    <input value={authName} onChange={(event) => setAuthName(event.target.value)} autoComplete="name" required />
                  </label>
                  <label>
                    رقم الهاتف
                    <input type="tel" value={authPhone} onChange={(event) => setAuthPhone(event.target.value)} autoComplete="tel" minLength={5} maxLength={30} required />
                  </label>
                  {authAccountType === 'CUSTOMER' && (
                    <label>
                      عنوان التوصيل
                      <input value={authAddress} onChange={(event) => setAuthAddress(event.target.value)} autoComplete="street-address" minLength={5} maxLength={500} required />
                    </label>
                  )}
                </>
              )}
              <label>
                {authMode === 'login' ? 'البريد الإلكتروني أو رقم الهاتف' : 'البريد الإلكتروني (اختياري)'}
                <input type={authMode === 'login' ? 'text' : 'email'} value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} autoComplete={authMode === 'login' ? 'username' : 'email'} required={authMode === 'login'} />
              </label>
              <label>
                كلمة المرور
                <input type="password" value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} minLength={authMode === 'register' ? 10 : 1} required />
              </label>
              <button className="auth-submit" type="submit" disabled={authLoading}>
                {authLoading ? 'جارٍ الإرسال...' : authMode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
              </button>
            </form>
            <p className="auth-note">يمكنك تصفح المنتجات دون تسجيل الدخول.</p>
          </section>
        )}

        <section>
          <h2>المنتجات</h2>
          <div className="products">
            {products.map((product) => (
              <article className="product-card" key={product.id}>
                {product.imageUrl && <img className="product-image" src={product.imageUrl} alt={product.name} loading="lazy" />}
                <div className="category">{product.category?.name}</div>
                <h3>{product.name}</h3>
                <p>{product.description}</p>
                <div className="product-footer">
                  <strong>{Number(product.price).toLocaleString('ar-YE')} ر.ي</strong>
                  {identity?.role !== 'MERCHANT' && <button onClick={() => addToCart(product.id)} disabled={product.availableQuantity < 1}>إضافة للسلة</button>}
                </div>
              </article>
            ))}
          </div>
        </section>

        {accessToken && identity?.role === 'CUSTOMER' && (
          <>
            <aside className="cart">
              <h2>سلة المشتريات</h2>
              {cart.items.length === 0 ? <p>السلة فارغة</p> : cart.items.map((item) => (
                <div className="cart-item" key={item.id}>
                  <span>{item.product.name} × {item.quantity}</span>
                  <div className="cart-item-actions">
                    <button aria-label={`زيادة كمية ${item.product.name}`} onClick={() => setCartQuantity(item.id, item.quantity + 1)}>+</button>
                    <button aria-label={`تقليل كمية ${item.product.name}`} disabled={item.quantity <= 1} onClick={() => setCartQuantity(item.id, item.quantity - 1)}>−</button>
                    <button className="remove-item" onClick={() => removeItem(item.id)}>حذف</button>
                  </div>
                </div>
              ))}
              <div className="cart-total">الإجمالي: <strong>{cart.total.toLocaleString('ar-YE')} ر.ي</strong></div>
              <p className="auth-note">طريقة الدفع: نقدًا عند الاستلام.</p>
              <button className="checkout" disabled={cart.items.length === 0} onClick={createOrder}>إنشاء الطلب</button>
            </aside>

            <section>
              <h2>طلباتي</h2>
              {orders.map((order) => (
                <article className="order-card" key={order.id}>
                  <div className="order"><span>{order.orderNumber}</span><strong>{statusLabel(order.status)}</strong></div>
                  {order.payments.map((payment) => (
                    <p key={`${order.id}-${payment.paymentMethod}`}>
                      الدفع عند الاستلام — {statusLabel(payment.status)}
                    </p>
                  ))}
                </article>
              ))}
            </section>
          </>
        )}

        {accessToken && identity?.role === 'MERCHANT' && (
          <section className="merchant-panel">
            <h2>لوحة التاجر</h2>
            <form className="auth-form" onSubmit={createProduct}>
              <label>القسم
                <select value={newProductCategoryId} onChange={(event) => setNewProductCategoryId(event.target.value)} required>
                  <option value="">اختر القسم</option>
                  {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
                </select>
              </label>
              <label>اسم المنتج<input value={newProductName} onChange={(event) => setNewProductName(event.target.value)} required maxLength={150} /></label>
              <label>رابط صورة المنتج (HTTPS)<input type="url" inputMode="url" value={newProductImageUrl} onChange={(event) => setNewProductImageUrl(event.target.value)} placeholder="https://example.com/product.jpg" /></label>
              <label>السعر بالريال اليمني<input type="number" min="0.01" step="0.01" value={newProductPrice} onChange={(event) => setNewProductPrice(event.target.value)} required /></label>
              <label>الكمية المتاحة<input type="number" min="0" step="1" value={newProductQuantity} onChange={(event) => setNewProductQuantity(event.target.value)} required /></label>
              <div className="product-form-actions">
                <button className="auth-submit" type="submit">{editingProductId ? 'حفظ التعديلات' : 'إضافة منتج'}</button>
                {editingProductId && <button className="text-button" type="button" onClick={cancelProductEdit}>إلغاء التعديل</button>}
              </div>
            </form>

            <h3>منتجاتي</h3>
            {merchantProducts.map((product) => (
              <div className="order" key={product.id}>
                <span>{product.name} — {Number(product.price).toLocaleString('ar-YE')} ر.ي — المتوفر {product.availableQuantity}</span>
                <div className="product-actions">
                  {product.isActive && <button className="text-button" onClick={() => editProduct(product)}>تعديل</button>}
                  {product.isActive && <button className="text-button danger-button" onClick={() => deactivateProduct(product.id)}>إلغاء النشر</button>}
                </div>
              </div>
            ))}

            <h3>الطلبات الواردة</h3>
            {merchantOrders.map((order) => (
              <article className="order-card" key={order.id}>
                <div className="order"><strong>{order.orderNumber}</strong><span>{statusLabel(order.status)}</span></div>
                <p>العميل: {order.customer.name} — الإجمالي {Number(order.orderTotal).toLocaleString('ar-YE')} ر.ي</p>
                <p>{order.details.map((item) => `${item.product.name} × ${item.quantity}`).join('، ')}</p>
                {order.status === 'PENDING' && (
                  <div className="order-actions">
                    <button onClick={() => updateMerchantOrder(order.id, 'ACCEPTED')}>قبول</button>
                    <button className="reject" onClick={() => updateMerchantOrder(order.id, 'REJECTED')}>رفض</button>
                  </div>
                )}
                {order.status === 'ACCEPTED' && <button onClick={() => updateMerchantOrder(order.id, 'PREPARING')}>بدء التجهيز</button>}
              </article>
            ))}
          </section>
        )}

        {accessToken && identity?.role === 'DELIVERY' && (
          <section className="merchant-panel">
            <h2>مهام التوصيل</h2>
            {deliveryAssignments.length === 0 && <p>لا توجد طلبات مسندة إليك حاليًا.</p>}
            {deliveryAssignments.map((assignment) => (
              <article className="order-card" key={assignment.id}>
                <div className="order"><strong>{assignment.order.orderNumber}</strong><span>{statusLabel(assignment.status)}</span></div>
                <p>العميل: {assignment.order.customer.name} — {assignment.order.customer.phone}</p>
                <p>العنوان: {assignment.order.address.addressDetails}</p>
                <p>{assignment.order.details.map((item) => `${item.product.name} × ${item.quantity}`).join('، ')}</p>
                {assignment.status === 'ASSIGNED' && <button onClick={() => updateDeliveryStatus(assignment.id, 'OUT_FOR_DELIVERY')}>بدء التوصيل</button>}
                {assignment.status === 'OUT_FOR_DELIVERY' && <button onClick={() => updateDeliveryStatus(assignment.id, 'DELIVERED')}>تأكيد التسليم</button>}
              </article>
            ))}
          </section>
        )}

        {accessToken && identity?.role === 'ADMIN' && (
          <section className="merchant-panel">
            <h2>إدارة التوصيل</h2>
            <form className="auth-form" onSubmit={assignDelivery}>
              <label>الطلب الجاهز للتوصيل
                <select value={selectedDeliveryOrderId} onChange={(event) => setSelectedDeliveryOrderId(event.target.value)} required>
                  <option value="">اختر طلبًا</option>
                  {adminDeliveryOrders.map((order) => (
                    <option value={order.id} key={order.id}>
                      {order.orderNumber} — {order.customer.name} — {order.merchant.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>مندوب التوصيل
                <select value={selectedDeliveryPersonId} onChange={(event) => setSelectedDeliveryPersonId(event.target.value)} required>
                  <option value="">اختر مندوبًا</option>
                  {deliveryPeople.map((person) => (
                    <option value={person.id} key={person.id}>{person.name} — {person.phone}</option>
                  ))}
                </select>
              </label>
              <button className="auth-submit" type="submit" disabled={!adminDeliveryOrders.length || !deliveryPeople.length}>
                إسناد الطلب
              </button>
            </form>
            {!adminDeliveryOrders.length && <p>لا توجد طلبات جاهزة غير مسندة حاليًا.</p>}
            {!deliveryPeople.length && <p>لا يوجد مندوبون مسجلون في النظام.</p>}
          </section>
        )}
      </main>
    </div>
  )
}

export default App
