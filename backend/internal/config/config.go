package config

import (
	"bufio"
	"crypto/rand"
	"encoding/hex"
	"os"
	"path/filepath"
	"strings"
)

type Config struct {
	Port          string
	DBPath        string
	AdminUsername string
	AdminPassword string
	SessionSecret string
	CORSOrigins   []string
	SiteURL       string
	DataDir       string
	UploadsDir    string
	DistDir       string
	CookieSecure  bool
}

func Load() Config {
	loadDotEnv(".env")

	secret := strings.TrimSpace(os.Getenv("SESSION_SECRET"))
	if secret == "" {
		b := make([]byte, 32)
		_, _ = rand.Read(b)
		secret = hex.EncodeToString(b)
	}

	rawCORS := getEnvOrDefault("CORS_ORIGINS", "http://localhost:5173,https://*.vercel.app")
	var corsOrigins []string
	for _, part := range strings.Split(rawCORS, ",") {
		if trimmed := strings.TrimSpace(part); trimmed != "" {
			corsOrigins = append(corsOrigins, strings.TrimRight(trimmed, "/"))
		}
	}

	return Config{
		Port:          getEnvOrDefault("PORT", "3001"),
		DBPath:        filepath.Clean(getEnvOrDefault("DB_PATH", "./data/banganh.db")),
		AdminUsername: getEnvOrDefault("ADMIN_USERNAME", "admin"),
		AdminPassword: getEnvOrDefault("ADMIN_PASSWORD", "Banganh@2026"),
		SessionSecret: secret,
		CORSOrigins:   corsOrigins,
		SiteURL:       strings.TrimRight(getEnvOrDefault("SITE_URL", "https://banganhstore.vercel.app"), "/"),
		DataDir:       filepath.Clean(getEnvOrDefault("DATA_DIR", "./data")),
		UploadsDir:    filepath.Clean(getEnvOrDefault("UPLOADS_DIR", "./uploads")),
		DistDir:       filepath.Clean(getEnvOrDefault("DIST_DIR", "../dist")),
		CookieSecure:  strings.EqualFold(os.Getenv("COOKIE_SECURE"), "true"),
	}
}

func getEnvOrDefault(key, fallback string) string {
	val := strings.TrimSpace(os.Getenv(key))
	if val == "" {
		return fallback
	}
	return val
}

func loadDotEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()

	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		idx := strings.IndexByte(line, '=')
		if idx <= 0 {
			continue
		}
		key := strings.TrimSpace(line[:idx])
		val := strings.TrimSpace(line[idx+1:])
		val = strings.Trim(val, `"'`)
		if key != "" && os.Getenv(key) == "" {
			_ = os.Setenv(key, val)
		}
	}
}
