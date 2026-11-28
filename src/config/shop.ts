import type { ComboCard, FabricCard, SectionBanner, SiteSettings } from '../types/product';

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
  '✨ BĂNG ANH STORE — Thời trang nữ hiện đại, phom dáng tôn dáng phái đẹp Việt',
  '📞 Tư vấn chọn size & đặt hàng trực tiếp: 0359.748.769',
  '💬 Nhắn tin Facebook Page Băng Anh Store để được hỗ trợ nhanh nhất',
  '🔄 Hỗ trợ đổi size trong 30 ngày — Kiểm tra hàng kỹ trước khi nhận',
];

export const HERO_SLIDES = [
  {
    id: 'slide-office',
    eyebrow: 'BĂNG ANH STORE · AUTUMN / WINTER',
    title: 'MODERN LADY ESSENTIALS',
    subtitle: 'Thiết kế tinh tế, chất liệu mềm mịn tôn dáng dành cho phái đẹp hiện đại',
    ctaLabel: 'KHÁM PHÁ BỘ SƯU TẬP',
    ctaTo: '/collections/all',
    image: '/images/banners/hero-office.jpg',
  },
  {
    id: 'slide-jacket',
    eyebrow: 'BĂNG ANH STORE · OUTERWEAR',
    title: 'ÁO KHOÁC THU ĐÔNG SÀNH ĐIỆU',
    subtitle: 'Áo khoác dạ, áo da & cardigan ấm áp, chuẩn phom gọn gàng thanh lịch',
    ctaLabel: 'XEM ÁO KHOÁC NGAY',
    ctaTo: '/collections/ao-khoac',
    image: '/images/banners/hero-jacket.jpg',
  },
  {
    id: 'slide-dress',
    eyebrow: 'BĂNG ANH STORE · LADY COLLECTION',
    title: 'THANH LỊCH MỌI KHOẢNH KHẮC',
    subtitle: 'Váy đầm dự tiệc, công sở và set đồ dạo phố mềm mại, trẻ trung',
    ctaLabel: 'XEM VÁY & ĐẦM',
    ctaTo: '/collections/vay-dam',
    image: '/images/banners/hero-polo.jpg',
  },
];

export const MIX_MATCH_COMBOS: ComboCard[] = [
  {
    id: 'combo-1',
    title: 'Set Công Sở Thanh Lịch',
    itemsText: 'Blazer Dáng Suông + Áo Sơ Mi Lụa + Quần Âu Ống Rộng',
    priceText: 'Liên hệ tư vấn',
    image: '/images/products/combo-office.jpg',
    sku: 'SET-OFFICE',
  },
  {
    id: 'combo-2',
    title: 'Set Dạo Phố Dịu Dàng',
    itemsText: 'Áo Cardigan Len Mềm + Chân Váy Xếp Ly Midi',
    priceText: 'Liên hệ tư vấn',
    image: '/images/products/combo-casual.jpg',
    sku: 'SET-CASUAL',
  },
  {
    id: 'combo-3',
    title: 'Set Trẻ Trung Năng Động',
    itemsText: 'Đầm Trễ Vai Trắng Tinh Khôi + Phối Sneaker Hiện Đại',
    priceText: 'Liên hệ tư vấn',
    image: '/images/products/combo-sport.jpg',
    sku: 'SET-DAILY',
  },
  {
    id: 'combo-4',
    title: 'Set Dự Tiệc Sang Trọng',
    itemsText: 'Đầm Dự Tiệc Organza Tôn Dáng + Phụ Kiện Tinh Tế',
    priceText: 'Liên hệ tư vấn',
    image: '/images/products/combo-party.jpg',
    sku: 'SET-PARTY',
  },
];

export const FABRIC_TECH_CARDS: FabricCard[] = [
  {
    title: 'DẠ TWEED CAO CẤP',
    subtitle: 'Sợi dạ dệt nổi sang trọng, đứng phom chuẩn và giữ ấm dịu nhẹ',
    image: '/images/products/fabric-tweed.jpg',
  },
  {
    title: 'LỤA SATIN MỀM MỊN',
    subtitle: 'Bề mặt óng nhẹ, rũ tự nhiên thoáng mát và êm dịu trên làn da',
    image: '/images/products/fabric-silk.jpg',
  },
  {
    title: 'LEN DỆT KIM MỀM ẤM',
    subtitle: 'Co giãn nhẹ nhàng, không bai xù, thoải mái mặc suốt mùa thu đông',
    image: '/images/products/fabric-knit.jpg',
  },
  {
    title: 'VẢI KAKI & ÂU ĐỨNG PHOM',
    subtitle: 'Ít nhăn, tôn vòng eo và tạo dáng thon gọn thanh lịch cả ngày dài',
    image: '/images/products/fabric-denim.jpg',
  },
];

