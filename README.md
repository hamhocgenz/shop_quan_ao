# shop_quan_ao

Website giới thiệu & trưng bày sản phẩm thời trang nam **Băng Anh Store** (tối ưu cho **Render Free** + **Vercel Free**).

## Công nghệ sử dụng
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **Backend**: Go 1.26, Pure-Go SQLite (`modernc.org/sqlite`, chế độ WAL, `CGO_ENABLED=0`)
- **Xác thực Quản trị (`/admin`)**: Chuẩn RFC 7519 HS256 JWT thời hạn **30 ngày** (`localStorage` + `HttpOnly` cookie)
- **Liên hệ trực tiếp (1 chạm)**: Gọi điện `0359.748.769`, Chat Zalo `0359748769`, Facebook Page

## Chạy ở máy cá nhân (Local Development)

1. Cài đặt dependencies frontend:
   ```bash
   npm install
   ```
2. Tạo cấu hình backend từ mẫu `backend/.env.example`:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Khởi chạy đồng thời Backend Go (`:3001`) + Frontend Vite (`:5173`):
   ```bash
   npm run dev
   ```
4. Build kiểm tra production:
   ```bash
   npm run build
   ```

Xem hướng dẫn chi tiết deploy lên **Render Free**, **Vercel Free** và **nối tên miền riêng** tại [DEPLOY.md](./DEPLOY.md).
