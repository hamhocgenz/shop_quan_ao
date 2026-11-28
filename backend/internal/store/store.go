package store

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode"

	_ "modernc.org/sqlite"

	"banganhstore-api/internal/model"
)

type ListFilter struct {
	Category      string
	Group         string
	Search        string
	Tag           string
	Size          string
	Color         string
	MinPrice      *int64
	MaxPrice      *int64
	Sort          string
	IncludeHidden bool
}

type Store struct {
	mu sync.RWMutex
	db *sql.DB
}

func New(dbPath string) (*Store, error) {
	dir := filepath.Dir(dbPath)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, err
	}

	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)

	pragmas := []string{
		`PRAGMA journal_mode=WAL;`,
		`PRAGMA busy_timeout=5000;`,
		`PRAGMA foreign_keys=ON;`,
		`PRAGMA synchronous=NORMAL;`,
	}
	for _, p := range pragmas {
		if _, err := db.Exec(p); err != nil {
			_ = db.Close()
			return nil, err
		}
	}

	s := &Store{db: db}
	if err := s.migrateAndSeed(); err != nil {
		_ = db.Close()
		return nil, err
	}
	return s, nil
}

func (s *Store) Close() error {
	return s.db.Close()
}

func (s *Store) migrateAndSeed() error {
	schema := `
	CREATE TABLE IF NOT EXISTS categories (
		slug TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		group_slug TEXT NOT NULL DEFAULT 'khac',
		banner TEXT NOT NULL DEFAULT '/images/banners/hero-office.png',
		subtitle TEXT NOT NULL DEFAULT '',
		sort_order INTEGER NOT NULL DEFAULT 0,
		created_at TEXT NOT NULL
	);

	CREATE TABLE IF NOT EXISTS products (
		id TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		slug TEXT NOT NULL UNIQUE,
		sku TEXT NOT NULL,
		category TEXT NOT NULL,
		price INTEGER NOT NULL,
		images_json TEXT NOT NULL,
		colors_json TEXT NOT NULL,
		size_type TEXT NOT NULL DEFAULT 'letter',
		sizes_json TEXT NOT NULL,
		stock INTEGER NOT NULL DEFAULT 0,
		sold_count INTEGER NOT NULL DEFAULT 0,
		rating REAL NOT NULL DEFAULT 4.9,
		review_count INTEGER NOT NULL DEFAULT 24,
		is_new INTEGER NOT NULL DEFAULT 0,
		is_featured INTEGER NOT NULL DEFAULT 0,
		active INTEGER NOT NULL DEFAULT 1,
		description TEXT NOT NULL DEFAULT '',
		specs_json TEXT NOT NULL DEFAULT '{}',
		created_at TEXT NOT NULL,
		updated_at TEXT NOT NULL
	);
	CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
	CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);
	CREATE INDEX IF NOT EXISTS idx_products_created ON products(created_at DESC);
	CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);

	CREATE TABLE IF NOT EXISTS media (
		id TEXT PRIMARY KEY,
		mime_type TEXT NOT NULL,
		data BLOB NOT NULL,
		size_bytes INTEGER NOT NULL,
		created_at TEXT NOT NULL
	);

	CREATE TABLE IF NOT EXISTS site_settings (
		key TEXT PRIMARY KEY,
		value_json TEXT NOT NULL,
		updated_at TEXT NOT NULL
	);`
	if _, err := s.db.Exec(schema); err != nil {
		return err
	}

	// Safe column migration for existing SQLite databases created before size_type
	if _, err := s.db.Exec(`ALTER TABLE products ADD COLUMN size_type TEXT NOT NULL DEFAULT 'letter'`); err != nil {
		if !strings.Contains(strings.ToLower(err.Error()), "duplicate column") {
			return err
		}
	}

	// One-time initialization of default women's categories ONLY on a fresh DB.
	// Once initialized, deleting any or all categories in Admin persists permanently.
	var catInitFlag int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM site_settings WHERE key = 'categories_initialized_v2'`).Scan(&catInitFlag); err != nil {
		return err
	}
	if catInitFlag == 0 {
		var catCount int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM categories`).Scan(&catCount); err != nil {
			return err
		}
		if catCount == 0 {
			now := time.Now().UTC().Format(time.RFC3339)
			for _, c := range SeedCategories {
				if _, err := s.db.Exec(
					`INSERT INTO categories (slug, name, group_slug, banner, subtitle, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
					c.Slug, c.Name, c.Group, c.Banner, c.Subtitle, c.SortOrder, now,
				); err != nil {
					return err
				}
			}
		}
		_, _ = s.db.Exec(
			`INSERT OR IGNORE INTO site_settings (key, value_json, updated_at) VALUES ('categories_initialized_v2', 'true', ?)`,
			time.Now().UTC().Format(time.RFC3339),
		)
	}

	// Clean up any leftover legacy menswear demo products without touching real shop products.
	if len(LegacySeedProductIDs) > 0 {
		placeholders := make([]string, len(LegacySeedProductIDs))
		args := make([]any, len(LegacySeedProductIDs))
		for i, id := range LegacySeedProductIDs {
			placeholders[i] = "?"
			args[i] = id
		}
		_, _ = s.db.Exec(`DELETE FROM products WHERE id IN (`+strings.Join(placeholders, ",")+`)`, args...)
	}

	// Upgrade any legacy static .png banner paths on categories to the new .jpg women's fashion assets.
	_, _ = s.db.Exec(`UPDATE categories SET banner = REPLACE(banner, '.png', '.jpg') WHERE banner LIKE '/images/banners/%.png'`)

	var settingsCount int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM site_settings WHERE key = 'main'`).Scan(&settingsCount); err != nil {
		return err
	}
	if settingsCount == 0 {
		def := DefaultSiteSettings()
		raw, _ := json.Marshal(def)
		if _, err := s.db.Exec(
			`INSERT INTO site_settings (key, value_json, updated_at) VALUES ('main', ?, ?)`,
			string(raw), def.UpdatedAt,
		); err != nil {
			return err
		}
	}
	return nil
}

type execer interface {
	Exec(query string, args ...any) (sql.Result, error)
}

func (s *Store) insertProductTx(ex execer, p model.Product) error {
	imgJSON, _ := json.Marshal(p.Images)
	colJSON, _ := json.Marshal(p.Colors)
	szJSON, _ := json.Marshal(p.Sizes)
	specJSON, _ := json.Marshal(p.Specs)
	szType := normalizeSizeType(p.SizeType)

	_, err := ex.Exec(`
		INSERT INTO products (
			id, name, slug, sku, category, price,
			images_json, colors_json, size_type, sizes_json,
			stock, sold_count, rating, review_count,
			is_new, is_featured, active,
			description, specs_json, created_at, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		p.ID, p.Name, p.Slug, p.SKU, p.Category, p.Price,
		string(imgJSON), string(colJSON), szType, string(szJSON),
		p.Stock, p.SoldCount, p.Rating, p.ReviewCount,
		boolToInt(p.IsNew), boolToInt(p.IsFeatured), boolToInt(p.Active),
		p.Description, string(specJSON), p.CreatedAt, p.UpdatedAt,
	)
	return err
}

func normalizeSizeType(v string) string {
	if strings.ToLower(strings.TrimSpace(v)) == "number" {
		return "number"
	}
	return "letter"
}

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}

func scanProduct(scanner interface {
	Scan(dest ...any) error
}) (model.Product, error) {
	var p model.Product
	var imgJSON, colJSON, szJSON, specJSON string
	var isNew, isFeatured, active int

	err := scanner.Scan(
		&p.ID, &p.Name, &p.Slug, &p.SKU, &p.Category, &p.Price,
		&imgJSON, &colJSON, &p.SizeType, &szJSON,
		&p.Stock, &p.SoldCount, &p.Rating, &p.ReviewCount,
		&isNew, &isFeatured, &active,
		&p.Description, &specJSON, &p.CreatedAt, &p.UpdatedAt,
	)
	if err != nil {
		return p, err
	}

	p.SizeType = normalizeSizeType(p.SizeType)
	p.IsNew = isNew == 1
	p.IsFeatured = isFeatured == 1
	p.Active = active == 1
	_ = json.Unmarshal([]byte(imgJSON), &p.Images)
	_ = json.Unmarshal([]byte(colJSON), &p.Colors)
	_ = json.Unmarshal([]byte(szJSON), &p.Sizes)
	_ = json.Unmarshal([]byte(specJSON), &p.Specs)
	if p.Images == nil {
		p.Images = []string{}
	}
	if p.Colors == nil {
		p.Colors = []model.ProductColor{}
	}
	if p.Sizes == nil {
		p.Sizes = []string{}
	}
	return p, nil
}

const selectProductCols = `
	id, name, slug, sku, category, price,
	images_json, colors_json, size_type, sizes_json,
	stock, sold_count, rating, review_count,
	is_new, is_featured, active,
	description, specs_json, created_at, updated_at`

func (s *Store) loadAllLocked() ([]model.Product, error) {
	rows, err := s.db.Query(`SELECT ` + selectProductCols + ` FROM products`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []model.Product
	for rows.Next() {
		p, err := scanProduct(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, p)
	}
	return items, rows.Err()
}

func (s *Store) loadCategoriesLocked() ([]model.Category, error) {
	rows, err := s.db.Query(`
		SELECT c.slug, c.name, c.group_slug, c.banner, c.subtitle, c.sort_order, c.created_at,
		       COALESCE(COUNT(p.id), 0) AS prod_count
		FROM categories c
		LEFT JOIN products p ON p.category = c.slug
		GROUP BY c.slug, c.name, c.group_slug, c.banner, c.subtitle, c.sort_order, c.created_at
		ORDER BY c.sort_order ASC, c.created_at ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	cats := make([]model.Category, 0)
	for rows.Next() {
		var c model.Category
		if err := rows.Scan(&c.Slug, &c.Name, &c.Group, &c.Banner, &c.Subtitle, &c.SortOrder, &c.CreatedAt, &c.ProductCount); err != nil {
			return nil, err
		}
		cats = append(cats, c)
	}
	return cats, rows.Err()
}

func (s *Store) ListCategories() []model.Category {
	s.mu.RLock()
	defer s.mu.RUnlock()
	cats, err := s.loadCategoriesLocked()
	if err != nil {
		return []model.Category{}
	}
	return cats
}

func (s *Store) CreateCategory(in model.CategoryInput) (model.Category, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	name := strings.TrimSpace(in.Name)
	if name == "" {
		return model.Category{}, errors.New("Tên danh mục không được để trống")
	}

	baseSlug := Slugify(in.Slug)
	if baseSlug == "" {
		baseSlug = Slugify(name)
	}
	if baseSlug == "" {
		baseSlug = "danh-muc-" + strconv.FormatInt(time.Now().Unix(), 10)
	}

	slug := baseSlug
	counter := 2
	for {
		var exists int
		err := s.db.QueryRow(`SELECT COUNT(*) FROM categories WHERE slug = ?`, slug).Scan(&exists)
		if err != nil {
			return model.Category{}, err
		}
		if exists == 0 {
			break
		}
		slug = fmt.Sprintf("%s-%d", baseSlug, counter)
		counter++
	}

	group := strings.TrimSpace(in.Group)
	if group == "" {
		group = "khac"
	}
	banner := strings.TrimSpace(in.Banner)
	if banner == "" {
		banner = "/images/banners/hero-office.jpg"
	}
	subtitle := strings.TrimSpace(in.Subtitle)
	if subtitle == "" {
		subtitle = "Bộ sưu tập " + name + " tuyển chọn tại Băng Anh Store"
	}

	sortOrder := in.SortOrder
	if sortOrder <= 0 {
		var maxOrder int
		_ = s.db.QueryRow(`SELECT COALESCE(MAX(sort_order), 0) FROM categories`).Scan(&maxOrder)
		sortOrder = maxOrder + 1
	}

	now := time.Now().UTC().Format(time.RFC3339)
	_, err := s.db.Exec(
		`INSERT INTO categories (slug, name, group_slug, banner, subtitle, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
		slug, name, group, banner, subtitle, sortOrder, now,
	)
	if err != nil {
		return model.Category{}, err
	}

	return model.Category{
		Slug:         slug,
		Name:         name,
		Group:        group,
		Banner:       banner,
		Subtitle:     subtitle,
		SortOrder:    sortOrder,
		ProductCount: 0,
		CreatedAt:    now,
	}, nil
}

func (s *Store) UpdateCategory(slug string, in model.CategoryInput) (model.Category, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	var existing model.Category
	err := s.db.QueryRow(
		`SELECT slug, name, group_slug, banner, subtitle, sort_order, created_at FROM categories WHERE slug = ? LIMIT 1`,
		slug,
	).Scan(&existing.Slug, &existing.Name, &existing.Group, &existing.Banner, &existing.Subtitle, &existing.SortOrder, &existing.CreatedAt)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return model.Category{}, false, nil
		}
		return model.Category{}, false, err
	}

	name := strings.TrimSpace(in.Name)
	if name == "" {
		return model.Category{}, true, errors.New("Tên danh mục không được để trống")
	}
	group := strings.TrimSpace(in.Group)
	if group == "" {
		group = existing.Group
	}
	banner := strings.TrimSpace(in.Banner)
	if banner == "" {
		banner = existing.Banner
	}
	subtitle := strings.TrimSpace(in.Subtitle)
	sortOrder := existing.SortOrder
	if in.SortOrder > 0 {
		sortOrder = in.SortOrder
	}

	_, err = s.db.Exec(
		`UPDATE categories SET name = ?, group_slug = ?, banner = ?, subtitle = ?, sort_order = ? WHERE slug = ?`,
		name, group, banner, subtitle, sortOrder, slug,
	)
	if err != nil {
		return model.Category{}, true, err
	}

	var count int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM products WHERE category = ?`, slug).Scan(&count)

	return model.Category{
		Slug:         slug,
		Name:         name,
		Group:        group,
		Banner:       banner,
		Subtitle:     subtitle,
		SortOrder:    sortOrder,
		ProductCount: count,
		CreatedAt:    existing.CreatedAt,
	}, true, nil
}

func (s *Store) DeleteCategory(slug string) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	res, err := s.db.Exec(`DELETE FROM categories WHERE slug = ?`, slug)
	if err != nil {
		return false, err
	}
	rows, _ := res.RowsAffected()
	return rows > 0, nil
}

func (s *Store) List(f ListFilter) []model.Product {
	s.mu.RLock()
	defer s.mu.RUnlock()

	all, err := s.loadAllLocked()
	if err != nil {
		return []model.Product{}
	}
	cats, _ := s.loadCategoriesLocked()

	out := make([]model.Product, 0, len(all))
	for _, p := range all {
		if !f.IncludeHidden && !p.Active {
			continue
		}
		if !matchesFilter(p, f, cats) {
			continue
		}
		out = append(out, p)
	}

	switch f.Sort {
	case "price_asc":
		sort.SliceStable(out, func(i, j int) bool { return out[i].Price < out[j].Price })
	case "price_desc":
		sort.SliceStable(out, func(i, j int) bool { return out[i].Price > out[j].Price })
	case "bestseller":
		sort.SliceStable(out, func(i, j int) bool { return out[i].SoldCount > out[j].SoldCount })
	default:
		sort.SliceStable(out, func(i, j int) bool { return out[i].CreatedAt > out[j].CreatedAt })
	}

	return out
}

func matchesFilter(p model.Product, f ListFilter, cats []model.Category) bool {
	if f.Category != "" && f.Category != "all" && f.Category != "san-pham-moi" {
		if f.Category == "ao-nu" || f.Category == "vay-dam-group" || f.Category == "quan-nu" || f.Category == "ao-nam" || f.Category == "quan-nam" {
			grp := f.Category
			if grp == "vay-dam-group" {
				grp = "vay-dam"
			}
			if !inGroup(p.Category, grp, cats) {
				return false
			}
		} else {
			allowed := strings.Split(f.Category, ",")
			matched := false
			for _, c := range allowed {
				if strings.TrimSpace(c) == p.Category {
					matched = true
					break
				}
			}
			if !matched {
				return false
			}
		}
	}

	if f.Category == "san-pham-moi" || f.Tag == "new" {
		if !p.IsNew {
			return false
		}
	}
	if f.Tag == "featured" && !p.IsFeatured {
		return false
	}
	if f.Tag == "hidden" && p.Active {
		return false
	}
	if f.Group != "" && f.Group != "all" && !inGroup(p.Category, f.Group, cats) {
		return false
	}

	if q := strings.TrimSpace(f.Search); q != "" {
		qNorm := Slugify(q)
		qLow := strings.ToLower(q)
		if !strings.Contains(Slugify(p.Name), qNorm) &&
			!strings.Contains(strings.ToLower(p.Name), qLow) &&
			!strings.Contains(strings.ToLower(p.SKU), qLow) &&
			!strings.Contains(strings.ToLower(p.Category), qLow) {
			return false
		}
	}

	if szFilter := strings.TrimSpace(f.Size); szFilter != "" {
		req := strings.Split(szFilter, ",")
		found := false
		for _, want := range req {
			w := strings.ToUpper(strings.TrimSpace(want))
			for _, have := range p.Sizes {
				if strings.ToUpper(have) == w {
					found = true
					break
				}
			}
			if found {
				break
			}
		}
		if !found {
			return false
		}
	}

	if col := strings.TrimSpace(f.Color); col != "" {
		colNorm := Slugify(col)
		found := false
		for _, c := range p.Colors {
			if strings.Contains(Slugify(c.Name), colNorm) {
				found = true
				break
			}
		}
		if !found {
			return false
		}
	}

	if f.MinPrice != nil && p.Price < *f.MinPrice {
		return false
	}
	if f.MaxPrice != nil && p.Price > *f.MaxPrice {
		return false
	}

	return true
}

func inGroup(catSlug, group string, cats []model.Category) bool {
	for _, c := range cats {
		if c.Slug == catSlug && c.Group == group {
			return true
		}
	}
	return false
}

func (s *Store) GetByIDOrSlug(idOrSlug string, includeHidden bool) (model.Product, []model.Product, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	row := s.db.QueryRow(`SELECT `+selectProductCols+` FROM products WHERE id = ? OR slug = ? LIMIT 1`, idOrSlug, idOrSlug)
	target, err := scanProduct(row)
	if err != nil {
		return model.Product{}, nil, false
	}
	if !includeHidden && !target.Active {
		return model.Product{}, nil, false
	}

	all, err := s.loadAllLocked()
	if err != nil {
		return target, []model.Product{}, true
	}

	related := make([]model.Product, 0, len(all))
	for _, p := range all {
		if p.ID != target.ID && p.Active {
			related = append(related, p)
		}
	}
	sort.SliceStable(related, func(i, j int) bool {
		iSame := related[i].Category == target.Category
		jSame := related[j].Category == target.Category
		if iSame != jSame {
			return iSame
		}
		return related[i].SoldCount > related[j].SoldCount
	})
	if len(related) > 8 {
		related = related[:8]
	}

	return target, related, true
}

func (s *Store) Create(in model.ProductInput) (model.Product, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	prod, err := s.normalizeInput(in, nil)
	if err != nil {
		return model.Product{}, err
	}
	if err := s.insertProductTx(s.db, prod); err != nil {
		return model.Product{}, err
	}
	return prod, nil
}

func (s *Store) Update(id string, in model.ProductInput) (model.Product, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	row := s.db.QueryRow(`SELECT `+selectProductCols+` FROM products WHERE id = ? LIMIT 1`, id)
	existing, err := scanProduct(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return model.Product{}, false, nil
		}
		return model.Product{}, false, err
	}

	updated, err := s.normalizeInput(in, &existing)
	if err != nil {
		return model.Product{}, true, err
	}

	imgJSON, _ := json.Marshal(updated.Images)
	colJSON, _ := json.Marshal(updated.Colors)
	szJSON, _ := json.Marshal(updated.Sizes)
	specJSON, _ := json.Marshal(updated.Specs)

	_, err = s.db.Exec(`
		UPDATE products SET
			name = ?, slug = ?, sku = ?, category = ?, price = ?,
			images_json = ?, colors_json = ?, size_type = ?, sizes_json = ?,
			stock = ?, sold_count = ?, is_new = ?, is_featured = ?, active = ?,
			description = ?, specs_json = ?, updated_at = ?
		WHERE id = ?`,
		updated.Name, updated.Slug, updated.SKU, updated.Category, updated.Price,
		string(imgJSON), string(colJSON), updated.SizeType, string(szJSON),
		updated.Stock, updated.SoldCount, boolToInt(updated.IsNew), boolToInt(updated.IsFeatured), boolToInt(updated.Active),
		updated.Description, string(specJSON), updated.UpdatedAt,
		id,
	)
	if err != nil {
		return model.Product{}, true, err
	}
	return updated, true, nil
}

