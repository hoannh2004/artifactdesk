# Báo cáo hạ tầng ArtifactDesk

Kiểm tra ngày 20/12/2026 · UTC+7

## Trạng thái triển khai

| Thành phần | Trạng thái đã đối chiếu |
| --- | --- |
| Dev · `dev.artifactdesk.space` | Vercel phục vụ trang chào mừng, đăng nhập, đăng ký và thư viện cá nhân song ngữ. Trang chủ và `/vi/login/` đều trả HTTP 200. Form chạy trên cùng tên miền. |
| Production · `artifactdesk.space` | Tên miền đã được Vercel xác minh và trang chủ trả HTTP 200. Website vẫn phục vụ gallery cũ. `/vi/login/` trả HTTP 404. Dự án Vercel chính chưa có cấu hình kết nối Amplify. |
| AWS Amplify Gen 3 · `us-east-2` | Preview đang chạy với dịch vụ tài khoản, email xác minh và PostgreSQL. Môi trường production đã có trong Amplify và chưa có bản triển khai. |
| GitHub | `develop` ở commit `ac17c2b`. CI đã kiểm thử ứng dụng, xuất bản image và triển khai Vercel dev thành công. `main` ở commit `47dc058`. |
| Tên miền | Namecheap quản lý tên miền. Vercel phục vụ HTTPS cho trang chính và tên miền dev. |

