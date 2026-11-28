package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"banganhstore-api/internal/auth"
	"banganhstore-api/internal/config"
	"banganhstore-api/internal/handler"
	"banganhstore-api/internal/store"
)

func main() {
	cfg := config.Load()

	st, err := store.New(cfg.DBPath)
	if err != nil {
		log.Fatalf("init sqlite store failed: %v", err)
	}
	defer func() { _ = st.Close() }()

	authMgr := auth.NewManager(cfg.AdminUsername, cfg.AdminPassword, cfg.SessionSecret, cfg.CookieSecure)
	authHandler := handler.NewAuthHandler(authMgr)
	prodHandler := handler.NewProductHandler(st, authMgr, cfg.SiteURL)
	catHandler := handler.NewCategoryHandler(st)
	uploadHandler := handler.NewUploadHandler(st)
	settingsHandler := handler.NewSettingsHandler(st)

	mux := http.NewServeMux()

	// Public API & SEO routes
	mux.HandleFunc("GET /api/health", prodHandler.Health)
	mux.HandleFunc("GET /api/categories", catHandler.List)
	mux.HandleFunc("GET /api/products", prodHandler.List)
	mux.HandleFunc("GET /api/products/{idOrSlug}", prodHandler.Detail)
	mux.HandleFunc("GET /api/media/{id}", uploadHandler.ServeMedia)
	mux.HandleFunc("GET /api/settings", settingsHandler.Get)
	mux.HandleFunc("GET /sitemap.xml", prodHandler.Sitemap)

	// Auth routes
	mux.HandleFunc("POST /api/auth/login", authHandler.Login)
	mux.HandleFunc("POST /api/auth/logout", authHandler.Logout)
	mux.HandleFunc("GET /api/auth/me", authHandler.Me)

	// Protected Admin routes — Products
	mux.HandleFunc("GET /api/stats", handler.RequireAdmin(authMgr, prodHandler.Stats))
	mux.HandleFunc("POST /api/products", handler.RequireAdmin(authMgr, prodHandler.Create))
	mux.HandleFunc("POST /api/products/bulk-delete", handler.RequireAdmin(authMgr, prodHandler.BulkDelete))
	mux.HandleFunc("PUT /api/products/{id}", handler.RequireAdmin(authMgr, prodHandler.Update))
	mux.HandleFunc("PATCH /api/products/{id}/toggle", handler.RequireAdmin(authMgr, prodHandler.Toggle))
	mux.HandleFunc("DELETE /api/products/{id}", handler.RequireAdmin(authMgr, prodHandler.Delete))

	// Protected Admin routes — Categories
	mux.HandleFunc("POST /api/categories", handler.RequireAdmin(authMgr, catHandler.Create))
	mux.HandleFunc("PUT /api/categories/{slug}", handler.RequireAdmin(authMgr, catHandler.Update))
	mux.HandleFunc("DELETE /api/categories/{slug}", handler.RequireAdmin(authMgr, catHandler.Delete))

	// Protected Admin routes — Media, Settings & Backup
	mux.HandleFunc("POST /api/upload", handler.RequireAdmin(authMgr, uploadHandler.Upload))
	mux.HandleFunc("PUT /api/settings", handler.RequireAdmin(authMgr, settingsHandler.Update))
	mux.HandleFunc("GET /api/admin/export", handler.RequireAdmin(authMgr, prodHandler.Export))
	mux.HandleFunc("POST /api/admin/import", handler.RequireAdmin(authMgr, prodHandler.Import))

	// Production SPA static serving from dist/ if available
	distIndex := filepath.Join(cfg.DistDir, "index.html")
	if _, err := os.Stat(distIndex); err == nil {
		distFS := http.FileServer(http.Dir(cfg.DistDir))
		mux.Handle("/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if strings.HasPrefix(r.URL.Path, "/api/") || strings.HasPrefix(r.URL.Path, "/uploads/") {
				http.NotFound(w, r)
				return
			}
			cleanPath := filepath.Clean(strings.TrimPrefix(r.URL.Path, "/"))
			fullPath := filepath.Join(cfg.DistDir, cleanPath)
			if info, err := os.Stat(fullPath); err == nil && !info.IsDir() {
				if strings.HasPrefix(r.URL.Path, "/assets/") {
					w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
				}
				distFS.ServeHTTP(w, r)
				return
			}
			http.ServeFile(w, r, distIndex)
		}))
	}

	rootHandler := handler.CORSMiddleware(
		cfg.CORSOrigins,
		handler.SecurityHeaders(handler.GzipMiddleware(mux)),
	)

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           rootHandler,
		ReadHeaderTimeout: 10 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		log.Printf("Băng Anh Store Go+SQLite API listening on http://localhost:%s (db=%s)", cfg.Port, cfg.DBPath)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)
}