func (s *Store) ToggleActive(id string) (model.Product, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	row := s.db.QueryRow(`SELECT `+selectProductCols+` FROM products WHERE id = ? LIMIT 1`, id)
	existing, err := scanProduct(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return model.Product{}, false, nil
		}
		return model.Product{}, false, err
	}

	existing.Active = !existing.Active
	existing.UpdatedAt = time.Now().UTC().Format(time.RFC3339)

	_, err = s.db.Exec(`UPDATE products SET active = ?, updated_at = ? WHERE id = ?`,
		boolToInt(existing.Active), existing.UpdatedAt, id)
	if err != nil {
		return model.Product{}, true, err
	}
	return existing, true, nil
}

func (s *Store) Delete(id string) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	res, err := s.db.Exec(`DELETE FROM products WHERE id = ?`, id)
	if err != nil {
		return false, err
	}
	rows, _ := res.RowsAffected()
	return rows > 0, nil
}

func (s *Store) BulkDeleteProducts(ids []string) (int, error) {
	if len(ids) == 0 {
		return 0, errors.New("Chưa chọn sản phẩm cần xóa")
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	tx, err := s.db.Begin()
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback() }()

	deleted := 0
	for _, id := range ids {
		trimmed := strings.TrimSpace(id)
		if trimmed == "" {
			continue
		}
		res, err := tx.Exec(`DELETE FROM products WHERE id = ?`, trimmed)
		if err != nil {
			return 0, err
		}
		n, _ := res.RowsAffected()
		deleted += int(n)
	}
	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return deleted, nil
}

