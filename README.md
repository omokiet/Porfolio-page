# Portfolio: Cao Võ Tuấn Kiệt (kietcvt)

🔗 **Live Demo:** [https://omokiet.github.io/Porfolio-page/](https://omokiet.github.io/Porfolio-page/)

Trang web hồ sơ cá nhân theo phong cách terminal/tactical (CTFd dark theme), xây dựng dạng Single Page Application tập trung vào tốc độ tải, bằng chứng dự án thực tế và hỗ trợ song ngữ Việt / Anh.

## Công Nghệ
- **Frontend:** React 19, TypeScript
- **3D Sandbox (Lazy Chunk):** Three.js + Web Audio API (`#backrooms`)
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS 4.0
- **Motion & Icons:** Framer Motion, Lucide React, Phosphor React
- **State Management:** React Context / Hooks

## Tính Năng Nổi Bật
- Giao diện dark terminal sắc nét (`JetBrains Mono` + `Archivo`), tôn trọng `prefers-reduced-motion`.
- Bộ lọc dự án theo nhóm (`DevOps & Bảo mật`, `Web & Hệ thống`) kèm ảnh chụp thực tế và card terminal/schema cho các hệ thống chưa có UI công khai.
- Thanh điều hướng `Dock` thích ứng mobile, tích hợp ScrollSpy và nhãn trợ năng (`aria-*`).
- Hỗ trợ song ngữ (Tiếng Việt / English), tải trực tiếp 2 bản CV (`DevOps` & `Backend`), và footer liên hệ đầy đủ (GitHub, LinkedIn, Email).
- **Backrooms, nơi này đang cố nhớ**: cuộn quá đáy trang, bấm `[NOCLIP]` hoặc mở `#backrooms` để rơi xuống một cảnh 3D đi bộ được theo phong cách found footage. Gần mặt đất nó nhớ sai, càng xuống sâu càng đúng. Chỉ tải khi khách cuộn gần tới cuối trang.
- Đầy đủ metadata SEO (`meta description`, OpenGraph, Twitter Card).

## Cài Đặt & Khởi Chạy

```bash
# Clone dự án
git clone https://github.com/omokiet/Porfolio-page.git

# Cài đặt thư viện
npm install

# Chạy server development
npm run dev

# Build production
npm run build

# Kiểm tra phần Backrooms (cần Node 22.18 trở lên)
npm test
node scripts/backrooms/visit.mjs   # mở Edge/Chrome ẩn và đi hết một vòng
```

## Liên Hệ
- **Email:** kiettuanvocao2005@gmail.com
- **GitHub:** [@omokiet](https://github.com/omokiet)
