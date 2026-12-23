<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo-dark.svg">
    <img src="brand/logo.svg" width="400" alt="ArtifactDesk">
  </picture>
</h1>

<p align="center">Thư viện cho tài liệu, slide, báo cáo và artifact tương tác.</p>

<p align="center"><a href="README.md">English</a> · Tiếng Việt</p>

<p align="center"><a href="https://github.com/hoannh2004/artifactdesk/actions/workflows/ci.yml"><img src="https://github.com/hoannh2004/artifactdesk/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a></p>

<table>
<tr>
<td width="60" align="center"><img src="brand/icons/languages.svg" width="40" height="40" alt=""></td>
<td><strong>Hai ngôn ngữ</strong><br>Trang web có tiếng Việt và tiếng Anh.</td>
</tr>
<tr>
<td width="60" align="center"><img src="brand/icons/library.svg" width="40" height="40" alt=""></td>
<td><strong>Thư viện cá nhân</strong><br>Tìm các liên kết đã lưu và lọc theo loại, từ tài liệu đến mã nguồn.</td>
</tr>
<tr>
<td width="60" align="center"><img src="brand/icons/vault.svg" width="40" height="40" alt=""></td>
<td><strong>Kho riêng</strong><br>Đăng artifact HTML được mã hóa và chọn ai được mở từng mục.</td>
</tr>
<tr>
<td width="60" align="center"><img src="brand/icons/appearance.svg" width="40" height="40" alt=""></td>
<td><strong>Sáng, tối hoặc theo hệ thống</strong><br>Chọn giao diện bạn thích, hoặc theo cài đặt của thiết bị.</td>
</tr>
</table>

ArtifactDesk là thư viện cho tài liệu, slide, báo cáo và artifact tương tác. Vercel chạy trang web song ngữ. Amplify quản lý tài khoản, xác minh email, liên kết riêng, artifact HTML và nhóm của từng tài khoản trong PostgreSQL. Docker cung cấp kho riêng dùng Keycloak với cổng quản trị và cổng thành viên.

