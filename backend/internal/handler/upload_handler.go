package handler

import (
	"crypto/sha256"
	"encoding/hex"
	"io"
	"net/http"

	"banganhstore-api/internal/store"
)

const maxUploadSize = 5 << 20 // 5MB

type UploadHandler struct {
	store *store.Store
}

func NewUploadHandler(s *store.Store) *UploadHandler {
	return &UploadHandler{store: s}
}

func (h *UploadHandler) Upload(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxUploadSize+1024)
	if err := r.ParseMultipartForm(maxUploadSize); err != nil {
		WriteError(w, http.StatusBadRequest, "Ảnh tải lên vượt quá 5MB hoặc không hợp lệ")
		return
	}

	file, _, err := r.FormFile("image")
	if err != nil {
		WriteError(w, http.StatusBadRequest, "Vui lòng chọn tệp ảnh hợp lệ")
		return
	}
	defer file.Close()

	data, err := io.ReadAll(io.LimitReader(file, maxUploadSize+1))
	if err != nil || len(data) == 0 {
		WriteError(w, http.StatusBadRequest, "Không thể đọc dữ liệu ảnh")
		return
	}
	if len(data) > maxUploadSize {
		WriteError(w, http.StatusBadRequest, "Dung lượng ảnh tối đa là 5MB")
		return
	}

	mimeType := http.DetectContentType(data)
	switch mimeType {
	case "image/jpeg", "image/png", "image/webp":
	default:
		WriteError(w, http.StatusBadRequest, "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WEBP")
		return
	}

	id, err := h.store.SaveMedia(mimeType, data)
	if err != nil {
		WriteError(w, http.StatusInternalServerError, "Không thể lưu ảnh vào cơ sở dữ liệu")
		return
	}

	WriteJSON(w, http.StatusCreated, map[string]string{
		"url": "/api/media/" + id,
	})
}

func (h *UploadHandler) ServeMedia(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	rec, found, err := h.store.GetMedia(id)
	if err != nil || !found {
		http.NotFound(w, r)
		return
	}

	sum := sha256.Sum256(rec.Data)
	etag := `"` + hex.EncodeToString(sum[:8]) + `"`
	w.Header().Set("ETag", etag)
	w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	w.Header().Set("Content-Type", rec.MimeType)

	if r.Header.Get("If-None-Match") == etag {
		w.WriteHeader(http.StatusNotModified)
		return
	}
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(rec.Data)
}
