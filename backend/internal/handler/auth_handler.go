package handler

import (
	"encoding/json"
	"net/http"
	"time"

	"banganhstore-api/internal/auth"
)

type AuthHandler struct {
	auth *auth.Manager
}

func NewAuthHandler(a *auth.Manager) *AuthHandler {
	return &AuthHandler{auth: a}
}

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	if h.auth.IsRateLimited(r) {
		WriteError(w, http.StatusTooManyRequests, "Quá nhiều lần đăng nhập sai. Vui lòng thử lại sau ít phút.")
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	var req loginRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		WriteError(w, http.StatusBadRequest, "Dữ liệu đăng nhập không hợp lệ")
		return
	}

	if !h.auth.VerifyCredentials(req.Username, req.Password) {
		h.auth.RecordFailure(r)
		WriteError(w, http.StatusUnauthorized, "Tài khoản hoặc mật khẩu không chính xác")
		return
	}

	h.auth.ClearFailures(r)
	token, exp := h.auth.CreateSessionToken(req.Username)
	h.auth.SetSessionCookie(w, token, exp)
	WriteJSON(w, http.StatusOK, map[string]any{
		"authenticated": true,
		"username":      req.Username,
		"token":         token,
		"expiresAt":     exp.Format(time.RFC3339),
		"expiresInDays": 30,
	})
}

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	h.auth.ClearSessionCookie(w)
	WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	user, exp, ok := h.auth.AuthenticatedSession(r)
	if !ok {
		WriteError(w, http.StatusUnauthorized, "Chưa đăng nhập")
		return
	}
	WriteJSON(w, http.StatusOK, map[string]any{
		"authenticated": true,
		"username":      user,
		"expiresAt":     exp.Format(time.RFC3339),
		"expiresInDays": 30,
	})
}
