import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Phone, Facebook, MessageCircle, Copy, ArrowUpRight } from 'lucide-react';
import type { Product } from '../types/product';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { buildContactInquiry, formatVND } from '../lib/format';
import { resolveMediaUrl } from '../lib/api';
import { useToast } from './ToastProvider';

interface QuickContactModalProps {
  product: Product | null;
  initialColor?: string;
  initialSize?: string;
  onClose: () => void;
}

export function QuickContactModal({
  product,
  initialColor,
  initialSize,
  onClose,
}: QuickContactModalProps) {
  const { showToast } = useToast();
  const { settings, phoneHref } = useSiteSettings();
  const [selectedColor, setSelectedColor] = useState(initialColor || '');
  const [selectedSize, setSelectedSize] = useState(initialSize || '');

  useEffect(() => {
    if (!product) return;
    setSelectedColor(initialColor || product.colors[0]?.name || '');
    setSelectedSize(initialSize || product.sizes[0] || '');
  }, [product, initialColor, initialSize]);

  if (!product) return null;

  const activeColorObj = product.colors.find((c) => c.name === selectedColor) || product.colors[0];
  const displayImage = resolveMediaUrl(
    activeColorObj?.image || product.images[0] || '/images/products/combo-office.jpg'
  );

  const inquiryText = buildContactInquiry({
    name: product.name,
    sku: product.sku,
    color: selectedColor,
    size: selectedSize,
    price: product.price,
  });

  const handleCopy = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      showToast('Không thể sao chép tự động, vui lòng bôi đen để sao chép', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng cửa sổ"
          className="absolute right-3.5 top-3.5 z-10 rounded-full bg-white/90 p-2 text-[#111827] shadow hover:bg-[#F3F4F6] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 bg-[#EDEEF0]">
            <img
              src={displayImage}
              alt={product.name}
              className="h-64 w-full object-cover object-top md:h-full"
            />
          </div>

          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="pr-8">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Mã sản phẩm: {product.sku}
                </p>
                <h3 className="mt-1 text-lg font-bold text-[#111827] leading-snug">
                  {product.name}
                </h3>
              </div>

              <div>
                <span className="text-2xl font-extrabold text-[#111827]">
                  {formatVND(product.price)}
                </span>
              </div>

              {product.colors.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#374151]">
                    Màu sắc: <span className="text-[#111827]">{selectedColor}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition ${
                          selectedColor === c.name
                            ? 'border-[#141619] bg-[#141619] text-white'
                            : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#141619]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-white/40"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.sizes.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#374151]">
                    Kích thước: <span className="text-[#111827]">{selectedSize}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`min-w-[40px] rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                          selectedSize === s
                            ? 'border-[#141619] bg-[#141619] text-white'
                            : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#141619]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#C8963E]/40 bg-[#FFFBF2] p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A6E24]">
                    Liên hệ để đặt hàng & tư vấn size
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(inquiryText, 'Đã sao chép thông tin sản phẩm!')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#111827] hover:text-[#B4392F] cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Sao chép mẫu tin</span>
                  </button>
                </div>
                <p className="text-xs text-[#374151] line-clamp-2">{inquiryText}</p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={phoneHref}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#15803D] transition"
                >
                  <Phone className="h-4 w-4" />
                  <span>Gọi {settings.phoneDisplay}</span>
                </a>
                <a
                  href={settings.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0068FF] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0054CC] transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Chat Zalo ngay</span>
                </a>
              </div>

              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1464CC] transition"
              >
                <Facebook className="h-4 w-4" />
                <span>Nhắn Facebook Page</span>
              </a>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopy(settings.phone, `Đã sao chép SĐT ${settings.phone}`)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy SĐT {settings.phone}</span>
                </button>

                {product.slug && (
                  <Link
                    to={`/products/${product.slug}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#111827] hover:text-[#B4392F]"
                  >
                    <span>Xem chi tiết</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
