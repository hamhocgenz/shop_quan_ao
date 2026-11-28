import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, RefreshCw, PhoneCall, ShieldCheck, Facebook, MessageCircle } from 'lucide-react';
import { SHOP_BRAND_TITLE, SHOP_NAME } from '../config/shop';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { fetchCategories } from '../lib/api';
import type { CategoryInfo } from '../types/product';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { settings, phoneHref } = useSiteSettings();
  const [categories, setCategories] = useState<CategoryInfo[]>([]);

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

  return (
    <footer className="mt-14">
      {/* Warm-Cream Commitment Strip */}
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 mb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 rounded-2xl bg-[#F4ECDF] px-6 py-6 border border-[#E7DAC4]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#141619] shadow-xs">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">Giao hàng toàn quốc</p>
              <p className="text-xs text-[#6B7280]">Đóng gói cẩn thận, giao nhanh</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#141619] shadow-xs">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">Đổi hàng trong 30 ngày</p>
              <p className="text-xs text-[#6B7280]">Hỗ trợ đổi size tận nơi</p>
            </div>
          </div>

          <a href={phoneHref} className="flex items-center gap-3.5 group">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#141619] text-[#E4B65E] shadow-xs group-hover:bg-[#16A34A] group-hover:text-white transition">
              <PhoneCall className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827] group-hover:text-[#16A34A]">
                {settings.phoneDisplay}
              </p>
              <p className="text-xs text-[#6B7280]">Tư vấn trực tiếp 8:00 - 22:00</p>
            </div>
          </a>

          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#141619] shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#111827]">Kiểm tra hàng trước</p>
              <p className="text-xs text-[#6B7280]">Không thu phí thanh toán trên web</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Dark Obsidian Footer */}
      <div className="bg-[#141619] text-white">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:pr-14 pt-12 pb-24 md:pb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-4">
              <Link to="/" className="inline-block">
                <BrandLogo variant="horizontal" theme="dark" />
              </Link>
              <p className="text-sm leading-relaxed text-white/70">
                {SHOP_BRAND_TITLE} — Thời trang nữ hiện đại, phom dáng tôn dáng phái đẹp Việt. Tư vấn size và đặt hàng trực tiếp qua Hotline, Zalo hoặc Facebook Page chính thức.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-2 text-xs font-bold text-white hover:bg-[#15803D] transition"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>{settings.phoneDisplay}</span>
                </a>
                <a
                  href={settings.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0068FF] px-3 py-2 text-xs font-bold text-white hover:bg-[#0054CC] transition"
                >
                  <span>Zalo</span>
                </a>
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] px-3 py-2 text-xs font-bold text-white hover:bg-[#1464CC] transition"
                >
                  <Facebook className="h-3.5 w-3.5" />
                  <span>Fanpage</span>
                </a>
              </div>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-[#E4B65E]">
                DANH MỤC SẢN PHẨM
              </h4>
              <ul className="space-y-2.5 text-sm text-white/75">
                {categories.length > 0 ? (
                  categories.slice(0, 8).map((c) => (
                    <li key={c.slug}>
                      <Link to={`/collections/${c.slug}`} className="hover:text-white transition">
                        {c.name}
                      </Link>
                    </li>
                  ))
                ) : (
                  <>
                    <li>
                      <Link to="/collections/all" className="hover:text-white transition">
                        Tất cả sản phẩm
                      </Link>
                    </li>
                    <li>
                      <Link to="/collections/san-pham-moi" className="hover:text-white transition">
                        Sản phẩm mới
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-[#E4B65E]">
                HỖ TRỢ KHÁCH HÀNG
              </h4>
              <ul className="space-y-2.5 text-sm text-white/75">
                <li>Hướng dẫn chọn size chữ & size số nữ</li>
                <li>Chính sách đổi hàng 30 ngày</li>
                <li>Tư vấn phối đồ theo dáng người</li>
                <li>Kiểm tra sản phẩm kỹ trước khi nhận</li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-[#E4B65E]">
                LIÊN HỆ ĐẶT HÀNG TRỰC TIẾP
              </h4>
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm">
                <div>
                  <p className="text-xs text-white/60">Hotline / Zalo tư vấn nhanh</p>
                  <a
                    href={phoneHref}
                    className="text-lg font-extrabold tracking-wide text-[#E4B65E] hover:underline"
                  >
                    {settings.phoneDisplay}
                  </a>
                </div>
                <div className="flex flex-col gap-2">
                  <a
                    href={settings.zaloUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0068FF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0054CC] transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Chat Zalo {settings.phoneDisplay}</span>
                  </a>
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1877F2] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1464CC] transition"
                  >
                    <Facebook className="h-4 w-4" />
                    <span>Inbox Facebook Page</span>
                  </a>
                </div>
                <p className="text-[11px] leading-relaxed text-white/55">
                  Website giới thiệu sản phẩm — Quý khách vui lòng gọi hoặc nhắn Zalo / Fanpage để đặt hàng.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/55">
            <p>© 2026 {SHOP_NAME} · Tư vấn & Đặt hàng: {settings.phoneDisplay}</p>
            <p>Showroom Thời Trang Nữ · Hỗ trợ tư vấn trực tiếp mỗi ngày</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
