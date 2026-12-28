Tài liệu mô tả cơ chế xác thực (authentication) của hệ thống quản lý đào tạo: cấp tài khoản, đăng nhập, duy trì phiên bằng access/refresh token, đăng xuất, quên/đổi mật khẩu và các biện pháp bảo mật đi kèm.

## 1. Tổng quan

| Hạng mục            | Quyết định                                                                        |
| ------------------- | --------------------------------------------------------------------------------- |
| Đối tượng           | `admin`, `lecturer` (giảng viên), `student` (sinh viên)                           |
| Đăng ký tự do       | **Không**. Chỉ admin tạo tài khoản                                                |
| Định danh đăng nhập | `accounts.email`                                                                  |
| Access token        | JWT, ngắn hạn (15 phút), stateless                                                |
| Refresh token       | Chuỗi ngẫu nhiên, dài hạn (7 ngày), lưu **hash** trong DB, xoay vòng mỗi lần dùng |
| Băm mật khẩu        | Argon2id (hoặc bcrypt cost ≥ 12)                                                  |
| Reset mật khẩu      | Token ngẫu nhiên dùng một lần, hết hạn 15 phút, lưu **hash**                      |
| Phiên               | Mỗi thiết bị một dòng trong `user_sessions`, có thể thu hồi riêng lẻ              |

## 2. Các bảng liên quan

- `accounts`: `id`, `email`, `password`, `role`, `status`, `created_at`
- `user_sessions`: `id`, `account_id`, `refresh_token`, `device_info`, `ip_address`, `expires_at`, `created_at`
- `password_reset_tokens`: `id`, `account_id`, `token`, `expires_at`, `created_at`, `is_used`
- `students` / `lecturers`: hồ sơ nghiệp vụ, liên kết 1-1 với `accounts`

### 2.1. Quy ước sử dụng cột hiện có

| Cột                           | Quy ước                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `accounts.password`           | Chỉ lưu **hash** (Argon2id/bcrypt), tuyệt đối không lưu plaintext                                             |
| `accounts.role`               | `admin` \| `lecturer` \| `student`                                                                            |
| `accounts.status`             | `pending` (mới tạo, chưa đổi mật khẩu lần đầu) \| `active` \| `locked` (tạm khóa) \| `disabled` (vô hiệu hóa) |
| `user_sessions.refresh_token` | Lưu **SHA-256 hash** của refresh token, không lưu token gốc                                                   |
| `user_sessions.expires_at`    | Thời điểm hết hạn của refresh token                                                                           |
| `password_reset_tokens.token` | Lưu **SHA-256 hash** của token gửi cho user                                                                   |

### 2.2. Đề xuất bổ sung cột (khuyến nghị)

Để đạt mức an toàn tốt, nên bổ sung:

**`accounts`**

| Cột                    | Kiểu            | Mục đích                                                         |
| ---------------------- | --------------- | ---------------------------------------------------------------- |
| `must_change_password` | boolean         | Bắt buộc đổi mật khẩu ở lần đăng nhập đầu (mật khẩu cấp qua SMS) |
| `failed_login_count`   | int, default 0  | Đếm số lần đăng nhập sai liên tiếp                               |
| `locked_until`         | timestamp, null | Khóa tạm thời khi sai quá nhiều lần                              |
| `last_login_at`        | timestamp, null | Theo dõi hoạt động                                               |
| `password_changed_at`  | timestamp, null | Vô hiệu hóa access token cấp trước thời điểm này                 |
| `phone`                | varchar         | Số điện thoại nhận SMS (hoặc lưu ở `students`/`lecturers`)       |

**`user_sessions`**

| Cột                      | Kiểu            | Mục đích                                                                      |
| ------------------------ | --------------- | ----------------------------------------------------------------------------- |
| `previous_refresh_token` | varchar, null   | Hash token cũ, dùng phát hiện **tái sử dụng refresh token** (reuse detection) |
| `revoked_at`             | timestamp, null | Đánh dấu phiên bị thu hồi (đăng xuất, đổi mật khẩu, nghi ngờ bị lộ)           |
| `last_used_at`           | timestamp       | Theo dõi hoạt động, dọn phiên không dùng                                      |

**`password_reset_tokens`**

| Cột             | Kiểu            | Mục đích                                      |
| --------------- | --------------- | --------------------------------------------- |
| `used_at`       | timestamp, null | Ghi thời điểm sử dụng (bổ sung cho `is_used`) |
| `attempt_count` | int, default 0  | Giới hạn số lần nhập sai token                |
| `requested_ip`  | varchar         | Phục vụ audit                                 |

