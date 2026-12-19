# Codex Gallery

Thư viện các công cụ, bản mẫu và thử nghiệm tương tác do Codex tạo. Mỗi artifact có trang riêng tại `/a/<slug>/` để xem và chia sẻ.

## Chạy cục bộ

Với Node.js 22 trở lên, chạy `npm run dev` và mở [http://127.0.0.1:4173](http://127.0.0.1:4173). Chạy `npm run build` để tạo trang tĩnh trong `dist/`.

## Thêm artifact

Thêm một tệp HTML độc lập với CSS và JavaScript nhúng.

```sh
npm run add -- --slug ke-hoach-tuan --title 'Kế hoạch tuần' \
  --description 'Sắp xếp công việc theo ngày.' --category 'Năng suất' \
  --file ./ke-hoach-tuan.html
```

Dùng `--url` với link HTTPS đã triển khai cho artifact có backend hoặc tài nguyên được tải từ nơi khác. Trang chi tiết sẽ có nút mở trang gốc.

```sh
npm run add -- --slug demo-web --title 'Demo web' \
  --description 'Bản demo công khai.' --category 'Tiện ích' \
  --url https://example.com/
```

Lệnh cập nhật `artifacts.json` và chép tệp HTML vào `artifacts/<slug>/index.html` nếu có. Giữ nguyên slug khi sửa artifact để các link đã chia sẻ tiếp tục hoạt động. Các bản xem trước HTML chạy trong iframe sandbox, chỉ hỗ trợ tài nguyên nhúng.

## Triển khai Vercel

Import repo này vào Vercel hoặc chạy `vercel deploy --prod` từ thư mục repo. Vercel dùng `vercel.json` để build và phục vụ `dist/`. Khi liên kết với GitHub, push lên nhánh production để cập nhật thư viện.