func (s *Store) Stats() model.AdminStats {
	s.mu.RLock()
	defer s.mu.RUnlock()

	all, _ := s.loadAllLocked()
	cats, _ := s.loadCategoriesLocked()

	var st model.AdminStats
	st.DBEngine = "SQLite (WAL · Pure Go)"
	st.Total = len(all)

	catCounts := make(map[string]int)
	catStock := make(map[string]int)
	for _, p := range all {
		if p.Active {
			st.Active++
		} else {
			st.Hidden++
		}
		if p.Stock <= 20 {
			st.LowStock++
		}
		catCounts[p.Category]++
		catStock[p.Category] += p.Stock
	}

	_ = s.db.QueryRow(`SELECT COUNT(*) FROM media`).Scan(&st.MediaCount)

	st.Categories = make([]model.CategoryStat, 0, len(cats))
	for _, c := range cats {
		st.Categories = append(st.Categories, model.CategoryStat{
			Slug:  c.Slug,
			Name:  c.Name,
			Count: catCounts[c.Slug],
			Stock: catStock[c.Slug],
		})
	}
	return st
}

func (s *Store) SaveMedia(mimeType string, data []byte) (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	b := make([]byte, 8)
	_, _ = rand.Read(b)
	id := fmt.Sprintf("m-%d-%s", time.Now().UnixMilli(), hex.EncodeToString(b))
	now := time.Now().UTC().Format(time.RFC3339)

	_, err := s.db.Exec(`INSERT INTO media (id, mime_type, data, size_bytes, created_at) VALUES (?, ?, ?, ?, ?)`,
		id, mimeType, data, len(data), now)
	if err != nil {
		return "", err
	}
	return id, nil
}

