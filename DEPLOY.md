# Hướng dẫn triển khai Băng Anh Store (Render Free + Vercel Free + Nối Domain)

Kiến trúc:
- **Frontend (ReactJS + Vite)**: Deploy miễn phí trên **Vercel** (`vercel.json`)
- **Backend (Go 1.26 + SQLite `modernc.org/sqlite`)**: Deploy miễn phí trên **Render** (`render.yaml` / `backend/Dockerfile`)

---

## Phần 1: Deploy Backend Go + SQLite lên Render Free

1. Đẩy mã nguồn lên GitHub repository (`backend/.env`, `backend/data/`, `node_modules/`, `dist/`, `bin/` đã nằm trong `.gitignore`).
2. Đăng nhập [Render](https://render.com) -> **New +** -> **Blueprint** -> chọn repo `shop_quan_ao` để đọc sẵn `render.yaml` (hoặc chọn **Web Service** thủ công).
3. Nếu tạo **Web Service** thủ công, điền đúng các thông số sau:
   - **Root Directory**: `backend`
   - **Runtime**: `Go` (hoặc `Docker` dùng `backend/Dockerfile`)
   - **Build Command**: `CGO_ENABLED=0 go build -ldflags="-s -w" -o server ./cmd/server`
   - **Start Command**: `./server`
   - **Instance Type**: `Free`
   - **Health Check Path**: `/api/health`
4. Khai báo **Environment Variables** trên Render:
   - `GOTOOLCHAIN`: `auto` (giúp Go trên Render tự tải đúng toolchain Go `1.26` theo `backend/go.mod`)
   - `DB_PATH`: `./data/banganh.db`
   - `ADMIN_USERNAME`: `admin` (hoặc tên tài khoản quản trị bạn muốn)
   - `ADMIN_PASSWORD`: mật khẩu mạnh của bạn
   - `SESSION_SECRET`: chuỗi ngẫu nhiên 64 ký tự (nút **Generate** hoặc `generateValue`)
   - `COOKIE_SECURE`: `true`
   - `CORS_ORIGINS`: `https://<ten-project>.vercel.app,https://*.vercel.app`
   - `SITE_URL`: `https://<ten-project>.vercel.app`
5. Bấm **Create Web Service**. Đợi build xong, kiểm tra `<url-render>/api/health` trả về `{"ok": true, ...}`.

> **Lưu ý về Render Free**:
> - Gói Render Free sẽ ngủ (sleep) sau ~15 phút không có truy cập; có thể dùng [UptimeRobot](https://uptimerobot.com) miễn phí ping `/api/health` mỗi **10–14 phút** để phản hồi nhanh hơn.
> - Ổ đĩa tạm trên Render Free sẽ reset mỗi lần deploy lại code mới. Hãy vào `/admin` -> tab **Sao lưu & Hệ thống** để bấm **Xuất sao lưu JSON** định kỳ và **Khôi phục từ tệp JSON** chỉ với 1 click sau khi redeploy.

---

## Phần 2: Deploy Frontend ReactJS lên Vercel Free

1. Đăng nhập [Vercel](https://vercel.com) -> **Add New...** -> **Project** -> Import GitHub repo `shop_quan_ao`.
2. Kiểm tra phần **Configure Project**:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `.` (để mặc định thư mục gốc)
   - **Build Command**: `npm run build:fe`
   - **Output Directory**: `dist`
3. Thêm **Environment Variables** trên Vercel:
   - `VITE_API_URL`: `https://<ten-service-render>.onrender.com` (URL backend Render ở Phần 1, **không** có dấu `/` ở cuối)
   - `VITE_SITE_URL`: `https://<ten-project>.vercel.app`
4. Bấm **Deploy**. Vercel sẽ tự áp dụng `vercel.json` cho SPA routing, security headers và cache ảnh tĩnh.
5. Quay lại **Render** -> cập nhật chính xác `CORS_ORIGINS` và `SITE_URL` nếu URL `.vercel.app` thực tế khác tên mặc định rồi **Save Changes** (Render tự restart).

---

## Phần 3: Nối tên miền riêng (Custom Domain)

Giả sử tên miền của bạn là **`banganhstore.vn`** (hoặc `yourdomain.com`):

### Bước A — Nối domain chính vào Frontend (Vercel)
1. Vào Vercel Project -> **Settings** -> **Domains** -> nhập `banganhstore.vn` -> bấm **Add** (Vercel tự gợi ý thêm cả `www.banganhstore.vn` chuyển hướng về domain chính).
2. Vào trang quản lý DNS của nhà cung cấp tên miền (Cloudflare, Tenten, P.A Việt Nam, Namecheap...):
   - Bản ghi root `@` (`banganhstore.vn`): Loại **`A`**, Value **`76.76.21.21`**
   - Bản ghi `www`: Loại **`CNAME`**, Value **`cname.vercel-dns.com`**
   - *(Nếu dùng Cloudflare: tạm để **DNS only / mây xám** khi chờ Vercel xác thực SSL xong)*.
3. Quay lại Vercel bấm **Refresh** để kiểm tra trạng thái **Valid Configuration** & SSL HTTPS tự động được cấp.

### Bước B — Nối subdomain API vào Backend (Render) *(khuyến nghị)*
1. Vào Render Web Service -> **Settings** -> **Custom Domains** -> bấm **Add Custom Domain** -> nhập `api.banganhstore.vn`.
2. Vào trình quản lý DNS tạo thêm bản ghi:
   - Host **`api`**: Loại **`CNAME`**, Value **`<ten-service-render>.onrender.com`**
   - *(Nếu dùng Cloudflare: tắt proxy mây cam -> **DNS only** để Render xác thực chứng chỉ SSL Let's Encrypt)*.
3. Đợi Render báo **Verified** & cấp HTTPS xong (`https://api.banganhstore.vn/api/health` hoạt động).
*(Nếu không muốn gắn subdomain `api.`, bạn vẫn giữ nguyên `VITE_API_URL=https://<ten-service>.onrender.com` bình thường).*

### Bước C — Cập nhật đồng bộ Env sau khi nối domain
1. **Trên Render (Environment Variables)**:
   - `CORS_ORIGINS`: `https://banganhstore.vn,https://www.banganhstore.vn,https://<ten-project>.vercel.app`
   - `SITE_URL`: `https://banganhstore.vn`
   - `COOKIE_SECURE`: `true`
   *(Lưu lại để Render restart áp dụng CORS & cookie cross-site mới).*
2. **Trên Vercel (Environment Variables)**:
   - `VITE_API_URL`: `https://api.banganhstore.vn` *(hoặc URL `.onrender.com`)*
   - `VITE_SITE_URL`: `https://banganhstore.vn`
   - Vào tab **Deployments** -> chọn bản deploy mới nhất -> bấm **Redeploy** (bắt buộc rebuild FE vì `VITE_*` được nhúng lúc build).
3. **Cập nhật SEO `robots.txt`**:
   - Đổi dòng `Sitemap:` trong `public/robots.txt` sang `https://api.banganhstore.vn/sitemap.xml` (hoặc trỏ từ domain chính nếu rewrite `/sitemap.xml`) rồi commit & push để Vercel tự deploy lại.