**Bảng mới `auth_audit_logs`** (khuyến nghị): `id`, `account_id`, `event` (login_success, login_failed, logout, refresh, password_reset_requested, password_changed, session_revoked, token_reuse_detected...), `ip_address`, `device_info`, `created_at`.

**Index nên có:** `accounts.email` (UNIQUE), `user_sessions.account_id`, `user_sessions.refresh_token` (UNIQUE), `password_reset_tokens.token` (UNIQUE), `password_reset_tokens.account_id`.

## 3. Cấp tài khoản (Admin provisioning)

Hệ thống **không có chức năng tự đăng ký**. Admin tạo tài khoản cho sinh viên/giảng viên.

### Luồng

1. Admin tạo hồ sơ `students`/`lecturers` và tài khoản `accounts` tương ứng với `role`.
2. Hệ thống sinh **mật khẩu tạm thời** ngẫu nhiên (CSPRNG, ≥ 12 ký tự, gồm chữ hoa, chữ thường, số).
3. Lưu hash vào `accounts.password`, đặt `status = 'pending'`, `must_change_password = true`.
4. Gửi SMS cho user gồm email đăng nhập và mật khẩu tạm.
5. Lần đăng nhập đầu tiên, user **bắt buộc đổi mật khẩu** trước khi dùng các chức năng khác. Sau khi đổi, `status = 'active'`.

```mermaid
sequenceDiagram
    participant A as Admin
    participant S as Server
    participant DB as Database
    participant SMS as SMS Gateway
    participant U as User

    A->>S: POST /admin/accounts (email, role, phone, profile)
    S->>S: Sinh mật khẩu tạm (CSPRNG)
    S->>DB: Lưu account (hash, status=pending, must_change_password=true)
    S->>SMS: Gửi email + mật khẩu tạm
    SMS-->>U: SMS
    S-->>A: 201 Created (không trả mật khẩu)
    U->>S: Đăng nhập lần đầu
    S-->>U: Yêu cầu đổi mật khẩu bắt buộc
```

### Lưu ý bảo mật cho kênh SMS

SMS không phải kênh an toàn tuyệt đối (có thể bị đọc trộm, SIM swap), nên:

- Mật khẩu tạm **chỉ dùng được một lần** và buộc đổi ngay lần đầu.
- Mật khẩu tạm có hạn dùng (ví dụ 72 giờ). Quá hạn, admin phải cấp lại.
- Không ghi mật khẩu tạm vào log, không trả mật khẩu trong response API.
- Chỉ admin mới có quyền tạo/cấp lại tài khoản; mọi thao tác đều ghi audit log.
- Phương án an toàn hơn (nên cân nhắc): gửi **link kích hoạt một lần** thay vì mật khẩu, user tự đặt mật khẩu lần đầu qua link đó.

## 4. Đăng nhập

### Endpoint

```
POST /auth/login
Body: { "email": "...", "password": "..." }
```

### Luồng xử lý

1. Chuẩn hóa email (trim, lowercase), validate định dạng.
2. Tìm `accounts` theo email.
3. Nếu không tồn tại: vẫn thực hiện một phép so sánh hash giả (dummy hash) để thời gian phản hồi không khác biệt, rồi trả lỗi chung.
4. Kiểm tra `status`: `disabled` thì từ chối; `locked` hoặc `locked_until > now` thì từ chối.
5. So sánh mật khẩu với hash (constant-time).
6. Sai: tăng `failed_login_count`; đạt ngưỡng (5 lần) thì đặt `locked_until = now + 15 phút`. Trả lỗi chung.
7. Đúng: reset `failed_login_count = 0`, cập nhật `last_login_at`.
8. Tạo access token (JWT) và refresh token (ngẫu nhiên).
9. Tạo dòng `user_sessions` (hash refresh token, `device_info`, `ip_address`, `expires_at = now + 7 ngày`).
10. Trả token cho client.

### Response

```json
{
  "access_token": "<jwt>",
  "expires_in": 900,
  "must_change_password": false,
  "user": { "id": 1, "email": "a@school.edu.vn", "role": "student" }
}
```

Refresh token được đặt trong cookie `HttpOnly; Secure; SameSite=Strict; Path=/auth` (web). Với mobile app, lưu trong Keychain/Keystore.

