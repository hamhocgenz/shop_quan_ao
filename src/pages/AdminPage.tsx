import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  X,
  ArrowLeft,
  Package,
  CheckCircle2,
  AlertTriangle,
  Lock,
  LogOut,
  ImagePlus,
  LayoutGrid,
  List,
  BarChart3,
  Database,
  Download,
  FileUp,
  Copy,
  Menu,
  FolderTree,
  Ruler,
  LayoutTemplate,
  Save,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  Phone,
} from 'lucide-react';
import {
  bulkDeleteProductsApi,
  createCategoryApi,
  createProductApi,
  deleteCategoryApi,
  deleteProductApi,
  exportProductsApi,
  fetchAdminStats,
  fetchAuthMeApi,
  fetchCategories,
  fetchProducts,
  fetchSiteSettingsApi,
  importProductsApi,
  loginAdminApi,
  logoutAdminApi,
  resolveMediaUrl,
  toggleProductApi,
  UnauthorizedError,
  updateCategoryApi,
  updateProductApi,
  updateSiteSettingsApi,
  uploadImageApi,
  type ProductPayload,
} from '../lib/api';
import { formatVND } from '../lib/format';
import {
  CATEGORY_GROUPS,
  DEFAULT_SITE_SETTINGS,
  formatPhoneDisplay,
  LETTER_SIZES,
  PANTS_NUMBER_SIZES,
  PRESET_CATEGORY_BANNERS,
  sanitizePhoneDigits,
  SHOE_NUMBER_SIZES,
  SHOP_BRAND_TITLE,
} from '../config/shop';
import type {
  AdminStats,
  CategoryInfo,
  CategoryPayload,
  ComboCard,
  FabricCard,
  HeroSlide,
  Product,
  ProductColor,
  SectionBanner,
  SiteSettings,
  SizeType,
} from '../types/product';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useToast } from '../components/ToastProvider';
import { BrandLogo } from '../components/BrandLogo';
import { SeoHead } from '../components/SeoHead';

type AdminTab = 'products' | 'categories' | 'appearance' | 'analytics' | 'backup';

function buildEmptyProductForm(defaultCategory: string): ProductPayload {
  return {
    name: '',
    sku: '',
    category: defaultCategory,
    price: 399000,
    images: [],
    colors: [{ name: 'Đen', hex: '#141619', image: '' }],
    sizeType: 'letter',
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 30,
    soldCount: 0,
    isNew: true,
    isFeatured: false,
    active: true,
    description: '',
    specs: {
      technology: 'Băng Anh Comfort™',
      material: '',
      fit: 'Regular Fit',
      features: '',
      care: 'Giặt máy chế độ nhẹ dưới 30°C',
      origin: 'Việt Nam',
    },
  };
}

function buildEmptyCategoryForm(): CategoryPayload {
  return {
    name: '',
    slug: '',
    group: 'ao-nu',
    banner: '/images/banners/banner-outerwear.jpg',
    subtitle: '',
    sortOrder: 0,
  };
}

