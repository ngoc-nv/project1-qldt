# LMS REST API Specification

Tài liệu này mô tả đặc tả **REST API** cho hệ thống **LMS (Learning Management System)**.

---

## 1. Quy ước chung (Conventions)

- **Base URL:** Mount tại `/api`.
- **Authentication:** Các route bảo vệ sử dụng middleware `authenticate` → gửi kèm header:
  ```http
  Authorization: Bearer <accessToken>
  ```
- **Authorization:** Các vai trò (role) hợp lệ gồm `ADMIN`, `LECTURER`, `STUDENT`. Một số thao tác kiểm tra thêm ngữ cảnh như `Assistant` (trợ giảng) của lớp hoặc quyền chính chủ đối với tài nguyên.
- **Response Envelope chuẩn:**
  ```json
  {
    "success": true/false,
    "message": "Mô tả kết quả",
    "data": {}
  }
  ```

---

## 2. Danh sách Endpoints

### 2.1. Health Check

| STT | Method | Path      | Auth / Role | Mô tả                                    |
| :-: | :----- | :-------- | :---------- | :--------------------------------------- |
|  1  | `GET`  | `/health` | Public      | Kiểm tra trạng thái hoạt động của server |

---

### 2.2. Authentication (`/auth`)

| STT | Method   | Path                     | Role                           | Request Body                                                          | Response                                                    |
| :-: | :------- | :----------------------- | :----------------------------- | :-------------------------------------------------------------------- | :---------------------------------------------------------- |
|  2  | `POST`   | `/auth/login`            | Public                         | `{ "identifier": "...", "password": "...", "deviceInfo": "..."}`      | Trả về `accessToken`, `refreshToken` cho phiên đăng nhập    |
|  3  | `POST`   | `/auth/logout`           | Public                         | `{ "refreshToken": "..." }`                                           | Đăng xuất khỏi thiết bị hiện tại                            |
|  4  | `POST`   | `/auth/refresh-token`    | Public                         | `{ "refreshToken": "..." }`                                           | Cấp `accessToken` mới                                       |
|  5  | `POST`   | `/auth/forgot-password`  | Public                         | `{ "identifier": "..." }`                                             | Gửi chuỗi token đặt lại mật khẩu qua email                  |
|  6  | `POST`   | `/auth/restore-password` | Public                         | `{ "identifier": "...", "token": "...", "newPassword": "..." }`       | Đặt lại mật khẩu                                            |
|  7  | `POST`   | `/auth/register`         | `ADMIN`                        | `{"id": "..." "email": "...", "role": "STUDENT\|LECTURER\|ADMIN" }`   | Tạo tài khoản mới và trả về mật khẩu qua email              |
|  8  | `POST`   | `/auth/logout-all`       | `ADMIN`, `LECTURER`, `STUDENT` | `{ "accountId": "..." }`                                              | Đăng xuất trên mọi thiết bị                                 |
|  9  | `PATCH`  | `/auth/change-password`  | `ADMIN`, `LECTURER`, `STUDENT` | `{ "identifier": "...", "oldPassword": "...", "newPassword": "..." }` | Cập nhật mật khẩu hiện tại của tài khoản đang giữ đăng nhập |
| 10  | `DELETE` | `/auth`                  | `ADMIN`                        | `{ "ids": ["..."] }`                                                  | Xóa nhiều tài khoản theo danh sách                          |

---

### 2.3. Chuyên ngành (`/majors`)

| STT | Method   | Path             | Role    | Request Params / Query / Body            | Response                               |
| :-: | :------- | :--------------- | :------ | :--------------------------------------- | :------------------------------------- |
| 11  | `GET`    | `/majors`        | `ADMIN` | --                                       | Lấy danh sách tất cả chuyên ngành      |
| 12  | `GET`    | `/majors/search` | `ADMIN` | Query: `id`, `name`                      | Tìm kiếm chuyên ngành theo mã hoặc tên |
| 13  | `POST`   | `/majors`        | `ADMIN` | Body: `{ "id": "...", "name": "..."}`    | Tạo chuyên ngành mới                   |
| 14  | `PATCH`  | `/majors/:id`    | `ADMIN` | Params: `id` , Body: `{ "name": "..." }` | Cập nhật chuyên ngành theo `id`        |
| 15  | `DELETE` | `/majors`        | `ADMIN` | Body: `{ "ids": ["..."] }`               | Xóa nhiều chuyên ngành theo danh sách  |

---

### 2.4. Phòng học (`/classrooms`)

