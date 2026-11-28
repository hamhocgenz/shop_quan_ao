package handler

import (
	"encoding/json"
	"net/http"

	"banganhstore-api/internal/model"
	"banganhstore-api/internal/store"
)

type CategoryHandler struct {
	store *store.Store
}

func NewCategoryHandler(s *store.Store) *CategoryHandler {
	return &CategoryHandler{store: s}
}

func (h *CategoryHandler) List(w http.ResponseWriter, _ *http.Request) {
	WriteJSON(w, http.StatusOK, map[string]any{
		"categories": h.store.ListCategories(),
	})
}

func (h *CategoryHandler) Create(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 256<<10)
	var in model.CategoryInput
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		WriteError(w, http.StatusBadRequest, "Dữ liệu danh mục không hợp lệ")
		return
	}
	cat, err := h.store.CreateCategory(in)
	if err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}
	WriteJSON(w, http.StatusCreated, map[string]any{"category": cat})
}

func (h *CategoryHandler) Update(w http.ResponseWriter, r *http.Request) {
	slug := r.PathValue("slug")
	r.Body = http.MaxBytesReader(w, r.Body, 256<<10)
	var in model.CategoryInput
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		WriteError(w, http.StatusBadRequest, "Dữ liệu cập nhật danh mục không hợp lệ")
		return
	}
	cat, found, err := h.store.UpdateCategory(slug, in)
	if !found {
		WriteError(w, http.StatusNotFound, "Không tìm thấy danh mục")
		return
	}
	if err != nil {
		WriteError(w, http.StatusBadRequest, err.Error())
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{"category": cat})
}

func (h *CategoryHandler) Delete(w http.ResponseWriter, r *http.Request) {
	slug := r.PathValue("slug")
	found, err := h.store.DeleteCategory(slug)
	if !found {
		WriteError(w, http.StatusNotFound, "Không tìm thấy danh mục để xóa")
		return
	}
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Xóa danh mục thất bại")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}
