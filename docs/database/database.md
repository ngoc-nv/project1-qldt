# Tài liệu cơ sở dữ liệu – Hệ thống LMS

## 1. Tổng quan

| Nhóm                      | Bảng                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| Xác thực & Tài khoản      | `accounts`, `user_sessions`, `password_reset_tokens`                                     |
| Người dùng & Chuyên ngành | `lecturers`, `students`, `majors`                                                        |
| Lớp Học                   | `courses`, `classes`, `classrooms`, `schedules`, `class_schedules`, `learning_materials` |
| Bài tập                   | `assignments`, `assignment_submissions`                                                  |
| Chuyên cần                | `attendance_sessions`, `attendance_details`, `absence_requests`                          |
| Thông báo                 | `notifications`, `notification_receivers`                                                |

## 2. Sơ đồ thực thể liên kết (ERD)

![Sơ đồ thực thể liên kết (ERD)](./erd-diagram.png)

## 3. Custom Types

| Kiểu            | Giá trị                              | Dùng cho                        |
| --------------- | ------------------------------------ | ------------------------------- |
| `tp_acc_role`   | `ADMIN`, `LECTURER`, `STUDENT`       | `accounts.role`                 |
| `tp_acc_status` | `ACTIVE`, `LOCKED`                   | `accounts.status`               |
| `tp_as_status`  | `NOT_SUBMITTED`, `SUBMITTED`, `LATE` | `assignment_submissions.status` |
| `tp_ar_status`  | `APPROVED`, `REJECTED`, `PENDING`    | `absence_requests.status`       |
| `tp_ad_status`  | `PRESENT`, `ABSENT`                  | `attendance_details.status`     |
| `tp_nr_status`  | `READ`, `UNREAD`                     | `notification_receivers.status` |

## 4. Chi tiết các bảng

### 4.1. Xác Thực & Tài Khoản

#### **accounts**

Tài khoản đăng nhập cho mọi loại người dùng.

| Cột             | Kiểu            | Ràng buộc                    | Mô tả                           |
| --------------- | --------------- | ---------------------------- | ------------------------------- |
| `id`            | TEXT            | PK                           | Mã tài khoản (cũng là mã GV/SV) |
| `email`         | TEXT            | UNIQUE, NOT NULL             | Email đăng nhập                 |
| `password_hash` | TEXT            | NOT NULL                     | Mật khẩu đã băm                 |
| `role`          | `tp_acc_role`   | NOT NULL                     | Vai trò                         |
| `status`        | `tp_acc_status` | NOT NULL, mặc định `ACTIVE`  | Trạng thái tài khoản            |
| `created_at`    | TIMESTAMPTZ     | mặc định `CURRENT_TIMESTAMP` | Thời điểm tạo                   |

#### **user_sessions**

Phiên đăng nhập (lưu refresh token theo thiết bị).

| Cột             | Kiểu        | Ràng buộc                              | Mô tả              |
| --------------- | ----------- | -------------------------------------- | ------------------ |
| `id`            | SERIAL      | PK                                     |                    |
| `account_id`    | TEXT        | NOT NULL, FK → `accounts.id` (CASCADE) | Chủ phiên          |
| `refresh_token` | TEXT        | NOT NULL                               | Refresh token      |
| `device_info`   | TEXT        |                                        | Thông tin thiết bị |
| `ip_address`    | TEXT        |                                        | Địa chỉ IP         |
| `expires_at`    | TIMESTAMPTZ | NOT NULL                               | Thời điểm hết hạn  |
| `created_at`    | TIMESTAMPTZ | mặc định hiện tại                      |                    |

#### **password_reset_tokens**

Token đặt lại mật khẩu.

| Cột          | Kiểu        | Ràng buộc                              | Mô tả           |
| ------------ | ----------- | -------------------------------------- | --------------- |
| `id`         | SERIAL      | PK                                     |                 |
| `account_id` | TEXT        | NOT NULL, FK → `accounts.id` (CASCADE) |                 |
| `token`      | TEXT        | NOT NULL                               | Token đặt lại   |
| `expires_at` | TIMESTAMPTZ | NOT NULL                               | Hạn dùng        |
| `created_at` | TIMESTAMPTZ | mặc định hiện tại                      |                 |
| `is_used`    | BOOLEAN     | NOT NULL, mặc định `FALSE`             | Đã sử dụng chưa |

### 4.2. Người Dùng & Chuyên Ngành

#### **majors**

