import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, RotateCcw, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchCategories, fetchProducts, resolveMediaUrl } from '../lib/api';
import { SHOP_NAME } from '../config/shop';
import { useSiteSettings } from '../context/SiteSettingsContext';
import type { CategoryInfo, Product } from '../types/product';
import { ProductCard } from '../components/ProductCard';
import { QuickContactModal } from '../components/QuickContactModal';
import { SeoHead } from '../components/SeoHead';

const COLLECTION_TITLES: Record<string, { title: string; subtitle: string; banner: string }> = {
  all: {
    title: 'TẤT CẢ SẢN PHẨM',
    subtitle: 'Toàn bộ thiết kế thời trang nữ mới nhất tại Băng Anh Store',
    banner: '/images/banners/hero-office.jpg',
  },
  'san-pham-moi': {
    title: 'SẢN PHẨM MỚI 2026',
    subtitle: 'Thiết kế thu đông vừa cập bến — Tôn dáng phái đẹp Việt',
    banner: '/images/banners/banner-outerwear.jpg',
  },
  'ao-nu': {
    title: 'ÁO NỮ BĂNG ANH STORE',
    subtitle: 'Áo khoác, Áo sơ mi, Áo kiểu, Cardigan & Blazer thanh lịch',
    banner: '/images/banners/banner-outerwear.jpg',
  },
  'vay-dam-group': {
    title: 'VÁY & ĐẦM NỮ BĂNG ANH STORE',
    subtitle: 'Đầm dự tiệc, váy công sở & chân váy duyên dáng tôn dáng',
    banner: '/images/banners/banner-polo.jpg',
  },
  'quan-nu': {
    title: 'QUẦN NỮ BĂNG ANH STORE',
    subtitle: 'Quần âu ống rộng, Quần jeans & Quần kaki nữ đứng phom tôn dáng',
    banner: '/images/banners/hero-office.jpg',
  },
  'ao-nam': {
    title: 'ÁO NỮ BĂNG ANH STORE',
    subtitle: 'Áo khoác, Áo sơ mi, Áo kiểu, Cardigan & Blazer thanh lịch',
    banner: '/images/banners/banner-outerwear.jpg',
  },
  'quan-nam': {
    title: 'QUẦN NỮ BĂNG ANH STORE',
    subtitle: 'Quần âu ống rộng, Quần jeans & Quần kaki nữ đứng phom tôn dáng',
    banner: '/images/banners/hero-office.jpg',
  },
};

const PRICE_RANGES = [
  { id: 'under-300', label: 'Dưới 300,000₫', min: 0, max: 299999 },
  { id: '300-600', label: '300,000₫ - 600,000₫', min: 300000, max: 600000 },
  { id: '600-900', label: '600,000₫ - 900,000₫', min: 600000, max: 900000 },
  { id: 'over-900', label: 'Trên 900,000₫', min: 900001, max: 99999999 },
];

const LETTER_FILTER_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Freesize'];
const NUMBER_FILTER_SIZES = ['26', '27', '28', '29', '30', '31', '32', '35', '36', '37', '38', '39'];

const COLOR_FILTERS = [
  { name: 'Đen', hex: '#16181C' },
  { name: 'Trắng', hex: '#F9FAFB' },
  { name: 'Be', hex: '#C6A37E' },
  { name: 'Navy', hex: '#1E2A44' },
  { name: 'Hồng', hex: '#E8A8B4' },
  { name: 'Nâu', hex: '#7A543E' },
  { name: 'Xám', hex: '#43464B' },
];