func (s *Store) GetMedia(id string) (model.MediaRecord, bool, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var rec model.MediaRecord
	err := s.db.QueryRow(`SELECT id, mime_type, data FROM media WHERE id = ? LIMIT 1`, id).
		Scan(&rec.ID, &rec.MimeType, &rec.Data)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return rec, false, nil
		}
		return rec, false, err
	}
	return rec, true, nil
}

func boolPtr(v bool) *bool {
	return &v
}

func DefaultSiteSettings() model.SiteSettings {
	now := time.Now().UTC().Format(time.RFC3339)
	return model.SiteSettings{
		Phone:        "0359748769",
		PhoneDisplay: "0359.748.769",
		ZaloUrl:      "https://zalo.me/0359748769",
		FacebookUrl:  "https://www.facebook.com/profile.php?id=61596942994015&mibextid=wwXIfr&rdid=cFMUjpMUEFWBwRaE&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1FcHSKDmU9%2F%3Fmibextid%3DwwXIfr#",
		Announcements: []string{
			"✨ BĂNG ANH STORE — Thời trang nữ hiện đại, phom dáng tôn dáng phái đẹp",
			"📞 Tư vấn chọn size & đặt hàng trực tiếp: 0359.748.769",
			"💬 Nhắn tin Facebook Page Băng Anh Store để được hỗ trợ nhanh nhất",
			"🔄 Hỗ trợ đổi size trong 30 ngày — Kiểm tra hàng kỹ trước khi nhận",
		},
		HeroSlides: []model.HeroSlide{
			{
				ID:       "slide-office",
				Eyebrow:  "BĂNG ANH STORE · AUTUMN / WINTER",
				Title:    "MODERN CHIC ESSENTIALS",
				Subtitle: "Thiết kế tinh tế, chất liệu chọn lọc tôn dáng cho phái đẹp hiện đại",
				CtaLabel: "KHÁM PHÁ BỘ SƯU TẬP",
				CtaTo:    "/collections/all",
				Image:    "/images/banners/hero-office.jpg",
			},
			{
				ID:       "slide-jacket",
				Eyebrow:  "BĂNG ANH STORE · OUTERWEAR",
				Title:    "ÁO KHOÁC THU ĐÔNG SÀNH ĐIỆU",
				Subtitle: "Áo khoác dạ, áo da & cardigan ấm áp, chuẩn phom gọn gàng thanh lịch",
				CtaLabel: "XEM ÁO KHOÁC NGAY",
				CtaTo:    "/collections/ao-khoac",
				Image:    "/images/banners/hero-jacket.jpg",
			},
			{
				ID:       "slide-dress",
				Eyebrow:  "BĂNG ANH STORE · LADY COLLECTION",
				Title:    "THANH LỊCH MỌI KHOẢNH KHẮC",
				Subtitle: "Váy đầm dự tiệc, công sở và set đồ dạo phố mềm mại, trẻ trung",
				CtaLabel: "XEM VÁY & ĐẦM",
				CtaTo:    "/collections/vay-dam",
				Image:    "/images/banners/hero-polo.jpg",
			},
		},
		OuterwearBanner: model.SectionBanner{
			Eyebrow:  "OUTERWEAR COLLECTION",
			Title:    "ÁO KHOÁC THU ĐÔNG",
			Subtitle: "Áo khoác dạ cao cấp, Áo da sang chảnh & Cardigan len mềm mịn",
			To:       "/collections/ao-khoac",
			Image:    "/images/banners/banner-outerwear.jpg",
		},
		PoloBanner: model.SectionBanner{
			Eyebrow:  "ELEGANT & PARTY COLLECTION",
			Title:    "VÁY ĐẦM & SƠ MI THANH LỊCH",
			Subtitle: "Chất liệu mềm rũ tự nhiên, tôn dáng dịu dàng từ công sở đến dự tiệc",
			To:       "/collections/vay-dam",
			Image:    "/images/banners/banner-polo.jpg",
		},
		ShowCombos: boolPtr(true),
		Combos: []model.ComboCard{
			{
				ID:        "combo-1",
				Title:     "Set Công Sở Thanh Lịch",
				ItemsText: "Blazer Dáng Suông + Áo Sơ Mi Lụa + Quần Âu Ống Rộng",
				PriceText: "Liên hệ tư vấn",
				Image:     "/images/products/combo-office.jpg",
				SKU:       "SET-OFFICE",
			},
			{
				ID:        "combo-2",
				Title:     "Set Dạo Phố Dịu Dàng",
				ItemsText: "Áo Cardigan Len Mềm + Chân Váy Xếp Ly Midi",
				PriceText: "Liên hệ tư vấn",
				Image:     "/images/products/combo-casual.jpg",
				SKU:       "SET-CASUAL",
			},
			{
				ID:        "combo-3",
				Title:     "Set Trẻ Trung Năng Động",
				ItemsText: "Đầm Trễ Vai Trắng Tinh Khôi + Phối Sneaker Hiện Đại",
				PriceText: "Liên hệ tư vấn",
				Image:     "/images/products/combo-sport.jpg",
				SKU:       "SET-DAILY",
			},
			{
				ID:        "combo-4",
				Title:     "Set Dự Tiệc Sang Trọng",
				ItemsText: "Đầm Dự Tiệc Organza Tôn Dáng + Phụ Kiện Tinh Tế",
				PriceText: "Liên hệ tư vấn",
				Image:     "/images/products/combo-party.jpg",
				SKU:       "SET-PARTY",
			},
		},
		ShowFabrics: boolPtr(true),
		Fabrics: []model.FabricCard{
			{
				Title:    "DẠ TWEED CAO CẤP",
				Subtitle: "Sợi dạ dệt nổi sang trọng, đứng phom chuẩn và giữ ấm dịu nhẹ",
				Image:    "/images/products/fabric-tweed.jpg",
			},
			{
				Title:    "LỤA SATIN MỀM MỊN",
				Subtitle: "Bề mặt óng nhẹ, rũ tự nhiên thoáng mát và êm dịu trên làn da",
				Image:    "/images/products/fabric-silk.jpg",
			},
			{
				Title:    "LEN DỆT KIM MỀM ẤM",
				Subtitle: "Co giãn nhẹ nhàng, không bai xù, thoải mái mặc suốt mùa thu đông",
				Image:    "/images/products/fabric-knit.jpg",
			},
			{
				Title:    "VẢI KAKI & ÂU ĐỨNG PHOM",
				Subtitle: "Ít nhăn, tôn vòng eo và tạo dáng thon gọn thanh lịch cả ngày dài",
				Image:    "/images/products/fabric-denim.jpg",
			},
		},
		UpdatedAt: now,
	}
}