| Cột    | Kiểu | Ràng buộc        | Mô tả     |
| ------ | ---- | ---------------- | --------- |
| `id`   | TEXT | PK               | Mã ngành  |
| `name` | TEXT | UNIQUE, NOT NULL | Tên ngành |

#### **lecturers**

Hồ sơ giảng viên.

| Cột             | Kiểu | Ràng buộc                             | Mô tả                     |
| --------------- | ---- | ------------------------------------- | ------------------------- |
| `id`            | TEXT | PK, FK → `accounts.id` (CASCADE)      |                           |
| `name`          | TEXT | NOT NULL                              | Họ tên                    |
| `major_id`      | TEXT | NOT NULL, FK → `majors.id` (RESTRICT) | Chuyên ngành              |
| `personal_info` | JSON | mặc định `{}`                         | Thông tin cá nhân mở rộng |

#### **students**

Hồ sơ sinh viên.

| Cột             | Kiểu | Ràng buộc                             | Mô tả                     |
| --------------- | ---- | ------------------------------------- | ------------------------- |
| `id`            | TEXT | PK, FK → `accounts.id` (CASCADE)      |                           |
| `name`          | TEXT | NOT NULL                              | Họ tên                    |
| `major_id`      | TEXT | NOT NULL, FK → `majors.id` (RESTRICT) | Ngành học                 |
| `personal_info` | JSON | mặc định `{}`                         | Thông tin cá nhân mở rộng |

### 4.3. Lớp Học

#### **courses**

| Cột       | Kiểu | Ràng buộc       | Mô tả      |
| --------- | ---- | --------------- | ---------- |
| `id`      | TEXT | PK              | Mã môn     |
| `name`    | TEXT | NOT NULL        | Tên môn    |
| `credits` | INT  | NOT NULL, `> 0` | Số tín chỉ |

#### **classrooms**`

| Cột        | Kiểu | Ràng buộc       | Mô tả    |
| ---------- | ---- | --------------- | -------- |
| `id`       | TEXT | PK              | Mã phòng |
| `capacity` | INT  | NOT NULL, `> 0` | Sức chứa |

#### **schedules**

Khung giờ học trong tuần.

| Cột          | Kiểu   | Ràng buộc                   | Mô tả                            |
| ------------ | ------ | --------------------------- | -------------------------------- |
| `id`         | SERIAL | PK                          |                                  |
| `week_day`   | INT    | NOT NULL, `BETWEEN 2 AND 8` | Thứ (2 = Thứ Hai … 8 = Chủ nhật) |
| `start_time` | TIME   | NOT NULL                    | Giờ bắt đầu                      |
| `end_time`   | TIME   | NOT NULL, `> start_time`    | Giờ kết thúc                     |

#### **classes**

Lớp học phần: một môn mở tại một phòng.

| Cột            | Kiểu   | Ràng buộc                                 | Mô tả        |
| -------------- | ------ | ----------------------------------------- | ------------ |
| `id`           | SERIAL | PK                                        |              |
| `course_id`    | TEXT   | NOT NULL, FK → `courses.id` (RESTRICT)    |              |
| `classroom_id` | TEXT   | NOT NULL, FK → `classrooms.id` (RESTRICT) |              |
| `max_students` | INT    | NOT NULL, `> 0`                           | Sĩ số tối đa |

#### **learning_materials**

Tài liệu học tập theo môn.

| Cột          | Kiểu        | Ràng buộc                              | Mô tả          |
| ------------ | ----------- | -------------------------------------- | -------------- |
| `id`         | SERIAL      | PK                                     |                |
| `course_id`  | TEXT        | NOT NULL, FK → `courses.id` (RESTRICT) |                |
| `title`      | TEXT        | NOT NULL                               | Tiêu đề        |
| `file_path`  | TEXT        | NOT NULL                               | Đường dẫn file |
| `created_at` | TIMESTAMPTZ | mặc định hiện tại                      |                |

### 4.4. Bài Tập

#### **assignments**

| Cột          | Kiểu        | Ràng buộc                             | Mô tả          |
| ------------ | ----------- | ------------------------------------- | -------------- |
| `id`         | SERIAL      | PK                                    |                |
| `class_id`   | INT         | NOT NULL, FK → `classes.id` (CASCADE) |                |
| `title`      | TEXT        | NOT NULL                              | Tiêu đề        |
| `file_path`  | TEXT        |                                       | File đề bài    |
| `start_time` | TIMESTAMPTZ | NOT NULL                              | Bắt đầu mở nộp |
| `due_time`   | TIMESTAMPTZ | NOT NULL, `> start_time`              | Hạn nộp        |

