import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Phone,
  Facebook,
  MessageCircle,
  Copy,
  Share2,
  Ruler,
  Truck,
  RefreshCw,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { fetchCategories, fetchProductDetail, resolveMediaUrl } from '../lib/api';
import { FALLBACK_CATEGORIES } from '../data/fallbackCatalog';
import type { CategoryInfo, Product } from '../types/product';
import {
  NUMBER_SIZE_CHART,
  SHOP_BRAND_TITLE,
  SIZE_CHART,
} from '../config/shop';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { buildContactInquiry, formatVND } from '../lib/format';
import { ProductCard } from '../components/ProductCard';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { QuickContactModal } from '../components/QuickContactModal';
import { useToast } from '../components/ToastProvider';
import { SeoHead } from '../components/SeoHead';
import { BrandLogo } from '../components/BrandLogo';

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const { showToast } = useToast();
  const { settings, phoneHref } = useSiteSettings();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>(FALLBACK_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [sizeModalOpen, setSizeModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const [quickModal, setQuickModal] = useState<{
    product: Product | null;
    color?: string;
    size?: string;
  }>({ product: null });

  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal)
      .then((cats) => {
        if (!controller.signal.aborted && Array.isArray(cats) && cats.length > 0) {
          setCategories(cats);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    setLoading(true);
    const controller = new AbortController();
    fetchProductDetail(slug, controller.signal)
      .then(({ product: prod, related: rel }) => {
        if (!controller.signal.aborted) {
          setProduct(prod);
          setRelated(Array.isArray(rel) ? rel : []);
          setActiveImageIdx(0);
          setSelectedColor(prod.colors[0]?.name || '');
          setSelectedSize(prod.sizes[0] || '');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setProduct(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    const onScroll = () => {
      setStickyVisible(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const productJsonLd = useMemo(() => {
    if (!product) return undefined;
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        sku: product.sku,
        description: product.description,
        image: product.images.map((img) => resolveMediaUrl(img)),
        brand: {
          '@type': 'Brand',
          name: 'Băng Anh Store',
        },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'VND',
          price: product.price,
          availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: '/' },
          { '@type': 'ListItem', position: 2, name: product.category, item: `/collections/${product.category}` },
          { '@type': 'ListItem', position: 3, name: product.name, item: `/products/${product.slug}` },
        ],
      },
    ];
  }, [product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 aspect-[3/4] animate-pulse rounded-2xl bg-[#EDEEF0]" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded bg-[#EDEEF0]" />
            <div className="h-10 w-1/2 animate-pulse rounded bg-[#EDEEF0]" />
            <div className="h-44 w-full animate-pulse rounded-2xl bg-[#EDEEF0]" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-20 text-center">
        <SeoHead
          title="Không tìm thấy sản phẩm — Băng Anh Store"
          description="Sản phẩm không tồn tại hoặc đã tạm ẩn."
          noIndex
        />
        <h1 className="text-2xl font-bold text-[#111827]">Không tìm thấy sản phẩm</h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          Sản phẩm có thể đã thay đổi đường dẫn hoặc tạm ngưng hiển thị.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/"
            className="rounded-lg bg-[#141619] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B4392F]"
          >
            Về trang chủ
          </Link>
          <a
            href={phoneHref}
            className="rounded-lg bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white"
          >
            Gọi {settings.phoneDisplay}
          </a>
        </div>
      </div>
    );
  }

  const galleryImages = Array.from(
    new Set([
      ...product.images.map((u) => resolveMediaUrl(u)),
      ...product.colors.map((c) => resolveMediaUrl(c.image)).filter((u): u is string => Boolean(u)),
    ])
  );

  const mainImage = galleryImages[activeImageIdx] || galleryImages[0] || '/images/products/jacket-navy.png';
  const sizeType = product.sizeType === 'number' ? 'number' : 'letter';
  const categoryTitle =
    categories.find((c) => c.slug === product.category)?.name ||
    product.category.replace(/-/g, ' ');

  const inquiryText = buildContactInquiry({
    name: product.name,
    sku: product.sku,
    color: selectedColor,
    size: selectedSize,
    price: product.price,
  });

  const handleSelectColor = (colorName: string, image?: string) => {
    setSelectedColor(colorName);
    if (image) {
      const resolved = resolveMediaUrl(image);
      const idx = galleryImages.indexOf(resolved);
      if (idx !== -1) setActiveImageIdx(idx);
    }
  };

  const copyText = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(message);
    } catch {
      showToast(text);
    }
  };

  return (
    <main>
      <SeoHead
        title={`${product.name} (${product.sku}) — Băng Anh Store`}
        description={`${product.name} giá ${formatVND(product.price)}. ${product.description}`}
        canonicalPath={`/products/${product.slug}`}
        image={mainImage}
        type="product"
        jsonLd={productJsonLd}
      />

      {/* Sticky Quick Contact Bar on Tablet / Desktop (flush below header; mobile uses bottom fixed action bar) */}
      {stickyVisible && (
        <div className="hidden md:block fixed left-0 right-0 md:top-[110px] lg:top-[158px] z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md shadow-md">
          <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={mainImage}
                alt={product.name}
                className="h-11 w-9 rounded object-cover object-top bg-[#EDEEF0] shrink-0"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#111827]">{product.name}</p>
                <p className="text-xs text-[#6B7280]">
                  Màu: {selectedColor || 'Mặc định'} · Size: {selectedSize || 'Chọn size'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-base font-extrabold text-[#111827]">
                {formatVND(product.price)}
              </span>
              <a
                href={phoneHref}
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#16A34A] px-3.5 text-xs font-bold text-white hover:bg-[#15803D] transition"
              >
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span>Gọi {settings.phoneDisplay}</span>
              </a>
              <a
                href={settings.zaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0068FF] px-3.5 text-xs font-bold text-white hover:bg-[#0054CC] transition"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Chat Zalo</span>
              </a>
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1877F2] px-3.5 text-xs font-bold text-white hover:bg-[#1464CC] transition"
              >
                <Facebook className="h-3.5 w-3.5 shrink-0" />
                <span>Facebook</span>
              </a>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-6">
        <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
          <Link to="/" className="hover:text-[#111827]">
            Trang chủ
          </Link>
          <span>›</span>
          <Link to={`/collections/${product.category}`} className="hover:text-[#111827]">
            {categoryTitle}
          </Link>
          <span>›</span>
          <span className="font-medium text-[#111827]">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Left: Gallery */}
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-3.5">
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[640px] sm:w-20 shrink-0 no-scrollbar">
              {galleryImages.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`h-20 w-16 sm:h-24 sm:w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-[#EDEEF0] transition cursor-pointer ${
                    idx === activeImageIdx
                      ? 'border-[#141619]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} ${idx + 1}`}
                    className="h-full w-full object-cover object-top"
                  />
                </button>
              ))}
            </div>

            <div className="relative flex-1 aspect-[3/4] overflow-hidden rounded-2xl bg-[#EDEEF0]">
              <img
                src={mainImage}
                alt={product.name}
                onClick={() => setLightboxOpen(true)}
                className="h-full w-full cursor-zoom-in object-cover object-top"
              />

              {galleryImages.length > 1 && (
                <div className="absolute bottom-4 right-4 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Ảnh trước"
                    onClick={() =>
                      setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#141619] shadow hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Ảnh sau"
                    onClick={() => setActiveImageIdx((i) => (i + 1) % galleryImages.length)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#141619] shadow hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Luxury Contact-First Buy Box */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                    MÃ SẢN PHẨM: {product.sku}
                  </p>
                  <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#111827] leading-snug">
                    {product.name}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(window.location.href, 'Đã sao chép liên kết sản phẩm!')}
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-[#E5E7EB] px-3 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Chia sẻ</span>
                </button>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                <span className="inline-flex items-center gap-1 font-bold text-[#111827]">
                  <Star className="h-3.5 w-3.5 fill-[#E4B65E] text-[#E4B65E]" />
                  {product.rating.toFixed(1)}
                </span>
                <span>· {product.reviewCount} đánh giá</span>
                <span>· Đã bán {product.soldCount}</span>
                <span>· Kho: {product.stock} sp</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-y border-[#E5E7EB] py-3.5">
              <span className="text-3xl font-extrabold text-[#111827]">
                {formatVND(product.price)}
              </span>
              <span className="rounded-full bg-[#E6F4EA] px-2.5 py-0.5 text-xs font-semibold text-[#1E7E34]">
                Tư vấn trực tiếp
              </span>
            </div>

            {product.colors.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#374151]">MÀU SẮC</span>
                  <span className="font-semibold text-[#111827]">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.colors.map((c) => {
                    const active = selectedColor === c.name;
                    const cImg = resolveMediaUrl(c.image);
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => handleSelectColor(c.name, c.image)}
                        className={`flex flex-col items-center gap-1 rounded-xl border p-1.5 transition cursor-pointer ${
                          active
                            ? 'border-[#141619] bg-[#F9FAFB] ring-1 ring-[#141619]'
                            : 'border-[#E5E7EB] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {cImg ? (
                          <img
                            src={cImg}
                            alt={c.name}
                            className="h-12 w-10 rounded-lg object-cover object-top bg-[#EDEEF0]"
                          />
                        ) : (
                          <span
                            className="h-12 w-10 rounded-lg border border-black/15"
                            style={{ backgroundColor: c.hex }}
                          />
                        )}
                        <span className="max-w-[68px] truncate text-[11px] font-medium text-[#111827]">
                          {c.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {product.sizes.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#374151]">
                    KÍCH THƯỚC ({sizeType === 'number' ? 'SIZE SỐ' : 'SIZE CHỮ'}):{' '}
                    <strong className="text-[#111827]">{selectedSize}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeModalOpen(true)}
                    className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#B4392F] hover:underline cursor-pointer"
                  >
                    <Ruler className="h-3.5 w-3.5 shrink-0" />
                    <span>Hướng dẫn chọn size</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => {
                    const active = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`min-h-[44px] min-w-[48px] rounded-lg border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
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
            )}

            {/* Luxury Contact Consultation Box */}
            <div className="overflow-hidden rounded-2xl border border-[#141619] bg-[#FFFBF2] shadow-sm">
              <div className="flex items-center justify-between bg-[#141619] px-4 py-3 text-white">
                <div className="flex items-center gap-2.5">
                  <BrandLogo variant="mark" theme="dark" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#E4B65E]">
                      ĐẶT HÀNG & TƯ VẤN TRỰC TIẾP
                    </p>
                    <p className="text-[11px] text-white/75">
                      {SHOP_BRAND_TITLE} — Kiểm tra hàng trước khi nhận
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-3.5">
                <div className="rounded-xl border border-[#C8963E]/40 bg-white p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#6B7280]">Mẫu tin nhắn sẵn:</span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          inquiryText,
                          'Đã sao chép mẫu tin nhắn — Dán vào Facebook hoặc Zalo nhé!'
                        )
                      }
                      className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-bold text-[#B4392F] hover:underline cursor-pointer"
                    >
                      <Copy className="h-3 w-3 shrink-0" />
                      <span>Sao chép mẫu tin</span>
                    </button>
                  </div>
                  <p className="text-xs text-[#111827] leading-relaxed">{inquiryText}</p>
                </div>

                <div className="space-y-2.5">
                  <a
                    href={phoneHref}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-extrabold uppercase tracking-wide text-white shadow hover:bg-[#15803D] transition"
                  >
                    <Phone className="h-4 w-4 shrink-0" />
                    <span>GỌI NGAY: {settings.phoneDisplay}</span>
                  </a>

                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={settings.zaloUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0068FF] px-3 py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wide text-white shadow hover:bg-[#0054CC] transition"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span>CHAT ZALO</span>
                    </a>

                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1877F2] px-3 py-3 text-xs sm:text-sm font-extrabold uppercase tracking-wide text-white shadow hover:bg-[#1464CC] transition"
                    >
                      <Facebook className="h-4 w-4 shrink-0" />
                      <span>FANPAGE</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyText(settings.phone, `Đã sao chép số ${settings.phone}`)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5 text-xs font-bold text-[#111827] hover:bg-[#F3F4F6] transition cursor-pointer"
                  >
                    <Copy className="h-4 w-4 shrink-0" />
                    <span>Sao chép SĐT {settings.phone}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 text-xs text-[#374151]">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 shrink-0 text-[#141619]" />
                <span>Giao hàng toàn quốc nhanh chóng</span>
              </div>
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 shrink-0 text-[#141619]" />
                <span>Đổi size linh hoạt trong 30 ngày</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-[#16A34A]" />
                <span>Hotline: {settings.phoneDisplay}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#141619]" />
                <span>Kiểm tra hàng trước khi nhận</span>
              </div>
            </div>
          </div>
        </div>

        {/* Lower PDP: Specs & Matching Size Chart */}
        <section className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-[#E5E7EB] pt-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-1.5 rounded-full bg-[#141619]" />
              <h2 className="text-xl font-extrabold uppercase tracking-wide text-[#111827]">
                ĐẶC TÍNH SẢN PHẨM
              </h2>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#374151]">
              {product.description}
            </p>

            <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-[#E5E7EB]">
                  {[
                    ['Mã sản phẩm', product.sku],
                    ['Loại kích thước', sizeType === 'number' ? 'Size Số' : 'Size Chữ'],
                    ['Công nghệ', product.specs?.technology || 'Băng Anh Comfort™'],
                    ['Chất liệu', product.specs?.material || 'Cao cấp'],
                    ['Kiểu dáng', product.specs?.fit || 'Regular Fit'],
                    ['Tính năng', product.specs?.features || 'Thoáng khí, giữ phom'],
                    ['Bảo quản', product.specs?.care || 'Giặt máy chế độ nhẹ'],
                    ['Xuất xứ', product.specs?.origin || 'Việt Nam'],
                  ].map(([label, val], idx) => (
                    <tr key={label} className={idx % 2 === 0 ? 'bg-[#F9FAFB]' : 'bg-white'}>
                      <td className="w-32 sm:w-40 px-3.5 sm:px-4 py-3 font-semibold text-[#111827]">{label}</td>
                      <td className="px-3.5 sm:px-4 py-3 text-[#374151]">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-1.5 rounded-full bg-[#C8963E]" />
              <h2 className="text-xl font-extrabold uppercase tracking-wide text-[#111827]">
                {sizeType === 'number' ? 'BẢNG SIZE SỐ CHI TIẾT' : 'BẢNG SIZE CHỮ CHI TIẾT'}
              </h2>
            </div>

            {sizeType === 'number' ? (
              <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
                <table className="w-full text-left text-[11px] sm:text-sm whitespace-nowrap">
                  <thead className="bg-[#141619] text-white">
                    <tr>
                      <th className="px-2.5 sm:px-3.5 py-2.5">Size Số</th>
                      <th className="px-2.5 sm:px-3.5 py-2.5">Vòng bụng</th>
                      <th className="px-2.5 sm:px-3.5 py-2.5">Cân nặng</th>
                      <th className="px-2.5 sm:px-3.5 py-2.5">Chiều cao</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {NUMBER_SIZE_CHART.map((r) => (
                      <tr key={r.size} className="hover:bg-[#F9FAFB]">
                        <td className="px-2.5 sm:px-3.5 py-2.5 font-bold text-[#111827]">{r.size}</td>
                        <td className="px-2.5 sm:px-3.5 py-2.5 text-[#374151]">{r.waist}</td>
                        <td className="px-2.5 sm:px-3.5 py-2.5 text-[#374151]">{r.weight}</td>
                        <td className="px-2.5 sm:px-3.5 py-2.5 text-[#374151]">{r.height}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
                <table className="w-full text-left text-[11px] sm:text-sm whitespace-nowrap">
                  <thead className="bg-[#141619] text-white">
                    <tr>
                      <th className="px-2.5 sm:px-3.5 py-2.5">Size Chữ</th>
                      <th className="px-2.5 sm:px-3.5 py-2.5">Chiều cao</th>
                      <th className="px-2.5 sm:px-3.5 py-2.5">Cân nặng</th>
                      <th className="px-2.5 sm:px-3.5 py-2.5">Ngực</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {SIZE_CHART.map((r) => (
                      <tr key={r.size} className="hover:bg-[#F9FAFB]">
                        <td className="px-2.5 sm:px-3.5 py-2.5 font-bold text-[#111827]">{r.size}</td>
                        <td className="px-2.5 sm:px-3.5 py-2.5 text-[#374151]">{r.height}</td>
                        <td className="px-2.5 sm:px-3.5 py-2.5 text-[#374151]">{r.weight}</td>
                        <td className="px-2.5 sm:px-3.5 py-2.5 text-[#374151]">{r.chest}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-14 border-t border-[#E5E7EB] pt-10">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="h-6 w-1.5 rounded-full bg-[#141619]" />
                <h2 className="text-xl font-extrabold uppercase tracking-wide text-[#111827]">
                  GỢI Ý CHO BẠN
                </h2>
              </div>
              <Link
                to={`/collections/${product.category}`}
                className="whitespace-nowrap rounded-full bg-[#141619] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#B4392F] transition"
              >
                Xem tất cả »
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {related.slice(0, 4).map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  onQuickContact={(p, c, s) => setQuickModal({ product: p, color: c, size: s })}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            aria-label="Đóng ảnh"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={mainImage}
            alt={product.name}
            className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <SizeGuideModal
        open={sizeModalOpen}
        initialTab={sizeType}
        onClose={() => setSizeModalOpen(false)}
      />
      <QuickContactModal
        product={quickModal.product}
        initialColor={quickModal.color}
        initialSize={quickModal.size}
        onClose={() => setQuickModal({ product: null })}
      />
    </main>
  );
}
