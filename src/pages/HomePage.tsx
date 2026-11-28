import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Eye, Phone, Award, Scissors, MessageSquare } from 'lucide-react';
import {
  FABRIC_TECH_CARDS,
  MIX_MATCH_COMBOS,
  SHOP_NAME,
} from '../config/shop';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { fetchCategories, fetchProducts, getCachedProducts, resolveMediaUrl } from '../lib/api';
import { FALLBACK_CATEGORIES } from '../data/fallbackCatalog';
import type { CategoryInfo, Product } from '../types/product';
import { ProductCard } from '../components/ProductCard';
import { QuickContactModal } from '../components/QuickContactModal';
import { CategoryMiniBlock } from '../components/CategoryCarouselRow';
import { SeoHead } from '../components/SeoHead';
import { BrandLogo } from '../components/BrandLogo';

const FEATURED_TABS = [
  { id: 'all', label: 'Nổi bật' },
  { id: 'outerwear', label: 'Áo Khoác' },
  { id: 'tops', label: 'Polo & Sơ Mi' },
  { id: 'bottoms', label: 'Quần Nam' },
] as const;

export function HomePage() {
  const { settings, phoneHref } = useSiteSettings();
  const [products, setProducts] = useState<Product[]>(() => getCachedProducts());
  const [categories, setCategories] = useState<CategoryInfo[]>(FALLBACK_CATEGORIES);
  const [slideIdx, setSlideIdx] = useState(0);
  const [featuredTab, setFeaturedTab] = useState<(typeof FEATURED_TABS)[number]['id']>('all');
  const [quickModal, setQuickModal] = useState<{
    product: Product | null;
    color?: string;
    size?: string;
  }>({ product: null });

  const heroSlides = settings.heroSlides;
  const activeSlideIdx = slideIdx % Math.max(1, heroSlides.length);

  useEffect(() => {
    const controller = new AbortController();
    fetchProducts({}, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted && Array.isArray(list) && list.length > 0) {
          setProducts(list);
        }
      })
      .catch(() => {});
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
    if (heroSlides.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [heroSlides.length]);

  const outerwearList = useMemo(
    () => products.filter((p) => p.category === 'ao-khoac' || p.category === 'ao-blazer').slice(0, 8),
    [products]
  );

  const poloAndShirtList = useMemo(
    () =>
      products
        .filter(
          (p) =>
            p.category === 'ao-polo' ||
            p.category === 'ao-so-mi' ||
            p.category === 'ao-thun' ||
            p.category === 'ao-blazer'
        )
        .slice(0, 8),
    [products]
  );

  const featuredList = useMemo(() => {
    switch (featuredTab) {
      case 'outerwear':
        return products.filter((p) => p.category === 'ao-khoac' || p.category === 'ao-blazer').slice(0, 8);
      case 'tops':
        return products.filter((p) => p.category === 'ao-polo' || p.category === 'ao-so-mi' || p.category === 'ao-thun').slice(0, 8);
      case 'bottoms':
        return products.filter((p) => p.category === 'quan-au' || p.category === 'quan-kaki' || p.category === 'quan-gio').slice(0, 8);
      default:
        return products.filter((p) => p.isFeatured).slice(0, 8);
    }
  }, [products, featuredTab]);

  const jacketMini = useMemo(
    () => products.filter((p) => p.category === 'ao-khoac').slice(0, 6),
    [products]
  );
  const shirtMini = useMemo(
    () => products.filter((p) => p.category === 'ao-so-mi' || p.category === 'ao-blazer').slice(0, 6),
    [products]
  );
  const poloMini = useMemo(
    () => products.filter((p) => p.category === 'ao-polo' || p.category === 'ao-thun').slice(0, 6),
    [products]
  );
  const pantsMini = useMemo(
    () =>
      products
        .filter((p) => p.category === 'quan-au' || p.category === 'quan-kaki' || p.category === 'quan-gio')
        .slice(0, 6),
    [products]
  );

  const handleQuickContact = (product: Product, colorName?: string, size?: string) => {
    setQuickModal({ product, color: colorName, size });
  };

  const handleComboContact = (combo: (typeof MIX_MATCH_COMBOS)[number]) => {
    const synthetic: Product = {
      id: combo.id,
      name: `${combo.title} (${combo.itemsText})`,
      slug: '',
      sku: combo.sku,
      category: 'combo',
      price: Number(combo.priceText.replace(/[^\d]/g, '')) || 999000,
      images: [combo.image],
      colors: [{ name: 'Theo bộ phối chuẩn', hex: '#1E2A44', image: combo.image }],
      sizeType: 'letter',
      sizes: ['S', 'M', 'L', 'XL'],
      stock: 15,
      soldCount: 45,
      rating: 5,
      reviewCount: 28,
      isNew: true,
      isFeatured: true,
      active: true,
      description: combo.itemsText,
      specs: {},
      createdAt: '',
      updatedAt: '',
    };
    setQuickModal({ product: synthetic, color: 'Theo bộ phối chuẩn', size: 'L' });
  };

  const homeJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Băng Anh Store',
      description: `Băng Anh Store — Thời trang nam hiện đại, phom dáng chuẩn người Việt. Tư vấn size và đặt hàng trực tiếp ${settings.phoneDisplay}.`,
      potentialAction: {
        '@type': 'SearchAction',
        target: '/search?q={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    }),
    [settings.phoneDisplay]
  );

  const currentSlide = heroSlides[activeSlideIdx] || heroSlides[0];
  const { outerwearBanner, poloBanner } = settings;

  return (
    <main>
      <SeoHead
        title={`Băng Anh Store — Thời Trang Nam Hiện Đại | Tư vấn ${settings.phoneDisplay}`}
        description={`Khám phá bộ sưu tập áo khoác gió, áo polo, sơ mi chống nhăn, blazer và quần âu cao cấp tại Băng Anh Store. Tư vấn trực tiếp Hotline ${settings.phoneDisplay}.`}
        canonicalPath="/"
        jsonLd={homeJsonLd}
      />

      {/* 1. Hero Banner Slider */}
      <section className="relative w-full overflow-hidden bg-[#141619]">
        <div className="relative h-[390px] sm:h-[460px] lg:h-[520px] w-full">
          {heroSlides.map((slide, idx) => (
            <img
              key={`${slide.id}-${idx}`}
              src={resolveMediaUrl(slide.image)}
              alt={slide.title}
              className={`absolute inset-0 h-full w-full object-cover object-[center_20%] transition-opacity duration-700 ${
                idx === activeSlideIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-[#141619]/88 via-[#141619]/50 to-transparent" />

          <div className="absolute inset-0 mx-auto flex max-w-[1360px] items-center px-5 sm:px-16">
            <div className="max-w-[460px] text-white">
              <p className="mb-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] text-[#E4B65E]">
                {currentSlide.eyebrow}
              </p>
              <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-[1.12] tracking-tight">
                {currentSlide.title}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed">
                {currentSlide.subtitle}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to={currentSlide.ctaTo}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-white bg-white px-5 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#141619] hover:bg-[#C8963E] hover:border-[#C8963E] transition"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <span>›</span>
                </Link>
                <a
                  href={phoneHref}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/40 bg-black/35 px-4 text-xs sm:text-sm font-semibold text-white backdrop-blur-xs hover:bg-white/15 transition"
                >
                  <Phone className="h-4 w-4 text-[#E4B65E]" />
                  <span>Tư vấn: {settings.phoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Slide trước"
            onClick={() => setSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-xs hover:bg-black/65 transition cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="Slide tiếp theo"
            onClick={() => setSlideIdx((prev) => (prev + 1) % heroSlides.length)}
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-xs hover:bg-black/65 transition cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2">
            {heroSlides.map((s, idx) => (
              <button
                key={`${s.id}-${idx}`}
                type="button"
                aria-label={`Chọn slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeSlideIdx ? 'w-8 bg-[#E4B65E]' : 'w-3 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Dynamic Quick Category Pills Bar (Synced with SQLite categories) */}
      <section className="border-b border-[#E5E7EB] bg-[#FAFAFA]">
        <div className="no-scrollbar mx-auto flex max-w-[1360px] items-center gap-2.5 overflow-x-auto px-4 sm:px-6 py-3.5">
          <Link
            to="/collections/all"
            className="shrink-0 rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#141619] hover:bg-[#141619] hover:text-white transition"
          >
            Tất cả
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              to={`/collections/${c.slug}`}
              className="shrink-0 rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#141619] hover:bg-[#141619] hover:text-white transition"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {/* 2. Collection Banner 1 + Outerwear Grid */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-10">
        <Link
          to={outerwearBanner.to}
          className="group relative mb-6 block overflow-hidden rounded-2xl bg-[#141619]"
        >
          <img
            src={resolveMediaUrl(outerwearBanner.image)}
            alt={outerwearBanner.title}
            className="h-44 sm:h-64 lg:h-72 w-full object-cover object-[center_20%] transition duration-700 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10 text-white">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E4B65E]">
              {outerwearBanner.eyebrow}
            </span>
            <h2 className="font-editorial mt-1 text-2xl sm:text-4xl font-semibold">
              {outerwearBanner.title}
            </h2>
            <p className="mt-1.5 max-w-md text-xs sm:text-sm text-white/85">
              {outerwearBanner.subtitle}
            </p>
          </div>
        </Link>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {outerwearList.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickContact={handleQuickContact}
            />
          ))}
        </div>

        <div className="mt-7 flex justify-center">
          <Link
            to="/collections/ao-khoac"
            className="rounded-full bg-[#141619] px-7 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#B4392F] transition"
          >
            Xem tất cả »
          </Link>
        </div>
      </section>

      {/* 3. Collection Banner 2 + Smart Polo & Shirt Grid */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-12">
        <Link
          to={poloBanner.to}
          className="group relative mb-6 block overflow-hidden rounded-2xl bg-[#141619]"
        >
          <img
            src={resolveMediaUrl(poloBanner.image)}
            alt={poloBanner.title}
            className="h-44 sm:h-64 lg:h-72 w-full object-cover object-[center_20%] transition duration-700 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10 text-white">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#E4B65E]">
              {poloBanner.eyebrow}
            </span>
            <h2 className="font-editorial mt-1 text-2xl sm:text-4xl font-semibold">
              {poloBanner.title}
            </h2>
            <p className="mt-1.5 max-w-md text-xs sm:text-sm text-white/85">
              {poloBanner.subtitle}
            </p>
          </div>
        </Link>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {poloAndShirtList.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickContact={handleQuickContact}
            />
          ))}
        </div>

        <div className="mt-7 flex justify-center">
          <Link
            to="/collections/ao-nam"
            className="rounded-full bg-[#141619] px-7 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#B4392F] transition"
          >
            Xem tất cả »
          </Link>
        </div>
      </section>

      {/* 4. Dark Editorial Featured Section with Filter Tabs */}
      <section className="mt-14 bg-[#141619] py-12 text-white">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
          <div className="mb-7 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded bg-[#C8963E] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#141619]">
                {SHOP_NAME} · HOTLINE {settings.phoneDisplay}
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-white">
                SẢN PHẨM NỔI BẬT TẠI {SHOP_NAME}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-white/65">
                Những thiết kế được khách hàng tin chọn nhiều nhất — Bấm vào sản phẩm để liên hệ tư vấn
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {FEATURED_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFeaturedTab(tab.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                    featuredTab === tab.id
                      ? 'bg-[#C8963E] text-[#141619]'
                      : 'border border-white/20 text-white/80 hover:border-white hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {featuredList.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                darkSurface
                onQuickContact={handleQuickContact}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Two-Column Category Mini-Carousels */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-12 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CategoryMiniBlock
            title="Áo khoác"
            to="/collections/ao-khoac"
            products={jacketMini}
            onQuickContact={handleQuickContact}
          />
          <CategoryMiniBlock
            title="Sơ mi & Blazer"
            to="/collections/ao-so-mi"
            products={shirtMini}
            onQuickContact={handleQuickContact}
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CategoryMiniBlock
            title="Polo & Áo thun"
            to="/collections/ao-polo"
            products={poloMini}
            onQuickContact={handleQuickContact}
          />
          <CategoryMiniBlock
            title="Quần nam"
            to="/collections/quan-nam"
            products={pantsMini}
            onQuickContact={handleQuickContact}
          />
        </div>
      </section>

      {/* 6. Combo Mix & Match */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-14">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-6 w-1.5 rounded-full bg-[#141619]" />
            <h2 className="text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-[#111827]">
              Gợi Ý Phối Đồ · Mix & Match
            </h2>
          </div>
          <span className="text-xs text-[#6B7280] hidden sm:inline">
            Nhắn Fanpage hoặc gọi {settings.phoneDisplay} để được tư vấn phối đồ trọn bộ
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {MIX_MATCH_COMBOS.map((combo) => (
            <div
              key={combo.id}
              onClick={() => handleComboContact(combo)}
              className="group relative cursor-pointer overflow-hidden rounded-2xl bg-[#EDEEF0]"
            >
              <div className="aspect-[3/4] w-full overflow-hidden">
                <img
                  src={combo.image}
                  alt={combo.title}
                  className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-white">
                <h3 className="text-sm sm:text-base font-bold leading-snug">{combo.title}</h3>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-white/75">{combo.itemsText}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#E4B65E]">{combo.priceText}</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#141619] shadow group-hover:bg-[#B4392F] group-hover:text-white transition">
                    <Eye className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Fabric Technology Section */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-14">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="h-6 w-1.5 rounded-full bg-[#B4392F]" />
          <h2 className="text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-[#111827]">
            CHẤT LIỆU CAO CẤP · {SHOP_NAME}
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {FABRIC_TECH_CARDS.map((card) => (
            <div
              key={card.title}
              className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white"
            >
              <div className="aspect-[3/4] overflow-hidden bg-[#EDEEF0]">
                <img
                  src={card.image}
                  alt={card.title}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="p-3.5 sm:p-4">
                <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#111827]">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">{card.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Brand Story / Values Strip */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-14">
        <div className="rounded-3xl bg-[#141619] p-6 sm:p-10 text-white">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border-b border-white/10 pb-8">
            <div className="flex items-center gap-4">
              <BrandLogo variant="mark" theme="dark" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#E4B65E]">
                  THƯƠNG HIỆU THỜI TRANG NAM
                </p>
                <h2 className="font-editorial mt-0.5 text-2xl sm:text-3xl font-semibold">
                  Băng Anh Store — Chuẩn mực từ đường cắt
                </h2>
              </div>
            </div>
            <a
              href={settings.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 rounded-xl bg-[#C8963E] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#141619] hover:bg-[#E4B65E] transition"
            >
              Kết nối Fanpage ngay
            </a>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E4B65E]">
                <Scissors className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Phom dáng chuẩn người Việt</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/70">
                  Tinh chỉnh từng thông số vai, ngực, eo để tôn dáng gọn gàng và thoải mái suốt cả ngày.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E4B65E]">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Chất liệu chọn lọc kỹ lưỡng</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/70">
                  Ưu tiên vải thoáng khí, ít nhăn, giữ màu bền đẹp và an toàn cho làn da.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E4B65E]">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Tư vấn 1-1 tận tâm</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/70">
                  Liên hệ Hotline {settings.phoneDisplay} hoặc Facebook Page để được gợi ý size & phối đồ chuẩn xác.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <QuickContactModal
        product={quickModal.product}
        initialColor={quickModal.color}
        initialSize={quickModal.size}
        onClose={() => setQuickModal({ product: null })}
      />
    </main>
  );
}
