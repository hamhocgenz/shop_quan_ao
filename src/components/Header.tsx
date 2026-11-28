import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Phone,
  Facebook,
  ChevronDown,
  X,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { fetchCategories, fetchProducts, resolveMediaUrl } from '../lib/api';
import { formatVND } from '../lib/format';
import type { CategoryInfo, Product } from '../types/product';
import { BrandLogo } from './BrandLogo';

export function Header() {
  const navigate = useNavigate();
  const { settings, phoneHref } = useSiteSettings();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeMega, setActiveMega] = useState<'ao' | 'vay' | 'quan' | 'phukien' | null>(null);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setCategories(Array.isArray(list) ? list : []);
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
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetchProducts({ search: trimmed }, controller.signal);
        setSuggestions(res.slice(0, 5));
      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([]);
        }
      }
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const aoCategories = useMemo(
    () => categories.filter((c) => c.group === 'ao-nu' || c.group === 'ao-nam'),
    [categories]
  );
  const vayCategories = useMemo(
    () => categories.filter((c) => c.group === 'vay-dam'),
    [categories]
  );
  const quanCategories = useMemo(
    () => categories.filter((c) => c.group === 'quan-nu' || c.group === 'quan-nam'),
    [categories]
  );
  const otherCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          c.group !== 'ao-nu' &&
          c.group !== 'ao-nam' &&
          c.group !== 'vay-dam' &&
          c.group !== 'quan-nu' &&
          c.group !== 'quan-nam'
      ),
    [categories]
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setShowSuggestions(false);
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/collections/all');
    }
  };

  const activeMegaMeta = useMemo(() => {
    if (activeMega === 'ao' && aoCategories.length > 0) {
      return {
        title: 'Danh mục Áo Nữ',
        to: '/collections/ao-nu',
        items: aoCategories,
      };
    }
    if (activeMega === 'vay' && vayCategories.length > 0) {
      return {
        title: 'Danh mục Váy & Đầm',
        to: '/collections/vay-dam-group',
        items: vayCategories,
      };
    }
    if (activeMega === 'quan' && quanCategories.length > 0) {
      return {
        title: 'Danh mục Quần Nữ',
        to: '/collections/quan-nu',
        items: quanCategories,
      };
    }
    return null;
  }, [activeMega, aoCategories, vayCategories, quanCategories]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full shadow-sm">
        {/* Tier 1: Top Announcement Marquee */}
        <div className="h-8 sm:h-9 overflow-hidden bg-[#141619] border-b border-white/10 text-[11px] sm:text-[12px] font-medium text-[#E4B65E]">
          <div className="flex h-full items-center">
            <div className="animate-banganh-marquee flex items-center whitespace-nowrap">
              {[...settings.announcements, ...settings.announcements, ...settings.announcements].map((item, idx) => (
                <span key={idx} className="inline-flex items-center px-5 sm:px-6">
                  <span>{item}</span>
                  <span className="ml-5 sm:ml-6 text-white/30">•</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Tier 2: Main Obsidian Header Bar */}
        <div className="bg-[#141619] text-white">
          <div className="mx-auto flex h-[64px] sm:h-[74px] max-w-[1360px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6">
            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Mở menu danh mục"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/10 transition cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link to="/" aria-label="Trang chủ Băng Anh Store" className="shrink-0">
                <BrandLogo variant="horizontal" theme="dark" />
              </Link>
            </div>

            {/* Center: Search Bar */}
            <div ref={searchWrapRef} className="relative hidden md:block flex-1 max-w-[490px]">
              <form
                onSubmit={handleSearchSubmit}
                className="flex h-10 w-full items-center overflow-hidden rounded-lg bg-white p-1"
              >
                <input
                  type="text"
                  value={query}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Bạn đang tìm gì? (VD: Áo khoác, Váy đầm, Cardigan, PBA001...)"
                  className="h-full flex-1 bg-transparent px-3 text-[13.5px] text-[#111827] placeholder-[#6B7280] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Tìm kiếm"
                  className="inline-flex h-8 w-9 items-center justify-center rounded-md bg-[#141619] text-white hover:bg-[#B4392F] transition cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
              </form>

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white text-[#111827] shadow-2xl">
                  <div className="border-b border-[#F3F4F6] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                    Gợi ý sản phẩm
                  </div>
                  <div className="divide-y divide-[#F3F4F6]">
                    {suggestions.map((item) => (
                      <Link
                        key={item.id}
                        to={`/products/${item.slug}`}
                        onClick={() => setShowSuggestions(false)}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F9FAFB] transition"
                      >
                        {item.images[0] && (
                          <img
                            src={resolveMediaUrl(item.images[0])}
                            alt={item.name}
                            className="h-12 w-10 rounded object-cover object-top bg-[#EDEEF0]"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#111827]">{item.name}</p>
                          <p className="text-xs text-[#6B7280]">Mã: {item.sku}</p>
                        </div>
                        <span className="text-sm font-bold text-[#111827]">
                          {formatVND(item.price)}
                        </span>
                      </Link>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="flex w-full items-center justify-center gap-1.5 bg-[#F9FAFB] py-2.5 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    Xem tất cả kết quả cho "{query.trim()}"
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Right: Direct Contact Only (Call, Chat Zalo, Facebook) */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <a
                href={phoneHref}
                aria-label={`Gọi ngay ${settings.phoneDisplay}`}
                className="inline-flex h-10 min-w-[40px] sm:h-9 sm:min-w-0 items-center justify-center gap-1.5 rounded-lg border border-[#C8963E]/40 bg-white/5 px-2.5 sm:px-3 text-xs font-semibold text-white hover:border-[#E4B65E] hover:text-[#E4B65E] transition"
              >
                <Phone className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#E4B65E]" />
                <span className="hidden sm:inline">{settings.phoneDisplay}</span>
              </a>

              <a
                href={settings.zaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Chat Zalo ${settings.phoneDisplay}`}
                className="inline-flex h-10 min-w-[48px] sm:h-9 sm:min-w-0 items-center justify-center gap-1 rounded-lg bg-[#0068FF] px-3 text-xs font-bold text-white hover:bg-[#0054CC] transition"
              >
                <span>Zalo</span>
              </a>

              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Nhắn Facebook Page"
                className="inline-flex h-10 min-w-[40px] sm:h-9 sm:min-w-0 items-center justify-center gap-1.5 rounded-lg bg-[#1877F2] px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-[#1464CC] transition"
              >
                <Facebook className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Fanpage</span>
              </a>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <div className="border-t border-white/10 px-3 sm:px-4 pb-3 pt-2 md:hidden">
            <form
              onSubmit={handleSearchSubmit}
              className="flex h-10 w-full items-center overflow-hidden rounded-lg bg-white p-0.5"
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm sản phẩm, mã SKU..."
                className="h-full flex-1 bg-transparent px-3 text-sm text-[#111827] placeholder-[#6B7280] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Tìm kiếm"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[#141619] text-white"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Tier 3: Crisp White Sub-Navigation Bar */}
        <nav
          aria-label="Danh mục chính"
          onMouseLeave={() => setActiveMega(null)}
          className="relative hidden lg:block border-b border-[#E5E7EB] bg-white"
        >
          <div className="mx-auto flex h-[47px] max-w-[1360px] items-center justify-center gap-7 px-6 text-[13px] font-semibold tracking-wide text-[#111827]">
            <Link to="/collections/san-pham-moi" className="hover:text-[#B4392F] transition">
              SẢN PHẨM MỚI
            </Link>

            {aoCategories.length > 0 && (
              <div onMouseEnter={() => setActiveMega('ao')} className="flex h-full items-center">
                <Link
                  to="/collections/ao-nu"
                  className="inline-flex items-center gap-1 hover:text-[#B4392F] transition"
                >
                  <span>ÁO NỮ</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {vayCategories.length > 0 && (
              <div onMouseEnter={() => setActiveMega('vay')} className="flex h-full items-center">
                <Link
                  to="/collections/vay-dam-group"
                  className="inline-flex items-center gap-1 hover:text-[#B4392F] transition"
                >
                  <span>VÁY & ĐẦM</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {quanCategories.length > 0 && (
              <div onMouseEnter={() => setActiveMega('quan')} className="flex h-full items-center">
                <Link
                  to="/collections/quan-nu"
                  className="inline-flex items-center gap-1 hover:text-[#B4392F] transition"
                >
                  <span>QUẦN NỮ</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {otherCategories.length > 0 && (
              <div
                onMouseEnter={() => setActiveMega('phukien')}
                className="relative flex h-full items-center"
              >
                <Link
                  to={`/collections/${otherCategories[0].slug}`}
                  className="inline-flex items-center gap-1 hover:text-[#B4392F] transition"
                >
                  <span>PHỤ KIỆN & KHÁC</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </Link>

                {activeMega === 'phukien' && (
                  <div className="absolute left-0 top-full z-50 w-56 rounded-b-xl border border-[#E5E7EB] bg-white p-2 shadow-xl">
                    {otherCategories.map((c) => (
                      <Link
                        key={c.slug}
                        to={`/collections/${c.slug}`}
                        onClick={() => setActiveMega(null)}
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Link to="/collections/all" className="hover:text-[#B4392F] transition">
              TẤT CẢ SẢN PHẨM
            </Link>

            <a
              href={settings.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#1877F2] hover:underline"
            >
              <span>FANPAGE TƯ VẤN</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {activeMegaMeta && (
            <div className="absolute left-0 right-0 top-full z-50 border-b border-[#E5E7EB] bg-white shadow-2xl">
              <div className="mx-auto max-w-[1160px] px-6 py-6">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                    {activeMegaMeta.title}
                  </h4>
                  <Link
                    to={activeMegaMeta.to}
                    onClick={() => setActiveMega(null)}
                    className="text-xs font-semibold text-[#B4392F] hover:underline"
                  >
                    Xem tất cả »
                  </Link>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
                  {activeMegaMeta.items.map((tile) => {
                    const thumb = resolveMediaUrl(tile.banner || '/images/banners/hero-office.jpg');
                    return (
                      <Link
                        key={tile.slug}
                        to={`/collections/${tile.slug}`}
                        onClick={() => setActiveMega(null)}
                        className="group flex flex-col items-center rounded-xl border border-[#F3F4F6] bg-[#FAFAFA] p-2.5 text-center hover:border-[#141619] transition"
                      >
                        <div className="mb-2 aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#EDEEF0]">
                          <img
                            src={thumb}
                            alt={tile.name}
                            className="h-full w-full object-cover object-[center_20%] group-hover:scale-105 transition duration-300"
                          />
                        </div>
                        <span className="text-sm font-semibold text-[#111827] group-hover:text-[#B4392F]">
                          {tile.name}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </nav>
      </header>

      {/* Slide-over Navigation Drawer (outside sticky header stacking context) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[320px] max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#141619] px-5 py-4 text-white">
              <BrandLogo variant="horizontal" theme="dark" />
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setDrawerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                  Nổi bật
                </p>
                <div className="space-y-1">
                  <Link
                    to="/collections/san-pham-moi"
                    onClick={() => setDrawerOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-[#F3F4F6]"
                  >
                    Sản phẩm mới
                  </Link>
                  <Link
                    to="/collections/all"
                    onClick={() => setDrawerOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-[#F3F4F6]"
                  >
                    Tất cả sản phẩm
                  </Link>
                </div>
              </div>

              {aoCategories.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Áo Nữ
                  </p>
                  <div className="space-y-1">
                    {aoCategories.map((item) => (
                      <Link
                        key={item.slug}
                        to={`/collections/${item.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {vayCategories.length > 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Váy & Đầm
                  </p>
                  <div className="space-y-1">
                    {vayCategories.map((item) => (
                      <Link
                        key={item.slug}
                        to={`/collections/${item.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {(quanCategories.length > 0 || otherCategories.length > 0) && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                    Quần Nữ & Khác
                  </p>
                  <div className="space-y-1">
                    {[...quanCategories, ...otherCategories].map((item) => (
                      <Link
                        key={item.slug}
                        to={`/collections/${item.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F3F4F6]"
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-[#E5E7EB] pt-4 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                  Liên hệ đặt hàng & Tư vấn
                </p>
                <a
                  href={phoneHref}
                  className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 text-sm font-semibold text-white"
                >
                  <Phone className="h-4 w-4" />
                  <span>Gọi ngay: {settings.phoneDisplay}</span>
                </a>
                <a
                  href={settings.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0068FF] px-4 text-sm font-semibold text-white"
                >
                  <span>Chat Zalo {settings.phoneDisplay}</span>
                </a>
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1877F2] px-4 text-sm font-semibold text-white"
                >
                  <Facebook className="h-4 w-4" />
                  <span>Nhắn Facebook Page</span>
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