> **Thông báo lỗi chung**: mọi trường hợp sai email, sai mật khẩu đều trả `401` với thông điệp "Email hoặc mật khẩu không đúng", để tránh lộ việc email có tồn tại hay không (user enumeration).

## 5. Access token và Refresh token

### 5.1. Access token (JWT)

- Thời hạn: **15 phút**.
- Ký bằng `RS256`/`ES256` (khuyến nghị) hoặc `HS256` với secret ≥ 256 bit. Server **ép cứng thuật toán**, từ chối `alg: none`.
- Payload tối thiểu:

```json
{
  "sub": "<account_id>",
  "role": "student",
  "sid": "<user_sessions.id>",
  "iat": 1731654960,
  "exp": 1731655860,
  "jti": "<uuid>",
  "iss": "your-system",
  "aud": "your-client"
}
```

- Không đưa dữ liệu nhạy cảm (mật khẩu, thông tin cá nhân) vào payload.
- Có `sid` để liên kết access token với phiên; khi phiên bị thu hồi, có thể từ chối token dù chưa hết hạn (kiểm tra nhanh qua cache).
- Gửi qua header `Authorization: Bearer <token>`.

### 5.2. Refresh token

- Chuỗi ngẫu nhiên ≥ 256 bit từ CSPRNG (không phải JWT).
- Thời hạn: **7 ngày** (tùy chọn giới hạn tuyệt đối 30 ngày kể từ lúc đăng nhập).
- DB chỉ lưu **hash**. Nếu DB bị lộ, kẻ tấn công không dùng được token.
- **Xoay vòng (rotation)**: mỗi lần refresh sẽ cấp refresh token mới và vô hiệu token cũ.

### 5.3. Luồng làm mới token

Khi access token hết hạn (API trả `401 TOKEN_EXPIRED`), client gọi:

```
POST /auth/refresh
Cookie: refresh_token=<token>
```

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    participant DB as user_sessions

    C->>S: Gọi API với access token
    S-->>C: 401 TOKEN_EXPIRED
    C->>S: POST /auth/refresh (refresh token)
    S->>DB: Tìm session theo hash(refresh token)
    alt Không tìm thấy
        S->>DB: Kiểm tra previous_refresh_token
        alt Khớp token cũ (bị dùng lại)
            S->>DB: Thu hồi toàn bộ phiên của account
            S-->>C: 401 (yêu cầu đăng nhập lại)
        else Không khớp
            S-->>C: 401 (yêu cầu đăng nhập lại)
        end
    else Tìm thấy nhưng hết hạn / bị thu hồi
        S-->>C: 401 (đăng nhập lại)
    else Hợp lệ
        S->>S: Kiểm tra account.status còn active
        S->>DB: Xoay vòng: lưu hash mới, previous = hash cũ, gia hạn expires_at
        S-->>C: 200 access token mới + refresh token mới
    end
```

### Quy tắc

| Tình huống                             | Hành vi                                                                          |
| -------------------------------------- | -------------------------------------------------------------------------------- |
| Refresh token còn hạn, hợp lệ          | Cấp access token mới + refresh token mới (rotation)                              |
| Refresh token hết hạn                  | `401`, user phải đăng nhập lại; dòng session bị xóa/đánh dấu thu hồi             |
| Refresh token cũ bị dùng lại (reuse)   | Nghi ngờ bị đánh cắp: thu hồi **toàn bộ** phiên của account, ghi audit log       |
| Account bị `locked`/`disabled`         | Từ chối refresh, thu hồi phiên                                                   |
| Client gọi refresh đồng thời nhiều lần | Cho phép một khoảng ân hạn ngắn (vài giây) hoặc dùng khóa để tránh nhầm là reuse |

## 6. Đăng xuất

```
POST /auth/logout          // đăng xuất phiên hiện tại
POST /auth/logout-all      // đăng xuất mọi thiết bị
GET  /auth/sessions        // liệt kê phiên (device_info, ip_address, created_at)
DELETE /auth/sessions/:id  // thu hồi một phiên cụ thể
```

- Đăng xuất: đặt `revoked_at` (hoặc xóa) dòng `user_sessions`, đưa `jti`/`sid` của access token vào blocklist (Redis) đến khi hết hạn.
- Cookie refresh token bị xóa ở phía client.
- Job định kỳ dọn các session đã hết hạn/thu hồi quá 30 ngày.

## 7. Quên mật khẩu

### Endpoint

```
POST /auth/forgot-password   Body: { "email": "..." }
POST /auth/reset-password    Body: { "email": "...", "token": "...", "new_password": "..." }
```

### Luồng

```mermaid
sequenceDiagram
    participant U as User
    participant S as Server
    participant DB as Database
    participant M as Email/SMS

    U->>S: POST /auth/forgot-password (email)
    S->>DB: Tìm account
    opt Account tồn tại và active
        S->>DB: Vô hiệu token cũ chưa dùng của account
        S->>S: Sinh token ngẫu nhiên
        S->>DB: Lưu hash(token), expires_at = now + 15 phút
        S->>M: Gửi token cho user
    end
    S-->>U: 200 (thông điệp chung, luôn giống nhau)
    U->>S: POST /auth/reset-password (token, new_password)
    S->>DB: Tìm token theo hash, kiểm tra hạn, is_used = false
    alt Hợp lệ
        S->>DB: Cập nhật password hash, is_used = true
        S->>DB: Thu hồi toàn bộ user_sessions của account
        S->>M: Gửi thông báo "mật khẩu đã được thay đổi"
        S-->>U: 200
    else Không hợp lệ
        S-->>U: 400 (thông điệp chung)
    end
