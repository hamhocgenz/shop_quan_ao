import { useEffect, useState } from 'react';
import { X, Ruler } from 'lucide-react';
import { NUMBER_SIZE_CHART, SHOP_BRAND_TITLE, SIZE_CHART } from '../config/shop';
import { useSiteSettings } from '../context/SiteSettingsContext';
import type { SizeType } from '../types/product';

interface SizeGuideModalProps {
  open: boolean;
  initialTab?: SizeType;
  onClose: () => void;
}

export function SizeGuideModal({ open, initialTab = 'letter', onClose }: SizeGuideModalProps) {
  const { settings } = useSiteSettings();
  const [tab, setTab] = useState<SizeType>(initialTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-4 sm:p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Ruler className="h-5 w-5 shrink-0 text-[#C8963E]" />
            <h3 className="text-base sm:text-lg font-bold text-[#111827] leading-snug">
              Hướng dẫn chọn size chuẩn {SHOP_BRAND_TITLE}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng size"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 2 Size Tabs: Letter & Number */}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-[#F3F4F6] p-1">
          <button
            type="button"
            onClick={() => setTab('letter')}
            className={`min-h-[40px] rounded-lg px-2 py-2 text-xs font-bold transition cursor-pointer ${
              tab === 'letter'
                ? 'bg-[#141619] text-white shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Kích thước Chữ (S – XXL)
          </button>
          <button
            type="button"
            onClick={() => setTab('number')}
            className={`min-h-[40px] rounded-lg px-2 py-2 text-xs font-bold transition cursor-pointer ${
              tab === 'number'
                ? 'bg-[#141619] text-white shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Kích thước Số (28 – 34)
          </button>
        </div>

        <p className="mb-3 text-xs sm:text-sm text-[#6B7280]">
          Thông số tham khảo theo vóc dáng nam giới Việt Nam. Nếu cần tư vấn kỹ hơn, vui lòng gọi{' '}
          <strong className="text-[#16A34A]">{settings.phoneDisplay}</strong> hoặc nhắn Zalo / Fanpage.
        </p>

        <p className="mb-2 text-[11px] font-medium text-[#6B7280] sm:hidden">
          Vuốt ngang bảng để xem đầy đủ thông số →
        </p>

        {tab === 'letter' ? (
          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
              <thead className="bg-[#141619] text-xs uppercase text-white">
                <tr>
                  <th className="px-3 sm:px-4 py-3">Size Chữ</th>
                  <th className="px-3 sm:px-4 py-3">Chiều cao</th>
                  <th className="px-3 sm:px-4 py-3">Cân nặng</th>
                  <th className="px-3 sm:px-4 py-3">Vòng ngực</th>
                  <th className="px-3 sm:px-4 py-3">Vòng eo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {SIZE_CHART.map((row) => (
                  <tr key={row.size} className="hover:bg-[#F9FAFB]">
                    <td className="px-3 sm:px-4 py-2.5 font-bold text-[#111827]">{row.size}</td>
                    <td className="px-3 sm:px-4 py-2.5 text-[#374151]">{row.height}</td>
                    <td className="px-3 sm:px-4 py-2.5 text-[#374151]">{row.weight}</td>
                    <td className="px-3 sm:px-4 py-2.5 text-[#374151]">{row.chest}</td>
                    <td className="px-3 sm:px-4 py-2.5 text-[#374151]">{row.waist}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
              <thead className="bg-[#141619] text-xs uppercase text-white">
                <tr>
                  <th className="px-3 sm:px-4 py-3">Size Số</th>
                  <th className="px-3 sm:px-4 py-3">Vòng bụng</th>
                  <th className="px-3 sm:px-4 py-3">Cân nặng</th>
                  <th className="px-3 sm:px-4 py-3">Chiều cao</th>
                  <th className="px-3 sm:px-4 py-3">Vòng mông</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {NUMBER_SIZE_CHART.map((row) => (
                  <tr key={row.size} className="hover:bg-[#F9FAFB]">
                    <td className="px-3 sm:px-4 py-2.5 font-bold text-[#111827]">{row.size}</td>
                    <td className="px-3 sm:px-4 py-2.5 text-[#374151]">{row.waist}</td>
                    <td className="px-3 sm:px-4 py-2.5 text-[#374151]">{row.weight}</td>
                    <td className="px-3 sm:px-4 py-2.5 text-[#374151]">{row.height}</td>
                    <td className="px-3 sm:px-4 py-2.5 text-[#374151]">{row.hip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