| STT | Method   | Path                 | Role    | Params / Query / Body                   | Response                                             |
| :-: | :------- | :------------------- | :------ | :-------------------------------------- | :--------------------------------------------------- |
| 16  | `GET`    | `/classrooms`        | `ADMIN` | --                                      | Lấy danh sách tất cả phòng học                       |
| 17  | `GET`    | `/classrooms/search` | `ADMIN` | Query: `id`, `minCapacity`              | Tìm kiếm phòng học theo `id` hoặc sức chứa tối thiểu |
| 18  | `POST`   | `/classrooms`        | `ADMIN` | Body: `{ "name": "...", "capacity": 1}` | Tạo phòng học mới                                    |
| 19  | `PATCH`  | `/classrooms/:id`    | `ADMIN` | Params: `id` , Body: `{ "capacity": 1}` | Cập nhật phòng học theo `id`                         |
| 20  | `DELETE` | `/classrooms`        | `ADMIN` | Body: `{ "ids": ["..."] }`              | Xóa nhiều phòng học theo danh sách                   |

---

### 2.5. Môn học & Tài liệu (`/courses`)

| STT | Method   | Path                           | Role                           | Params / Query / Body                                                       | Response                                 |
| :-: | :------- | :----------------------------- | :----------------------------- | :-------------------------------------------------------------------------- | :--------------------------------------- |
| 21  | `GET`    | `/courses`                     | `ADMIN`, `LECTURER`, `STUDENT` | --                                                                          | Lấy danh sách tất cả môn học             |
| 22  | `GET`    | `/courses/search`              | `ADMIN`, `LECTURER`, `STUDENT` | Query: `id`, `name`                                                         | Tìm kiếm môn học theo tiêu chí           |
| 23  | `POST`   | `/courses`                     | `ADMIN`                        | Body: `{ "id": "...", "name": "...", "credits": 3, "majorIds": ["..."] }`   | Tạo môn học mới                          |
| 24  | `PATCH`  | `/courses/:id`                 | `ADMIN`                        | Params: `id` , Body: `{ "name": "...", "credits": 3, "majorIds": ["..."] }` | Cập nhật môn học theo `id`               |
| 25  | `DELETE` | `/courses`                     | `ADMIN`                        | Body: `{ "ids": ["..."] }`                                                  | Xóa nhiều môn học theo danh sách         |
| 26  | `POST`   | `/courses/:courseId/materials` | `LECTURER`                     | Params: `courseId` , Body: `{ "title": "...", "filePath": "..."}`           | Thêm tài liệu học tập cho môn học        |
| 27  | `DELETE` | `/courses/:courseId/materials` | `LECTURER`                     | Params: `courseId`, Body: `{ "ids": ["..."] }`                              | Xóa các tài liệu học tập của một môn học |

---

### 2.6. Cấu hình & Ca học (`/schedules`)

| STT | Method         | Path                | Role    | Params / Query / Body                                                                                                                                                                    | Response                                |
| :-: | :------------- | :------------------ | :------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------- |
| 28  | `GET`          | `/schedules/config` | `ADMIN` | --                                                                                                                                                                                       | Xem cấu hình lịch hiện tại              |
| 29  | `PUT` / `POST` | `/schedules/config` | `ADMIN` | Body: `{ "startTimeMorning": "00:00", "startTimeAfternoon": "00:00", "endTimeMorning": "00:00", "endTimeAfternoon": "00:00", "duration": 1,"numScheduleToBreak": 2, "breakDuration": 3}` | Lưu cấu hình và sinh lại toàn bộ ca học |
| 30  | `GET`          | `/schedules`        | `ADMIN` | --                                                                                                                                                                                       | Xem danh sách toàn bộ ca học            |

---

### 2.7. Người dùng (`/users`)

| STT | Method  | Path                            | Role                           | Params / Query / Body                   | Response                                                                                                                                     |
| :-: | :------ | :------------------------------ | :----------------------------- | :-------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| 31  | `GET`   | `/users/me`                     | `STUDENT`, `LECTURER`          | --                                      | Hồ sơ cá nhân, trả **đầy đủ** `personal_info` của chính mình                                                                                 |
| 32  | `GET`   | `/users/me/:classId/classmates` | `STUDENT`                      | Params: `classId`                       | Danh sách bạn cùng lớp đang tham gia (**ẩn** `personal_info` của người khác)                                                                 |
| 33  | `GET`   | `/users/me/:classId/lecturers`  | `STUDENT`                      | Params: `classId`                       | Danh sách giảng viên của lớp đang tham gia (**ẩn** `personal_info`)                                                                          |
| 34  | `GET`   | `/users/me/:classId/students`   | `LECTURER`                     | Params: `classId`                       | Danh sách sinh viên trong lớp phụ trách (**ẩn** `personal_info`)                                                                             |
| 35  | `GET`   | `/users/students`               | `ADMIN`                        | --                                      | Danh sách sinh viên (**lọc bỏ** `personal_info`)                                                                                             |
| 36  | `GET`   | `/users/students/search`        | `ADMIN`                        | Query: `id`, `name`                     | Tìm kiếm sinh viên (**lọc bỏ** `personal_info`)                                                                                              |
| 37  | `GET`   | `/users/lecturers`              | `ADMIN`                        | --                                      | Danh sách giảng viên (**lọc bỏ** `personal_info`)                                                                                            |
| 38  | `GET`   | `/users/lecturers/search`       | `ADMIN`                        | Query: `id`, `name`                     | Tìm kiếm giảng viên (**lọc bỏ** `personal_info`)                                                                                             |
| 39  | `PATCH` | `/users/:id`                    | `ADMIN`, `STUDENT`, `LECTURER` | Params: `id`, Body: các trường cập nhật | `ADMIN`: sửa thông tin user theo `:id` (không được sửa `id` & `personal_info`). `STUDENT`/`LECTURER`: chỉ sửa `personal_info` của chính mình |