// 2 loại kích thước dành cho Thời trang nữ: Size Chữ & Size Số
export const LETTER_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Freesize'];
export const PANTS_NUMBER_SIZES = ['26', '27', '28', '29', '30', '31', '32'];
export const SHOE_NUMBER_SIZES = ['35', '36', '37', '38', '39', '40'];

export const SIZE_CHART = [
  { size: 'S', height: '1m50 - 1m58', weight: '40 - 46 kg', chest: '78 - 82 cm', waist: '60 - 64 cm' },
  { size: 'M', height: '1m55 - 1m63', weight: '47 - 52 kg', chest: '83 - 86 cm', waist: '65 - 68 cm' },
  { size: 'L', height: '1m58 - 1m66', weight: '53 - 58 kg', chest: '87 - 90 cm', waist: '69 - 73 cm' },
  { size: 'XL', height: '1m60 - 1m68', weight: '59 - 64 kg', chest: '91 - 94 cm', waist: '74 - 78 cm' },
  { size: 'XXL', height: '1m62 - 1m72', weight: '64 - 70 kg', chest: '95 - 98 cm', waist: '79 - 83 cm' },
];

export const NUMBER_SIZE_CHART = [
  { size: '26', waist: '60 - 63 cm', weight: '40 - 45 kg', height: '1m50 - 1m58', hip: '84 - 87 cm' },
  { size: '27', waist: '64 - 66 cm', weight: '45 - 49 kg', height: '1m53 - 1m61', hip: '87 - 90 cm' },
  { size: '28', waist: '67 - 69 cm', weight: '50 - 54 kg', height: '1m56 - 1m64', hip: '90 - 93 cm' },
  { size: '29', waist: '70 - 72 cm', weight: '54 - 58 kg', height: '1m58 - 1m66', hip: '93 - 96 cm' },
  { size: '30', waist: '73 - 75 cm', weight: '58 - 62 kg', height: '1m60 - 1m68', hip: '96 - 98 cm' },
  { size: '31', waist: '76 - 78 cm', weight: '62 - 66 kg', height: '1m62 - 1m70', hip: '98 - 101 cm' },
  { size: '32', waist: '79 - 82 cm', weight: '66 - 70 kg', height: '1m64 - 1m72', hip: '101 - 104 cm' },
];

export const CATEGORY_GROUPS = [
  { slug: 'ao-nu', label: 'Áo Nữ' },
  { slug: 'vay-dam', label: 'Váy & Đầm' },
  { slug: 'quan-nu', label: 'Quần Nữ' },
  { slug: 'phu-kien', label: 'Phụ kiện' },
  { slug: 'khac', label: 'Danh mục khác' },
];

export const PRESET_CATEGORY_BANNERS = [
  { label: 'Banner Công sở nữ', url: '/images/banners/hero-office.jpg' },
  { label: 'Banner Áo khoác nữ', url: '/images/banners/banner-outerwear.jpg' },
  { label: 'Banner Váy & Đầm', url: '/images/banners/banner-polo.jpg' },
  { label: 'Banner Thu Đông', url: '/images/banners/hero-jacket.jpg' },
  { label: 'Banner Thanh lịch', url: '/images/banners/hero-polo.jpg' },
];

export const DEFAULT_OUTERWEAR_BANNER: SectionBanner = {
  eyebrow: 'OUTERWEAR COLLECTION',
  title: 'ÁO KHOÁC THU ĐÔNG',
  subtitle: 'Áo khoác dạ cao cấp, Áo da sang chảnh & Cardigan len mềm mịn',
  to: '/collections/ao-khoac',
  image: '/images/banners/banner-outerwear.jpg',
};

export const DEFAULT_POLO_BANNER: SectionBanner = {
  eyebrow: 'ELEGANT & PARTY COLLECTION',
  title: 'VÁY ĐẦM & SƠ MI THANH LỊCH',
  subtitle: 'Chất liệu mềm rũ tự nhiên, tôn dáng dịu dàng từ công sở đến dự tiệc',
  to: '/collections/vay-dam',
  image: '/images/banners/banner-polo.jpg',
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
  showCombos: true,
  combos: MIX_MATCH_COMBOS,
  showFabrics: true,
  fabrics: FABRIC_TECH_CARDS,
};