Các AI agent như Claude Code và Codex có thể tìm, đọc, tạo và sửa artifact [qua MCP](#kết-nối-ai-agent), bằng khóa có thể giới hạn trong một nhóm.

Giao diện thư viện mới nằm ở [`apps/library`](apps/library/README.md), chạy riêng với dữ liệu mẫu.

<a id="chạy-docker"></a>

## <img src="brand/icons/docker.svg" width="28" height="28" align="top" alt=""> Chạy Docker

```sh
npm run setup:env
docker compose --profile monitoring up --build -d
```

Mở [localhost:8080](http://localhost:8080) và chọn **Đăng nhập** hoặc **Đăng ký**. Người đăng ký có thể đăng nhập và chờ duyệt. Quản trị viên cấp quyền thành viên bằng vai trò `gallery-user` trong Keycloak tại `/auth/admin/`. Tệp `.env` chứa tài khoản ban đầu, khóa mã hóa và thông tin truy cập dịch vụ. Lệnh thiết lập giữ nguyên `.env` nếu tệp đã tồn tại.

Grafana chạy tại [localhost:3001](http://localhost:3001) khi bật profile giám sát. PostgreSQL, Redis và MinIO nằm trong mạng nội bộ Docker. Giữ khóa mã hóa cùng bản sao lưu đã mã hóa. Dùng HTTPS khi triển khai ngoài localhost.

<a id="kết-nối-trang-chào-mừng-với-cổng-đăng-nhập"></a>

## <img src="brand/icons/portal.svg" width="28" height="28" align="top" alt=""> Kết nối trang chào mừng với cổng đăng nhập

Để trang đăng nhập, đăng ký và trang chào mừng cùng tên miền, đặt `AMPLIFY_BACKEND_URL` và `AMPLIFY_BACKEND_PUBLISHABLE_KEY` trong dự án Vercel của môi trường tương ứng. Dùng khóa công khai từ bản triển khai Amplify. Thêm đúng địa chỉ gốc HTTPS của Vercel vào `backend.auth.trustedOrigins` trong cấu hình triển khai Amplify lưu ngoài Git, rồi triển khai môi trường Amplify trước khi triển khai Vercel. Giữ cấu hình `requireEmailVerification` bật.

Với cổng Docker/K3s hoặc Amplify chạy trên tên miền riêng, đặt địa chỉ gốc HTTPS của cổng vào `GALLERY_PORTAL_ORIGIN`. Trang chào mừng tạo liên kết sang cổng đó khi chưa đặt hai biến backend Amplify.

Để đo hiệu năng trang chào mừng bằng Cloudflare Web Analytics, thêm tên miền trong Cloudflare và đặt `GALLERY_CLOUDFLARE_WEB_ANALYTICS_TOKEN` thành token công khai trong đoạn mã Cloudflare cung cấp cho dự án Vercel tương ứng. Triển khai lại để áp dụng. Beacon chỉ chạy trên trang chào mừng khi khách chưa đăng nhập và địa chỉ không kèm query hay fragment. [Cấu hình Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/)

### Chống bot khi đăng ký và đăng nhập bằng Cloudflare Turnstile

1. Dùng widget Managed cho phép tên miền trang đăng ký, ví dụ `dev.artifactdesk.space` cho develop. [Cấu hình Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/)
2. Trong môi trường Amplify tương ứng, đặt `TURNSTILE_SIGNUP_ORIGIN` thành đúng origin Vercel của trang đăng ký và lưu `TURNSTILE_SECRET` dưới dạng bí mật phía máy chủ. Triển khai Amplify với origin đó trong `trustedOrigins`. Cấu hình preview và production đã cho phép `dev.artifactdesk.space` và `artifactdesk.space`, và tắt đăng ký trực tiếp bằng email và mật khẩu. Đặt `emailAndPassword.disableSignUp` tương tự trước khi bật ở môi trường khác. [Cấu hình xác thực Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-config.html)
3. Trong dự án Vercel tương ứng, đặt `GALLERY_TURNSTILE_SITE_KEY` thành khóa công khai của widget và `GALLERY_PORTAL_ORIGIN` thành origin **hosting** Amplify phục vụ `/api/signup`. Nếu dự án Vercel có nhiều tên miền, đặt `GALLERY_TURNSTILE_SIGNUP_ORIGIN` thành cùng origin đăng ký đã cấu hình trên Amplify để chuyển các liên kết đăng ký về đó. Triển khai lại Vercel, rồi kiểm tra đăng ký, xác minh email và đăng nhập.

Form đăng nhập và đăng ký cần `/api/signin` và `/api/signup`, nên Amplify luôn được triển khai trước website. CD tự làm việc này ở mỗi lần push: triển khai Amplify (`develop` lên preview, `main` lên production, gồm cả migration), kiểm tra hai route, rồi mới triển khai Vercel. Nếu Amplify lỗi, website giữ phiên bản hiện tại. GitHub đăng nhập AWS bằng OIDC qua hai role trong [`infra/aws/github-deploy.yml`](infra/aws/github-deploy.yml); ARN của chúng nằm ở biến repository `AWS_ROLE_DEVELOP` và `AWS_ROLE_PRODUCTION`.

Khi triển khai bằng tay, giữ đúng thứ tự đó và kiểm tra route trước:

```sh
node scripts/check-turnstile-routes.mjs https://<origin-hosting-amplify> https://<origin-đăng-ký>
```

Form đăng nhập dùng cùng widget, và `/api/signin` kiểm tra token của widget. Amplify không có thiết lập CAPTCHA cho đăng nhập, nên cách này chặn bot dùng form nhưng không chặn yêu cầu gửi thẳng tới backend. Để an toàn hơn, mỗi thành viên có thể bật xác thực hai lớp (app xác thực và mã dự phòng) trong thư viện, ở **Cài đặt**, mục **Bảo mật**. Mục này cũng có đổi mật khẩu và đăng xuất các thiết bị khác.

<a id="thêm-artifact"></a>

## <img src="brand/icons/add.svg" width="28" height="28" align="top" alt=""> Thêm artifact

Mọi thành viên đều tạo được artifact. Mở **Kho riêng**, chọn **Tạo artifact**, rồi dán HTML hoặc mở tệp HTML (tối đa 2 MB). Artifact mới chỉ người tạo và quản trị viên xem được. Người tạo có thể sửa hoặc xóa bất cứ lúc nào.

Để cả nhóm dùng chung một chỗ, chọn **Tạo nhóm** và thêm thành viên bằng tên đăng nhập. Người được thêm cần đăng nhập ít nhất một lần. Mọi thành viên xem và thêm được artifact của nhóm. Người tạo artifact và trưởng nhóm sửa hoặc xóa được, nhưng chỉ người tạo mới chia sẻ được sang nơi khác. Khi người tạo rời nhóm, artifact vẫn ở lại nhóm. Khi nhóm bị xóa, artifact trở về riêng tư cho người tạo. Quản trị viên còn có thể chia sẻ với một người cụ thể hoặc với mọi thành viên.

NestJS kiểm tra quyền ở từng lượt đọc và mã hóa nội dung trước khi ghi vào MinIO. Tên nhóm và metadata của artifact trong PostgreSQL cũng được mã hóa. BullMQ kiểm tra dữ liệu đã lưu và Socket.IO cập nhật trạng thái. Bản xem trước chạy JavaScript viết trong tệp, trong một khung cách ly không tải hay mở được trang web khác và không truy cập được trang ArtifactDesk.

Trên trang dùng Amplify, mở **Thư viện của tôi** rồi chọn **Artifact**. Tạo artifact và nhóm theo cùng luật như trên, nhưng thêm thành viên bằng email của tài khoản đã xác minh. Mỗi tài khoản tạo tối đa 200 artifact. Quyền xem và sửa do chính sách hàng (RLS) của PostgreSQL kiểm tra. Bản xem trước chạy trong trang `/sandbox/`, với chính sách bảo mật riêng trong `vercel.json`. Bản này chưa mã hóa nội dung như bản Docker. CD chạy migration trong `apps/amplify-preview/migrations` trước khi triển khai trang web.

<a id="kết-nối-ai-agent"></a>

### Kết nối AI agent qua MCP

1. Trong **Thư viện của tôi**, mở **Cài đặt**, mục **AI agent** và tạo khóa. Chọn phạm vi (mọi artifact bạn xem được, hoặc một nhóm), quyền ghi và thời hạn.
2. Chép cấu hình cho Claude Code, Codex hoặc agent khác. Khóa chỉ hiện một lần, và hệ thống chỉ lưu mã băm của khóa.
3. Dán một prompt mẫu trong cùng trang vào agent.

Máy chủ nằm ở `/mcp/` trên tên miền của website, có các công cụ `get_access`, `list_artifacts`, `get_artifact`, `create_artifact`, `update_artifact` và hai prompt `create-artifact`, `improve-artifact`. Khóa thay mặt người tạo ra nó, theo cùng luật như thư viện, và không xóa được artifact. Khóa ngừng hoạt động khi hết hạn hoặc bị xóa, không phải khi đổi mật khẩu (form đổi mật khẩu có lựa chọn xóa mọi khóa); khóa của một nhóm mất theo nhóm đó. Ứng dụng kết nối phải gửi được header `Authorization`; chưa hỗ trợ connector claude.ai cần OAuth.

[`api/mcp.js`](api/mcp.js) chạy dưới dạng Vercel function và dùng `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY` của dự án. Nội dung artifact được gửi sang Amplify dạng base64, giống form trong thư viện, vì tường lửa của Amplify trả `403` khi nội dung yêu cầu có HTML. Kho riêng tư chạy bằng Docker chưa có máy chủ MCP.

Để thêm artifact vào thư viện dành cho thành viên, dùng tệp HTML độc lập hoặc link HTTPS đến tài nguyên đã xuất bản. Viết tên, mô tả và danh mục bằng tiếng Việt hoặc tiếng Anh.

```sh
npm run add -- --slug weekly-planner --title 'Kế hoạch tuần' \
  --description 'Sắp xếp công việc theo ngày.' --category 'Năng suất' \
  --file ./weekly-planner.html
```

Dùng đồng thời `--title-en`, `--description-en` và `--category-en` nếu muốn thêm bản dịch tiếng Anh cho mục tiếng Việt. Dùng `--file-en` nếu có tệp HTML tiếng Anh riêng. Thư viện thành viên ở `/gallery/` và `/en/gallery/`. Chạy `npm run dev` để xem trang chào mừng cục bộ.

<a id="môi-trường"></a>

## <img src="brand/icons/environments.svg" width="28" height="28" align="top" alt=""> Môi trường

| Nhánh Git | Môi trường |
| --- | --- |
| `develop` | Phát triển |
| `main` | Production |

`ci.yml` build và kiểm thử. Khi push lên hai nhánh trên, CI gọi `cd.yml` để deploy Amplify rồi Vercel qua OIDC và xuất bản các image Gallery, API và Web trên GHCR. Địa chỉ triển khai được giữ trong cấu hình môi trường cục bộ. [Chart K3s](infra/k3s/README.md) dùng các image này cùng hạ tầng lưu trữ của cụm.

## Bản quyền

© 2026 ArtifactDesk. Bảo lưu mọi quyền. Repo này không có giấy phép mã nguồn mở, vui lòng xin phép trước khi sử dụng mã nguồn.

Font Be Vietnam Pro trong `site/fonts` thuộc về các tác giả của font và dùng [SIL Open Font License 1.1](site/fonts/OFL.txt). Các thành phần khác của bên thứ ba giữ giấy phép riêng.
