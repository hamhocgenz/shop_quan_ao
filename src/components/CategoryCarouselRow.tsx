import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '../types/product';
import { ProductCard } from './ProductCard';

interface CategoryMiniBlockProps {
  title: string;
  to: string;
  products: Product[];
  onQuickContact: (product: Product, colorName?: string, size?: string) => void;
}

export function CategoryMiniBlock({
  title,
  to,
  products,
  onQuickContact,
}: CategoryMiniBlockProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByCards = (dir: -1 | 1) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  return (
    <div className="rounded-2xl border border-[#F0F1F3] bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-5 w-1 shrink-0 rounded-full bg-[#16181C]" />
          <h3 className="truncate text-sm sm:text-lg font-bold uppercase tracking-wide text-[#111827]">
            {title}
          </h3>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => scrollByCards(-1)}
            aria-label={`Cuộn trái ${title}`}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111827] hover:bg-[#16181C] hover:text-white transition cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCards(1)}
            aria-label={`Cuộn phải ${title}`}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111827] hover:bg-[#16181C] hover:text-white transition cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <Link
            to={to}
            className="ml-1 whitespace-nowrap rounded-full bg-[#16181C] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#B4392F] transition"
          >
            Xem tất cả »
          </Link>
        </div>
      </div>

      <div
        ref={trackRef}
        className="no-scrollbar grid auto-cols-[calc(50%-6px)] sm:auto-cols-[calc(33.333%-10px)] grid-flow-col gap-3 sm:gap-3.5 overflow-x-auto scroll-smooth"
      >
        {products.map((p) => (
          <ProductCard key={p.id} product={p} onQuickContact={onQuickContact} />
        ))}
      </div>
    </div>
  );
}
