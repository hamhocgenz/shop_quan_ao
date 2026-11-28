package handler

import (
	"encoding/json"
	"net/http"

	"banganhstore-api/internal/model"
	"banganhstore-api/internal/store"
)

type SettingsHandler struct {
	store *store.Store
}

func NewSettingsHandler(s *store.Store) *SettingsHandler {
	return &SettingsHandler{store: s}
}

func (h *SettingsHandler) Get(w http.ResponseWriter, _ *http.Request) {
	WriteJSON(w, http.StatusOK, map[string]any{
		"settings": h.store.GetSiteSettings(),
	})
}

func (h *SettingsHandler) Update(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 512<<10)
	var in model.SiteSettings
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		WriteError(w, http.StatusBadRequest, "Dữ liệu cấu hình giao diện không hợp lệ")
		return
	}

	updated, err := h.store.UpdateSiteSettings(in)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Không thể lưu cấu hình giao diện")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{
		"settings": updated,
	})
}
