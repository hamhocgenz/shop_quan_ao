import type { CategoryInfo, Product } from '../types/product';

// Không tự động sinh danh mục hay sản phẩm mẫu trên Frontend.
// Toàn bộ dữ liệu sản phẩm và danh mục được đồng bộ trực tiếp từ SQLite qua API.
export const FALLBACK_CATEGORIES: CategoryInfo[] = [];

export const FALLBACK_PRODUCTS: Product[] = [];