export function CollectionPage() {
  const { settings } = useSiteSettings();
  const { slug = 'all' } = useParams();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);

  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('newest');
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [userClearedSlugCat, setUserClearedSlugCat] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedPriceId, setSelectedPriceId] = useState<string>('');
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [quickModal, setQuickModal] = useState<{
    product: Product | null;
    color?: string;
    size?: string;
  }>({ product: null });

  const perPage = 12;

  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal)
      .then((cats) => {
        if (!controller.signal.aborted) {
          setCategories(Array.isArray(cats) ? cats : []);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCategories([]);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    setUserClearedSlugCat(false);
    setSelectedSizes([]);
    setSelectedColor('');
    setSelectedPriceId('');
    setPage(1);
  }, [slug, searchQuery]);

  // Keep checkbox synced if URL slug matches a real category in SQLite
  useEffect(() => {
    if (searchQuery) {
      setSelectedCats([]);
      return;
    }
    const isSpecificCategory = categories.some((c) => c.slug === slug);
    if (isSpecificCategory && !userClearedSlugCat) {
      setSelectedCats([slug]);
    } else if (!isSpecificCategory) {
      setSelectedCats([]);
    }
  }, [slug, searchQuery, categories, userClearedSlugCat]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const priceRange = PRICE_RANGES.find((r) => r.id === selectedPriceId);
    const isSpecificCategory = categories.some((c) => c.slug === slug);
    const categoryParam =
      selectedCats.length > 0
        ? selectedCats.join(',')
        : isSpecificCategory && userClearedSlugCat
          ? 'all'
          : slug;

    fetchProducts(
      {
        category: searchQuery ? undefined : categoryParam,
        search: searchQuery || undefined,
        size: selectedSizes.length > 0 ? selectedSizes.join(',') : undefined,
        color: selectedColor || undefined,
        minPrice: priceRange?.min,
        maxPrice: priceRange?.max,
        sort,
      },
      controller.signal
    )
      .then((list) => {
        if (!controller.signal.aborted) {
          setProducts(Array.isArray(list) ? list : []);
          setPage(1);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [slug, searchQuery, sort, selectedCats, selectedSizes, selectedColor, selectedPriceId, categories, userClearedSlugCat]);

  const headerMeta = useMemo(() => {
    if (searchQuery) {
      return {
        title: `KẾT QUẢ TÌM KIẾM: "${searchQuery}"`,
        subtitle: `Liên hệ ngay ${settings.phoneDisplay} hoặc Zalo / Fanpage để kiểm tra tồn kho từng size`,
        banner: '/images/banners/hero-office.jpg',
      };
    }
    const foundCat = categories.find((c) => c.slug === slug);
    if (foundCat) {
      return {
        title: foundCat.name.toUpperCase(),
        subtitle: foundCat.subtitle,
        banner: foundCat.banner,
      };
    }
    return COLLECTION_TITLES[slug] || COLLECTION_TITLES.all;
  }, [slug, searchQuery, categories, settings.phoneDisplay]);

  const safeProducts = Array.isArray(products) ? products : [];

  const collectionJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${headerMeta.title} — Băng Anh Store`,
      description: headerMeta.subtitle,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: safeProducts.length,
        itemListElement: safeProducts.slice(0, 12).map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: p.name,
          url: `/products/${p.slug}`,
          image: resolveMediaUrl(p.images?.[0]),
        })),
      },
    }),
    [headerMeta, safeProducts]
  );

  const totalPages = Math.max(1, Math.ceil(safeProducts.length / perPage));
  const pagedProducts = safeProducts.slice((page - 1) * perPage, page * perPage);

  const toggleCat = (catSlug: string) => {
    setSelectedCats((prev) => {
      const next = prev.includes(catSlug)
        ? prev.filter((c) => c !== catSlug)
        : [...prev, catSlug];
      if (catSlug === slug && !next.includes(slug)) {
        setUserClearedSlugCat(true);
      }
      return next;
    });
  };

  const toggleSize = (sz: string) => {
    setSelectedSizes((prev) =>
      prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
    );
  };

  const resetFilters = () => {
    setUserClearedSlugCat(true);
    setSelectedCats([]);
    setSelectedSizes([]);
    setSelectedColor('');
    setSelectedPriceId('');
    setSort('newest');
  };

  const renderSidebarContent = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
        <span className="text-sm font-bold uppercase tracking-wide text-[#111827]">
          Bộ lọc sản phẩm
        </span>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#B4392F] hover:underline cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Đặt lại</span>
        </button>
      </div>

      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#111827]">
          LOẠI SẢN PHẨM
        </h4>
        {categories.length === 0 ? (
          <p className="text-xs text-[#6B7280]">Chưa có danh mục nào</p>
        ) : (
          <div className="space-y-2">
            {categories.map((cat) => (
              <label key={cat.slug} className="flex items-center gap-2.5 py-0.5 text-sm text-[#374151] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCats.includes(cat.slug)}
                  onChange={() => toggleCat(cat.slug)}
                  className="h-4 w-4 rounded border-[#D1D5DB] accent-[#141619]"
                />
                <span>{cat.name}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Dual Size Filter: Letter & Number */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
          KÍCH CỠ
        </h4>
        <div>
          <p className="mb-1.5 text-[11px] font-semibold text-[#6B7280]">Size chữ</p>
          <div className="flex flex-wrap gap-1.5">
            {LETTER_FILTER_SIZES.map((sz) => {
              const active = selectedSizes.includes(sz);
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleSize(sz)}
                  className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'border-[#141619] bg-[#141619] text-white'
                      : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#141619]'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-semibold text-[#6B7280]">Size số</p>
          <div className="flex flex-wrap gap-1.5">
            {NUMBER_FILTER_SIZES.map((sz) => {
              const active = selectedSizes.includes(sz);
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleSize(sz)}
                  className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'border-[#141619] bg-[#141619] text-white'
                      : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#141619]'
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#111827]">
          MÀU SẮC
        </h4>
        <div className="flex flex-wrap gap-2.5">
          {COLOR_FILTERS.map((c) => {
            const active = selectedColor === c.name;
            return (
              <button
                key={c.name}
                type="button"
                title={c.name}
                onClick={() => setSelectedColor(active ? '' : c.name)}
                className={`h-8 w-8 rounded-full border transition cursor-pointer ${
                  active
                    ? 'ring-2 ring-[#141619] ring-offset-2 border-black/30'
                    : 'border-black/20 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
        </div>
      </div>

      <div>
        <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#111827]">
          KHOẢNG GIÁ
        </h4>
        <div className="space-y-2">
          {PRICE_RANGES.map((r) => (
            <label key={r.id} className="flex items-center gap-2.5 py-0.5 text-sm text-[#374151] cursor-pointer">
              <input
                type="radio"
                name="price-range"
                checked={selectedPriceId === r.id}
                onChange={() => setSelectedPriceId(selectedPriceId === r.id ? '' : r.id)}
                onClick={() => {
                  if (selectedPriceId === r.id) setSelectedPriceId('');
                }}
                className="h-4 w-4 accent-[#141619]"
              />
              <span>{r.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <main>
      <SeoHead
        title={`${headerMeta.title} — Băng Anh Store`}
        description={`${headerMeta.subtitle}. Liên hệ tư vấn trực tiếp Hotline ${settings.phoneDisplay}.`}
        canonicalPath={searchQuery ? `/search?q=${encodeURIComponent(searchQuery)}` : `/collections/${slug}`}
        image={resolveMediaUrl(headerMeta.banner)}
        noIndex={Boolean(searchQuery)}
        jsonLd={collectionJsonLd}
      />

      <section className="relative h-48 sm:h-64 w-full overflow-hidden bg-[#141619]">
        <img
          src={resolveMediaUrl(headerMeta.banner)}
          alt={headerMeta.title}
          className="h-full w-full object-cover object-[center_20%] opacity-70"
        />
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-white">
          <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#E4B65E]">
            {SHOP_NAME}
          </p>
          <h1 className="font-editorial mt-1.5 text-2xl sm:text-4xl font-semibold">
            {headerMeta.title}
          </h1>
          <p className="mt-2 max-w-xl text-xs sm:text-sm text-white/85">{headerMeta.subtitle}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-6">
        <nav className="mb-6 flex items-center gap-2 text-xs text-[#6B7280]">
          <Link to="/" className="hover:text-[#111827]">
            Trang chủ
          </Link>
          <span>›</span>
          <span className="font-medium text-[#111827]">{headerMeta.title}</span>
        </nav>

        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="hidden lg:block w-[250px] shrink-0">{renderSidebarContent()}</aside>

          <div className="flex-1">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 sm:px-4 py-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="inline-flex h-11 sm:h-9 lg:hidden items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-[#111827] cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Bộ lọc</span>
                </button>
                <span className="text-sm font-semibold text-[#111827]">
                  {safeProducts.length} sản phẩm
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="text-xs text-[#6B7280] hidden sm:inline">
                  Sắp xếp:
                </label>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="select-field h-11 sm:h-9 rounded-lg border border-[#E5E7EB] bg-white pl-3 text-xs sm:text-sm font-medium text-[#111827] focus:border-[#141619] focus:outline-none"
                >
                  <option value="newest">Mới nhất</option>
                  <option value="bestseller">Bán chạy nhất</option>
                  <option value="price_asc">Giá thấp đến cao</option>
                  <option value="price_desc">Giá cao đến thấp</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-[#EDEEF0]" />
                ))}
              </div>
            ) : pagedProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] py-16 px-4 text-center">
                <p className="text-base font-bold text-[#111827]">
                  Không tìm thấy sản phẩm phù hợp
                </p>
                <p className="mt-1 text-sm text-[#6B7280]">
                  Thử bỏ bớt điều kiện lọc hoặc liên hệ trực tiếp {settings.phoneDisplay} để được tư vấn mẫu tương tự.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 h-11 rounded-lg bg-[#141619] px-5 text-xs font-bold text-white hover:bg-[#B4392F] cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                  {pagedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onQuickContact={(p, c, s) => setQuickModal({ product: p, color: c, size: s })}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page === 1}
                      aria-label="Trang trước"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111827] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const pNum = idx + 1;
                      return (
                        <button
                          key={pNum}
                          type="button"
                          onClick={() => setPage(pNum)}
                          className={`h-11 w-11 sm:h-9 sm:w-9 rounded-lg text-sm font-bold transition cursor-pointer ${
                            pNum === page
                              ? 'bg-[#141619] text-white'
                              : 'border border-[#E5E7EB] bg-white text-[#111827] hover:bg-[#F3F4F6]'
                          }`}
                        >
                          {pNum}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={page === totalPages}
                      aria-label="Trang sau"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111827] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/55" onClick={() => setMobileFilterOpen(false)} />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
              <span className="text-sm font-bold uppercase">Lọc sản phẩm</span>
              <button
                type="button"
                aria-label="Đóng bộ lọc"
                onClick={() => setMobileFilterOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#F3F4F6] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{renderSidebarContent()}</div>
            <div className="border-t border-[#E5E7EB] bg-white p-4">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="h-11 w-full rounded-xl bg-[#141619] text-sm font-bold text-white hover:bg-[#B4392F] transition cursor-pointer"
              >
                Xem {safeProducts.length} sản phẩm
              </button>
            </div>
          </aside>
        </div>
      )}

      <QuickContactModal
        product={quickModal.product}
        initialColor={quickModal.color}
        initialSize={quickModal.size}
        onClose={() => setQuickModal({ product: null })}
      />
    </main>
  );
}
