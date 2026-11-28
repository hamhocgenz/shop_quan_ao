import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Eye } from 'lucide-react';
import type { Product } from '../types/product';
import { formatVND } from '../lib/format';
import { resolveMediaUrl } from '../lib/api';

interface ProductCardProps {
  product: Product;
  darkSurface?: boolean;
  onQuickContact?: (product: Product, colorName?: string, size?: string) => void;
}

export const ProductCard = memo(function ProductCard({
  product,
  darkSurface = false,
  onQuickContact,
}: ProductCardProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const activeColor = product.colors[selectedColorIdx];
  const primaryImage = resolveMediaUrl(
    activeColor?.image || product.images[0] || '/images/products/combo-office.jpg'
  );
  const secondaryImage = resolveMediaUrl(product.images[1] || '');

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[12px] bg-[#EDEEF0] shadow-xs">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={primaryImage}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
          />
          {secondaryImage && secondaryImage !== primaryImage && (
            <img
              src={secondaryImage}
              alt={`${product.name} - góc khác`}
              loading="lazy"
              className="absolute inset-0 hidden lg:block h-full w-full object-cover object-top opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
        </Link>

        {product.isNew && (
          <div className="pointer-events-none absolute left-2 top-2">
            <span className="rounded border border-[#C8963E]/40 bg-[#141619]/85 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#E4B65E] backdrop-blur-xs shadow-xs">
              HÀNG MỚI
            </span>
          </div>
        )}

        {/* Desktop Hover Quick Size Selector (hidden on mobile touchscreens to avoid sticky overlays) */}
        <div className="hidden lg:block absolute inset-x-0 bottom-0 translate-y-full bg-[#141619]/92 p-2.5 text-white backdrop-blur-xs transition-transform duration-200 group-hover:translate-y-0">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-white/85">
            <span className="font-medium whitespace-nowrap">Chọn size nhanh</span>
            {onQuickContact && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onQuickContact(product, activeColor?.name, product.sizes[0]);
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#E4B65E] hover:underline cursor-pointer"
              >
                <Eye className="h-3 w-3 shrink-0" />
                <span>Xem nhanh</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {product.sizes.slice(0, 5).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  if (onQuickContact) {
                    onQuickContact(product, activeColor?.name, sz);
                  }
                }}
                className="min-w-[34px] flex-1 rounded bg-white/15 py-1 text-center text-[11px] font-semibold text-white hover:bg-[#C8963E] hover:text-[#141619] transition cursor-pointer"
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col">
        <Link
          to={`/products/${product.slug}`}
          className={`line-clamp-2 min-h-[38px] text-[13.5px] font-medium leading-[1.38] transition ${
            darkSurface
              ? 'text-white/95 hover:text-[#E4B65E]'
              : 'text-[#111827] hover:text-[#B4392F]'
          }`}
        >
          {product.name}
        </Link>

        <div className="mt-1.5">
          <span
            className={`text-[15px] font-bold ${
              darkSurface ? 'text-[#E4B65E]' : 'text-[#111827]'
            }`}
          >
            {formatVND(product.price)}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {product.colors.slice(0, 4).map((color, idx) => {
              const selected = idx === selectedColorIdx;
              return (
                <button
                  key={`${color.name}-${idx}`}
                  type="button"
                  title={color.name}
                  aria-label={`Chọn màu ${color.name}`}
                  onClick={() => setSelectedColorIdx(idx)}
                  className={`h-4 w-4 rounded-full border transition cursor-pointer ${
                    selected
                      ? darkSurface
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141619] border-white/60'
                        : 'ring-2 ring-[#141619] ring-offset-2 border-black/20'
                      : darkSurface
                        ? 'border-white/45 ring-1 ring-white/25 opacity-90 hover:opacity-100'
                        : 'border-black/25 opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              );
            })}
            {product.colors.length > 4 && (
              <span className={`text-[11px] ${darkSurface ? 'text-white/60' : 'text-[#6B7280]'}`}>
                +{product.colors.length - 4}
              </span>
            )}
          </div>

          <Link
            to={`/products/${product.slug}`}
            className={`inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold ${
              darkSurface
                ? 'text-[#E4B65E] hover:underline'
                : 'text-[#141619]/75 hover:text-[#B4392F]'
            }`}
          >
            <Phone className="h-3 w-3 shrink-0" />
            <span>Liên hệ</span>
          </Link>
        </div>
      </div>
    </article>
  );
});