function formatSessionExpiry(iso?: string | null): string {
  if (!iso) return '30 ngày';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '30 ngày';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function AdminPage() {
  const { showToast } = useToast();
  const { settings: globalSettings, setSettings: setGlobalSettings, refreshSettings } = useSiteSettings();

  // Auth State
  const [authChecked, setAuthChecked] = useState(false);
  const [adminUser, setAdminUser] = useState<string | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard Layout & Data State
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    total: 0,
    active: 0,
    hidden: 0,
    lowStock: 0,
    dbEngine: 'SQLite (WAL)',
    mediaCount: 0,
    categories: [],
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterTag, setFilterTag] = useState('all');

  // Bulk Select Products
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Product Form Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductPayload>(() => buildEmptyProductForm('ao-khoac'));
  const [priceInput, setPriceInput] = useState('399000');
  const [stockInput, setStockInput] = useState('30');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [formError, setFormError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Product Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Category Form & Delete Modals
  const [catFormOpen, setCatFormOpen] = useState(false);
  const [editingCatSlug, setEditingCatSlug] = useState<string | null>(null);
  const [catForm, setCatForm] = useState<CategoryPayload>(() => buildEmptyCategoryForm());
  const [catFormError, setCatFormError] = useState('');
  const [catUploading, setCatUploading] = useState(false);
  const [catSaving, setCatSaving] = useState(false);
  const [deleteCatTarget, setDeleteCatTarget] = useState<CategoryInfo | null>(null);
  const [deletingCat, setDeletingCat] = useState(false);

  // Backup State
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  // Site Appearance & Contact Settings State
  const [siteForm, setSiteForm] = useState<SiteSettings>(globalSettings);
  const [siteSaving, setSiteSaving] = useState(false);
  const [siteUploadingKey, setSiteUploadingKey] = useState<string | null>(null);

  useEffect(() => {
    fetchAuthMeApi()
      .then((res) => {
        setAdminUser(res.username);
        setSessionExpiresAt(res.expiresAt || null);
      })
      .catch(() => {
        setAdminUser(null);
        setSessionExpiresAt(null);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  const handleUnauthorized = useCallback(() => {
    setAdminUser(null);
    setSessionExpiresAt(null);
    setFormOpen(false);
    setDeleteTarget(null);
    setCatFormOpen(false);
    setDeleteCatTarget(null);
    showToast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại', 'error');
  }, [showToast]);

  const loadData = useCallback(async () => {
    if (!adminUser) return;
    setLoading(true);
    try {
      const [prods, cats, st, liveSettings] = await Promise.all([
        fetchProducts({
          includeHidden: 'true',
          search: search.trim() || undefined,
          category: filterCategory !== 'all' ? filterCategory : undefined,
          tag: filterTag !== 'all' ? filterTag : undefined,
        }),
        fetchCategories(),
        fetchAdminStats(),
        fetchSiteSettingsApi().catch(() => null),
      ]);
      setProducts(prods);
      setCategories(cats);
      setStats(st);
      if (liveSettings) {
        setGlobalSettings(liveSettings);
        setSiteForm(liveSettings);
      }
      setSelectedIds((prev) => prev.filter((id) => prods.some((p) => p.id === id)));
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        handleUnauthorized();
      } else {
        showToast(err instanceof Error ? err.message : 'Lỗi tải dữ liệu quản trị', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [adminUser, search, filterCategory, filterTag, handleUnauthorized, setGlobalSettings, showToast]);

  useEffect(() => {
    if (adminUser) {
      loadData();
    }
  }, [adminUser, loadData]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginUsername.trim() || !loginPassword) {
      setLoginError('Vui lòng nhập đầy đủ tài khoản và mật khẩu');
      return;
    }
    setLoggingIn(true);
    try {
      const res = await loginAdminApi(loginUsername.trim(), loginPassword);
      setAdminUser(res.username);
      setSessionExpiresAt(res.expiresAt || null);
      setLoginPassword('');
      showToast('Đăng nhập quản trị thành công (duy trì 30 ngày)!');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdminApi().catch(() => {});
    setAdminUser(null);
    setSessionExpiresAt(null);
    showToast('Đã đăng xuất');
  };

  // --- Product Handlers ---
  const openAddModal = () => {
    setEditingId(null);
    setForm(buildEmptyProductForm(categories[0]?.slug || ''));
    setPriceInput('399000');
    setStockInput('30');
    setImageUrlInput('');
    setCustomSizeInput('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      price: product.price,
      images: [...product.images],
      colors: product.colors.map((c) => ({ ...c })),
      sizeType: product.sizeType === 'number' ? 'number' : 'letter',
      sizes: [...product.sizes],
      stock: product.stock,
      soldCount: product.soldCount,
      isNew: product.isNew,
      isFeatured: product.isFeatured,
      active: product.active,
      description: product.description,
      specs: { ...product.specs },
    });
    setPriceInput(String(product.price));
    setStockInput(String(product.stock));
    setImageUrlInput('');
    setCustomSizeInput('');
    setFormError('');
    setFormOpen(true);
  };

  const handleDuplicate = (product: Product) => {
    setEditingId(null);
    setForm({
      name: `${product.name} (Bản sao)`,
      sku: `${product.sku}-COPY`,
      category: product.category,
      price: product.price,
      images: [...product.images],
      colors: product.colors.map((c) => ({ ...c })),
      sizeType: product.sizeType === 'number' ? 'number' : 'letter',
      sizes: [...product.sizes],
      stock: product.stock,
      soldCount: 0,
      isNew: true,
      isFeatured: product.isFeatured,
      active: true,
      description: product.description,
      specs: { ...product.specs },
    });
    setPriceInput(String(product.price));
    setStockInput(String(product.stock));
    setImageUrlInput('');
    setCustomSizeInput('');
    setFormError('');
    setFormOpen(true);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setFormError('');
    try {
      const urls: string[] = [];
      for (const file of files) {
        const url = await uploadImageApi(file);
        urls.push(url);
      }
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...urls],
        colors: prev.colors.map((c) => ({
          ...c,
          image: c.image || urls[0],
        })),
      }));
      showToast(`Đã tải lên ${urls.length} ảnh vào SQLite!`);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        handleUnauthorized();
      } else {
        showToast(err instanceof Error ? err.message : 'Tải ảnh thất bại', 'error');
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setFormError('');
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, trimmed],
      colors: prev.colors.map((c) => ({
        ...c,
        image: c.image || trimmed,
      })),
    }));
    setImageUrlInput('');
  };

  const handleSetMainImage = (idx: number) => {
    setForm((prev) => {
      const next = [...prev.images];
      const [chosen] = next.splice(idx, 1);
      return { ...prev, images: [chosen, ...next] };
    });
  };

  const handleRemoveImage = (idx: number) => {
    setForm((prev) => {
      const removedUrl = prev.images[idx];
      const nextImages = prev.images.filter((_, i) => i !== idx);
      const fallbackImg = nextImages[0] || '';
      return {
        ...prev,
        images: nextImages,
        colors: prev.colors.map((c) =>
          c.image === removedUrl ? { ...c, image: fallbackImg } : c
        ),
      };
    });
  };

  const switchSizeType = (nextType: SizeType) => {
    setForm((prev) => {
      if (prev.sizeType === nextType) return prev;
      const defaultSizes = nextType === 'number' ? ['26', '27', '28', '29', '30'] : ['S', 'M', 'L', 'XL'];
      return {
        ...prev,
        sizeType: nextType,
        sizes: defaultSizes,
      };
    });
  };

  const toggleSize = (sz: string) => {
    setForm((prev) => {
      const exists = prev.sizes.includes(sz);
      const next = exists ? prev.sizes.filter((s) => s !== sz) : [...prev.sizes, sz];
      return { ...prev, sizes: next.length > 0 ? next : [sz] };
    });
  };

  const handleAddCustomSize = () => {
    const trimmed = customSizeInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.includes(trimmed) ? prev.sizes : [...prev.sizes, trimmed],
    }));
    setCustomSizeInput('');
  };

  const addColorRow = () => {
    setForm((prev) => ({
      ...prev,
      colors: [
        ...prev.colors,
        { name: 'Màu mới', hex: '#141619', image: prev.images[0] || '' },
      ],
    }));
  };

  const updateColorRow = (idx: number, patch: Partial<ProductColor>) => {
    setForm((prev) => ({
      ...prev,
      colors: prev.colors.map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  };

  const removeColorRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const parsedPrice = Number(priceInput);
    const parsedStock = Math.max(0, Number(stockInput) || 0);

    if (!form.name.trim() || !form.sku.trim()) {
      setFormError('Vui lòng nhập Tên sản phẩm và Mã SKU.');
      return;
    }
    if (!form.category.trim()) {
      setFormError('Vui lòng tạo ít nhất 1 danh mục ở mục Quản lý danh mục trước khi thêm sản phẩm.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Giá bán phải là số dương hợp lệ.');
      return;
    }
    if (form.images.length === 0) {
      setFormError('Vui lòng tải lên hoặc dán ít nhất 1 hình ảnh sản phẩm.');
      return;
    }

    setSaving(true);
    try {
      const payload: ProductPayload = {
        ...form,
        price: parsedPrice,
        stock: parsedStock,
      };
      if (editingId) {
        await updateProductApi(editingId, payload);
        showToast('Đã cập nhật sản phẩm thành công!');
      } else {
        await createProductApi(payload);
        showToast('Đã thêm sản phẩm mới thành công!');
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        handleUnauthorized();
      } else {
        const msg = err instanceof Error ? err.message : 'Lưu sản phẩm thất bại';
        setFormError(msg);
        showToast(msg, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (product: Product) => {
    try {
      await toggleProductApi(product.id);
      showToast(product.active ? 'Đã ẩn sản phẩm khỏi cửa hàng' : 'Đã bật hiển thị sản phẩm');
      await loadData();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        handleUnauthorized();
      } else {
        showToast(err instanceof Error ? err.message : 'Thao tác thất bại', 'error');
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProductApi(deleteTarget.id);
      showToast(`Đã xóa sản phẩm "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        handleUnauthorized();
      } else {
        showToast(err instanceof Error ? err.message : 'Xóa sản phẩm thất bại', 'error');
      }
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length && products.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleting(true);
    try {
      const deletedCount = await bulkDeleteProductsApi(selectedIds);
      showToast(`Đã xóa ${deletedCount} sản phẩm đã chọn`);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      await loadData();
    } catch (err) {
      if (err instanceof UnauthorizedError) handleUnauthorized();
      else showToast(err instanceof Error ? err.message : 'Xóa hàng loạt thất bại', 'error');
    } finally {
      setBulkDeleting(false);
    }
  };

  // --- Category Handlers ---
  const openAddCategoryModal = () => {
    setEditingCatSlug(null);
    setCatForm(buildEmptyCategoryForm());
    setCatFormError('');
    setCatFormOpen(true);
  };

  const openEditCategoryModal = (cat: CategoryInfo) => {
    setEditingCatSlug(cat.slug);
    setCatForm({
      name: cat.name,
      slug: cat.slug,
      group: cat.group || 'khac',
      banner: cat.banner || '/images/banners/hero-office.jpg',
      subtitle: cat.subtitle || '',
      sortOrder: cat.sortOrder || 0,
    });
    setCatFormError('');
    setCatFormOpen(true);
  };

  const handleUploadCategoryBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCatUploading(true);
    try {
      const url = await uploadImageApi(file);
      setCatForm((prev) => ({ ...prev, banner: url }));
      showToast('Tải ảnh banner danh mục thành công!');
    } catch (err) {
      if (err instanceof UnauthorizedError) handleUnauthorized();
      else showToast(err instanceof Error ? err.message : 'Tải ảnh thất bại', 'error');
    } finally {
      setCatUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatFormError('');
    if (!catForm.name.trim()) {
      setCatFormError('Tên danh mục không được để trống.');
      return;
    }
    setCatSaving(true);
    try {
      if (editingCatSlug) {
        await updateCategoryApi(editingCatSlug, catForm);
        showToast('Đã cập nhật danh mục thành công!');
      } else {
        await createCategoryApi(catForm);
        showToast('Đã thêm danh mục mới thành công!');
      }
      setCatFormOpen(false);
      await loadData();
    } catch (err) {
      if (err instanceof UnauthorizedError) handleUnauthorized();
      else {
        const msg = err instanceof Error ? err.message : 'Lưu danh mục thất bại';
        setCatFormError(msg);
        showToast(msg, 'error');
      }
    } finally {
      setCatSaving(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deleteCatTarget) return;
    setDeletingCat(true);
    try {
      await deleteCategoryApi(deleteCatTarget.slug);
      showToast(`Đã xóa danh mục "${deleteCatTarget.name}"`);
      if (filterCategory === deleteCatTarget.slug) setFilterCategory('all');
      setDeleteCatTarget(null);
      await loadData();
    } catch (err) {
      if (err instanceof UnauthorizedError) handleUnauthorized();
      else showToast(err instanceof Error ? err.message : 'Xóa danh mục thất bại', 'error');
    } finally {
      setDeletingCat(false);
    }
  };

  // --- Backup Handlers ---
  const handleExportJson = async () => {
    setExporting(true);
    try {
      const payload = await exportProductsApi();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `banganhstore-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Đã xuất sao lưu ${payload.total} sản phẩm!`);
    } catch (err) {
      if (err instanceof UnauthorizedError) handleUnauthorized();
      else showToast(err instanceof Error ? err.message : 'Xuất dữ liệu thất bại', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed.products;
      const catsList = Array.isArray(parsed?.categories) ? parsed.categories : undefined;
      if (!Array.isArray(list) || list.length === 0) {
        throw new Error('Tệp sao lưu không chứa danh sách sản phẩm hợp lệ');
      }
      const res = await importProductsApi(
        list,
        catsList,
        parsed?.settings as SiteSettings | undefined
      );
      showToast(`Đã khôi phục ${res.imported} sản phẩm vào SQLite!`);
      await Promise.all([loadData(), refreshSettings()]);
    } catch (err) {
      if (err instanceof UnauthorizedError) handleUnauthorized();
      else showToast(err instanceof Error ? err.message : 'Khôi phục thất bại', 'error');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  // --- Site Appearance & Contact Settings Handlers ---
  const handleAutoFormatPhone = () => {
    const digits = sanitizePhoneDigits(siteForm.phone);
    setSiteForm((prev) => ({
      ...prev,
      phone: digits,
      phoneDisplay: formatPhoneDisplay(digits),
      zaloUrl: `https://zalo.me/${digits}`,
    }));
    showToast('Đã tự động điền định dạng hiển thị & link Zalo theo SĐT!');
  };

  const handleUploadSiteImage = async (
    targetKey: string,
    onDone: (url: string) => void,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSiteUploadingKey(targetKey);
    try {
      const url = await uploadImageApi(file);
      onDone(url);
      showToast('Đã tải ảnh banner lên SQLite!');
    } catch (err) {
      if (err instanceof UnauthorizedError) handleUnauthorized();
      else showToast(err instanceof Error ? err.message : 'Tải ảnh thất bại', 'error');
    } finally {
      setSiteUploadingKey(null);
      e.target.value = '';
    }
  };

  const updateHeroSlide = (idx: number, patch: Partial<HeroSlide>) => {
    setSiteForm((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const addHeroSlide = () => {
    setSiteForm((prev) => ({
      ...prev,
      heroSlides: [
        ...prev.heroSlides,
        {
          id: `slide-${Date.now()}`,
          eyebrow: 'BĂNG ANH STORE · NEW COLLECTION',
          title: 'BỘ SƯU TẬP MỚI',
          subtitle: 'Thiết kế tinh tế, phom dáng chuẩn người Việt',
          ctaLabel: 'XEM NGAY',
          ctaTo: '/collections/all',
          image: '/images/banners/hero-office.jpg',
        },
      ],
    }));
  };

  const moveHeroSlide = (idx: number, dir: -1 | 1) => {
    setSiteForm((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.heroSlides.length) return prev;
      const arr = [...prev.heroSlides];
      const [item] = arr.splice(idx, 1);
      arr.splice(nextIdx, 0, item);
      return { ...prev, heroSlides: arr };
    });
  };

  const removeHeroSlide = (idx: number) => {
    if (siteForm.heroSlides.length <= 1) {
      showToast('Cần giữ lại ít nhất 1 slide đầu trang', 'error');
      return;
    }
    setSiteForm((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.filter((_, i) => i !== idx),
    }));
  };

  const updateSectionBannerField = (
    key: 'outerwearBanner' | 'poloBanner',
    patch: Partial<SectionBanner>
  ) => {
    setSiteForm((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
  };

  const updateComboCard = (idx: number, patch: Partial<ComboCard>) => {
    setSiteForm((prev) => ({
      ...prev,
      combos: (prev.combos || []).map((c, i) => (i === idx ? { ...c, ...patch } : c)),
    }));
  };

  const addComboCard = () => {
    setSiteForm((prev) => ({
      ...prev,
      showCombos: true,
      combos: [
        ...(prev.combos || []),
        {
          id: `combo-${Date.now()}`,
          title: 'Set Đồ Mới',
          itemsText: 'Mô tả các sản phẩm trong set phối đồ',
          priceText: 'Liên hệ tư vấn',
          image: '/images/products/combo-office.jpg',
          sku: `SET-${(prev.combos?.length || 0) + 1}`,
        },
      ],
    }));
  };

  const removeComboCard = (idx: number) => {
    setSiteForm((prev) => ({
      ...prev,
      combos: (prev.combos || []).filter((_, i) => i !== idx),
    }));
  };

  const updateFabricCard = (idx: number, patch: Partial<FabricCard>) => {
    setSiteForm((prev) => ({
      ...prev,
      fabrics: (prev.fabrics || []).map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    }));
  };

  const addFabricCard = () => {
    setSiteForm((prev) => ({
      ...prev,
      showFabrics: true,
      fabrics: [
        ...(prev.fabrics || []),
        {
          title: 'CHẤT LIỆU CAO CẤP',
          subtitle: 'Mềm mịn, giữ phom đẹp và thoáng mát suốt cả ngày',
          image: '/images/products/fabric-tweed.jpg',
        },
      ],
    }));
  };

  const removeFabricCard = (idx: number) => {
    setSiteForm((prev) => ({
      ...prev,
      fabrics: (prev.fabrics || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSaveSiteSettings = async () => {
    setSiteSaving(true);
    try {
      const saved = await updateSiteSettingsApi(siteForm);
      setSiteForm(saved);
      setGlobalSettings(saved);
      showToast('Đã lưu giao diện & hotline — Hiển thị ngay trên website!');
    } catch (err) {
      if (err instanceof UnauthorizedError) handleUnauthorized();
      else showToast(err instanceof Error ? err.message : 'Lưu cấu hình thất bại', 'error');
    } finally {
      setSiteSaving(false);
    }
  };

  const handleResetDefaultSiteSettings = () => {
    setSiteForm(DEFAULT_SITE_SETTINGS);
    showToast('Đã nạp lại mẫu mặc định — Bấm "Lưu giao diện & liên hệ" để áp dụng');
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9]">
        <SeoHead
          title="Quản trị — Băng Anh Store"
          description="Khu vực quản trị nội bộ Băng Anh Store"
          canonicalPath="/admin"
          noIndex
        />
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-[#141619] border-t-transparent" />
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#141619] px-4 py-10">
        <SeoHead
          title="Đăng nhập Quản trị — Băng Anh Store"
          description="Cổng đăng nhập quản trị Băng Anh Store"
          canonicalPath="/admin"
          noIndex
        />
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-7 sm:p-8 shadow-2xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <BrandLogo variant="stacked" theme="light" />
            <h1 className="mt-4 text-xl font-extrabold text-[#111827]">
              Đăng nhập Quản trị Sản phẩm
            </h1>
            <p className="mt-1 text-xs text-[#6B7280]">
              Khu vực nội bộ — Vui lòng đăng nhập bằng tài khoản quản trị viên
            </p>
          </div>

          {loginError && (
            <div className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#B4392F]">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-username" className="mb-1.5 block text-xs font-bold text-[#374151]">
                Tài khoản
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Nhập tên tài khoản"
                  className="h-11 w-full rounded-xl border border-[#E5E7EB] pl-10 pr-3.5 text-sm text-[#111827] focus:border-[#141619] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-xs font-bold text-[#374151]">
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="h-11 w-full rounded-xl border border-[#E5E7EB] pl-3.5 pr-11 text-sm text-[#111827] focus:border-[#141619] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Hiện/ẩn mật khẩu"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="h-11 w-full rounded-xl bg-[#141619] text-sm font-bold text-white hover:bg-[#B4392F] disabled:opacity-60 transition cursor-pointer"
            >
              {loggingIn ? 'Đang xác thực...' : 'Đăng nhập'}
            </button>
            <p className="text-center text-[11px] text-[#6B7280]">
              Phiên đăng nhập JWT tự động duy trì trong 30 ngày
            </p>
          </form>

          <div className="mt-6 border-t border-[#F3F4F6] pt-4 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#111827]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Quay lại cửa hàng {SHOP_BRAND_TITLE}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const maxCatCount = Math.max(1, ...(stats.categories || []).map((c) => c.count));

  const sidebarMenu = (
    <div className="flex h-full flex-col justify-between bg-[#141619] p-5 text-white">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo variant="horizontal" theme="dark" />
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1 text-white/70 hover:bg-white/10 lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('products');
              setMobileNavOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
              activeTab === 'products'
                ? 'bg-[#C8963E] text-[#141619]'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Quản lý sản phẩm</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('categories');
              setMobileNavOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
              activeTab === 'categories'
                ? 'bg-[#C8963E] text-[#141619]'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            <FolderTree className="h-4 w-4" />
            <span>Quản lý danh mục</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('appearance');
              setMobileNavOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
              activeTab === 'appearance'
                ? 'bg-[#C8963E] text-[#141619]'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            <LayoutTemplate className="h-4 w-4" />
            <span>Giao diện & Liên hệ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('analytics');
              setMobileNavOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-[#C8963E] text-[#141619]'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Thống kê & Tồn kho</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('backup');
              setMobileNavOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
              activeTab === 'backup'
                ? 'bg-[#C8963E] text-[#141619]'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Database className="h-4 w-4" />
            <span>Sao lưu & Hệ thống</span>
          </button>
        </nav>
      </div>

      <div className="space-y-2.5 border-t border-white/10 pt-4">
        <div className="rounded-xl bg-white/5 px-3 py-2.5">
          <p className="text-[11px] text-white/55">Đang đăng nhập</p>
          <p className="text-sm font-bold text-[#E4B65E]">{adminUser}</p>
          <p className="mt-1 text-[10px] text-white/50">
            Hạn phiên JWT: {formatSessionExpiry(sessionExpiresAt)} (30 ngày)
          </p>
        </div>

        <Link
          to="/"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/85 hover:bg-white/10 transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Xem cửa hàng</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-[#B4392F] transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F6F8]">
      <SeoHead
        title="Quản trị Sản phẩm — Băng Anh Store"
        description="Bảng điều khiển quản trị sản phẩm và danh mục Băng Anh Store"
        canonicalPath="/admin"
        noIndex
      />

      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarMenu}</aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 h-full w-64">{sidebarMenu}</aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2.5 border-b border-[#E5E7EB] bg-white px-4 sm:px-8">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở thanh điều hướng"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#111827] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-extrabold text-[#111827]">
                {activeTab === 'products'
                  ? 'Quản lý sản phẩm'
                  : activeTab === 'categories'
                    ? 'Quản lý danh mục'
                    : activeTab === 'appearance'
                      ? 'Giao diện & Liên hệ'
                      : activeTab === 'analytics'
                        ? 'Thống kê & Tồn kho'
                        : 'Sao lưu SQLite & Hệ thống'}
              </h1>
              <p className="hidden sm:block text-xs text-[#6B7280]">
                {stats.dbEngine || 'SQLite'} · {stats.total} sản phẩm · {categories.length} danh mục
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === 'appearance' ? (
              <button
                type="button"
                disabled={siteSaving}
                onClick={handleSaveSiteSettings}
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#16A34A] px-3.5 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#15803D] disabled:opacity-60 transition cursor-pointer"
              >
                <Save className="h-4 w-4 shrink-0" />
                <span>{siteSaving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
              </button>
            ) : activeTab === 'categories' ? (
              <button
                type="button"
                onClick={openAddCategoryModal}
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#B4392F] px-3.5 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#9C2E25] transition cursor-pointer"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">Thêm mới</span>
                <span className="hidden sm:inline">Thêm danh mục mới</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#B4392F] px-3.5 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-[#9C2E25] transition cursor-pointer"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">Thêm mới</span>
                <span className="hidden sm:inline">Thêm sản phẩm mới</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 space-y-6">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
                <span>Tổng sản phẩm</span>
                <Package className="h-4 w-4 text-[#141619]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#111827]">{stats.total}</p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
                <span>Tổng danh mục</span>
                <FolderTree className="h-4 w-4 text-[#C8963E]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#111827]">{categories.length}</p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
                <span>Đang hiển thị</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-emerald-700">{stats.active}</p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#6B7280]">
                <span>Sắp hết hàng (≤20)</span>
                <AlertTriangle className="h-4 w-4 text-[#C8963E]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#9A6E24]">{stats.lowStock}</p>
            </div>
          </div>

          {activeTab === 'products' && (
            <>
              {/* Toolbar */}
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] pl-9 pr-4 text-sm text-[#111827] focus:border-[#141619] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBulkDeleteOpen(true)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#B4392F] px-3.5 text-xs font-bold text-white hover:bg-[#9C2E25] transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Xóa đã chọn ({selectedIds.length})</span>
                    </button>
                  )}

                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="select-field h-10 rounded-xl border border-[#E5E7EB] bg-white pl-3 text-xs sm:text-sm font-medium text-[#111827] focus:border-[#141619] focus:outline-none"
                  >
                    <option value="all">Tất cả danh mục</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterTag}
                    onChange={(e) => setFilterTag(e.target.value)}
                    className="select-field h-10 rounded-xl border border-[#E5E7EB] bg-white pl-3 text-xs sm:text-sm font-medium text-[#111827] focus:border-[#141619] focus:outline-none"
                  >
                    <option value="all">Mọi trạng thái</option>
                    <option value="new">Hàng mới</option>
                    <option value="featured">Nổi bật</option>
                    <option value="hidden">Đang ẩn</option>
                  </select>

                  <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      title="Xem dạng bảng"
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        viewMode === 'table' ? 'bg-[#141619] text-white' : 'text-[#6B7280]'
                      }`}
                    >
                      <List className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      title="Xem dạng lưới ảnh"
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        viewMode === 'grid' ? 'bg-[#141619] text-white' : 'text-[#6B7280]'
                      }`}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white py-14 text-center text-sm text-[#6B7280]">
                  Đang tải dữ liệu từ SQLite...
                </div>
              ) : products.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white py-14 text-center text-sm text-[#6B7280]">
                  Chưa có sản phẩm phù hợp với bộ lọc hiện tại.
                </div>
              ) : viewMode === 'table' ? (
                <>
                  {/* Mobile Product Card List (zero horizontal clipping on phones) */}
                  <div className="space-y-3 md:hidden">
                    {products.map((p) => {
                      const catName =
                        categories.find((c) => c.slug === p.category)?.name || p.category;
                      const isChecked = selectedIds.includes(p.id);
                      return (
                        <div
                          key={p.id}
                          className={`rounded-2xl border p-3.5 shadow-2xs transition ${
                            isChecked
                              ? 'border-[#C8963E] bg-[#FFFBF2]'
                              : 'border-[#E5E7EB] bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              aria-label={`Chọn ${p.name}`}
                              checked={isChecked}
                              onChange={() => toggleSelectRow(p.id)}
                              className="mt-1 h-4 w-4 shrink-0 rounded accent-[#141619] cursor-pointer"
                            />
                            {p.images[0] ? (
                              <img
                                src={resolveMediaUrl(p.images[0])}
                                alt={p.name}
                                className="h-20 w-16 shrink-0 rounded-lg object-cover object-top bg-[#EDEEF0]"
                              />
                            ) : (
                              <div className="h-20 w-16 shrink-0 rounded-lg bg-[#EDEEF0]" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono-code rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#374151]">
                                  {p.sku}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    p.active
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-[#F3F4F6] text-[#6B7280]'
                                  }`}
                                >
                                  {p.active ? 'Hiển thị' : 'Đang ẩn'}
                                </span>
                              </div>
                              <p className="mt-1 line-clamp-2 text-sm font-bold text-[#111827]">
                                {p.name}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-extrabold text-[#111827]">
                                  {formatVND(p.price)}
                                </span>
                                <span className="text-[#6B7280]">· {catName}</span>
                                <span className="text-[#6B7280]">· Kho: {p.stock}</span>
                              </div>
                              <p className="mt-1 text-[11px] text-[#6B7280]">
                                {p.sizeType === 'number' ? 'Size Số' : 'Size Chữ'}:{' '}
                                {p.sizes.join(', ')}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F3F4F6] pt-2.5">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(p)}
                              className="h-9 rounded-lg border border-[#E5E7EB] px-2.5 text-xs font-semibold text-[#374151] cursor-pointer"
                            >
                              {p.active ? 'Ẩn' : 'Hiện'}
                            </button>
                            <div className="flex items-center gap-1.5">
                              <Link
                                to={`/products/${p.slug}`}
                                target="_blank"
                                aria-label="Xem trên web"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#374151]"
                              >
                                <Eye className="h-4 w-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#141619] px-3 text-xs font-bold text-white cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Sửa</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(p)}
                                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-bold text-[#B4392F] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Xóa</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Product Table */}
                  <div className="hidden md:block overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                        <tr>
                          <th className="px-4 py-3.5 w-10">
                            <input
                              type="checkbox"
                              aria-label="Chọn tất cả sản phẩm"
                              checked={products.length > 0 && selectedIds.length === products.length}
                              onChange={toggleSelectAll}
                              className="h-4 w-4 rounded accent-[#141619] cursor-pointer"
                            />
                          </th>
                          <th className="px-4 py-3.5">Sản phẩm</th>
                          <th className="px-4 py-3.5">Danh mục</th>
                          <th className="px-4 py-3.5">Giá bán</th>
                          <th className="px-4 py-3.5">Kích thước & Màu</th>
                          <th className="px-4 py-3.5">Kho</th>
                          <th className="px-4 py-3.5">Hiển thị</th>
                          <th className="px-4 py-3.5 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F4F6]">
                        {products.map((p) => {
                          const catName =
                            categories.find((c) => c.slug === p.category)?.name || p.category;
                          const isChecked = selectedIds.includes(p.id);
                          return (
                            <tr
                              key={p.id}
                              className={`transition ${
                                isChecked ? 'bg-[#FFFBF2]' : 'hover:bg-[#FAFAFA]'
                              }`}
                            >
                              <td className="px-4 py-3">
                                <input
                                  type="checkbox"
                                  aria-label={`Chọn ${p.name}`}
                                  checked={isChecked}
                                  onChange={() => toggleSelectRow(p.id)}
                                  className="h-4 w-4 rounded accent-[#141619] cursor-pointer"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  {p.images[0] ? (
                                    <img
                                      src={resolveMediaUrl(p.images[0])}
                                      alt={p.name}
                                      className="h-14 w-11 shrink-0 rounded-lg object-cover bg-[#EDEEF0]"
                                    />
                                  ) : (
                                    <div className="h-14 w-11 shrink-0 rounded-lg bg-[#EDEEF0]" />
                                  )}
                                  <div className="min-w-[180px] max-w-[290px]">
                                    <p className="font-semibold text-[#111827] line-clamp-2 leading-snug">
                                      {p.name}
                                    </p>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                                      <span className="font-mono-code rounded bg-[#F3F4F6] px-1.5 py-0.5 font-semibold text-[#374151]">
                                        {p.sku}
                                      </span>
                                      {p.isNew && (
                                        <span className="rounded bg-[#FFFBF2] px-1.5 py-0.5 font-bold text-[#9A6E24]">
                                          Mới
                                        </span>
                                      )}
                                      {p.isFeatured && (
                                        <span className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-bold text-[#141619]">
                                          Nổi bật
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-[#374151]">
                                {catName}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap font-bold text-[#111827]">
                                {formatVND(p.price)}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                      p.sizeType === 'number'
                                        ? 'bg-sky-50 text-sky-700'
                                        : 'bg-[#F3F4F6] text-[#374151]'
                                    }`}
                                  >
                                    {p.sizeType === 'number' ? 'Size Số' : 'Size Chữ'}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {p.colors.slice(0, 4).map((c, idx) => (
                                      <span
                                        key={idx}
                                        title={c.name}
                                        className="h-3 w-3 rounded-full border border-black/20"
                                        style={{ backgroundColor: c.hex }}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <p className="mt-1 text-[11px] text-[#6B7280]">
                                  {p.sizes.join(', ')}
                                </p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                    p.stock <= 20
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-50 text-emerald-700'
                                  }`}
                                >
                                  {p.stock}
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleToggleActive(p)}
                                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition cursor-pointer ${
                                    p.active ? 'bg-emerald-600' : 'bg-[#D1D5DB]'
                                  }`}
                                  aria-label="Bật tắt hiển thị"
                                >
                                  <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                                      p.active ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <Link
                                    to={`/products/${p.slug}`}
                                    target="_blank"
                                    title="Xem trên web"
                                    className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#374151] hover:bg-[#F3F4F6]"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicate(p)}
                                    title="Nhân bản sản phẩm"
                                    className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                                  >
                                    <Copy className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(p)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#141619] hover:text-white transition cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                    <span>Sửa</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(p)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-xs font-semibold text-[#B4392F] hover:bg-[#B4392F] hover:text-white transition cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Xóa</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xs"
                    >
                      <div className="relative aspect-[3/4] bg-[#EDEEF0]">
                        {p.images[0] && (
                          <img
                            src={resolveMediaUrl(p.images[0])}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <span
                          className={`absolute left-2.5 top-2.5 rounded px-2 py-0.5 text-[10px] font-bold ${
                            p.active ? 'bg-emerald-600 text-white' : 'bg-[#6B7280] text-white'
                          }`}
                        >
                          {p.active ? 'Hiển thị' : 'Đang ẩn'}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3.5">
                        <div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono-code text-[#6B7280]">{p.sku}</span>
                            <span className="font-semibold text-[#6B7280]">
                              {p.sizeType === 'number' ? 'Size Số' : 'Size Chữ'}
                            </span>
                          </div>
                          <h3 className="mt-0.5 line-clamp-2 text-sm font-bold text-[#111827]">
                            {p.name}
                          </h3>
                          <p className="mt-1 text-sm font-extrabold text-[#111827]">
                            {formatVND(p.price)}
                          </p>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F3F4F6] pt-2.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="flex-1 rounded-lg bg-[#141619] py-1.5 text-xs font-bold text-white hover:bg-[#374151] cursor-pointer"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#B4392F] hover:bg-[#B4392F] hover:text-white cursor-pointer"
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* TAB: Category Management (Add / Edit / Delete) */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 shadow-2xs">
                <div>
                  <h2 className="text-base font-bold text-[#111827]">
                    Danh sách danh mục sản phẩm ({categories.length})
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Thêm, sửa hoặc xóa danh mục — Thay đổi được đồng bộ trực tiếp lên thanh menu & trang chủ cửa hàng.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCategoryModal}
                  className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#141619] px-4 text-xs font-bold text-white hover:bg-[#B4392F] transition cursor-pointer shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Thêm danh mục mới</span>
                </button>
              </div>

              {categories.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E7EB] bg-white py-14 px-4 text-center space-y-3">
                  <p className="text-sm font-bold text-[#111827]">Chưa có danh mục sản phẩm nào</p>
                  <p className="text-xs text-[#6B7280]">
                    Bấm nút "Thêm danh mục mới" để tạo danh mục cho cửa hàng thời trang nữ của bạn.
                  </p>
                  <button
                    type="button"
                    onClick={openAddCategoryModal}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#B4392F] px-4 text-xs font-bold text-white hover:bg-[#9C2E25] transition cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Thêm danh mục mới</span>
                  </button>
                </div>
              ) : (
              <>
              {/* Mobile Category Card List */}
              <div className="space-y-3 md:hidden">
                {categories.map((cat) => {
                  const groupLabel =
                    CATEGORY_GROUPS.find((g) => g.slug === cat.group)?.label || cat.group;
                  return (
                    <div
                      key={cat.slug}
                      className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-2xs space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={resolveMediaUrl(cat.banner)}
                          alt={cat.name}
                          className="h-14 w-20 shrink-0 rounded-lg object-cover object-[center_20%] bg-[#EDEEF0]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-bold text-[#111827]">{cat.name}</p>
                            <span className="shrink-0 rounded-full bg-[#F4ECDF] px-2 py-0.5 text-[10px] font-bold text-[#111827]">
                              {groupLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-[#6B7280]">{cat.subtitle}</p>
                          <div className="mt-1.5 flex items-center justify-between text-[11px]">
                            <span className="font-mono-code text-[#4B5563]">/collections/{cat.slug}</span>
                            <span className="font-bold text-[#111827]">{cat.productCount ?? 0} sp</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 border-t border-[#F3F4F6] pt-2.5">
                        <Link
                          to={`/collections/${cat.slug}`}
                          target="_blank"
                          aria-label="Xem trên web"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#374151]"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditCategoryModal(cat)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#141619] px-3 text-xs font-bold text-white cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCatTarget(cat)}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-bold text-[#B4392F] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Category Table */}
              <div className="hidden md:block overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                      <tr>
                        <th className="px-4 py-3.5">Danh mục</th>
                        <th className="px-4 py-3.5">Slug URL</th>
                        <th className="px-4 py-3.5">Nhóm</th>
                        <th className="px-4 py-3.5">Số sản phẩm</th>
                        <th className="px-4 py-3.5 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {categories.map((cat) => {
                        const groupLabel =
                          CATEGORY_GROUPS.find((g) => g.slug === cat.group)?.label || cat.group;
                        return (
                          <tr key={cat.slug} className="hover:bg-[#FAFAFA] transition">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={resolveMediaUrl(cat.banner)}
                                  alt={cat.name}
                                  className="h-12 w-20 shrink-0 rounded-lg object-cover bg-[#EDEEF0]"
                                />
                                <div>
                                  <p className="font-bold text-[#111827]">{cat.name}</p>
                                  <p className="text-xs text-[#6B7280] line-clamp-1">
                                    {cat.subtitle}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono-code text-xs text-[#4B5563]">
                              /collections/{cat.slug}
                            </td>
                            <td className="px-4 py-3">
                              <span className="rounded-full bg-[#F4ECDF] px-2.5 py-1 text-xs font-semibold text-[#111827]">
                                {groupLabel}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-bold text-[#111827]">
                              {cat.productCount ?? 0} sản phẩm
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Link
                                  to={`/collections/${cat.slug}`}
                                  target="_blank"
                                  title="Xem trên web"
                                  className="rounded-lg border border-[#E5E7EB] p-1.5 text-[#374151] hover:bg-[#F3F4F6]"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => openEditCategoryModal(cat)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#141619] hover:text-white transition cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  <span>Sửa</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteCatTarget(cat)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-xs font-semibold text-[#B4392F] hover:bg-[#B4392F] hover:text-white transition cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Xóa</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              </>
              )}
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* 1. Hotline, Zalo, Facebook & Marquee Announcements */}
              <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A]/10 text-[#16A34A]">
                      <Phone className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#111827]">
                        Hotline, Zalo, Facebook & Thông báo đầu trang
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        Thay đổi sẽ tự động cập nhật đồng bộ toàn bộ Header, Hero, Trang sản phẩm, Thanh đáy Mobile và Footer.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoFormatPhone}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-[#141619] px-3 text-xs font-bold text-[#111827] hover:bg-[#141619] hover:text-white transition cursor-pointer"
                  >
                    Tự điền Zalo & dấu chấm theo SĐT
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#374151]">
                      Số điện thoại Hotline (chỉ số, dùng để bấm gọi) *
                    </label>
                    <input
                      type="text"
                      value={siteForm.phone}
                      onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })}
                      placeholder="VD: 0359748769"
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#374151]">
                      Số Hotline hiển thị trên web
                    </label>
                    <input
                      type="text"
                      value={siteForm.phoneDisplay}
                      onChange={(e) => setSiteForm({ ...siteForm, phoneDisplay: e.target.value })}
                      placeholder="VD: 0359.748.769"
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                    />
                  </div>
                  {sanitizePhoneDigits(siteForm.phone) !== sanitizePhoneDigits(siteForm.phoneDisplay) && (
                    <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                      <span>
                        Số bấm gọi (<strong>{sanitizePhoneDigits(siteForm.phone)}</strong>) đang khác số hiển thị (<strong>{siteForm.phoneDisplay}</strong>). Hãy bấm nút bên cạnh để đồng bộ.
                      </span>
                      <button
                        type="button"
                        onClick={handleAutoFormatPhone}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        Đồng bộ ngay
                      </button>
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#374151]">
                      Link Chat Zalo
                    </label>
                    <input
                      type="text"
                      value={siteForm.zaloUrl}
                      onChange={(e) => setSiteForm({ ...siteForm, zaloUrl: e.target.value })}
                      placeholder="https://zalo.me/0359748769"
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#374151]">
                      Link Facebook Page
                    </label>
                    <input
                      type="text"
                      value={siteForm.facebookUrl}
                      onChange={(e) => setSiteForm({ ...siteForm, facebookUrl: e.target.value })}
                      placeholder="https://www.facebook.com/..."
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#374151]">
                      Các dòng chữ chạy trên thanh đầu trang ({siteForm.announcements.length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSiteForm((prev) => ({
                          ...prev,
                          announcements: [...prev.announcements, '✨ Băng Anh Store — Tư vấn tận tâm'],
                        }))
                      }
                      className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 text-xs font-bold text-[#B4392F] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span>Thêm dòng</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {siteForm.announcements.map((line, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={line}
                          onChange={(e) =>
                            setSiteForm((prev) => ({
                              ...prev,
                              announcements: prev.announcements.map((a, i) =>
                                i === idx ? e.target.value : a
                              ),
                            }))
                          }
                          className="h-9 flex-1 rounded-lg border border-[#E5E7EB] px-3 text-xs sm:text-sm focus:border-[#141619] focus:outline-none"
                        />
                        {siteForm.announcements.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSiteForm((prev) => ({
                                ...prev,
                                announcements: prev.announcements.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label="Xóa dòng thông báo"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B4392F] hover:bg-[#B4392F] hover:text-white cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* 2. Hero Slider */}
              <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      Banner Slider đầu trang chủ ({siteForm.heroSlides.length} slide)
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Chỉnh sửa hình nền, dòng chữ, nút bấm hoặc thêm bớt slide trình chiếu trang chủ.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addHeroSlide}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start sm:self-auto rounded-xl bg-[#141619] px-4 text-xs font-bold text-white hover:bg-[#B4392F] transition cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Thêm slide mới</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {siteForm.heroSlides.map((slide, idx) => (
                    <div
                      key={`${slide.id}-${idx}`}
                      className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#141619] text-[#E4B65E]">
                            {idx + 1}
                          </span>
                          Slide #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveHeroSlide(idx, -1)}
                            title="Đưa lên trước"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#374151] disabled:opacity-40 cursor-pointer"
                          >
                            <ChevronUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === siteForm.heroSlides.length - 1}
                            onClick={() => moveHeroSlide(idx, 1)}
                            title="Đưa xuống sau"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#374151] disabled:opacity-40 cursor-pointer"
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeHeroSlide(idx)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-xs font-bold text-[#B4392F] hover:bg-[#B4392F] hover:text-white cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        <div className="lg:col-span-4 space-y-2">
                          <div className="aspect-[16/9] overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#141619]">
                            <img
                              src={resolveMediaUrl(slide.image)}
                              alt={slide.title}
                              className="h-full w-full object-cover object-[center_20%]"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#141619] px-3 text-xs font-bold text-white hover:bg-[#B4392F] cursor-pointer">
                              <Upload className="h-3.5 w-3.5" />
                              <span>
                                {siteUploadingKey === `slide-${idx}` ? 'Đang tải...' : 'Tải ảnh'}
                              </span>
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                onChange={(e) =>
                                  handleUploadSiteImage(
                                    `slide-${idx}`,
                                    (url) => updateHeroSlide(idx, { image: url }),
                                    e
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <input
                              type="text"
                              value={slide.image}
                              onChange={(e) => updateHeroSlide(idx, { image: e.target.value })}
                              placeholder="Đường dẫn ảnh"
                              className="h-9 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#141619] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Dòng nhãn vàng nhỏ (Eyebrow)
                            </label>
                            <input
                              type="text"
                              value={slide.eyebrow}
                              onChange={(e) => updateHeroSlide(idx, { eyebrow: e.target.value })}
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs focus:border-[#141619] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Tiêu đề lớn (Heading) *
                            </label>
                            <input
                              type="text"
                              value={slide.title}
                              onChange={(e) => updateHeroSlide(idx, { title: e.target.value })}
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold focus:border-[#141619] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Mô tả ngắn (Subtitle)
                            </label>
                            <input
                              type="text"
                              value={slide.subtitle}
                              onChange={(e) => updateHeroSlide(idx, { subtitle: e.target.value })}
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs focus:border-[#141619] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Chữ trên nút bấm (CTA)
                            </label>
                            <input
                              type="text"
                              value={slide.ctaLabel}
                              onChange={(e) => updateHeroSlide(idx, { ctaLabel: e.target.value })}
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs focus:border-[#141619] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Đường dẫn khi bấm nút
                            </label>
                            <input
                              type="text"
                              value={slide.ctaTo}
                              onChange={(e) => updateHeroSlide(idx, { ctaTo: e.target.value })}
                              placeholder="/collections/ao-khoac"
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs focus:border-[#141619] focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3. Section Banners (Outerwear & Dresses) */}
              <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="border-b border-[#F3F4F6] pb-4">
                  <h2 className="text-base font-bold text-[#111827]">
                    Banner Bộ sưu tập trên Trang chủ
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Tùy chỉnh 2 banner ngang lớn cho bộ sưu tập Áo khoác nữ và Váy đầm / Sơ mi ngay trên trang chủ.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {(
                    [
                      { key: 'outerwearBanner', label: 'Banner Bộ sưu tập #1 (Áo khoác nữ)' },
                      { key: 'poloBanner', label: 'Banner Bộ sưu tập #2 (Váy đầm & Sơ mi)' },
                    ] as const
                  ).map(({ key, label }) => {
                    const banner = siteForm[key];
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-3.5"
                      >
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                          {label}
                        </h3>
                        <div className="aspect-[16/7] overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#141619]">
                          <img
                            src={resolveMediaUrl(banner.image)}
                            alt={banner.title}
                            className="h-full w-full object-cover object-[center_20%]"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#141619] px-3 text-xs font-bold text-white hover:bg-[#B4392F] cursor-pointer">
                            <Upload className="h-3.5 w-3.5" />
                            <span>{siteUploadingKey === key ? 'Đang tải...' : 'Tải ảnh'}</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp"
                              onChange={(e) =>
                                handleUploadSiteImage(
                                  key,
                                  (url) => updateSectionBannerField(key, { image: url }),
                                  e
                                )
                              }
                              className="hidden"
                            />
                          </label>
                          <input
                            type="text"
                            value={banner.image}
                            onChange={(e) => updateSectionBannerField(key, { image: e.target.value })}
                            placeholder="Đường dẫn ảnh banner"
                            className="h-9 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs focus:border-[#141619] focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Nhãn nhỏ (Eyebrow)
                            </label>
                            <input
                              type="text"
                              value={banner.eyebrow}
                              onChange={(e) =>
                                updateSectionBannerField(key, { eyebrow: e.target.value })
                              }
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Đường dẫn khi bấm
                            </label>
                            <input
                              type="text"
                              value={banner.to}
                              onChange={(e) => updateSectionBannerField(key, { to: e.target.value })}
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Tiêu đề banner
                            </label>
                            <input
                              type="text"
                              value={banner.title}
                              onChange={(e) =>
                                updateSectionBannerField(key, { title: e.target.value })
                              }
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                              Mô tả ngắn
                            </label>
                            <input
                              type="text"
                              value={banner.subtitle}
                              onChange={(e) =>
                                updateSectionBannerField(key, { subtitle: e.target.value })
                              }
                              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 4. Mix & Match Combos Section */}
              <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      Khối Gợi Ý Phối Đồ · Mix & Match ({(siteForm.combos || []).length} thẻ)
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Bật/tắt hoặc tự thay ảnh và nội dung các bộ phối đồ nữ hiển thị trên trang chủ.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#111827] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={siteForm.showCombos !== false}
                        onChange={(e) => setSiteForm({ ...siteForm, showCombos: e.target.checked })}
                        className="h-4 w-4 accent-[#16A34A]"
                      />
                      <span>Hiển thị mục này</span>
                    </label>
                    <button
                      type="button"
                      onClick={addComboCard}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#141619] px-3.5 text-xs font-bold text-white hover:bg-[#B4392F] transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm set đồ</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(siteForm.combos || []).map((combo, idx) => (
                    <div
                      key={`${combo.id}-${idx}`}
                      className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                          Set phối #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeComboCard(idx)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2 text-[11px] font-bold text-[#B4392F] hover:bg-[#B4392F] hover:text-white cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Xóa</span>
                        </button>
                      </div>
                      <div className="flex items-start gap-3">
                        <img
                          src={resolveMediaUrl(combo.image)}
                          alt={combo.title}
                          className="h-24 w-18 shrink-0 rounded-lg object-cover object-top bg-[#EDEEF0]"
                        />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <label className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#141619] px-2.5 text-[11px] font-bold text-white hover:bg-[#B4392F] cursor-pointer">
                              <Upload className="h-3 w-3" />
                              <span>{siteUploadingKey === `combo-${idx}` ? 'Đang tải...' : 'Tải ảnh'}</span>
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                onChange={(e) =>
                                  handleUploadSiteImage(
                                    `combo-${idx}`,
                                    (url) => updateComboCard(idx, { image: url }),
                                    e
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <input
                              type="text"
                              value={combo.image}
                              onChange={(e) => updateComboCard(idx, { image: e.target.value })}
                              placeholder="URL ảnh"
                              className="h-8 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-2 text-xs"
                            />
                          </div>
                          <input
                            type="text"
                            value={combo.title}
                            onChange={(e) => updateComboCard(idx, { title: e.target.value })}
                            placeholder="Tên set phối đồ"
                            className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={combo.itemsText}
                            onChange={(e) => updateComboCard(idx, { itemsText: e.target.value })}
                            placeholder="Thành phần set đồ"
                            className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={combo.priceText}
                              onChange={(e) => updateComboCard(idx, { priceText: e.target.value })}
                              placeholder="Giá hiển thị"
                              className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs"
                            />
                            <input
                              type="text"
                              value={combo.sku}
                              onChange={(e) => updateComboCard(idx, { sku: e.target.value })}
                              placeholder="Mã set"
                              className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 5. Fabrics Section */}
              <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F3F4F6] pb-4">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      Khối Chất Liệu Cao Cấp ({(siteForm.fabrics || []).length} thẻ)
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Bật/tắt hoặc tự chỉnh ảnh và mô tả chất liệu vải hiển thị ở cuối trang chủ.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#111827] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={siteForm.showFabrics !== false}
                        onChange={(e) => setSiteForm({ ...siteForm, showFabrics: e.target.checked })}
                        className="h-4 w-4 accent-[#16A34A]"
                      />
                      <span>Hiển thị mục này</span>
                    </label>
                    <button
                      type="button"
                      onClick={addFabricCard}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#141619] px-3.5 text-xs font-bold text-white hover:bg-[#B4392F] transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm chất liệu</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(siteForm.fabrics || []).map((fc, idx) => (
                    <div
                      key={`${fc.title}-${idx}`}
                      className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                          Chất liệu #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFabricCard(idx)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2 text-[11px] font-bold text-[#B4392F] hover:bg-[#B4392F] hover:text-white cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Xóa</span>
                        </button>
                      </div>
                      <div className="flex items-start gap-3">
                        <img
                          src={resolveMediaUrl(fc.image)}
                          alt={fc.title}
                          className="h-24 w-18 shrink-0 rounded-lg object-cover object-top bg-[#EDEEF0]"
                        />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <label className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#141619] px-2.5 text-[11px] font-bold text-white hover:bg-[#B4392F] cursor-pointer">
                              <Upload className="h-3 w-3" />
                              <span>{siteUploadingKey === `fabric-${idx}` ? 'Đang tải...' : 'Tải ảnh'}</span>
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp"
                                onChange={(e) =>
                                  handleUploadSiteImage(
                                    `fabric-${idx}`,
                                    (url) => updateFabricCard(idx, { image: url }),
                                    e
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            <input
                              type="text"
                              value={fc.image}
                              onChange={(e) => updateFabricCard(idx, { image: e.target.value })}
                              placeholder="URL ảnh"
                              className="h-8 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-2 text-xs"
                            />
                          </div>
                          <input
                            type="text"
                            value={fc.title}
                            onChange={(e) => updateFabricCard(idx, { title: e.target.value })}
                            placeholder="Tên chất liệu"
                            className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={fc.subtitle}
                            onChange={(e) => updateFabricCard(idx, { subtitle: e.target.value })}
                            placeholder="Mô tả ngắn"
                            className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Save / Reset Bar */}
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
                <button
                  type="button"
                  onClick={handleResetDefaultSiteSettings}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] px-4 text-xs sm:text-sm font-bold text-[#374151] hover:bg-[#F3F4F6] transition cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Khôi phục mặc định</span>
                </button>
                <button
                  type="button"
                  disabled={siteSaving}
                  onClick={handleSaveSiteSettings}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-6 text-xs sm:text-sm font-bold text-white hover:bg-[#15803D] disabled:opacity-60 transition cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>{siteSaving ? 'Đang lưu...' : 'Lưu giao diện & liên hệ'}</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  Phân bổ sản phẩm & tồn kho theo danh mục
                </h2>
                <p className="text-xs text-[#6B7280]">Dữ liệu tổng hợp trực tiếp từ SQLite</p>
              </div>

              <div className="space-y-4">
                {(stats.categories || []).map((cat) => (
                  <div key={cat.slug} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#111827]">{cat.name}</span>
                      <span className="text-xs text-[#6B7280]">
                        <strong className="text-[#111827]">{cat.count}</strong> mẫu · Tồn kho:{' '}
                        <strong className="text-[#111827]">{cat.stock}</strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                      <div
                        className="h-full rounded-full bg-[#C8963E]"
                        style={{ width: `${Math.round((cat.count / maxCatCount) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'backup' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#141619] text-[#E4B65E]">
                    <Database className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">Cơ sở dữ liệu SQLite</h2>
                    <p className="text-xs text-[#6B7280]">
                      {stats.dbEngine || 'SQLite (WAL)'} · {stats.mediaCount || 0} ảnh đã lưu trong DB
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#4B5563]">
                  Khi triển khai trên gói <strong>Render Free</strong>, ổ đĩa tạm có thể được làm mới mỗi lần deploy lại code. Hãy xuất bản sao lưu JSON định kỳ để lưu trữ cả danh mục & sản phẩm.
                </p>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#141619] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#B4392F] disabled:opacity-60 transition cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>{exporting ? 'Đang xuất...' : 'Xuất sao lưu JSON'}</span>
                </button>
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4ECDF] text-[#9A6E24]">
                    <FileUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">Khôi phục từ tệp JSON</h2>
                    <p className="text-xs text-[#6B7280]">
                      Nhập lại toàn bộ danh mục & sản phẩm từ tệp sao lưu
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#4B5563]">
                  Chọn tệp <code>.json</code> đã xuất trước đây để khôi phục nhanh toàn bộ danh sách sản phẩm và danh mục vào SQLite.
                </p>
                <label className="inline-flex items-center gap-2 rounded-xl border border-[#141619] px-5 py-2.5 text-xs font-bold text-[#111827] hover:bg-[#141619] hover:text-white transition cursor-pointer">
                  <FileUp className="h-4 w-4" />
                  <span>{importing ? 'Đang khôi phục...' : 'Chọn tệp JSON để khôi phục'}</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Product Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setFormOpen(false)}
          />
          <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#141619] px-6 py-4 text-white">
              <h2 className="text-base font-bold uppercase tracking-wide">
                {editingId ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="flex-1 overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-semibold text-[#B4392F]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#374151]">
                    Tên sản phẩm *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="VD: Áo khoác nam gió 2 lớp Hyper EWCW009"
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">Mã SKU *</label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    placeholder="VD: EWCW009"
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm uppercase focus:border-[#141619] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">Danh mục *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="select-field h-10 w-full rounded-xl border border-[#E5E7EB] bg-white pl-3 text-sm focus:border-[#141619] focus:outline-none"
                  >
                    {categories.length === 0 ? (
                      <option value="">-- Chưa có danh mục --</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">
                    Giá bán (VNĐ) *
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">Tồn kho</label>
                  <input
                    type="number"
                    min={0}
                    value={stockInput}
                    onChange={(e) => setStockInput(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                  />
                </div>
              </div>

              {/* Images Manager */}
              <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#111827]">
                    Hình ảnh * ({form.images.length})
                  </label>
                  <label className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#141619] px-3 text-xs font-bold text-white hover:bg-[#B4392F] transition cursor-pointer">
                    <Upload className="h-3.5 w-3.5 shrink-0" />
                    <span>{uploading ? 'Đang tải...' : 'Tải ảnh từ máy'}</span>
                    <input
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={handleUploadFiles}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Dán URL ảnh (/images/... hoặc https://...)"
                    className="h-10 min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs focus:border-[#141619] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="h-10 shrink-0 whitespace-nowrap rounded-lg border border-[#141619] px-3.5 text-xs font-bold text-[#111827] hover:bg-[#141619] hover:text-white transition cursor-pointer"
                  >
                    Thêm URL
                  </button>
                </div>

                {form.images.length === 0 ? (
                  <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#D1D5DB] bg-white py-7 text-center text-xs text-[#6B7280] hover:border-[#141619] transition cursor-pointer">
                    <ImagePlus className="h-6 w-6 text-[#9CA3AF]" />
                    <span className="font-semibold text-[#111827]">
                      Chưa có ảnh — Bấm để tải ảnh từ máy hoặc dán URL ở trên
                    </span>
                    <span className="text-[11px]">Lưu trực tiếp vào SQLite (JPG, PNG, WEBP ≤ 5MB)</span>
                    <input
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={handleUploadFiles}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {form.images.map((img, idx) => (
                      <div
                        key={`${img}-${idx}`}
                        className="group relative h-24 w-20 overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#EDEEF0]"
                      >
                        <img
                          src={resolveMediaUrl(img)}
                          alt="preview"
                          className="h-full w-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute left-1 top-1 rounded bg-[#141619]/85 px-1.5 py-0.5 text-[9px] font-bold text-[#E4B65E]">
                            Chính
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetMainImage(idx)}
                            className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white opacity-0 group-hover:opacity-100 cursor-pointer"
                          >
                            Đặt chính
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label="Xóa ảnh"
                          className="absolute right-1 top-1 rounded-full bg-[#B4392F] p-1 text-white shadow hover:bg-[#9C2E25] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Dual Size Type Selector (Chữ & Số) */}
              <div className="rounded-xl border border-[#E5E7EB] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4 text-[#C8963E]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#111827]">
                      Loại kích thước & Chọn size *
                    </span>
                  </div>

                  <div className="inline-flex rounded-lg bg-[#F3F4F6] p-1">
                    <button
                      type="button"
                      onClick={() => switchSizeType('letter')}
                      className={`rounded-md px-3 py-1 text-xs font-bold transition cursor-pointer ${
                        form.sizeType === 'letter'
                          ? 'bg-[#141619] text-white'
                          : 'text-[#4B5563] hover:text-[#111827]'
                      }`}
                    >
                      Kích thước Chữ (S, M, L...)
                    </button>
                    <button
                      type="button"
                      onClick={() => switchSizeType('number')}
                      className={`rounded-md px-3 py-1 text-xs font-bold transition cursor-pointer ${
                        form.sizeType === 'number'
                          ? 'bg-[#141619] text-white'
                          : 'text-[#4B5563] hover:text-[#111827]'
                      }`}
                    >
                      Kích thước Số (26, 27, 28...)
                    </button>
                  </div>
                </div>

                {form.sizeType === 'letter' ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#6B7280]">Size áo / váy / freesize nữ phổ biến:</span>
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, sizes: ['S', 'M', 'L', 'XL'] })}
                        className="text-[11px] font-bold text-[#B4392F] hover:underline cursor-pointer"
                      >
                        Chọn nhanh S–XL
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {LETTER_SIZES.map((sz) => {
                        const active = form.sizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => toggleSize(sz)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                              active
                                ? 'border-[#141619] bg-[#141619] text-white'
                                : 'border-[#E5E7EB] bg-white text-[#374151]'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] text-[#6B7280]">Size quần / chân váy nữ (26–32):</span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({ ...form, sizes: ['26', '27', '28', '29', '30', '31', '32'] })
                          }
                          className="text-[11px] font-bold text-[#B4392F] hover:underline cursor-pointer"
                        >
                          Chọn nhanh 26–32
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {PANTS_NUMBER_SIZES.map((sz) => {
                          const active = form.sizes.includes(sz);
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => toggleSize(sz)}
                              className={`min-w-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                                active
                                  ? 'border-[#141619] bg-[#141619] text-white'
                                  : 'border-[#E5E7EB] bg-white text-[#374151]'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] text-[#6B7280]">Size giày nữ (35–40):</span>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, sizes: ['35', '36', '37', '38', '39'] })}
                          className="text-[11px] font-bold text-[#B4392F] hover:underline cursor-pointer"
                        >
                          Chọn nhanh 35–39
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {SHOE_NUMBER_SIZES.map((sz) => {
                          const active = form.sizes.includes(sz);
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => toggleSize(sz)}
                              className={`min-w-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                                active
                                  ? 'border-[#141619] bg-[#141619] text-white'
                                  : 'border-[#E5E7EB] bg-white text-[#374151]'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Custom size adder + selected sizes preview */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[#F3F4F6] pt-2.5">
                  <input
                    type="text"
                    value={customSizeInput}
                    onChange={(e) => setCustomSizeInput(e.target.value)}
                    placeholder="Thêm size riêng (VD: 4XL, 27...)"
                    className="h-8 w-52 rounded-lg border border-[#E5E7EB] px-2.5 text-xs focus:border-[#141619] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSize}
                    className="h-8 rounded-lg border border-[#141619] px-3 text-xs font-bold text-[#111827] hover:bg-[#141619] hover:text-white cursor-pointer"
                  >
                    + Thêm size
                  </button>
                  <span className="text-[11px] text-[#6B7280]">
                    Đang chọn: <strong className="text-[#111827]">{form.sizes.join(', ')}</strong>
                  </span>
                </div>
              </div>

              {/* Status Flags */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#374151]">
                  Nhãn & Trạng thái
                </label>
                <div className="flex flex-wrap gap-5 text-xs font-medium text-[#111827]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isNew}
                      onChange={(e) => setForm({ ...form, isNew: e.target.checked })}
                      className="h-4 w-4 accent-[#141619]"
                    />
                    <span>Hàng mới</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="h-4 w-4 accent-[#141619]"
                    />
                    <span>Sản phẩm nổi bật</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm({ ...form, active: e.target.checked })}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <span>Hiển thị trên web</span>
                  </label>
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#374151]">
                    Biến thể màu sắc
                  </span>
                  <button
                    type="button"
                    onClick={addColorRow}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#B4392F] hover:underline cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Thêm màu</span>
                  </button>
                </div>

                {form.colors.map((c, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) => updateColorRow(idx, { hex: e.target.value })}
                      className="h-9 w-10 cursor-pointer rounded border border-[#E5E7EB] p-0.5"
                    />
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) => updateColorRow(idx, { name: e.target.value })}
                      placeholder="Tên màu (VD: Đen, Navy)"
                      className="h-9 flex-1 min-w-[120px] rounded-lg border border-[#E5E7EB] px-2.5 text-xs"
                    />
                    <select
                      value={c.image || form.images[0] || ''}
                      onChange={(e) => updateColorRow(idx, { image: e.target.value })}
                      className="select-field h-9 flex-1 min-w-[140px] rounded-lg border border-[#E5E7EB] bg-white pl-2.5 text-xs"
                    >
                      {form.images.length === 0 ? (
                        <option value="">Tự chọn khi có ảnh</option>
                      ) : (
                        form.images.map((img, i) => (
                          <option key={i} value={img}>
                            Ảnh #{i + 1} ({img.split('/').pop()})
                          </option>
                        ))
                      )}
                    </select>
                    {form.colors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeColorRow(idx)}
                        className="rounded-lg p-1.5 text-[#B4392F] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#374151]">
                  Mô tả sản phẩm
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Mô tả chất liệu, phom dáng và công năng nổi bật..."
                  className="w-full rounded-xl border border-[#E5E7EB] p-3 text-sm focus:border-[#141619] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">Công nghệ</label>
                  <input
                    type="text"
                    value={form.specs?.technology || ''}
                    onChange={(e) =>
                      setForm({ ...form, specs: { ...form.specs, technology: e.target.value } })
                    }
                    className="h-9 w-full rounded-lg border border-[#E5E7EB] px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">Chất liệu</label>
                  <input
                    type="text"
                    value={form.specs?.material || ''}
                    onChange={(e) =>
                      setForm({ ...form, specs: { ...form.specs, material: e.target.value } })
                    }
                    className="h-9 w-full rounded-lg border border-[#E5E7EB] px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">Kiểu dáng</label>
                  <input
                    type="text"
                    value={form.specs?.fit || ''}
                    onChange={(e) =>
                      setForm({ ...form, specs: { ...form.specs, fit: e.target.value } })
                    }
                    className="h-9 w-full rounded-lg border border-[#E5E7EB] px-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E5E7EB] pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[44px] rounded-xl border border-[#E5E7EB] px-5 py-2.5 text-sm font-semibold text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] rounded-xl bg-[#B4392F] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#9C2E25] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : editingId ? 'Lưu cập nhật' : 'Tạo sản phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Single Product Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#111827]">Xác nhận xóa sản phẩm</h3>
            <p className="mt-1 text-sm text-[#6B7280]">
              Hành động này sẽ xóa vĩnh viễn sản phẩm khỏi SQLite.
            </p>

            <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              {deleteTarget.images[0] && (
                <img
                  src={resolveMediaUrl(deleteTarget.images[0])}
                  alt={deleteTarget.name}
                  className="h-14 w-11 rounded object-cover bg-[#EDEEF0]"
                />
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#111827]">{deleteTarget.name}</p>
                <p className="text-xs text-[#6B7280]">Mã SKU: {deleteTarget.sku}</p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-[#B4392F] px-5 py-2 text-sm font-bold text-white hover:bg-[#9C2E25] disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Đang xóa...' : 'Xóa sản phẩm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Products Modal */}
      {bulkDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setBulkDeleteOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#111827]">
              Xác nhận xóa {selectedIds.length} sản phẩm
            </h3>
            <p className="mt-1.5 text-sm text-[#6B7280]">
              Bạn chắc chắn muốn xóa vĩnh viễn <strong>{selectedIds.length}</strong> sản phẩm đã chọn khỏi cửa hàng?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setBulkDeleteOpen(false)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={bulkDeleting}
                onClick={handleConfirmBulkDelete}
                className="rounded-xl bg-[#B4392F] px-5 py-2 text-sm font-bold text-white hover:bg-[#9C2E25] disabled:opacity-60 cursor-pointer"
              >
                {bulkDeleting ? 'Đang xóa...' : `Xóa ${selectedIds.length} sản phẩm`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {catFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setCatFormOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#141619] px-6 py-4 text-white">
              <h2 className="text-base font-bold uppercase tracking-wide">
                {editingCatSlug ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
              </h2>
              <button
                type="button"
                onClick={() => setCatFormOpen(false)}
                className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCategory} className="p-6 space-y-4">
              {catFormError && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-semibold text-[#B4392F]">
                  {catFormError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-[#374151]">
                  Tên danh mục *
                </label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="VD: Đầm dự tiệc, Chân váy, Áo cardigan..."
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">
                    Nhóm menu hiển thị
                  </label>
                  <select
                    value={catForm.group}
                    onChange={(e) => setCatForm({ ...catForm, group: e.target.value })}
                    className="select-field h-10 w-full rounded-xl border border-[#E5E7EB] bg-white pl-3 text-sm focus:border-[#141619] focus:outline-none"
                  >
                    {CATEGORY_GROUPS.map((g) => (
                      <option key={g.slug} value={g.slug}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#374151]">
                    Thứ tự hiển thị
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={catForm.sortOrder || 0}
                    onChange={(e) => setCatForm({ ...catForm, sortOrder: Number(e.target.value) })}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#374151]">Mô tả ngắn</label>
                <input
                  type="text"
                  value={catForm.subtitle}
                  onChange={(e) => setCatForm({ ...catForm, subtitle: e.target.value })}
                  placeholder="VD: Thiết kế thoáng mát, năng động mùa hè"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm focus:border-[#141619] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#374151]">Banner danh mục</span>
                  <label className="inline-flex items-center gap-1 rounded-lg bg-[#141619] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#B4392F] cursor-pointer">
                    <Upload className="h-3 w-3" />
                    <span>{catUploading ? 'Đang tải...' : 'Tải ảnh'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={handleUploadCategoryBanner}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PRESET_CATEGORY_BANNERS.map((b) => (
                    <button
                      key={b.url}
                      type="button"
                      onClick={() => setCatForm({ ...catForm, banner: b.url })}
                      className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        catForm.banner === b.url
                          ? 'border-[#141619] bg-[#141619] text-white'
                          : 'border-[#E5E7EB] bg-white text-[#374151]'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                {catForm.banner && (
                  <img
                    src={resolveMediaUrl(catForm.banner)}
                    alt="Banner preview"
                    className="h-24 w-full rounded-lg object-cover bg-[#EDEEF0]"
                  />
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E5E7EB] pt-4">
                <button
                  type="button"
                  onClick={() => setCatFormOpen(false)}
                  className="min-h-[44px] rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={catSaving}
                  className="min-h-[44px] rounded-xl bg-[#B4392F] px-5 py-2 text-sm font-bold text-white hover:bg-[#9C2E25] disabled:opacity-60 cursor-pointer"
                >
                  {catSaving ? 'Đang lưu...' : editingCatSlug ? 'Lưu cập nhật' : 'Tạo danh mục'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Modal */}
      {deleteCatTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setDeleteCatTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[#111827]">Xác nhận xóa danh mục</h3>
            <p className="mt-1 text-sm text-[#6B7280]">
              Danh mục <strong>{deleteCatTarget.name}</strong> ({deleteCatTarget.slug}) sẽ bị xóa khỏi cửa hàng.
            </p>
            {(deleteCatTarget.productCount || 0) > 0 && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Lưu ý: Đang có <strong>{deleteCatTarget.productCount} sản phẩm</strong> thuộc danh mục này (sản phẩm vẫn được giữ nguyên).
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteCatTarget(null)}
                className="rounded-xl border border-[#E5E7EB] px-4 py-2 text-sm font-semibold text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={deletingCat}
                onClick={handleConfirmDeleteCategory}
                className="rounded-xl bg-[#B4392F] px-5 py-2 text-sm font-bold text-white hover:bg-[#9C2E25] disabled:opacity-60 cursor-pointer"
              >
                {deletingCat ? 'Đang xóa...' : 'Xóa danh mục'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
