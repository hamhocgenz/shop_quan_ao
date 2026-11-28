import { useEffect, useState } from 'react';
import { Phone, Facebook, ArrowUp, MessageCircle } from 'lucide-react';
import {
  SHOP_FACEBOOK_URL,
  SHOP_PHONE_DISPLAY,
  SHOP_PHONE_HREF,
  SHOP_ZALO_HREF,
} from '../config/shop';

export function FloatingContact() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 400);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Desktop / Tablet Vertical Quick Rail */}
      <div className="fixed bottom-6 right-4 z-30 hidden md:flex flex-col items-end gap-2">
        <a
          href={SHOP_PHONE_HREF}
          title={`Gọi ngay ${SHOP_PHONE_DISPLAY}`}
          aria-label={`Gọi điện ${SHOP_PHONE_DISPLAY}`}
          className="group relative flex h-10 w-10 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-lg hover:scale-105 hover:bg-[#15803D] transition"
        >
          <span className="pointer-events-none absolute right-12 whitespace-nowrap rounded-lg bg-[#141619] px-2.5 py-1 text-[11px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100">
            Gọi {SHOP_PHONE_DISPLAY}
          </span>
          <Phone className="h-4 w-4" />
        </a>

        <a
          href={SHOP_ZALO_HREF}
          target="_blank"
          rel="noopener noreferrer"
          title={`Chat Zalo ${SHOP_PHONE_DISPLAY}`}
          aria-label={`Chat Zalo ${SHOP_PHONE_DISPLAY}`}
          className="group relative flex h-10 w-10 items-center justify-center rounded-full bg-[#0068FF] text-white shadow-lg hover:scale-105 hover:bg-[#0054CC] transition"
        >
          <span className="pointer-events-none absolute right-12 whitespace-nowrap rounded-lg bg-[#141619] px-2.5 py-1 text-[11px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100">
            Chat Zalo {SHOP_PHONE_DISPLAY}
          </span>
          <span className="text-[11px] font-extrabold tracking-tight">Zalo</span>
        </a>

        <a
          href={SHOP_FACEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Nhắn Facebook Page"
          aria-label="Nhắn Facebook Page"
          className="group relative flex h-10 w-10 items-center justify-center rounded-full bg-[#1877F2] text-white shadow-lg hover:scale-105 hover:bg-[#1464CC] transition"
        >
          <span className="pointer-events-none absolute right-12 whitespace-nowrap rounded-lg bg-[#141619] px-2.5 py-1 text-[11px] font-bold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100">
            Facebook Page
          </span>
          <Facebook className="h-4 w-4" />
        </a>

        {showTop && (
          <button
            type="button"
            onClick={scrollTop}
            title="Lên đầu trang"
            aria-label="Lên đầu trang"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#141619] text-white shadow-lg hover:bg-[#374151] transition cursor-pointer"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Mobile Fixed Thumb-Zone Bottom Bar (zero overlap over page content) */}
      <div className="fixed inset-x-0 bottom-0 z-30 md:hidden border-t border-white/15 bg-[#141619]/95 px-3 py-2 backdrop-blur-md shadow-[0_-4px_20px_rgba(0,0,0,0.22)]">
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          <a
            href={SHOP_PHONE_HREF}
            aria-label={`Gọi ngay ${SHOP_PHONE_DISPLAY}`}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-2 text-xs font-extrabold text-white active:scale-[0.98] transition"
          >
            <Phone className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">Gọi ngay</span>
          </a>

          <a
            href={SHOP_ZALO_HREF}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat Zalo ${SHOP_PHONE_DISPLAY}`}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0068FF] px-2 text-xs font-extrabold text-white active:scale-[0.98] transition"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">Chat Zalo</span>
          </a>

          <a
            href={SHOP_FACEBOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Nhắn Facebook Page"
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#1877F2] px-2 text-xs font-extrabold text-white active:scale-[0.98] transition"
          >
            <Facebook className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">Fanpage</span>
          </a>
        </div>
      </div>
    </>
  );
}