```

### Quy tắc bảo mật

- **Phản hồi giống hệt nhau** dù email có tồn tại hay không (chống dò tài khoản).
- Token sinh bằng CSPRNG:
  - Dạng link: ≥ 32 byte, mã hóa base64url.
  - Dạng mã nhập tay (OTP): 6-8 ký tự, bắt buộc kèm giới hạn `attempt_count ≤ 5` vì độ dài ngắn dễ bị brute-force.
- Lưu **hash** token; so sánh constant-time.
- Hết hạn sau **15 phút**; **chỉ dùng một lần** (`is_used = true` ngay khi thành công).
- Yêu cầu token mới sẽ vô hiệu token cũ còn hiệu lực của cùng account.
- Giới hạn tần suất: tối đa 3 yêu cầu/giờ/account và 10 yêu cầu/giờ/IP.
- Sau khi đổi mật khẩu thành công: **thu hồi mọi phiên đăng nhập**, cập nhật `password_changed_at`, gửi thông báo cho user.
- Không đăng nhập tự động sau khi reset; user phải đăng nhập lại.
- Mật khẩu mới không được trùng mật khẩu hiện tại.

## 8. Đổi mật khẩu (khi đã đăng nhập)

```
POST /auth/change-password
Authorization: Bearer <access_token>
Body: { "current_password": "...", "new_password": "..." }
```

1. Xác minh `current_password` (bắt buộc, kể cả khi đã đăng nhập).
2. Validate `new_password` theo chính sách mật khẩu (mục 9).
3. Lưu hash mới, đặt `must_change_password = false`, `status = 'active'`, cập nhật `password_changed_at`.
4. Thu hồi **các phiên khác** (giữ lại phiên hiện tại), hoặc thu hồi tất cả và cấp token mới.
5. Gửi thông báo cho user.

## 9. Chính sách mật khẩu

- Độ dài tối thiểu **10 ký tự** (khuyến nghị 12), tối đa 128.
- Không bắt buộc quy tắc phức tạp cứng nhắc; ưu tiên độ dài. Tối thiểu nên có chữ và số.
- Từ chối mật khẩu nằm trong danh sách phổ biến/đã bị lộ (kiểm tra bằng danh sách top mật khẩu yếu hoặc dịch vụ k-anonymity như HaveIBeenPwned).
- Không được chứa email/tên của user.
- Không trùng mật khẩu hiện tại (tùy chọn: 3-5 mật khẩu gần nhất, cần thêm bảng `password_history`).
- Băm bằng **Argon2id** (khuyến nghị: memory 64 MB, iterations 3, parallelism 1) hoặc bcrypt cost ≥ 12. Mỗi mật khẩu có salt riêng (thư viện tự xử lý).

## 10. Phân quyền (Authorization)

Sau khi xác thực, mọi endpoint phải kiểm tra quyền theo `role` trong token **và** quyền sở hữu dữ liệu:

| Vai trò    | Quyền chính                                                                   |
| ---------- | ----------------------------------------------------------------------------- |
| `admin`    | Tạo/khóa/cấp lại tài khoản, quản lý toàn hệ thống                             |
| `lecturer` | Quản lý lớp mình phụ trách, điểm danh, bài tập, thông báo, duyệt đơn xin nghỉ |
| `student`  | Xem lịch học, nộp bài, xem điểm, gửi đơn xin nghỉ                             |

- Mặc định **từ chối** (deny by default).
- Chống IDOR: luôn kiểm tra tài nguyên thuộc về user (ví dụ sinh viên chỉ xem được `assigments_submissions` của chính mình, giảng viên chỉ thao tác trên lớp có trong `class_lecturers`).
- Với thao tác nhạy cảm (tạo tài khoản, khóa tài khoản), nên kiểm tra lại `accounts.status` và `role` trong DB thay vì chỉ tin vào token.

## 11. Các biện pháp bảo mật bổ sung

### 11.1. Chống brute-force và lạm dụng

- Khóa tạm tài khoản sau 5 lần đăng nhập sai (`locked_until`), tăng dần thời gian khóa nếu lặp lại.
- Rate limit theo IP và theo account cho `/auth/login`, `/auth/forgot-password`, `/auth/refresh` (ví dụ 10 req/phút/IP cho login).
- Cân nhắc CAPTCHA sau vài lần thất bại.
- Thông báo cho user khi tài khoản bị khóa hoặc có đăng nhập từ thiết bị/IP mới.

### 11.2. Bảo vệ truyền tải và lưu trữ token

- Bắt buộc **HTTPS** (HSTS), TLS 1.2 trở lên.
- Web: refresh token trong cookie `HttpOnly; Secure; SameSite=Strict`; access token giữ trong bộ nhớ, **không lưu localStorage**.
- Cookie xác thực kèm bảo vệ CSRF (SameSite + CSRF token/double submit) cho endpoint dùng cookie như `/auth/refresh`.
- Cấu hình CORS chặt chẽ (chỉ các origin được phép).
- Header bảo mật: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.

### 11.3. Quản lý khóa và bí mật

- Khóa ký JWT, khóa SMTP/SMS lưu trong biến môi trường hoặc secret manager, không commit vào mã nguồn.
- Hỗ trợ xoay vòng khóa ký (`kid` trong header JWT).
- Tách biệt secret giữa các môi trường (dev/staging/prod).

### 11.4. Thu hồi và vô hiệu hóa

- Khi admin khóa/vô hiệu hóa account: đặt `status`, thu hồi tất cả `user_sessions`.
- Khi đổi mật khẩu/reset mật khẩu: thu hồi mọi phiên và vô hiệu access token phát hành trước `password_changed_at`.
- Blocklist `jti`/`sid` (Redis, TTL bằng thời hạn còn lại của access token) để thu hồi tức thời.

### 11.5. Giới hạn phiên

- Giới hạn số phiên đồng thời mỗi account (ví dụ 5). Vượt quá thì thu hồi phiên cũ nhất.
- Ghi `device_info` (User-Agent) và `ip_address` để user nhận biết phiên lạ.
- Giới hạn thời gian sống tuyệt đối của chuỗi refresh (ví dụ 30 ngày), sau đó bắt buộc đăng nhập lại dù vẫn đang dùng.

### 11.6. Xác thực hai lớp (2FA) - tùy chọn

Khuyến nghị bắt buộc cho `admin`, tùy chọn cho `lecturer`: TOTP (Google Authenticator) hoặc OTP qua SMS. Cần bổ sung `totp_secret` (mã hóa), `two_factor_enabled` và mã khôi phục vào bảng `accounts`.

### 11.7. Ghi log và giám sát

- Ghi audit log cho: đăng nhập thành công/thất bại, refresh, đăng xuất, yêu cầu/hoàn tất reset mật khẩu, đổi mật khẩu, khóa/mở khóa, phát hiện reuse token.
- **Không ghi** mật khẩu, token, hash vào log.
- Cảnh báo khi có nhiều đăng nhập thất bại, reuse refresh token, hoặc reset mật khẩu bất thường.

### 11.8. Validate dữ liệu đầu vào

- Dùng truy vấn tham số hóa/ORM (chống SQL injection).
- Giới hạn độ dài input (mật khẩu ≤ 128 ký tự để tránh DoS khi băm).
- Chuẩn hóa email (lowercase) trước khi tra cứu và lưu.

### 11.9. Dọn dẹp dữ liệu

Chạy job định kỳ (cron):

- Xóa `user_sessions` hết hạn/thu hồi quá 30 ngày.
- Xóa `password_reset_tokens` hết hạn hoặc đã dùng quá 7 ngày.
- Mở khóa tự động các account có `locked_until` đã qua.

## 12. Danh sách endpoint

| Method | Endpoint                                | Auth           | Mô tả                                |
| ------ | --------------------------------------- | -------------- | ------------------------------------ |
| POST   | `/admin/accounts`                       | admin          | Tạo tài khoản, gửi thông tin qua SMS |
| POST   | `/admin/accounts/:id/reset-credentials` | admin          | Cấp lại mật khẩu tạm                 |
| PATCH  | `/admin/accounts/:id/status`            | admin          | Khóa/mở khóa/vô hiệu hóa             |
| POST   | `/auth/login`                           | public         | Đăng nhập                            |
| POST   | `/auth/refresh`                         | refresh token  | Cấp lại access token (rotation)      |
| POST   | `/auth/logout`                          | access token   | Đăng xuất phiên hiện tại             |
| POST   | `/auth/logout-all`                      | access token   | Đăng xuất mọi thiết bị               |
| GET    | `/auth/sessions`                        | access token   | Danh sách phiên đang hoạt động       |
| DELETE | `/auth/sessions/:id`                    | access token   | Thu hồi một phiên                    |
| POST   | `/auth/forgot-password`                 | public         | Yêu cầu token đặt lại mật khẩu       |
| POST   | `/auth/reset-password`                  | public + token | Đặt lại mật khẩu bằng token          |
| POST   | `/auth/change-password`                 | access token   | Đổi mật khẩu                         |

## 13. Mã lỗi

| HTTP | Code                       | Ý nghĩa                                                     |
| ---- | -------------------------- | ----------------------------------------------------------- |
| 401  | `INVALID_CREDENTIALS`      | Sai email hoặc mật khẩu (thông điệp chung)                  |
| 401  | `TOKEN_EXPIRED`            | Access token hết hạn, client gọi `/auth/refresh`            |
| 401  | `TOKEN_INVALID`            | Token sai định dạng/chữ ký hoặc phiên đã bị thu hồi         |
| 401  | `REFRESH_EXPIRED`          | Refresh token hết hạn hoặc không hợp lệ, phải đăng nhập lại |
| 403  | `ACCOUNT_LOCKED`           | Tài khoản đang bị khóa tạm/vô hiệu hóa                      |
| 403  | `PASSWORD_CHANGE_REQUIRED` | Phải đổi mật khẩu trước khi tiếp tục                        |
| 403  | `FORBIDDEN`                | Không đủ quyền truy cập                                     |
| 400  | `RESET_TOKEN_INVALID`      | Token reset sai, hết hạn hoặc đã dùng                       |
| 400  | `WEAK_PASSWORD`            | Mật khẩu không đạt chính sách                               |
| 429  | `TOO_MANY_REQUESTS`        | Vượt giới hạn tần suất                                      |

## 14. Cấu hình đề xuất

| Tham số                    | Giá trị           |
| -------------------------- | ----------------- |
| `ACCESS_TOKEN_TTL`         | 15 phút           |
| `REFRESH_TOKEN_TTL`        | 7 ngày            |
| `REFRESH_ABSOLUTE_TTL`     | 30 ngày           |
| `RESET_TOKEN_TTL`          | 15 phút           |
| `TEMP_PASSWORD_TTL`        | 72 giờ            |
| `MAX_FAILED_LOGINS`        | 5                 |
| `LOCKOUT_DURATION`         | 15 phút           |
| `MAX_SESSIONS_PER_ACCOUNT` | 5                 |
| `PASSWORD_MIN_LENGTH`      | 10                |
| `RESET_REQUEST_LIMIT`      | 3 lần/giờ/account |

## 15. Checklist triển khai

- [ ] Mật khẩu băm Argon2id/bcrypt, không lưu plaintext
- [ ] Refresh token và reset token chỉ lưu hash
- [ ] Refresh token rotation + phát hiện reuse
- [ ] Bắt buộc đổi mật khẩu ở lần đăng nhập đầu (`must_change_password`)
- [ ] Thông điệp lỗi chung, chống user enumeration
- [ ] Khóa tạm tài khoản + rate limit các endpoint auth
- [ ] Thu hồi toàn bộ phiên khi đổi/reset mật khẩu hoặc khóa tài khoản
- [ ] Cookie `HttpOnly; Secure; SameSite=Strict`, bật HTTPS/HSTS
- [ ] Audit log các sự kiện xác thực (không ghi dữ liệu nhạy cảm)
- [ ] Job dọn session/token hết hạn
- [ ] Kiểm tra quyền theo role và quyền sở hữu dữ liệu ở mọi endpoint
- [ ] 2FA cho tài khoản admin