[Kết quả CI/CD của develop](https://github.com/hoannh2004/artifactdesk/actions/runs/50629387331)

## Luồng truy cập đang chạy trên dev

```mermaid
flowchart LR
    DNS["Namecheap DNS"] -. phân giải tên miền .-> Site["Vercel<br/>dev.artifactdesk.space"]
    Browser["Trình duyệt"] -->|HTTPS| Site
    Browser -->|Đăng ký, đăng nhập, đọc và lưu liên kết| API["AWS Amplify Preview<br/>Auth và Data API"]
    API --> DB[("PostgreSQL trên AWS")]
    API --> Mail["Email xác minh"]
    Mail -->|Mở liên kết xác minh| API
    API -. chuyển về trang đăng nhập .-> Site
```

Vercel phục vụ giao diện tĩnh. Trình duyệt gọi endpoint Amplify qua HTTPS để xử lý tài khoản và dữ liệu. Email xác minh được xử lý trên AWS rồi đưa người dùng về đúng trang đăng nhập của ArtifactDesk. AWS còn phục vụ một trang Amplify Preview riêng để kiểm thử.

Ở bản chính, kiến trúc dự kiến giữ giao diện tại `artifactdesk.space` và kết nối với endpoint Amplify production. Tài khoản và cơ sở dữ liệu của hai môi trường độc lập.

## Quyền truy cập và dữ liệu

- **Tài khoản.** Amplify Preview yêu cầu xác minh email trước khi đăng nhập. Cấu hình AWS cho phép đúng origin HTTPS của Vercel dev để gọi API xác thực và nhận chuyển hướng. [Cấu hình xác thực AWS Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-config.html#trusted-origins)
- **Phân quyền.** PostgreSQL dùng Row-Level Security trên bảng `saved_resources`. Tài khoản chỉ đọc và thêm liên kết thuộc về mình. Kiểm tra trên AWS Preview xác nhận yêu cầu đọc ẩn danh bị từ chối. [Migration PostgreSQL](../apps/amplify-preview/migrations/20261220053247_create_saved_resources.sql)
- **Cấu hình.** Endpoint và khóa công khai của Amplify được đặt qua biến môi trường Vercel. Khóa đó được dùng trong trình duyệt. Phiên đăng nhập của người dùng và chính sách PostgreSQL quyết định quyền đọc, ghi. [Mã khởi tạo client](../apps/amplify-preview/portal/entry.jsx)
- **Phạm vi lưu trữ.** Thư viện cloud hiện lưu tên và URL của tài liệu, slide, báo cáo hoặc artifact trong PostgreSQL. Tải tệp trực tiếp, lưu tệp trên S3, soạn báo cáo và API ghi báo cáo cho AI agent chưa có trong bản cloud này.

## Triển khai và kiểm thử

GitHub Actions chạy kiểm thử Docker, triển khai Vercel bằng OIDC và xuất bản image Gallery, Web và API lên GHCR. Bản AWS Preview được triển khai riêng bằng Amplify CLI. [Workflow CI](../.github/workflows/ci.yml) · [Workflow CD](../.github/workflows/cd.yml) · [OIDC trên Vercel](https://vercel.com/docs/oidc)

- **Local với Chromium và hộp thư thử nghiệm.** Đã kiểm thử đăng ký tiếng Việt và tiếng Anh, từ chối đăng nhập trước khi xác minh, chuyển về trang đăng nhập sau khi xác minh, đăng nhập, lưu liên kết, tải lại trang, cách ly hai tài khoản và đăng xuất.
- **Dev qua HTTPS.** Đã kiểm thử form đăng nhập và đăng ký trên màn hình điện thoại ở cả hai ngôn ngữ, chuyển về trang đăng nhập khi truy cập thư viện lúc chưa đăng nhập và header chặn nhúng iframe. Luồng nhận email thật trên AWS chưa được kiểm thử từ đầu đến cuối trong đợt này.

## Hạ tầng tự lưu trữ

Repo có luồng Docker/K3s riêng với Traefik, Web, API, Keycloak, PostgreSQL, Redis và MinIO. Docker Compose có thêm cấu hình giám sát tùy chọn với Prometheus và Grafana. Luồng này phục vụ kho riêng tự lưu trữ. [Docker Compose](../compose.yaml) · [Chart K3s](k3s/README.md)

## Ước tính chi phí

Giá USD đối chiếu ngày 21/12/2026. Ước tính cho bản lưu liên kết, trong hạn mức của từng gói, với một ghế triển khai nếu dùng Vercel Pro. Tổng theo tháng chưa gồm thuế, phí gia hạn tên miền và dịch vụ bổ sung.

| Kịch bản | Vercel | AWS Amplify Gen 3 | Tổng theo tháng |
| --- | ---: | ---: | ---: |
| Thử nghiệm cá nhân, phi thương mại | Hobby · $0 | Basic · $0 | **$0** |
| Dùng thương mại, backend còn trong hạn mức miễn phí | Pro · $20 | Basic · $0 | **$20** |
| Dùng cá nhân, cần thêm hạn mức backend | Hobby · $0 | Pro · $20 | **$20** |
| Dùng thương mại, cần thêm hạn mức backend | Pro · $20 | Pro · $20 | **$40** |

[Giá Vercel](https://vercel.com/pricing) · [Giá AWS Amplify](https://aws.amazon.com/amplify/pricing/)

- **AWS Amplify.** Giá gói đã gồm xác thực, Data API và PostgreSQL. Basic có 100 BCU-giờ mỗi backend mỗi tháng và giới hạn 1 GiB cho mỗi nhánh cơ sở dữ liệu. Khi hết hạn mức compute backend sẽ tạm dừng. Pro có 300 BCU-giờ dùng chung trên tài khoản và tắt tính phí vượt hạn mức theo mặc định. [Hạn mức và cách tính phí Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html)
- **Tên miền.** Namecheap đang niêm yết gia hạn `.space` ở mức $33,28/năm theo ưu đãi, giá thường $39,98/năm, cộng $0,20 phí ICANN. Tên miền đã mua nên khoản này tính vào lần gia hạn. [Giá gia hạn .space tại Namecheap](https://www.namecheap.com/domains/registration/gtld/space/)
- **Lưu tệp khi bổ sung S3.** S3 Standard ở Ohio ước tính khoảng $0,23/tháng cho 10 GB hoặc $2,30/tháng cho 100 GB lưu cả tháng. Chi phí này chỉ tính dung lượng. Yêu cầu API và lưu lượng tải xuống có thể tính riêng. S3 chưa được dùng trong bản hiện tại. [Giá S3](https://aws.amazon.com/s3/pricing/) · [Đơn giá S3 Standard tại Ohio](https://aws.amazon.com/blogs/aws/aws-storage-update-s3-glacier-price-reductions/)

Nếu $50 là ngân sách tổng một lần, mức $20/tháng đủ 2 tháng trọn và còn $10. Mức $40/tháng đủ 1 tháng trọn và còn $10. Nếu $50 là tín dụng AWS, số dư đó áp dụng cho khoản AWS đủ điều kiện, còn Vercel và tên miền thanh toán riêng. [Cách áp dụng tín dụng AWS cho Amplify](https://aws.amazon.com/amplify/pricing/)

Nếu ngân sách là $50 mỗi tháng, Vercel Pro, AWS Amplify Pro và 100 GB S3 có tổng cơ bản $42,30/tháng. Tính thêm phần gia hạn tên miền quy đổi theo tháng thì khoảng $45,09–45,65, trước thuế, phí yêu cầu API S3 và tải xuống.

## Công việc còn lại để mở đăng nhập trên tên miền chính

1. Sau khi có xác nhận triển khai, đưa bản Amplify lên môi trường production với PostgreSQL riêng, bật xác minh email và cho phép origin `https://artifactdesk.space`.
2. Cấu hình endpoint production và khóa công khai của môi trường đó trên dự án Vercel chính, rồi đưa bản đã kiểm thử từ `develop` lên `main`.
3. Kiểm tra HTTPS, đăng ký bằng email có thể nhận thư, đăng nhập, lưu liên kết và quyền truy cập dữ liệu trên `artifactdesk.space`.
