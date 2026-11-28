package handler

import (
	"encoding/json"
	"encoding/xml"
	"net/http"
	"strconv"
	"time"

	"banganhstore-api/internal/auth"
	"banganhstore-api/internal/model"
	"banganhstore-api/internal/store"
)

type ProductHandler struct {
	store   *store.Store
	auth    *auth.Manager
	siteURL string
}

func NewProductHandler(s *store.Store, a *auth.Manager, siteURL string) *ProductHandler {
	return &ProductHandler{store: s, auth: a, siteURL: siteURL}
}

func (h *ProductHandler) Health(w http.ResponseWriter, _ *http.Request) {
	WriteJSON(w, http.StatusOK, map[string]any{
		"ok":        true,
		"service":   "banganhstore-go-api",
		"db":        "sqlite",
		"timestamp": time.Now().UTC().Format(time.RFC3339),
	})
}

func (h *ProductHandler) Stats(w http.ResponseWriter, _ *http.Request) {
	WriteJSON(w, http.StatusOK, h.store.Stats())
}

func (h *ProductHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()

	includeHidden := false
	if q.Get("includeHidden") == "true" {
		if _, ok := h.auth.AuthenticatedUser(r); ok {
			includeHidden = true
		}
	}

	var minPrice *int64
	if raw := q.Get("minPrice"); raw != "" {
		if v, err := strconv.ParseInt(raw, 10, 64); err == nil {
			minPrice = &v
		}
	}
	var maxPrice *int64
	if raw := q.Get("maxPrice"); raw != "" {
		if v, err := strconv.ParseInt(raw, 10, 64); err == nil {
			maxPrice = &v
		}
	}

	items := h.store.List(store.ListFilter{
		Category:      q.Get("category"),
		Group:         q.Get("group"),
		Search:        q.Get("search"),
		Tag:           q.Get("tag"),
		Size:          q.Get("size"),
		Color:         q.Get("color"),
		MinPrice:      minPrice,
		MaxPrice:      maxPrice,
		Sort:          q.Get("sort"),
		IncludeHidden: includeHidden,
	})

	WriteJSON(w, http.StatusOK, map[string]any{
		"products": items,
		"total":    len(items),
	})
}

func (h *ProductHandler) Detail(w http.ResponseWriter, r *http.Request) {
	idOrSlug := r.PathValue("idOrSlug")
	_, isAdmin := h.auth.AuthenticatedUser(r)

	prod, related, ok := h.store.GetByIDOrSlug(idOrSlug, isAdmin)
	if !ok {
		WriteError(w, http.StatusNotFound, "Không tìm thấy sản phẩm")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{
		"product": prod,
		"related": related,
	})
}

func (h *ProductHandler) Create(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	var in model.ProductInput
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		WriteError(w, http.StatusBadRequest, "Dữ liệu sản phẩm không hợp lệ")
		return
	}
	prod, err := h.store.Create(in)
	if err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}
	WriteJSON(w, http.StatusCreated, map[string]any{"product": prod})
}

func (h *ProductHandler) Update(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	var in model.ProductInput
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		WriteError(w, http.StatusBadRequest, "Dữ liệu cập nhật không hợp lệ")
		return
	}
	prod, found, err := h.store.Update(id, in)
	if !found {
		WriteError(w, http.StatusNotFound, "Không tìm thấy sản phẩm để cập nhật")
		return
	}
	if err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{"product": prod})
}

func (h *ProductHandler) Toggle(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	prod, found, err := h.store.ToggleActive(id)
	if !found {
		WriteError(w, http.StatusNotFound, "Không tìm thấy sản phẩm")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Không thể cập nhật trạng thái")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{"product": prod})
}

func (h *ProductHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	found, err := h.store.Delete(id)
	if !found {
		WriteError(w, http.StatusNotFound, "Không tìm thấy sản phẩm để xóa")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Xóa sản phẩm thất bại")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

type bulkDeletePayload struct {
	IDs []string `json:"ids"`
}

func (h *ProductHandler) BulkDelete(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 512<<10)
	var body bulkDeletePayload
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		WriteError(w, http.StatusBadRequest, "Dữ liệu không hợp lệ")
		return
	}
	deleted, err := h.store.BulkDeleteProducts(body.IDs)
	if err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{
		"ok":      true,
		"deleted": deleted,
	})
}

func (h *ProductHandler) Export(w http.ResponseWriter, _ *http.Request) {
	items, cats, settings, err := h.store.ExportAll()
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Không thể xuất dữ liệu sao lưu")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{
		"exportedAt": time.Now().UTC().Format(time.RFC3339),
		"total":      len(items),
		"categories": cats,
		"products":   items,
		"settings":   settings,
	})
}

type importPayload struct {
	Categories []model.Category    `json:"categories"`
	Products   []model.Product     `json:"products"`
	Settings   *model.SiteSettings `json:"settings,omitempty"`
}

func (h *ProductHandler) Import(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 5<<20)
	var body importPayload
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		WriteError(w, http.StatusBadRequest, "Tệp JSON khôi phục không hợp lệ")
		return
	}
	count, err := h.store.ImportAll(body.Products, body.Categories, body.Settings)
	if err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{
		"ok":       true,
		"imported": count,
	})
}

type sitemapURLSet struct {
	XMLName xml.Name     `xml:"urlset"`
	Xmlns   string       `xml:"xmlns,attr"`
	URLs    []sitemapURL `xml:"url"`
}

type sitemapURL struct {
	Loc        string `xml:"loc"`
	ChangeFreq string `xml:"changefreq,omitempty"`
	Priority   string `xml:"priority,omitempty"`
}

func (h *ProductHandler) Sitemap(w http.ResponseWriter, _ *http.Request) {
	base := h.siteURL
	if base == "" {
		base = "https://banganhstore.vercel.app"
	}

	urls := []sitemapURL{
		{Loc: base + "/", ChangeFreq: "daily", Priority: "1.0"},
		{Loc: base + "/collections/all", ChangeFreq: "daily", Priority: "0.9"},
		{Loc: base + "/collections/san-pham-moi", ChangeFreq: "daily", Priority: "0.9"},
		{Loc: base + "/collections/ao-nam", ChangeFreq: "weekly", Priority: "0.8"},
		{Loc: base + "/collections/quan-nam", ChangeFreq: "weekly", Priority: "0.8"},
	}
	for _, c := range h.store.ListCategories() {
		urls = append(urls, sitemapURL{
			Loc:        base + "/collections/" + c.Slug,
			ChangeFreq: "weekly",
			Priority:   "0.8",
		})
	}
	for _, p := range h.store.List(store.ListFilter{}) {
		urls = append(urls, sitemapURL{
			Loc:        base + "/products/" + p.Slug,
			ChangeFreq: "weekly",
			Priority:   "0.7",
		})
	}

	w.Header().Set("Content-Type", "application/xml; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(xml.Header))
	_ = xml.NewEncoder(w).Encode(sitemapURLSet{
		Xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9",
		URLs:  urls,
	})
}