func digitsOnly(raw string) string {
	var b strings.Builder
	for _, r := range raw {
		if r >= '0' && r <= '9' {
			b.WriteRune(r)
		}
	}
	return b.String()
}

func formatPhoneDots(digits string) string {
	if len(digits) == 10 {
		return digits[:4] + "." + digits[4:7] + "." + digits[7:]
	}
	if len(digits) == 11 {
		return digits[:4] + "." + digits[4:7] + "." + digits[7:]
	}
	return digits
}

func migrateLegacyStaticImageURL(u string) string {
	trimmed := strings.TrimSpace(u)
	if strings.HasPrefix(trimmed, "/images/banners/") && strings.HasSuffix(trimmed, ".png") {
		return strings.TrimSuffix(trimmed, ".png") + ".jpg"
	}
	if strings.HasPrefix(trimmed, "/images/products/") && strings.HasSuffix(trimmed, ".png") {
		if strings.Contains(trimmed, "combo-") || strings.Contains(trimmed, "fabric-") {
			return strings.TrimSuffix(trimmed, ".png") + ".jpg"
		}
		return "/images/products/combo-office.jpg"
	}
	return trimmed
}

func normalizeSectionBanner(in model.SectionBanner, fallback model.SectionBanner) model.SectionBanner {
	out := model.SectionBanner{
		Eyebrow:  strings.TrimSpace(in.Eyebrow),
		Title:    strings.TrimSpace(in.Title),
		Subtitle: strings.TrimSpace(in.Subtitle),
		To:       strings.TrimSpace(in.To),
		Image:    migrateLegacyStaticImageURL(in.Image),
	}
	if out.Eyebrow == "" {
		out.Eyebrow = fallback.Eyebrow
	}
	if out.Title == "" {
		out.Title = fallback.Title
	}
	if out.Subtitle == "" {
		out.Subtitle = fallback.Subtitle
	}
	if out.To == "" {
		out.To = fallback.To
	}
	if out.Image == "" {
		out.Image = fallback.Image
	}
	return out
}