---

### 2.8. Lớp học phần (`/classes`)

| STT | Method   | Path                              | Role                           | Params / Query / Body                                                                                       | Response                                                     |
| :-: | :------- | :-------------------------------- | :----------------------------- | :---------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------- |
| 40  | `GET`    | `/classes`                        | `ADMIN`, `LECTURER`, `STUDENT` | --                                                                                                          | Danh sách lớp học (theo quyền/phạm vi người dùng)            |
| 41  | `GET`    | `/classes/:id`                    | `ADMIN`, `LECTURER`, `STUDENT` | Params: `id`                                                                                                | Xem chi tiết lớp học                                         |
| 42  | `POST`   | `/classes`                        | `ADMIN`                        | `{ "courseId": "...", "lecturerId": "...", "classroomId": "...", "scheduleIds": ["..."], "maxStudents": 1}` | Tạo lớp học mới                                              |
| 43  | `PATCH`  | `/classes/:id`                    | `ADMIN`                        | Params: `id`, Body: các trường cập nhật                                                                     | Cập nhật thông tin lớp học                                   |
| 44  | `DELETE` | `/classes`                        | `ADMIN`                        | Body: `{ "ids": ["..."] }`                                                                                  | Xóa các lớp học theo danh sách                               |
| 45  | `POST`   | `/classes/:id/student`            | `ADMIN`                        | Params: `id`, Body: `{ "studentId": "..." }`                                                                | Thêm một sinh viên vào lớp                                   |
| 46  | `DELETE` | `/classes/:id/student/:studentId` | `ADMIN`                        | Params: `id`, `studentId`                                                                                   | Xóa một sinh viên khỏi lớp                                   |
| 47  | `PUT`    | `/classes/:id/assistant`          | `ADMIN`, `LECTURER`            | Params: `id`, Body: `{ "assistantId": "..." }`                                                              | Gán / cập nhật trợ giảng cho lớp                             |
| 48  | `DELETE` | `/classes/staff`                  | `ADMIN`                        | Body: `{ "ids": ["..."] }`                                                                                  | Gỡ trợ giảng / giảng viên khỏi lớp, có thể các lớp khác nhau |

---

### 2.9. Điểm danh (`/attendances`)

| STT | Method   | Path                                                        | Role                                                 | Params / Query / Body                                                                                               | Response                                        |
| :-: | :------- | :---------------------------------------------------------- | :--------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------- |
| 49  | `GET`    | `/attendances/classes/:classId/sessions`                    | `ADMIN`, `LECTURER`, `STUDENT`                       | Params: `classId`                                                                                                   | Danh sách phiên điểm danh của lớp               |
| 50  | `POST`   | `/attendances/classes/:classId/sessions`                    | `LECTURER`, `STUDENT` (phải là `Assistant` của lớp)  | Params: `classId`, Body: `{ "classScheduleId": "...", "weekNumber": "..."}`                                         | Tạo phiên điểm danh mới                         |
| 51  | `DELETE` | `/attendances/sessions`                                     | `ADMIN`, `LECTURER`                                  | Body: `{ "ids": ["..."] }`                                                                                          | Xóa các phiên điểm danh theo danh sách          |
| 52  | `GET`    | `/attendances/classes/:classId/sessions/:sessionId/details` | `ADMIN`, `LECTURER`, `STUDENT` (`Assistant` của lớp) | Params: `classId`, `sessionId`                                                                                      | Xem chi tiết phiên điểm danh                    |
| 53  | `PUT`    | `/attendances/classes/:classId/sessions/:sessionId/details` | `ADMIN`, `LECTURER`, `STUDENT` (`Assistant` của lớp) | Params: `classId`, `sessionId` · Body: `{ "records": [{ "studentId": "...", "status": "PRESENT\|ABSENT\|LATE" }] }` | Ghi nhận / cập nhật phiên điểm danh             |
| 54  | `GET`    | `/attendances/classes/:classId/students/me`                 | `STUDENT`                                            | Params: `classId`                                                                                                   | Lịch sử điểm danh của chính sinh viên trong lớp |
| 55  | `GET`    | `/attendances/classes/:classId/students/:studentId`         | `ADMIN`, `LECTURER`                                  | Params: `classId`, `studentId`                                                                                      | Lịch sử điểm danh của một sinh viên trong lớp   |

