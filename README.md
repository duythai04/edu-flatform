# ClassNova — Learning Management System

ClassNova là nền tảng quản lý lớp học trực tuyến dành cho giảng viên và học sinh, được xây dựng bằng **ASP.NET Core Web API**, **React** và **MySQL** theo Clean Architecture.

Dự án tập trung vào việc tổ chức lớp học, giao và chấm bài tập, quản lý lịch học, trao đổi thông tin và điểm danh bằng mã QR trong một hệ thống thống nhất.

[![Backend](https://img.shields.io/badge/ASP.NET_Core-9.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![Frontend](https://img.shields.io/badge/React-Vite-087EA4?logo=react&logoColor=white)](https://react.dev/)
[![Database](https://img.shields.io/badge/MySQL-8.x-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Architecture](https://img.shields.io/badge/Architecture-Clean-243B53)](#kiến-trúc-hệ-thống)
[![Authentication](https://img.shields.io/badge/Auth-JWT-243B53)](#bảo-mật)
[![Deployment](https://img.shields.io/badge/Deployment-Render%20%2B%20Vercel-243B53)](#triển-khai-production)

## Demo trực tuyến

| Thành phần | Địa chỉ                                                             |
| ---------- | ------------------------------------------------------------------- |
| Website    | [www.classnova.io.vn](https://www.classnova.io.vn)                  |
| API        | [api.classnova.io.vn](https://api.classnova.io.vn)                  |
| Swagger UI | [API documentation](https://api.classnova.io.vn/swagger/index.html) |

Để trải nghiệm, đăng ký tài khoản theo vai trò giảng viên hoặc học sinh trên website. Tài khoản demo dùng chung, nếu được cung cấp, nên là tài khoản riêng với dữ liệu giả lập và quyền hạn giới hạn; liên hệ tác giả để nhận thông tin truy cập.

## Mục lục

- [Tính năng](#tính-năng)
- [Công nghệ sử dụng](#công-nghệ-sử-dụng)
- [Kiến trúc hệ thống](#kiến-trúc-hệ-thống)
- [Cơ sở dữ liệu](#cơ-sở-dữ-liệu)
- [Cài đặt và chạy local](#cài-đặt-và-chạy-local)
- [API endpoints](#api-endpoints)
- [Bảo mật](#bảo-mật)
- [Triển khai production](#triển-khai-production)
- [Kiểm thử](#kiểm-thử)
- [Lộ trình phát triển](#lộ-trình-phát-triển)
- [Tác giả](#tác-giả)

## Tính năng

### Giảng viên

- Tạo lớp học, chia sẻ mã lớp và quản lý danh sách thành viên.
- Tùy chỉnh ảnh bìa lớp học, đăng thông báo và trao đổi với học sinh.
- Giao bài tập, đính kèm tài liệu, thiết lập thời hạn nộp.
- Xem bài nộp và chấm điểm.
- Tạo, chỉnh sửa và xóa lịch học; quản lý thời gian, phòng học và nội dung buổi học.
- Mở phiên điểm danh, tạo mã QR có thời hạn, theo dõi kết quả, điểm danh thủ công và đóng phiên.

### Học sinh

- Tham gia lớp học bằng mã lớp.
- Xem thông báo, tài liệu, bài tập và thời hạn nộp.
- Nộp bài trực tuyến và xem kết quả chấm điểm.
- Xem lịch học của các lớp đã tham gia.
- Điểm danh bằng mã QR sau khi đăng nhập và xem lịch sử chuyên cần.
- Bình luận và trao đổi trong lớp học.

### Không gian làm việc

- Dashboard tổng hợp lớp học, thông báo gần đây và bài tập sắp đến hạn.
- Lịch học theo tháng, chọn ngày và lọc theo lớp học.
- Giao diện responsive dành cho máy tính và thiết bị di động.
- Xác thực JWT và phân quyền theo vai trò.

### Luồng điểm danh QR

1. Giảng viên mở phiên điểm danh cho lớp học.
2. Hệ thống phát hành mã QR có thời hạn sử dụng.
3. Học sinh đăng nhập, quét mã và xác nhận có mặt.
4. Backend kiểm tra phiên, mã, thời hạn, tư cách thành viên và bản ghi điểm danh.
5. Giảng viên theo dõi kết quả, điều chỉnh trạng thái nếu cần và đóng phiên.

Mã QR có thể được chia sẻ trong thời gian còn hiệu lực; tính năng này không tự xác minh vị trí thực tế của học sinh.

## Công nghệ sử dụng

| Nhóm              | Công nghệ                       | Vai trò                           |
| ----------------- | ------------------------------- | --------------------------------- |
| Backend           | ASP.NET Core Web API, C#        | REST API và nghiệp vụ             |
| ORM               | Entity Framework Core 9, Pomelo | Truy vấn và migration MySQL       |
| Database          | MySQL 8.x, Aiven                | Lưu trữ dữ liệu quan hệ           |
| Authentication    | JWT Bearer                      | Xác thực và phân quyền            |
| API documentation | Swagger / OpenAPI               | Tài liệu và thử nghiệm API        |
| Frontend          | React, Vite                     | Giao diện web                     |
| Routing           | React Router DOM                | Điều hướng                        |
| Data & state      | TanStack Query, Context API     | Dữ liệu từ API và phiên đăng nhập |
| Styling           | SCSS, Lucide React              | Giao diện và biểu tượng           |
| QR                | qrcode.react                    | Hiển thị mã điểm danh             |
| File storage      | Supabase Storage                | Tài liệu, tệp bài nộp và ảnh bìa  |
| Deployment        | Docker, Render, Vercel          | Đóng gói và triển khai ứng dụng   |

## Kiến trúc hệ thống

```mermaid
flowchart LR
    U["Giảng viên / Học sinh"] --> F["React Client · Vercel"]
    F -->|"HTTPS / REST / JWT"| A["ASP.NET Core API · Render"]
    A --> B["Application"]
    B --> D["Domain"]
    A --> I["Infrastructure"]
    I --> B
    I --> D
    I --> M[("MySQL · Aiven")]
    I --> S["Supabase Storage"]
```

Backend tổ chức theo Clean Architecture: Domain chứa mô hình nghiệp vụ; Application định nghĩa hợp đồng dịch vụ và DTO; Infrastructure triển khai các hợp đồng và truy cập dữ liệu; API tiếp nhận HTTP request và cấu hình dependency injection.

### Cấu trúc thư mục

```text
edu-flatform/
├── server/
│   └── src/
│       ├── EduPlatform.API/
│       │   ├── Controllers/
│       │   ├── HostedServices/
│       │   └── Program.cs
│       ├── EduPlatform.Application/
│       │   ├── DTOs/
│       │   ├── Interfaces/
│       │   └── Exceptions/
│       ├── EduPlatform.Domain/
│       │   ├── Common/
│       │   ├── Entities/
│       │   └── Enums/
│       └── EduPlatform.Infrastructure/
│           ├── Persistence/
│           ├── Services/
│           └── Migrations/
├── client/
│   └── my-app/
│       ├── public/
│       ├── src/
│       │   ├── components/
│       │   ├── config/
│       │   ├── contexts/
│       │   ├── hooks/
│       │   ├── pages/
│       │   ├── utils/
│       │   └── App.jsx
│       └── package.json
└── README.md
```

Sơ đồ chỉ thể hiện các thư mục chính.

## Cơ sở dữ liệu

| Bảng                 | Mục đích                                 |
| -------------------- | ---------------------------------------- |
| `Users`              | Tài khoản và vai trò                     |
| `Classrooms`         | Thông tin lớp học                        |
| `ClassroomMembers`   | Quan hệ thành viên và lớp học            |
| `Assignments`        | Bài tập và hạn nộp                       |
| `AssignmentFiles`    | Tệp đính kèm của bài tập                 |
| `Submissions`        | Bài nộp và kết quả chấm                  |
| `Announcements`      | Thông báo lớp học                        |
| `Comments`           | Bình luận và phản hồi                    |
| `AttendanceSessions` | Phiên điểm danh và thông tin xác thực QR |
| `AttendanceRecords`  | Kết quả điểm danh của từng học sinh      |
| `ClassSchedules`     | Lịch học, thời gian và địa điểm          |

EF Core sử dụng bảng `__EFMigrationsHistory` để quản lý lịch sử cập nhật schema. Vai trò người dùng nằm trong mô hình `User`; không yêu cầu một bảng `Roles` riêng. Lịch học lưu thời gian UTC và hiển thị theo giờ Việt Nam (UTC+7).

## Cài đặt và chạy local

### 1. Yêu cầu môi trường

- Git.
- .NET SDK 9.0 (phiên bản dự án sử dụng: 9.0.314).
- EF Core CLI tương thích EF Core 9.
- Node.js và npm tương thích với cấu hình dự án Vite.
- MySQL 8.x, một database local và tài khoản có quyền thích hợp.
- Một dự án Supabase đã cấu hình Storage cho ứng dụng.

### 2. Clone repository

```bash
git clone https://github.com/duythai04/edu-flatform.git
cd edu-flatform
```

### 3. Cấu hình backend

```bash
cd server
dotnet restore
dotnet build
dotnet ef --version
```

Khai báo cấu hình qua biến môi trường hoặc .NET User Secrets (nếu đã cấu hình). Ví dụ dưới đây là các khóa cấu hình, không phải thông tin truy cập thực tế.

| Biến môi trường                        | Giá trị / mục đích                              |
| -------------------------------------- | ----------------------------------------------- |
| `ASPNETCORE_ENVIRONMENT`               | Development khi chạy local                      |
| `DOTNET_ENVIRONMENT`                   | Development khi chạy local                      |
| `ConnectionStrings__DefaultConnection` | Connection string MySQL                         |
| `Jwt__Key`                             | Khóa bí mật ngẫu nhiên, tối thiểu 32 byte UTF-8 |
| `Jwt__Issuer`                          | Issuer của JWT                                  |
| `Jwt__Audience`                        | Audience của JWT                                |
| `Supabase__Url`                        | URL HTTPS của dự án Supabase                    |
| `Supabase__ServiceKey`                 | Service key, chỉ sử dụng ở backend              |
| `Startup__WarmupDatabase`              | `true` để bật warmup EF Core/MySQL              |
| `PORT`                                 | Cổng HTTP; mặc định 8080                        |

Ví dụ connection string local:

```text
Server=127.0.0.1;Port=3306;Database=EduPlatform;User ID=eduplatform_user;Password=<LOCAL_PASSWORD>;
```

Tạo database local và tài khoản tương ứng trước khi chạy migration. Không dùng tài khoản root để vận hành API thường xuyên. Không commit khóa JWT, mật khẩu database hoặc Supabase service key.

### 4. Cập nhật database và khởi động API

Từ thư mục `server/`, sau khi đã cấu hình các biến môi trường:

```bash
export ASPNETCORE_ENVIRONMENT=Development
export DOTNET_ENVIRONMENT=Development

read -rsp "MySQL migration connection string: " MIGRATION_DB_CONNECTION
echo
ConnectionStrings__DefaultConnection="$MIGRATION_DB_CONNECTION" \
dotnet ef database update \
  --project src/EduPlatform.Infrastructure \
  --startup-project src/EduPlatform.API \
  --context AppDbContext
unset MIGRATION_DB_CONNECTION
```

Sử dụng tài khoản migration có quyền DDL trên **database local**. Khi gặp lỗi, kiểm tra log trước khi tiếp tục. Không tạo lại migration đã tồn tại trong repository.

```bash
dotnet run --project src/EduPlatform.API --no-launch-profile
```

- Backend: `http://localhost:8080`
- Swagger: `http://localhost:8080/swagger/index.html`

### 5. Khởi động frontend

Từ thư mục `server/`:

```bash
cd ../client/my-app
npm install
npm run dev
```

Frontend mặc định chạy tại `http://localhost:5173`.

Kiểm tra file `src/config/api.js` và cấu hình biến môi trường Vite tương ứng trong `.env.development` để `API_BASE_URL` trỏ tới `http://localhost:8080`. Không lưu khóa bí mật vào biến môi trường frontend.

Build frontend:

```bash
npm run build
```

## API endpoints

Danh sách endpoint tiêu biểu. Tham số, request body và response schema đầy đủ được mô tả tại Swagger.

### Authentication và Dashboard

| Method | Endpoint                | Mô tả                      |
| ------ | ----------------------- | -------------------------- |
| POST   | `/api/v1/auth/register` | Đăng ký                    |
| POST   | `/api/v1/auth/login`    | Đăng nhập                  |
| GET    | `/api/v1/dashboard`     | Tổng hợp dữ liệu dashboard |

### Lớp học

| Method        | Endpoint                     | Mô tả                        |
| ------------- | ---------------------------- | ---------------------------- |
| POST          | `/api/classroom`             | Tạo lớp                      |
| POST          | `/api/classroom/join`        | Tham gia bằng mã lớp         |
| GET           | `/api/classroom/my`          | Danh sách lớp của người dùng |
| GET           | `/api/classroom/{id}`        | Chi tiết lớp                 |
| POST / DELETE | `/api/classroom/{id}/banner` | Cập nhật / xóa ảnh bìa       |

### Bài tập, bài nộp và thông báo

| Method       | Endpoint                                             | Mô tả                   |
| ------------ | ---------------------------------------------------- | ----------------------- |
| GET / POST   | `/api/Assignment`                                    | Danh sách / tạo bài tập |
| PUT / DELETE | `/api/Assignment/{id}`                               | Cập nhật / xóa bài tập  |
| GET          | `/api/Assignment/{id}/detail`                        | Chi tiết bài tập        |
| POST         | `/api/Assignment/{id}/files`                         | Thêm tài liệu           |
| DELETE       | `/api/Assignment/{id}/files/{fileId}`                | Xóa tài liệu            |
| GET          | `/api/Assignment/class/{classId}/upcoming`           | Bài tập sắp đến hạn     |
| POST         | `/api/Submission`                                    | Nộp bài                 |
| GET / DELETE | `/api/Submission/{id}`                               | Xem / xóa bài nộp       |
| GET          | `/api/Submission/assignment/{assignmentId}`          | Danh sách bài nộp       |
| POST         | `/api/Submission/{id}/grade`                         | Chấm điểm               |
| GET          | `/api/Announcement/class/{id}`                       | Thông báo lớp           |
| POST         | `/api/Announcement`                                  | Đăng thông báo          |
| PUT / DELETE | `/api/Announcement/{id}`                             | Sửa / xóa thông báo     |
| GET / POST   | `/api/classrooms/{classroomId}/comments`             | Xem / gửi bình luận     |
| PUT / DELETE | `/api/classrooms/{classroomId}/comments/{commentId}` | Sửa / xóa bình luận     |

### Điểm danh

| Method | Endpoint                                  | Mô tả                     |
| ------ | ----------------------------------------- | ------------------------- |
| POST   | `/api/attendance/sessions`                | Mở phiên điểm danh        |
| GET    | `/api/attendance/classroom/{classroomId}` | Danh sách phiên           |
| GET    | `/api/attendance/sessions/{id}`           | Chi tiết phiên            |
| PUT    | `/api/attendance/sessions/{id}/records`   | Cập nhật kết quả          |
| POST   | `/api/attendance/sessions/{id}/qr`        | Phát hành mã QR           |
| POST   | `/api/attendance/check-in`                | Xác nhận có mặt bằng QR   |
| POST   | `/api/attendance/sessions/{id}/close`     | Đóng phiên                |
| GET    | `/api/attendance/my`                      | Lịch sử điểm danh cá nhân |

### Lịch học

| Method | Endpoint                        | Mô tả                          |
| ------ | ------------------------------- | ------------------------------ |
| GET    | `/api/calendar?from=...&to=...` | Xem lịch theo khoảng thời gian |
| POST   | `/api/calendar`                 | Tạo buổi học                   |
| PUT    | `/api/calendar/{id}`            | Sửa buổi học                   |
| DELETE | `/api/calendar/{id}`            | Xóa buổi học                   |

### Xác thực request

Đăng nhập lấy JWT access token, sau đó gửi token trong request đến các API yêu cầu xác thực:

```http
GET /api/v1/dashboard
Authorization: Bearer <access_token>
```

Trong Swagger, sử dụng nút **Authorize** và nhập access token. Không đưa token thật vào tài liệu hoặc log công khai.

## Bảo mật

- Xác minh JWT, thời hạn, issuer, audience và chữ ký.
- Phân quyền giảng viên / học sinh; kiểm tra quyền quản lý lớp và tư cách thành viên khi thực hiện nghiệp vụ lịch học, điểm danh.
- Lưu mật khẩu dưới dạng hash thay vì văn bản thuần.
- Mã xác thực QR ngẫu nhiên, có thời hạn, lưu hash SHA-256; phát hành mã mới hoặc đóng phiên làm vô hiệu mã cũ.
- CORS giới hạn các origin frontend được cấu hình.
- Tách bí mật của từng môi trường, dùng HTTPS ở production và giới hạn quyền của tài khoản database.

## Triển khai production

| Thành phần       | Nền tảng                   |
| ---------------- | -------------------------- |
| React frontend   | Vercel                     |
| ASP.NET Core API | Render — Singapore, Docker |
| MySQL database   | Aiven — Singapore          |
| File storage     | Supabase Storage           |

API và database được đặt tại Singapore để giảm khoảng cách mạng. Backend có tùy chọn khởi tạo trước EF Core model và kết nối MySQL bằng hosted service; điều này giúp giảm chi phí xử lý request đầu tiên nhưng không loại bỏ cold start của hạ tầng.

### Quy trình triển khai

1. Build backend và frontend, kiểm thử nghiệp vụ local.
2. Nếu cập nhật schema, sao lưu database Aiven; kiểm tra connection string đích và migration trước khi áp dụng bằng tài khoản có quyền phù hợp.
3. Cấu hình Render với Docker và biến môi trường production, bật `Startup__WarmupDatabase` nếu cần.
4. Cấu hình Vercel với root directory `client/my-app`, build command `npm run build`, output directory `dist` và URL API `https://api.classnova.io.vn`.
5. Kiểm tra Swagger, kết nối database, đăng nhập, dashboard, điểm danh, lịch học, upload tệp và CORS qua tên miền chính.

Không sử dụng connection string local cho production. Migration phải được áp dụng trên đúng database; riêng các tính năng điểm danh và lịch học cần các migration tạo bảng tương ứng trước khi API hoạt động đầy đủ.

## Kiểm thử

```bash
# backend
cd server
dotnet build

# frontend
cd ../client/my-app
npm run build
```

Các kịch bản kiểm thử chức năng:

- Đăng ký, đăng nhập, truy cập API khi token hết hạn hoặc không có token.
- Giảng viên tạo lớp, học sinh tham gia, kiểm tra quyền truy cập của người ngoài lớp.
- Giao bài, đính kèm file, nộp bài và chấm điểm.
- Tạo phiên điểm danh; kiểm tra QR hết hạn, mã cũ, phiên đã đóng và quét lại.
- Tạo, sửa, xóa lịch học; kiểm tra quyền và múi giờ.
- Kiểm tra giao diện trên thiết bị di động và máy tính.

## Lộ trình phát triển

- [x] Xác thực và phân quyền giảng viên / học sinh.
- [x] Quản lý lớp học, bài tập và bài nộp.
- [x] Thông báo, bình luận và lưu trữ tài liệu.
- [x] Dashboard và giao diện responsive.
- [x] Điểm danh thủ công và bằng QR.
- [x] Lịch học.
- [ ] Lịch học định kỳ và tích hợp hạn nộp bài tập vào lịch.
- [ ] Báo cáo chuyên cần và xuất Excel.
- [ ] Thống kê kết quả học tập theo lớp.
- [ ] Ngân hàng câu hỏi và bài kiểm tra trực tuyến.
- [ ] Thông báo thời gian thực với SignalR.
- [ ] Trợ lý học tập AI.
- [ ] Mở rộng kiểm thử tự động và giám sát hệ thống.

## Đóng góp

```bash
git checkout -b feature/ten-tinh-nang
# thực hiện thay đổi và kiểm thử
git add .
git commit -m "feat: describe the change"
git push origin feature/ten-tinh-nang
```

Tạo pull request mô tả tính năng, kết quả kiểm thử và migration nếu có. Kiểm tra không đưa file cấu hình chứa bí mật vào commit.

## Tác giả

**Lường Duy Thái** — Full Stack Developer

- GitHub: [duythai04](https://github.com/duythai04)
- Repository: [edu-flatform](https://github.com/duythai04/edu-flatform)
- Website: [ClassNova](https://www.classnova.io.vn)

Nếu thấy dự án hữu ích, hãy để lại một ⭐ trên GitHub.