func normalizeSiteSettings(in model.SiteSettings) model.SiteSettings {
	def := DefaultSiteSettings()

	phoneDigits := digitsOnly(in.Phone)
	if phoneDigits == "" {
		phoneDigits = digitsOnly(in.PhoneDisplay)
	}
	if phoneDigits == "" {
		phoneDigits = def.Phone
	}

	phoneDisplay := strings.TrimSpace(in.PhoneDisplay)
	if phoneDisplay == "" {
		phoneDisplay = formatPhoneDots(phoneDigits)
	}

	zaloUrl := strings.TrimSpace(in.ZaloUrl)
	if zaloUrl == "" {
		zaloUrl = "https://zalo.me/" + phoneDigits
	}

	facebookUrl := strings.TrimSpace(in.FacebookUrl)
	if facebookUrl == "" {
		facebookUrl = def.FacebookUrl
	}

	announcements := make([]string, 0, len(in.Announcements))
	for _, line := range in.Announcements {
		if trimmed := strings.TrimSpace(line); trimmed != "" {
			announcements = append(announcements, trimmed)
		}
	}
	if len(announcements) == 0 {
		announcements = def.Announcements
	}

	slides := make([]model.HeroSlide, 0, len(in.HeroSlides))
	for idx, s := range in.HeroSlides {
		title := strings.TrimSpace(s.Title)
		image := migrateLegacyStaticImageURL(s.Image)
		if title == "" && image == "" {
			continue
		}
		id := strings.TrimSpace(s.ID)
		if id == "" {
			id = fmt.Sprintf("slide-%d", idx+1)
		}
		if image == "" {
			image = "/images/banners/hero-office.jpg"
		}
		ctaLabel := strings.TrimSpace(s.CtaLabel)
		if ctaLabel == "" {
			ctaLabel = "XEM NGAY"
		}
		ctaTo := strings.TrimSpace(s.CtaTo)
		if ctaTo == "" {
			ctaTo = "/collections/all"
		}
		slides = append(slides, model.HeroSlide{
			ID:       id,
			Eyebrow:  strings.TrimSpace(s.Eyebrow),
			Title:    title,
			Subtitle: strings.TrimSpace(s.Subtitle),
			CtaLabel: ctaLabel,
			CtaTo:    ctaTo,
			Image:    image,
		})
	}
	if len(slides) == 0 {
		slides = def.HeroSlides
	}

	showCombos := true
	if in.ShowCombos != nil {
		showCombos = *in.ShowCombos
	}
	combos := make([]model.ComboCard, 0, len(in.Combos))
	for idx, c := range in.Combos {
		title := strings.TrimSpace(c.Title)
		image := migrateLegacyStaticImageURL(c.Image)
		if title == "" && image == "" {
			continue
		}
		id := strings.TrimSpace(c.ID)
		if id == "" {
			id = fmt.Sprintf("combo-%d", idx+1)
		}
		if image == "" {
			image = "/images/products/combo-office.jpg"
		}
		sku := strings.TrimSpace(c.SKU)
		if sku == "" {
			sku = fmt.Sprintf("SET-%02d", idx+1)
		}
		priceText := strings.TrimSpace(c.PriceText)
		if priceText == "" {
			priceText = "Liên hệ tư vấn"
		}
		combos = append(combos, model.ComboCard{
			ID:        id,
			Title:     title,
			ItemsText: strings.TrimSpace(c.ItemsText),
			PriceText: priceText,
			Image:     image,
			SKU:       sku,
		})
	}
	if len(combos) == 0 {
		combos = def.Combos
	}

	showFabrics := true
	if in.ShowFabrics != nil {
		showFabrics = *in.ShowFabrics
	}
	fabrics := make([]model.FabricCard, 0, len(in.Fabrics))
	for _, fc := range in.Fabrics {
		title := strings.TrimSpace(fc.Title)
		image := migrateLegacyStaticImageURL(fc.Image)
		if title == "" && image == "" {
			continue
		}
		if image == "" {
			image = "/images/products/fabric-tweed.jpg"
		}
		fabrics = append(fabrics, model.FabricCard{
			Title:    title,
			Subtitle: strings.TrimSpace(fc.Subtitle),
			Image:    image,
		})
	}
	if len(fabrics) == 0 {
		fabrics = def.Fabrics
	}

	return model.SiteSettings{
		Phone:           phoneDigits,
		PhoneDisplay:    phoneDisplay,
		ZaloUrl:         zaloUrl,
		FacebookUrl:     facebookUrl,
		Announcements:   announcements,
		HeroSlides:      slides,
		OuterwearBanner: normalizeSectionBanner(in.OuterwearBanner, def.OuterwearBanner),
		PoloBanner:      normalizeSectionBanner(in.PoloBanner, def.PoloBanner),
		ShowCombos:      boolPtr(showCombos),
		Combos:          combos,
		ShowFabrics:     boolPtr(showFabrics),
		Fabrics:         fabrics,
		UpdatedAt:       time.Now().UTC().Format(time.RFC3339),
	}
}

