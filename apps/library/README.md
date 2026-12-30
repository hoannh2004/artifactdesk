# Thư viện của bạn

Giao diện thư viện artifact, chạy bằng React 18, TypeScript và Tailwind CSS. Ứng dụng đang dùng dữ liệu mẫu trong `src/data.ts` và chưa nối với tài khoản hay API.

## Cài đặt và chạy

Cần Node.js 22 trở lên.

```sh
cd apps/library
npm install
npm run dev
```

Mở địa chỉ hiện trong terminal, mặc định là <http://localhost:5173>. Chạy `npm run build` để kiểm tra kiểu và tạo bản phát hành trong `dist/`.

## Dữ liệu và giao diện tối

- Artifact vừa tạo và thứ tự card được giữ trong `sessionStorage`, nên đóng tab là về lại dữ liệu mẫu. Kiểu lưới hoặc danh sách được giữ trong `localStorage`.
- `TODAY` trong `src/data.ts` là ngày cố định để nhãn "Hôm kia" khớp với bản thiết kế. Thay bằng ngày hiện tại khi nối dữ liệu thật.
- Giao diện mặc định là sáng. Thư viện đọc lựa chọn từ khóa `artifactdesk.theme` (`light` hay `dark`) trong `localStorage`.