---

### 2.10. Bài tập & Chấm điểm (`/assignments`)

| STT | Method   | Path                                            | Role                           | Params / Query / Body                                                                             | Response                                                                         |
| :-: | :------- | :---------------------------------------------- | :----------------------------- | :------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------- |
| 56  | `GET`    | `/assignments/classes/:classId`                 | `ADMIN`, `LECTURER`, `STUDENT` | Params: `classId`                                                                                 | Danh sách bài tập theo lớp                                                       |
| 57  | `GET`    | `/assignments/:id`                              | `ADMIN`, `LECTURER`, `STUDENT` | Params: `id`                                                                                      | Xem chi tiết bài tập theo mã bài tập                                             |
| 58  | `POST`   | `/assignments`                                  | `ADMIN`, `LECTURER`            | `{ "classId": "...", "title": "...", "filePath": "...", "startTime": "...", "dueTime": "..." }`   | Tạo bài tập mới                                                                  |
| 59  | `PATCH`  | `/assignments/:id`                              | `ADMIN`, `LECTURER`            | Params: `id`, Body: `{ "title": "...", "filePath": "...", "startTime": "...", "dueTime": "..." }` | Cập nhật bài tập                                                                 |
| 60  | `DELETE` | `/assignments`                                  | `ADMIN`, `LECTURER`            | Body: `{ "ids": ["..."] }`                                                                        | Xóa các bài tập theo danh sách                                                   |
| 61  | `POST`   | `/assignments/:id/submissions`                  | `STUDENT`                      | Params: `id`, Body: `{ "studentId": "...", "filePath": "..." }`                                   | Sinh viên nộp bài tập                                                            |
| 62  | `GET`    | `/assignments/:id/submissions`                  | `ADMIN`, `LECTURER`, `STUDENT` | Params: `id`                                                                                      | Xem danh sách bài nộp (`ADMIN`/`LECTURER`) hoặc bài nộp của bản thân (`STUDENT`) |
| 63  | `PATCH`  | `/assignments/:id/submissions/:studentId/grade` | `ADMIN`, `LECTURER`            | Params: `id`, `studentId` · Body: `{ "grade": 1}`                                                 | Chấm điểm và bài nộp                                                             |

---

### 2.11. Thông báo & Đơn xin nghỉ (`/communications`)

| STT | Method  | Path                                           | Role                           | Params / Query / Body                                                                               | Response                                   |
| :-: | :------ | :--------------------------------------------- | :----------------------------- | :-------------------------------------------------------------------------------------------------- | :----------------------------------------- |
| 64  | `POST`  | `/communications/notifications`                | `ADMIN`, `LECTURER`            | `{ "title": "...", "content": "...", "filePath": "...", "classId": "...", "receiverIds": ["..."] }` | Tạo / gửi thông báo                        |
| 65  | `GET`   | `/communications/notifications`                | `ADMIN`, `LECTURER`, `STUDENT` | --                                                                                                  | Lấy danh sách thông báo liên quan          |
| 66  | `PATCH` | `/communications/notifications/:id/status`     | `ADMIN`, `LECTURER`, `STUDENT` | Params: `id` , Body: `{"receiverId": "...", "status": "READ" }`                                     | Cập nhật trạng thái thông báo              |
| 67  | `POST`  | `/communications/absence-requests`             | `STUDENT`                      | `{ "classId": "...", "studentId": "...", "reason": "..."}`                                          | Sinh viên gửi đơn xin nghỉ                 |
| 68  | `GET`   | `/communications/absence-requests`             | `ADMIN`, `LECTURER`, `STUDENT` | Query: `classId`                                                                                    | Xem danh sách đơn xin nghỉ                 |
| 69  | `PATCH` | `/communications/absence-requests/:id/respond` | `LECTURER`                     | Params: `id` · Body: `{ "lecturerId": "...", status": "APPROVED\|REJECTED"}`                        | Giảng viên duyệt hoặc từ chối đơn xin nghỉ |