func (s *Store) loadSiteSettingsLocked() model.SiteSettings {
	var raw string
	err := s.db.QueryRow(`SELECT value_json FROM site_settings WHERE key = 'main' LIMIT 1`).Scan(&raw)
	if err != nil || strings.TrimSpace(raw) == "" {
		return DefaultSiteSettings()
	}
	var parsed model.SiteSettings
	if err := json.Unmarshal([]byte(raw), &parsed); err != nil {
		return DefaultSiteSettings()
	}
	return normalizeSiteSettings(parsed)
}

func (s *Store) GetSiteSettings() model.SiteSettings {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.loadSiteSettingsLocked()
}

func (s *Store) UpdateSiteSettings(in model.SiteSettings) (model.SiteSettings, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	normalized := normalizeSiteSettings(in)
	raw, err := json.Marshal(normalized)
	if err != nil {
		return model.SiteSettings{}, err
	}
	_, err = s.db.Exec(
		`INSERT INTO site_settings (key, value_json, updated_at) VALUES ('main', ?, ?)
		 ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
		string(raw), normalized.UpdatedAt,
	)
	if err != nil {
		return model.SiteSettings{}, err
	}
	return normalized, nil
}

func (s *Store) ExportAll() ([]model.Product, []model.Category, model.SiteSettings, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	all, err := s.loadAllLocked()
	if err != nil {
		return nil, nil, model.SiteSettings{}, err
	}
	cats, err := s.loadCategoriesLocked()
	if err != nil {
		return nil, nil, model.SiteSettings{}, err
	}
	settings := s.loadSiteSettingsLocked()
	sort.SliceStable(all, func(i, j int) bool { return all[i].CreatedAt > all[j].CreatedAt })
	return all, cats, settings, nil
}

func (s *Store) ImportAll(products []model.Product, categories []model.Category, settings *model.SiteSettings) (int, error) {
	if len(products) == 0 {
		return 0, errors.New("Danh sách sản phẩm sao lưu trống")
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	tx, err := s.db.Begin()
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback() }()

	if len(categories) > 0 {
		if _, err := tx.Exec(`DELETE FROM categories`); err != nil {
			return 0, err
		}
		now := time.Now().UTC().Format(time.RFC3339)
		for idx, c := range categories {
			if strings.TrimSpace(c.Slug) == "" || strings.TrimSpace(c.Name) == "" {
				continue
			}
			order := c.SortOrder
			if order <= 0 {
				order = idx + 1
			}
			createdAt := c.CreatedAt
			if createdAt == "" {
				createdAt = now
			}
			if _, err := tx.Exec(
				`INSERT INTO categories (slug, name, group_slug, banner, subtitle, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
				c.Slug, c.Name, c.Group, c.Banner, c.Subtitle, order, createdAt,
			); err != nil {
				return 0, err
			}
		}
	}

	if _, err := tx.Exec(`DELETE FROM products`); err != nil {
		return 0, err
	}

	usedSlugs := make(map[string]bool)
	imported := 0
	for _, p := range products {
		if strings.TrimSpace(p.Name) == "" || strings.TrimSpace(p.SKU) == "" || p.Price <= 0 {
			continue
		}
		if p.ID == "" {
			p.ID = newRandomID()
		}
		if p.Slug == "" || usedSlugs[p.Slug] {
			base := Slugify(p.Name)
			if base == "" {
				base = "san-pham"
			}
			cand := base
			n := 2
			for usedSlugs[cand] {
				cand = fmt.Sprintf("%s-%d", base, n)
				n++
			}
			p.Slug = cand
		}
		usedSlugs[p.Slug] = true

		if len(p.Images) == 0 {
			p.Images = []string{"/images/products/combo-office.jpg"}
		}
		p.SizeType = normalizeSizeType(p.SizeType)
		if len(p.Sizes) == 0 {
			if p.SizeType == "number" {
				p.Sizes = []string{"29", "30", "31", "32"}
			} else {
				p.Sizes = []string{"S", "M", "L", "XL"}
			}
		}
		if len(p.Colors) == 0 {
			p.Colors = []model.ProductColor{{Name: "Mặc định", Hex: "#16181C", Image: p.Images[0]}}
		}
		now := time.Now().UTC().Format(time.RFC3339)
		if p.CreatedAt == "" {
			p.CreatedAt = now
		}
		if p.UpdatedAt == "" {
			p.UpdatedAt = now
		}
		if p.Rating <= 0 {
			p.Rating = 4.9
		}
		if err := s.insertProductTx(tx, p); err != nil {
			return 0, err
		}
		imported++
	}

	if imported == 0 {
		return 0, errors.New("Không có sản phẩm hợp lệ trong tệp sao lưu")
	}
	if settings != nil {
		normalized := normalizeSiteSettings(*settings)
		raw, _ := json.Marshal(normalized)
		if _, err := tx.Exec(
			`INSERT INTO site_settings (key, value_json, updated_at) VALUES ('main', ?, ?)
			 ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
			string(raw), normalized.UpdatedAt,
		); err != nil {
			return 0, err
		}
	}
	if err := tx.Commit(); err != nil {
		return 0, err
	}
	return imported, nil
}

func (s *Store) normalizeInput(in model.ProductInput, current *model.Product) (model.Product, error) {
	name := strings.TrimSpace(in.Name)
	sku := strings.ToUpper(strings.TrimSpace(in.SKU))
	cat := strings.TrimSpace(in.Category)
	if name == "" {
		return model.Product{}, errors.New("Tên sản phẩm không được để trống")
	}
	if sku == "" {
		return model.Product{}, errors.New("Mã SKU không được để trống")
	}
	if cat == "" {
		return model.Product{}, errors.New("Vui lòng chọn danh mục")
	}
	if in.Price <= 0 {
		return model.Product{}, errors.New("Giá bán phải lớn hơn 0")
	}

	images := make([]string, 0, len(in.Images))
	for _, img := range in.Images {
		if trimmed := strings.TrimSpace(img); trimmed != "" {
			images = append(images, trimmed)
		}
	}
	if len(images) == 0 {
		return model.Product{}, errors.New("Sản phẩm cần ít nhất 1 hình ảnh")
	}

	colors := make([]model.ProductColor, 0, len(in.Colors))
	for _, c := range in.Colors {
		if strings.TrimSpace(c.Name) == "" {
			continue
		}
		hexCol := strings.TrimSpace(c.Hex)
		if hexCol == "" {
			hexCol = "#16181C"
		}
		cImg := strings.TrimSpace(c.Image)
		if cImg == "" {
			cImg = images[0]
		}
		colors = append(colors, model.ProductColor{
			Name:  strings.TrimSpace(c.Name),
			Hex:   hexCol,
			Image: cImg,
		})
	}
	if len(colors) == 0 {
		colors = []model.ProductColor{{Name: "Mặc định", Hex: "#16181C", Image: images[0]}}
	}

	szType := normalizeSizeType(in.SizeType)
	sizes := make([]string, 0, len(in.Sizes))
	for _, sz := range in.Sizes {
		if trimmed := strings.TrimSpace(sz); trimmed != "" {
			sizes = append(sizes, trimmed)
		}
	}
	if len(sizes) == 0 {
		if szType == "number" {
			sizes = []string{"29", "30", "31", "32"}
		} else {
			sizes = []string{"S", "M", "L", "XL"}
		}
	}

	stock := in.Stock
	if stock < 0 {
		stock = 0
	}
	soldCount := in.SoldCount
	if soldCount < 0 {
		soldCount = 0
	}

	active := true
	if in.Active != nil {
		active = *in.Active
	}

	desc := strings.TrimSpace(in.Description)
	if desc == "" {
		desc = fmt.Sprintf("%s — Thiết kế hiện đại, chất liệu chọn lọc tại Băng Anh Store.", name)
	}

	specs := in.Specs
	if strings.TrimSpace(specs.Technology) == "" {
		specs.Technology = "Băng Anh Comfort™"
	}
	if strings.TrimSpace(specs.Material) == "" {
		specs.Material = "Chất liệu cao cấp thoáng khí"
	}
	if strings.TrimSpace(specs.Fit) == "" {
		specs.Fit = "Regular Fit"
	}
	if strings.TrimSpace(specs.Features) == "" {
		specs.Features = "Giữ phom chuẩn, thấm hút tốt"
	}
	if strings.TrimSpace(specs.Care) == "" {
		specs.Care = "Giặt máy chế độ nhẹ dưới 30°C"
	}
	if strings.TrimSpace(specs.Origin) == "" {
		specs.Origin = "Việt Nam"
	}

	now := time.Now().UTC().Format(time.RFC3339)
	ignoreID := ""
	id := newRandomID()
	createdAt := now
	rating := 4.9
	reviewCount := 24
	if current != nil {
		ignoreID = current.ID
		id = current.ID
		createdAt = current.CreatedAt
		rating = current.Rating
		reviewCount = current.ReviewCount
	}

	slug := s.uniqueSlugLocked(name, ignoreID)

	return model.Product{
		ID:          id,
		Name:        name,
		Slug:        slug,
		SKU:         sku,
		Category:    cat,
		Price:       in.Price,
		Images:      images,
		Colors:      colors,
		SizeType:    szType,
		Sizes:       sizes,
		Stock:       stock,
		SoldCount:   soldCount,
		Rating:      rating,
		ReviewCount: reviewCount,
		IsNew:       in.IsNew,
		IsFeatured:  in.IsFeatured,
		Active:      active,
		Description: desc,
		Specs:       specs,
		CreatedAt:   createdAt,
		UpdatedAt:   now,
	}, nil
}

func (s *Store) uniqueSlugLocked(name, ignoreID string) string {
	base := Slugify(name)
	if base == "" {
		base = "san-pham-" + strconv.FormatInt(time.Now().Unix(), 10)
	}
	candidate := base
	counter := 2
	for {
		var existingID string
		err := s.db.QueryRow(`SELECT id FROM products WHERE slug = ? LIMIT 1`, candidate).Scan(&existingID)
		if errors.Is(err, sql.ErrNoRows) || (err == nil && ignoreID != "" && existingID == ignoreID) {
			return candidate
		}
		candidate = fmt.Sprintf("%s-%d", base, counter)
		counter++
	}
}

func newRandomID() string {
	b := make([]byte, 3)
	_, _ = rand.Read(b)
	return fmt.Sprintf("prod-%d-%s", time.Now().UnixMilli(), hex.EncodeToString(b))
}

var vietReplacer = strings.NewReplacer(
	"à", "a", "á", "a", "ạ", "a", "ả", "a", "ã", "a",
	"â", "a", "ầ", "a", "ấ", "a", "ậ", "a", "ẩ", "a", "ẫ", "a",
	"ă", "a", "ằ", "a", "ắ", "a", "ặ", "a", "ẳ", "a", "ẵ", "a",
	"è", "e", "é", "e", "ẹ", "e", "ẻ", "e", "ẽ", "e",
	"ê", "e", "ề", "e", "ế", "e", "ệ", "e", "ể", "e", "ễ", "e",
	"ì", "i", "í", "i", "ị", "i", "ỉ", "i", "ĩ", "i",
	"ò", "o", "ó", "o", "ọ", "o", "ỏ", "o", "õ", "o",
	"ô", "o", "ồ", "o", "ố", "o", "ộ", "o", "ổ", "o", "ỗ", "o",
	"ơ", "o", "ờ", "o", "ớ", "o", "ợ", "o", "ở", "o", "ỡ", "o",
	"ù", "u", "ú", "u", "ụ", "u", "ủ", "u", "ũ", "u",
	"ư", "u", "ừ", "u", "ứ", "u", "ự", "u", "ử", "u", "ữ", "u",
	"ỳ", "y", "ý", "y", "ỵ", "y", "ỷ", "y", "ỹ", "y",
	"đ", "d",
)

func Slugify(input string) string {
	s := strings.ToLower(strings.TrimSpace(input))
	s = vietReplacer.Replace(s)

	var b strings.Builder
	b.Grow(len(s))
	lastHyphen := false
	for _, r := range s {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			lastHyphen = false
		} else if !unicode.IsMark(r) && !lastHyphen && b.Len() > 0 {
			b.WriteByte('-')
			lastHyphen = true
		}
	}
	res := strings.Trim(b.String(), "-")
	if len(res) > 90 {
		res = strings.Trim(res[:90], "-")
	}
	return res
}
