# Codex Gallery

[English](README.md) · Tiếng Việt

Codex Gallery là thư viện dùng chung cho nhóm lab, gồm tài liệu, slide, công cụ tương tác và các tài nguyên khác. Thư viện công khai song ngữ chạy trên Vercel. Docker cung cấp kho riêng với đăng nhập Keycloak, cổng quản trị và cổng thành viên.

Dự án hướng đến việc cho phép các AI agent tải lên và tải xuống qua MCP theo quyền của từng nhóm lab.

## Chạy Docker

```sh
npm run setup:env
docker compose --profile monitoring up --build -d
```

Mở thư viện tại [localhost:8080](http://localhost:8080). Chọn **Đăng nhập** hoặc mở `/vi/admin` và `/vi/user`. Tệp `.env` chứa thông tin đăng nhập ban đầu, khóa mã hóa và thông tin truy cập các dịch vụ. Lệnh thiết lập giữ nguyên `.env` nếu tệp đã tồn tại. Dùng giao diện Keycloak tại `/auth/admin/` để quản lý các tài khoản đã tạo.

Grafana chạy tại [localhost:3001](http://localhost:3001) khi bật profile giám sát. PostgreSQL, Redis và MinIO nằm trong mạng nội bộ Docker. Giữ khóa mã hóa cùng bản sao lưu đã mã hóa. Dùng HTTPS khi triển khai ngoài localhost.

## Thêm artifact

Trong cổng admin, nhập HTML bằng Monaco Editor hoặc tải tệp lên. Quản trị viên có thể giới hạn artifact cho một người dùng hoặc chia sẻ với mọi thành viên đã đăng nhập. Tài khoản xuất hiện trong danh sách sau lần đăng nhập đầu tiên.

NestJS kiểm tra quyền ở từng lượt đọc và mã hóa nội dung trước khi ghi vào MinIO. Metadata trong PostgreSQL cũng được mã hóa. BullMQ kiểm tra dữ liệu đã lưu và Socket.IO cập nhật trạng thái. Bản xem trước riêng tư hiển thị HTML trong sandbox với JavaScript bị tắt.

Để thêm artifact công khai, dùng tệp HTML độc lập hoặc link HTTPS đến tài nguyên đã xuất bản. Viết tên, mô tả và danh mục bằng tiếng Việt hoặc tiếng Anh.

```sh
npm run add -- --slug weekly-planner --title 'Kế hoạch tuần' \
  --description 'Sắp xếp công việc theo ngày.' --category 'Năng suất' \
  --file ./weekly-planner.html
```

Dùng đồng thời `--title-en`, `--description-en` và `--category-en` nếu muốn thêm bản dịch tiếng Anh cho mục tiếng Việt. Dùng `--file-en` nếu có tệp HTML tiếng Anh riêng. Trang tiếng Việt ở `/`, trang tiếng Anh ở `/en/`. Chạy `npm run dev` để xem thư viện công khai cục bộ.

## Môi trường

| Nhánh Git | Môi trường |
| --- | --- |
| `develop` | Phát triển |
| `main` | Production |

`ci.yml` build và kiểm thử. Khi push lên hai nhánh trên, CI gọi `cd.yml` để deploy Vercel qua OIDC và xuất bản các image Gallery, API và Web trên GHCR. Địa chỉ triển khai được giữ trong cấu hình môi trường cục bộ. [Chart K3s](infra/k3s/README.md) dùng các image này cùng hạ tầng lưu trữ của cụm.
