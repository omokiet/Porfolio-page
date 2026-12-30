# Cao Võ Tuấn Kiệt

Tôi là sinh viên năm 4 ngành Công nghệ thông tin, Trường Đại học Sư phạm TP.HCM. Tôi học và làm DevOps, Backend, Cloud, và sẵn sàng cho cơ hội thực tập hoặc fresher.

*Final-year IT student in Ho Chi Minh City, focused on DevOps and Backend. The site is in Vietnamese and English.*

**[Mở trang web](https://omokiet.github.io/Porfolio-page/)** · [CV DevOps](https://omokiet.github.io/Porfolio-page/cv-devops.pdf) · [CV Backend](https://omokiet.github.io/Porfolio-page/cv-backend.pdf) · [LinkedIn](https://www.linkedin.com/in/v%C3%B5-tu%E1%BA%A5n-ki%E1%BB%87t-cao-a00160405/) · [Email](mailto:kiettuanvocao2005@gmail.com)

[![Trang chủ của portfolio](docs/images/portfolio.jpg)](https://omokiet.github.io/Porfolio-page/)

## Việc tôi đã làm

| Dự án | Nó làm gì | Công nghệ |
|---|---|---|
| [Uptime Guardian](https://github.com/omokiet/Uptime-Guardian) | Giám sát dịch vụ từ nhiều vùng cùng lúc, báo qua Telegram khi có sự cố. 171 bài kiểm thử, phủ 90% mã. | FastAPI, Redis, RabbitMQ, PostgreSQL, Prometheus |
| [Zero-Knowledge Password Manager](https://github.com/omokiet/password-manager) | Két mật khẩu chạy ngoại tuyến trên Windows, macOS và Linux. Khóa dẫn xuất bằng Argon2id, dữ liệu mã hóa bằng SQLCipher. | Rust, Tauri v2, React |
| [Vul-Scanner](https://github.com/omokiet/Vul-scanner) | Quét cổng mạng, chứng chỉ SSL/TLS, header bảo mật, thư mục ẩn và tên miền phụ. | FastAPI, React, Docker |
| HCMUE Youth Portal | Quản lý hoạt động Đoàn - Hội của trường: ngày tình nguyện, mượn phòng, báo cáo, phân quyền. Làm cùng một nhóm sinh viên. | Next.js, Express, PostgreSQL |
| HEMIS HCMUE | Kho dữ liệu giáo dục đại học 13 phân hệ, 253 bảng, làm trong kỳ thực tập. Tạo 55 bảng, viết và sửa 148 hàm PL/pgSQL. | PostgreSQL, PL/pgSQL, FastAPI |

Các dự án còn lại nằm [trên trang](https://omokiet.github.io/Porfolio-page/#projects).

## Căn phòng dưới đáy trang

Màu của trang lấy từ chính căn phòng này: tường sơn hai màu với một đường chỉ nâu, dự án là những khung ảnh treo tường, cuối trang là sàn gạch bông. Càng cuộn xuống, ngày giờ của máy quay càng lùi về trước.

[![Căn trọ nhỏ còn sáng đèn, trên hình có dòng chữ My first ever home](docs/images/first-home.jpg)](https://omokiet.github.io/Porfolio-page/#backrooms)

Cuộn quá đáy trang là rơi xuống một nơi đang cố nhớ lại quá khứ của tôi, dựng theo tinh thần *The Backrooms* của Kane Pixels.

Gần mặt đất nó nhớ sai: tranh treo nằm ngang, âm ly chồng tới trần, ảnh nhòe không ra hình. Càng xuống sâu nó càng nhớ đúng, còn đèn phía sau thì cứ tắt dần. Dưới cùng là một căn trọ nhỏ còn sáng đèn. Đó là căn nhà đầu tiên của tôi, nơi tôi mở mắt và lần đầu nhận ra thế giới.

**[Rơi thẳng xuống đó](https://omokiet.github.io/Porfolio-page/#backrooms)**, nhớ đeo tai nghe.

![Mona Lisa treo nằm ngang ở hành lang, căn phòng nhớ sai, và đại sảnh tối có một căn trọ còn sáng đèn](docs/images/backrooms.jpg)

Về kỹ thuật:

- Ánh sáng được dò tia trước bằng một script Node trong repo, nên trình duyệt không phải tính bóng đèn nào.
- Dữ liệu 3D nặng 5,9 MB và chỉ tải khi có người rơi xuống.
- Một script tự mở trình duyệt, đi hết đường, rồi thử cả lúc mất mạng, lúc YouTube bị chặn và trên khung hình điện thoại.
- Model, bản thu và tranh của người khác đều được [ghi công](public/backrooms/ATTRIBUTION.md).

Muốn xem cách dựng thì vào [scripts/backrooms](scripts/backrooms/README.md).

## Trang này dùng gì

React 19, TypeScript, Vite 8 và Tailwind CSS 4. Phần 3D dùng Three.js và Web Audio. GitHub Actions đưa trang lên GitHub Pages mỗi khi `main` thay đổi.

## Chạy trên máy

```bash
git clone https://github.com/omokiet/Porfolio-page.git
cd Porfolio-page
npm install
npm run dev
```

## Liên hệ

[kiettuanvocao2005@gmail.com](mailto:kiettuanvocao2005@gmail.com) · [GitHub](https://github.com/omokiet) · [LinkedIn](https://www.linkedin.com/in/v%C3%B5-tu%E1%BA%A5n-ki%E1%BB%87t-cao-a00160405/)