#### **assignment_submissions**

Bài nộp của sinh viên. PK kép `(assignment_id, student_id)`.

| Cột             | Kiểu           | Ràng buộc                           | Mô tả        |
| --------------- | -------------- | ----------------------------------- | ------------ |
| `assignment_id` | INT            | PK, FK → `assignments.id` (CASCADE) |              |
| `student_id`    | TEXT           | PK, FK → `students.id` (CASCADE)    |              |
| `status`        | `tp_as_status` | NOT NULL, mặc định `NOT_SUBMITTED`  |              |
| `file_path`     | TEXT           |                                     | File bài nộp |
| `grade`         | NUMERIC(4,2)   | `0 ≤ grade ≤ 10`                    | Điểm         |

### 4.5. Chuyên Cần

#### **absence_requests**

Đơn xin nghỉ học.

| Cột            | Kiểu           | Ràng buộc                              | Mô tả              |
| -------------- | -------------- | -------------------------------------- | ------------------ |
| `id`           | SERIAL         | PK                                     |                    |
| `student_id`   | TEXT           | NOT NULL, FK → `students.id` (CASCADE) | Người xin nghỉ     |
| `class_id`     | INT            | NOT NULL, FK → `classes.id` (CASCADE)  | Lớp xin nghỉ       |
| `reason`       | TEXT           | NOT NULL                               | Lý do              |
| `status`       | `tp_ar_status` | NOT NULL, mặc định `PENDING`           |                    |
| `created_at`   | TIMESTAMPTZ    | mặc định hiện tại                      |                    |
| `responded_at` | TIMESTAMPTZ    |                                        | Thời điểm phản hồi |
| `approver_id`  | TEXT           | FK → `lecturers.id` (CASCADE)          | Giảng viên duyệt   |

#### **attendance_sessions**

Một buổi điểm danh của một lịch học trong một tuần cụ thể.

| Cột                 | Kiểu   | Ràng buộc                                     | Mô tả            |
| ------------------- | ------ | --------------------------------------------- | ---------------- |
| `id`                | SERIAL | PK                                            |                  |
| `class_schedule_id` | INT    | NOT NULL, FK → `class_schedules.id` (CASCADE) |                  |
| `week_number`       | INT    | NOT NULL, `> 0`                               | Tuần học thứ mấy |

Ràng buộc `UNIQUE (class_schedule_id, week_number)`: mỗi lịch chỉ có một buổi điểm danh mỗi tuần.

#### `attendance_details`

Kết quả điểm danh từng sinh viên. PK kép `(attendance_session_id, student_id)`.

| Cột                     | Kiểu           | Ràng buộc                                   | Mô tả                |
| ----------------------- | -------------- | ------------------------------------------- | -------------------- |
| `attendance_session_id` | INT            | PK, FK → `attendance_sessions.id` (CASCADE) |                      |
| `student_id`            | TEXT           | PK, FK → `students.id` (CASCADE)            |                      |
| `status`                | `tp_ad_status` | NOT NULL                                    | `PRESENT` / `ABSENT` |

### 4.6. Thông Báo

#### **notifications**

| Cột          | Kiểu        | Ràng buộc                      | Mô tả         |
| ------------ | ----------- | ------------------------------ | ------------- |
| `id`         | SERIAL      | PK                             |               |
| `title`      | TEXT        | NOT NULL                       | Tiêu đề       |
| `file_path`  | TEXT        |                                | File đính kèm |
| `content`    | TEXT        |                                | Nội dung      |
| `teacher_id` | TEXT        | FK → `lecturers.id` (SET NULL) | Người tạo     |
| `created_at` | TIMESTAMPTZ | mặc định hiện tại              |               |

Ràng buộc `CHECK (file_path IS NOT NULL OR content IS NOT NULL)`: phải có ít nhất nội dung hoặc file.

#### **notification_receivers**

Người nhận và trạng thái đọc. PK kép `(notification_id, receiver_id)`.

| Cột               | Kiểu           | Ràng buộc                             | Mô tả |
| ----------------- | -------------- | ------------------------------------- | ----- |
| `notification_id` | INT            | PK, FK → `notifications.id` (CASCADE) |       |
| `receiver_id`     | TEXT           | PK, FK → `accounts.id` (CASCADE)      |       |
| `status`          | `tp_nr_status` | NOT NULL, mặc định `UNREAD`           |       |
