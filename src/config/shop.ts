import type { SectionBanner, SiteSettings } from '../types/product';

export const SHOP_NAME = 'BĂNG ANH STORE';
export const SHOP_BRAND_TITLE = 'Băng Anh Store';
export const SHOP_PHONE = '0359748769';
export const SHOP_PHONE_DISPLAY = '0359.748.769';
export const SHOP_PHONE_HREF = 'tel:0359748769';
export const SHOP_ZALO_HREF = 'https://zalo.me/0359748769';
export const SHOP_FACEBOOK_URL =
  'https://www.facebook.com/profile.php?id=61596942994015&mibextid=wwXIfr&rdid=cFMUjpMUEFWBwRaE&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1FcHSKDmU9%2F%3Fmibextid%3DwwXIfr#';

export function sanitizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits || SHOP_PHONE;
}

export function formatPhoneDisplay(raw: string): string {
  const digits = sanitizePhoneDigits(raw);
  if (digits.length === 10 || digits.length === 11) {
    return `${digits.slice(0, 4)}.${digits.slice(4, 7)}.${digits.slice(7)}`;
  }
  return raw.trim() || SHOP_PHONE_DISPLAY;
}

export const ANNOUNCEMENTS = [
  '✨ BĂNG ANH STORE — Thời trang nam hiện đại, phom dáng chuẩn người Việt',
  '📞 Tư vấn chọn size & đặt hàng trực tiếp: 0359.748.769',
  '💬 Nhắn tin Facebook Page Băng Anh Store để được hỗ trợ nhanh nhất',
  '🔄 Hỗ trợ đổi size trong 30 ngày — Kiểm tra hàng kỹ trước khi nhận',
];

export const HERO_SLIDES = [
  {
    id: 'slide-office',
    eyebrow: 'BĂNG ANH STORE · AUTUMN / WINTER',
    title: 'MODERN OFFICE ESSENTIALS',
    subtitle: 'Phom dáng hiện đại, chất liệu chống nhăn cao cấp dành cho quý ông công sở',
    ctaLabel: 'KHÁM PHÁ BỘ SƯU TẬP',
    ctaTo: '/collections/ao-so-mi',
    image: '/images/banners/hero-office.png',
  },
  {
    id: 'slide-jacket',
    eyebrow: 'BĂNG ANH STORE · OUTERWEAR',
    title: 'CHINH PHỤC MỌI THỜI TIẾT',
    subtitle: 'Áo khoác gió 2 lớp trượt nước, cản gió vượt trội cho ngày dài năng động',
    ctaLabel: 'XEM ÁO KHOÁC NGAY',
    ctaTo: '/collections/ao-khoac',
    image: '/images/banners/hero-jacket.png',
  },
  {
    id: 'slide-polo',
    eyebrow: 'BĂNG ANH STORE · SMART CASUAL',
    title: 'SMART POLO & EVERYDAY FIT',
    subtitle: 'Thoáng khí tự nhiên, giữ cổ áo chuẩn mực từ công sở đến cuối tuần',
    ctaLabel: 'XEM BỘ SƯU TẬP POLO',
    ctaTo: '/collections/ao-polo',
    image: '/images/banners/hero-polo.png',
  },
];

export const MEGA_MENU_AO = [
  { label: 'Áo Khoác', slug: 'ao-khoac', image: '/images/products/jacket-navy.png' },
  { label: 'Áo Polo', slug: 'ao-polo', image: '/images/products/polo-navy.png' },
  { label: 'Áo Sơ Mi', slug: 'ao-so-mi', image: '/images/products/shirt-white.png' },
  { label: 'Áo Thun', slug: 'ao-thun', image: '/images/products/tshirt-charcoal.png' },
  { label: 'Áo Blazer', slug: 'ao-blazer', image: '/images/products/blazer-navy.png' },
];

export const MEGA_MENU_QUAN = [
  { label: 'Quần Âu', slug: 'quan-au', image: '/images/products/trousers-black.png' },
  { label: 'Quần Kaki', slug: 'quan-kaki', image: '/images/products/pants-khaki.png' },
  { label: 'Quần Gió', slug: 'quan-gio', image: '/images/products/pants-wind.png' },
];

export const MIX_MATCH_COMBOS = [
  {
    id: 'combo-1',
    title: 'Set Công Sở Smart Office',
    itemsText: 'Blazer Navy HBLZ012 + Sơ mi HSML021 + Quần âu EQAT002',
    priceText: '1,647,000₫',
    image: '/images/products/combo-office.png',
    sku: 'COMBO-OFFICE',
  },
  {
    id: 'combo-2',
    title: 'Set Da Lộn Thu Đông',
    itemsText: 'Áo khoác Velora HWCL900 + Áo thun HSTS915 + Kaki EQKK019',
    priceText: '1,399,000₫',
    image: '/images/products/combo-casual.png',
    sku: 'COMBO-CASUAL',
  },
  {
    id: 'combo-3',
    title: 'Bộ Gió Thể Thao Hyper-Tex',
    itemsText: 'Áo khoác Hyper EWCW001 + Quần gió Wind Seal EWBW001',
    priceText: '569,000₫',
    image: '/images/products/combo-sport.png',
    sku: 'COMBO-SPORT',
  },
  {
    id: 'combo-4',
    title: 'Set Smart Casual Cuối Tuần',
    itemsText: 'Polo Knit HSTP102 + Quần âu EQAT002 + Thắt lưng ACC001',
    priceText: '989,000₫',
    image: '/images/products/polo-cream.png',
    sku: 'COMBO-WEEKEND',
  },
];

