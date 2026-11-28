package auth

import (
	"crypto/hmac"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

const SessionCookieName = "banganh_session"
const SessionTTL = 30 * 24 * time.Hour

type jwtHeader struct {
	Alg string `json:"alg"`
	Typ string `json:"typ"`
}

type jwtClaims struct {
	Sub string `json:"sub"`
	Iss string `json:"iss"`
	Iat int64  `json:"iat"`
	Exp int64  `json:"exp"`
}

type Manager struct {
	adminUser    string
	adminPass    string
	secret       []byte
	cookieSecure bool

	mu       sync.Mutex
	attempts map[string]*attemptRecord
}

type attemptRecord struct {
	failures    int
	windowStart time.Time
}

func NewManager(adminUser, adminPass, secret string, cookieSecure bool) *Manager {
	return &Manager{
		adminUser:    adminUser,
		adminPass:    adminPass,
		secret:       []byte(secret),
		cookieSecure: cookieSecure,
		attempts:     make(map[string]*attemptRecord),
	}
}

func (m *Manager) VerifyCredentials(username, password string) bool {
	uOK := subtle.ConstantTimeCompare([]byte(strings.TrimSpace(username)), []byte(m.adminUser)) == 1
	pOK := subtle.ConstantTimeCompare([]byte(password), []byte(m.adminPass)) == 1
	return uOK && pOK
}

// CreateSessionToken issues a standard RFC 7519 HS256 JWT valid for 30 days.
func (m *Manager) CreateSessionToken(username string) (string, time.Time) {
	now := time.Now().UTC()
	exp := now.Add(SessionTTL)

	hdrBytes, _ := json.Marshal(jwtHeader{Alg: "HS256", Typ: "JWT"})
	claimsBytes, _ := json.Marshal(jwtClaims{
		Sub: username,
		Iss: "banganhstore",
		Iat: now.Unix(),
		Exp: exp.Unix(),
	})

	headerB64 := base64.RawURLEncoding.EncodeToString(hdrBytes)
	payloadB64 := base64.RawURLEncoding.EncodeToString(claimsBytes)
	signingInput := headerB64 + "." + payloadB64
	sigB64 := base64.RawURLEncoding.EncodeToString(m.signRaw(signingInput))

	return signingInput + "." + sigB64, exp
}

// VerifySessionToken validates a 3-part HS256 JWT and returns subject + expiry.
func (m *Manager) VerifySessionToken(token string) (string, time.Time, bool) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return "", time.Time{}, false
	}

	signingInput := parts[0] + "." + parts[1]
	providedSig, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil || len(providedSig) == 0 {
		return "", time.Time{}, false
	}
	expectedSig := m.signRaw(signingInput)
	if !hmac.Equal(providedSig, expectedSig) {
		return "", time.Time{}, false
	}

	hdrRaw, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return "", time.Time{}, false
	}
	var hdr jwtHeader
	if err := json.Unmarshal(hdrRaw, &hdr); err != nil {
		return "", time.Time{}, false
	}
	if hdr.Alg != "HS256" || (hdr.Typ != "" && !strings.EqualFold(hdr.Typ, "JWT")) {
		return "", time.Time{}, false
	}

	claimsRaw, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return "", time.Time{}, false
	}
	var claims jwtClaims
	if err := json.Unmarshal(claimsRaw, &claims); err != nil {
		return "", time.Time{}, false
	}
	if claims.Sub == "" || claims.Exp <= 0 || time.Now().Unix() > claims.Exp {
		return "", time.Time{}, false
	}

	return claims.Sub, time.Unix(claims.Exp, 0).UTC(), true
}

func (m *Manager) signRaw(data string) []byte {
	mac := hmac.New(sha256.New, m.secret)
	_, _ = mac.Write([]byte(data))
	return mac.Sum(nil)
}

func (m *Manager) sameSiteMode() http.SameSite {
	if m.cookieSecure {
		return http.SameSiteNoneMode
	}
	return http.SameSiteLaxMode
}

func (m *Manager) SetSessionCookie(w http.ResponseWriter, token string, expiresAt time.Time) {
	http.SetCookie(w, &http.Cookie{
		Name:     SessionCookieName,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: m.sameSiteMode(),
		Secure:   m.cookieSecure,
		MaxAge:   int(SessionTTL.Seconds()),
		Expires:  expiresAt,
	})
}

func (m *Manager) ClearSessionCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     SessionCookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		SameSite: m.sameSiteMode(),
		Secure:   m.cookieSecure,
		MaxAge:   -1,
		Expires:  time.Unix(0, 0),
	})
}

func (m *Manager) AuthenticatedSession(r *http.Request) (string, time.Time, bool) {
	if authHeader := strings.TrimSpace(r.Header.Get("Authorization")); strings.HasPrefix(authHeader, "Bearer ") {
		token := strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
		if user, exp, ok := m.VerifySessionToken(token); ok {
			return user, exp, true
		}
	}
	c, err := r.Cookie(SessionCookieName)
	if err != nil || c.Value == "" {
		return "", time.Time{}, false
	}
	return m.VerifySessionToken(c.Value)
}

func (m *Manager) AuthenticatedUser(r *http.Request) (string, bool) {
	user, _, ok := m.AuthenticatedSession(r)
	return user, ok
}

func (m *Manager) IsRateLimited(r *http.Request) bool {
	ip := clientIP(r)
	m.mu.Lock()
	defer m.mu.Unlock()

	rec, ok := m.attempts[ip]
	if !ok {
		return false
	}
	if time.Since(rec.windowStart) > 15*time.Minute {
		delete(m.attempts, ip)
		return false
	}
	return rec.failures >= 10
}

func (m *Manager) RecordFailure(r *http.Request) {
	ip := clientIP(r)
	m.mu.Lock()
	defer m.mu.Unlock()

	rec, ok := m.attempts[ip]
	if !ok || time.Since(rec.windowStart) > 15*time.Minute {
		m.attempts[ip] = &attemptRecord{failures: 1, windowStart: time.Now()}
		return
	}
	rec.failures++
}

func (m *Manager) ClearFailures(r *http.Request) {
	ip := clientIP(r)
	m.mu.Lock()
	defer m.mu.Unlock()
	delete(m.attempts, ip)
}

func clientIP(r *http.Request) string {
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		parts := strings.Split(xff, ",")
		if len(parts) > 0 {
			return strings.TrimSpace(parts[0])
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}
