# Studio Poster Sản Phẩm

Từ 1 ảnh sản phẩm → bộ 10 poster quảng cáo đồng bộ (khổ 4:5 / 1:1 / 9:16), vẽ ngay trên trình duyệt, 0 tín dụng.

- Chạy trên máy: bấm đúp `MO STUDIO POSTER SAN PHAM.bat` → http://127.0.0.1:5183 (cần Node.js).
- Tự xoá nền trắng/nền một màu, tự lấy màu thương hiệu từ ảnh.
- Chỉ in chữ người dùng nhập (tên, slogan, giá, 3 lợi ích, liên hệ) — ô trống thì không in.
- Bản Thường tải 3 tấm đầu; PRO (99K) tải đủ 10 tấm + .zip. Sửa `MO_KHOA_PRO` trong `app.js`.
- "Dựng cảnh AI" (Gemini tạo ảnh, TỐN PHÍ) mặc định TẮT; bật bằng biến môi trường `BAT_ANH_AI=1` + `GEMINI_API_KEY`. Khi tắt, app cho sao chép câu lệnh AI theo Skill poster-san-pham.

Ứng dụng do Nhật Phong tự làm – mời dùng thử và góp ý.