export const FABRIC_TECH_CARDS = [
  {
    title: 'RAINLOCK SEAM™',
    subtitle: 'Trượt nước nhẹ, cản gió 2 lớp chuyên dụng cho áo khoác Hyper Jacket',
    image: '/images/products/jacket-navy.png',
  },
  {
    title: 'DIAMONDAIR PIQUE™',
    subtitle: 'Cấu trúc mắt dệt kim cương siêu thoáng khí, giữ cổ áo bền phom',
    image: '/images/products/polo-navy.png',
  },
  {
    title: 'DRY FLEX™ COTTON',
    subtitle: 'Sợi Cotton định lượng cao xử lý chống nhăn, co giãn 4 chiều',
    image: '/images/products/tshirt-charcoal.png',
  },
  {
    title: 'LOFT LOCK™ THERMAL',
    subtitle: 'Lõi bông Microfiber giữ ấm nhẹ tênh, chống xô bông khi giặt máy',
    image: '/images/products/jacket-puffer.png',
  },
];

// 2 loại kích thước: Chữ & Số
export const LETTER_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Freesize'];
export const PANTS_NUMBER_SIZES = ['28', '29', '30', '31', '32', '33', '34', '35', '36'];
export const SHOE_NUMBER_SIZES = ['38', '39', '40', '41', '42', '43', '44'];

export const SIZE_CHART = [
  { size: 'S', height: '1m60 - 1m67', weight: '50 - 58 kg', chest: '92 - 96 cm', waist: '72 - 76 cm' },
  { size: 'M', height: '1m68 - 1m73', weight: '59 - 66 kg', chest: '97 - 101 cm', waist: '77 - 81 cm' },
  { size: 'L', height: '1m74 - 1m78', weight: '67 - 74 kg', chest: '102 - 106 cm', waist: '82 - 86 cm' },
  { size: 'XL', height: '1m79 - 1m83', weight: '75 - 82 kg', chest: '107 - 112 cm', waist: '87 - 91 cm' },
  { size: 'XXL', height: '1m84 - 1m88', weight: '83 - 92 kg', chest: '113 - 118 cm', waist: '92 - 96 cm' },
];

export const NUMBER_SIZE_CHART = [
  { size: '28', waist: '71 - 74 cm', weight: '50 - 56 kg', height: '1m60 - 1m67', hip: '90 - 93 cm' },
  { size: '29', waist: '74 - 77 cm', weight: '57 - 62 kg', height: '1m65 - 1m72', hip: '93 - 96 cm' },
  { size: '30', waist: '77 - 80 cm', weight: '63 - 68 kg', height: '1m68 - 1m75', hip: '96 - 99 cm' },
  { size: '31', waist: '80 - 83 cm', weight: '69 - 74 kg', height: '1m70 - 1m78', hip: '99 - 102 cm' },
  { size: '32', waist: '83 - 86 cm', weight: '75 - 80 kg', height: '1m74 - 1m82', hip: '102 - 105 cm' },
  { size: '33', waist: '86 - 89 cm', weight: '80 - 85 kg', height: '1m76 - 1m85', hip: '105 - 108 cm' },
  { size: '34', waist: '89 - 93 cm', weight: '85 - 92 kg', height: '1m78 - 1m88', hip: '108 - 112 cm' },
];

export const CATEGORY_GROUPS = [
  { slug: 'ao-nam', label: 'Áo Nam' },
  { slug: 'quan-nam', label: 'Quần Nam' },
  { slug: 'phu-kien', label: 'Phụ kiện' },
  { slug: 'khac', label: 'Danh mục khác' },
];

export const PRESET_CATEGORY_BANNERS = [
  { label: 'Banner Áo khoác', url: '/images/banners/banner-outerwear.png' },
  { label: 'Banner Polo & Sơ mi', url: '/images/banners/banner-polo.png' },
  { label: 'Banner Công sở', url: '/images/banners/hero-office.png' },
  { label: 'Banner Thể thao', url: '/images/banners/hero-jacket.png' },
  { label: 'Banner Polo Năng động', url: '/images/banners/hero-polo.png' },
];

export const DEFAULT_OUTERWEAR_BANNER: SectionBanner = {
  eyebrow: 'OUTERWEAR COLLECTION',
  title: 'ÁO KHOÁC THU ĐÔNG',
  subtitle: 'Áo gió 2 lớp cản gió, Da lộn Velora, Áo phao giữ nhiệt nhẹ tênh',
  to: '/collections/ao-khoac',
  image: '/images/banners/banner-outerwear.png',
};

export const DEFAULT_POLO_BANNER: SectionBanner = {
  eyebrow: 'SMART CASUAL & OFFICE',
  title: 'POLO & SƠ MI LỊCH LÃM',
  subtitle: 'Thoáng khí tự nhiên & Sợi tre Bamboo Silk chống nhăn suốt 8 giờ làm việc',
  to: '/collections/ao-polo',
  image: '/images/banners/banner-polo.png',
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  phone: SHOP_PHONE,
  phoneDisplay: SHOP_PHONE_DISPLAY,
  zaloUrl: SHOP_ZALO_HREF,
  facebookUrl: SHOP_FACEBOOK_URL,
  announcements: ANNOUNCEMENTS,
  heroSlides: HERO_SLIDES,
  outerwearBanner: DEFAULT_OUTERWEAR_BANNER,
  poloBanner: DEFAULT_POLO_BANNER,
};
