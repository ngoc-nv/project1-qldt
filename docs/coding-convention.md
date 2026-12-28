Tài liệu này quy định các tiêu chuẩn về viết code (Coding Convention), quy ước quản lý nhánh Git, định dạng Commit Message và quy trình tạo Pull Request (PR) nhằm đảm bảo mã nguồn luôn sạch sẽ, nhất quán và dễ bảo trì cho toàn bộ đội ngũ phát triển.

---

## 1. Quy ước về Code (Coding Convention)

### 1.1. Quy ước đặt tên (Naming Conventions)

| Thành phần                           | Quy ước (Case)     | Ví dụ chuẩn                                 | Ghi chú                                                                               |
| :----------------------------------- | :----------------- | :------------------------------------------ | :------------------------------------------------------------------------------------ |
| **Biến & Hàm**                       | `camelCase`        | `getUserById()`, `totalScore`, `isActive`   | Tên hàm nên bắt đầu bằng động từ (`get`, `create`, `update`, `delete`, `is`, `has`).  |
| **Hằng số (Constants)**              | `UPPER_SNAKE_CASE` | `MAX_RETRY_COUNT`, `JWT_EXPIRES_IN`         | Dùng cho các biến cấu hình cố định, không thay đổi giá trị.                           |
| **File Backend / Utils**             | `kebab-case`       | `auth-middleware.js`                        | Thống nhất đặt tên rõ ràng theo chức năng của file.                                   |
| **Bảng & Cột Database (PostgreSQL)** | `snake_case`       | `users`, `course_enrollments`, `created_at` | Sử dụng danh từ số nhiều cho tên bảng.                                                |
| **API Endpoints (RESTful)**          | `kebab-case`       | `/api/v1/course-materials`, `/api/v1/users` | Dùng danh từ số nhiều đại diện cho tài nguyên, không chứa role hay động từ trong URL. |

### 1.2. Kiến trúc & Nguyên tắc viết Code sạch (Clean Code)

- **Tách biệt trách nhiệm (Separation of Concerns):**
  - **Routes:** Chỉ định nghĩa endpoint và gắn các middleware.
  - **Controllers:** Tiếp nhận `req`, gọi Service xử lý và trả về `res` chuẩn hóa. Tuyệt đối không viết truy vấn cơ sở dữ liệu trực tiếp trong Controller.
  - **Services:** Chứa toàn bộ logic nghiệp vụ (business logic) cốt lõi.
  - **Repositories / Models:** Chỉ đảm nhiệm việc giao tiếp trực tiếp với cơ sở dữ liệu.
- **Cấu trúc JSON Response thống nhất:**

  ```json
  // Thành công (HTTP 200, 201)
  {
    "success": true,
    "message": "Thao tác thành công",
    "data": { ... }
  }

  // Thất bại (HTTP 400, 401, 403, 404, 500)
  {
    "success": false,
    "message": "Mô tả lỗi chi tiết",
    "errorCode": "ERROR_CODE_IDENTIFIER"
  }
  ```

- **Nguyên tắc Early Return:** Kiểm tra các điều kiện ngoại lệ/lỗi và `return` sớm ngay đầu hàm để tránh lồng ghép câu lệnh `if/else` quá 2 cấp.
- **Dọn dẹp mã nguồn:** Xóa bỏ toàn bộ các dòng `console.log()`, biến không sử dụng và các đoạn code comment thừa trước khi commit.

---

## 2. Quy tắc quản lý nhánh Git (Branch Naming)

Mọi thay đổi đều phải được thực hiện trên một nhánh riêng tách ra từ nhánh chính. **Tuyệt đối không push trực tiếp lên nhánh `main`.**

Cấu trúc đặt tên nhánh: `<type>/<mo-ta-ngan-gon-bang-kebab-case>`

- `feat/`: Phát triển tính năng mới (VD: `feat/jwt-rbac-middleware`, `feat/course-enrollment`)
- `bugfix/`: Sửa lỗi khi đang phát triển (VD: `bugfix/login-token-expired`)
- `hotfix/`: Sửa lỗi của phần đã commit (VD: `hotfix/grade-calculation`)
- `refactor/`: Tối ưu code, cải thiện hiệu năng nhưng không làm thay đổi tính năng (VD: `refactor/auth-service`)
- `docs/`: Cập nhật tài liệu, README, template (VD: `docs/update-api-guidelines`)
- `chore/`: Cập nhật cấu hình dự án, thư viện, CI/CD, `.gitignore` (VD: `chore/setup-eslint-prettier`)

---

## 3. Quy ước Commit Message (Conventional Commits)

Sử dụng chuẩn **Conventional Commits** để lịch sử Git rõ ràng và dễ dàng tra cứu:

Cấu trúc: `<type>(<scope - tùy chọn>): <mô tả ngắn gọn bằng tiếng Việt hoặc tiếng Anh>`

- `feat`: Thêm một tính năng mới cho người dùng.
- `fix`: Sửa một lỗi trong hệ thống.
- `refactor`: Chỉnh sửa code nhưng không thêm tính năng hay sửa lỗi.
- `style`: Thay đổi định dạng code (khoảng trắng, dấu chấm phẩy, format Prettier) không ảnh hưởng logic.
- `docs`: Thêm hoặc chỉnh sửa tài liệu.
- `test`: Thêm hoặc cập nhật các bài kiểm thử (Unit test, Integration test).
- `chore`: Các công việc bảo trì, cập nhật package, cấu hình môi trường.

**Ví dụ Commit Message chuẩn:**

- `feat(auth): bổ sung middleware kiểm tra phân quyền RBAC theo JWT payload`
- `fix(api): xử lý lỗi trả về status 500 khi thiếu tham số query`
- `docs: thêm hướng dẫn pull_request_template.md và CONTRIBUTING.md`

---

## 4. Quy trình tạo Pull Request (PR Workflow)

1. **Cập nhật nhánh gốc mới nhất:**
   Trước khi bắt đầu làm việc hoặc trước khi tạo PR, hãy đảm bảo nhánh của bạn đã đồng bộ với code mới nhất từ nhánh chính (`main`/`develop`):
   ```bash
   git checkout develop
   git pull origin develop
   git checkout feat/ten-tinh-nang
   git merge develop
   ```
2. **Đẩy nhánh lên Remote Repository:**
   ```bash
   git push origin feat/ten-tinh-nang
   ```
3. **Tạo Pull Request:**
   - Truy cập kho lưu trữ trên GitHub và tạo Pull Request hướng vào nhánh đích (`develop` hoặc `main`).
   - Điền đầy đủ thông tin theo mẫu có sẵn trong `.github/pull_request_template.md`.
4. **Code Review & Merge:**
   - Gắn thẻ (tag) ít nhất 1 thành viên khác trong team vào mục **Reviewers**.
   - Giải quyết toàn bộ các góp ý (comments) nếu có.
   - Sau khi PR được **Approve** và vượt qua các bước kiểm tra tự động, tiến hành **Squash and Merge** (hoặc Merge) vào nhánh chính và xóa nhánh tính năng cũ.
