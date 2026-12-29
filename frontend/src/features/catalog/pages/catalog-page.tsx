import { AlertTriangle, PackageSearch, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProductCard } from '../components/product-card';
import { fetchProducts } from '../services/catalog-api';
import type { ProductDto } from '../types/product.types';

interface CatalogPageProps {
  onAddToCart: (productId: number, quantity: number) => Promise<void>;
  isMerchant: boolean;
}

export function CatalogPage({ onAddToCart, isMerchant }: CatalogPageProps) {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (query?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProducts(query);
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل المنتجات.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load(search);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [search, load]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.categoryName).filter(Boolean))),
    [products],
  );

  const filtered = useMemo(() => {
    if (categoryFilter === 'ALL') return products;
    return products.filter((p) => p.categoryName === categoryFilter);
  }, [products, categoryFilter]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h2 className="page-title">المنتجات الغذائية والمنزلية</h2>
          <p className="page-desc">تصفح المنتجات المتاحة وأضف احتياجاتك مباشرة إلى سلة المشتريات.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load(search)}>
          <RefreshCw size={15} />
          <span>تحديث القائمة</span>
        </button>
      </div>

      {isMerchant && (
        <div className="alert alert-warning">
          <AlertTriangle size={18} />
          <span>أنت مسجل حالياً بحساب تاجر. لإضافة منتجات إلى السلة، يرجى تسجيل الدخول بحساب عميل.</span>
        </div>
      )}

      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            type="search"
            className="input"
            placeholder="ابحث عن منتج بالاسم (مثل: أرز، حليب، منظف)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="select"
          style={{ width: 'auto', minWidth: 190 }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="تصفية حسب القسم"
        >
          <option value="ALL">جميع الأقسام</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card empty-state">
          <p>جاري تحميل المنتجات...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <PackageSearch size={42} />
          <h3>لا توجد منتجات مطابقة</h3>
          <p>جرب البحث بكلمة مختلفة أو اختر قسماً آخر.</p>
        </div>
      ) : (
        <div className="product-grid">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={onAddToCart}
              disabled={isMerchant}
            />
          ))}
        </div>
      )}
    </section>
  );
}
