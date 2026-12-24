# 🎓 Hệ thống Quản lý Học tập (LMS System)

Hệ thống Quản lý Học tập (Learning Management System) được xây dựng theo kiến trúc tách biệt Client-Server, tích hợp phân quyền dựa trên vai trò (RBAC) và dịch vụ trí tuệ nhân tạo (AI Service).

---

## 🚀 Tính năng chính

- **Xác thực & Phân quyền (RBAC):** Xác thực bảo mật qua JWT, giải mã payload và kiểm tra quyền hạn theo vai trò (`Admin`, `Teacher`, `Student`).
- **Quản lý Hoạt động Học tập:** Đăng kí lớp, nộp bài tập, quản lí điểm số, điểm danh.
- **Tích hợp Dịch vụ AI:** Tích hợp microservice Python AI hỗ trợ phân tích dữ liệu học tập và hỏi đáp.

---

## 🛠️ Công nghệ sử dụng (Tech Stack)

| Tầng hệ thống          | Công nghệ                     |
| :--------------------- | :---------------------------- |
| **Frontend**           | React, Vite                   |
| **Backend API**        | Node.js, Express.js           |
| **AI Microservice**    | Python (FastAPI / Flask)      |
| **Cơ sở dữ liệu**      | PostgreSQL                    |
| **Bảo mật & Xác thực** | JSON Web Tokens (JWT), bcrypt |

---

## 📂 Kiến trúc & Cấu trúc Thư mục

Dự án tuân thủ nguyên tắc **Tách biệt trách nhiệm (Separation of Concerns)** (`Routes` → `Middlewares` → `Controllers` → `Services` → `Models`)

```text
backend/
├── .github/
│   └── pull_request_template.md    # Mẫu Pull Request tiêu chuẩn cho team
├── docs/
|   ├── coding.convention       # Quy ước viết code, đặt tên nhánh và quy trình Pull Request
|   ├── database.md       # Mô tả cấu trúc CSDL
|   ├── erd.diagram.drawio
|   └── erd.diagram.png
├── src/
│   ├── config/                 # Cấu hình Database và biến môi trường
│   ├── controllers/            # Tiếp nhận Request và trả về Response
│   ├── middlewares/            # Xác thực JWT, kiểm tra RBAC và bắt lỗi toàn cục, ...
│   ├── models/                 # Định nghĩa các đối tượng
│   ├── repositories/           # Truy vấn CSDL
│   ├── routes/                 # Định tuyến cho các req đến
│   ├── services/               # Xử lý logic nghiệp vụ cốt lõi
│   └── utils/                  # Các hàm tiện ích
├── ai-service/                 # Dịch vụ Backend AI
│   ├── app/
│   └── requirements.txt
├── package.json
├── .gitignore
└── README.md
```

```text
├── public/
│   └── favicon.ico
├── docs/
│   └── fe-spec.md                      # Tài liệu đặc tả FE
├── src/
│   ├── app/                            # Cấu hình cốt lõi, khởi tạo ứng dụng & Routing
│   │   ├── App.jsx                     # Root component bọc các Providers
│   │   ├── routes/
│   │   │   ├── index.jsx               # Khai báo cây route tổng
│   │   │   ├── admin.routes.jsx        # Các route riêng cho ADMIN (/admin/*)
│   │   │   ├── lecturer.routes.jsx     # Các route riêng cho LECTURER (/lecturer/*)
│   │   │   └── student.routes.jsx      # Các route riêng cho STUDENT (/student/*)
│   │   └── guards/
│   │       ├── AuthGuard.jsx           # Kiểm tra đã đăng nhập (accessToken)
│   │       ├── RoleGuard.jsx           # Kiểm tra role (ADMIN / LECTURER / STUDENT)
│   │       └── AssistantGuard.jsx      # Kiểm tra ngữ cảnh trợ giảng của lớp (:classId)
│   │
│   ├── core/                           # Tầng hạ tầng dùng chung toàn hệ thống
│   │   ├── api/
│   │   │   ├── axiosClient.js          # Instance Axios: gắn Bearer token + Interceptor auto refresh-token (STT 4)
│   │   │   └── endpoints.js            # Hằng số URL mapping 69 endpoints theo api-spec
│   │   ├── auth/
│   │   │   ├── AuthContext.jsx         # Lưu user state, role, login/logout/logout-all
│   │   │   └── tokenStorage.js         # Quản lý lưu/đọc/xóa accessToken & refreshToken
│   │   └── constants/
│   │       ├── roles.js                # ROLES = { ADMIN, LECTURER, STUDENT }
│   │       └── statuses.js             # ATTENDANCE_STATUS (PRESENT/ABSENT/LATE), ABSENCE_STATUS (APPROVED/REJECTED)
│   │
│   ├── layouts/                        # Khung giao diện cho từng ngữ cảnh
│   │   ├── AuthLayout/                 # Layout cho Login, Forgot/Restore Password
│   │   ├── MainLayout/                 # Layout chung sau đăng nhập (Header + NotificationBell + Sidebar động theo role)
│   │   │   ├── MainLayout.jsx
│   │   │   ├── MainLayout.module.css
│   │   │   └── sidebarConfig.js        # Menu điều hướng riêng cho ADMIN, LECTURER, STUDENT
│   │   └── ClassDetailLayout/          # Layout con bên trong 1 lớp học phần (Tabs: Tổng quan, Thành viên, Điểm danh, Bài tập, Đơn xin nghỉ)
│   │
│   ├── features/                       # Các module nghiệp vụ bám sát FE Spec
│   │   ├── auth/                       # STT 2, 3, 4, 5, 6, 8, 9
│   │   │   ├── api/authApi.js
│   │   │   ├── components/             # ChangePasswordModal, LogoutAllButton
│   │   │   └── pages/                  # LoginPage, ForgotPasswordPage, RestorePasswordPage
│   │   │
│   │   ├── profile/                    # STT 31, 39 (Cho STUDENT & LECTURER)
│   │   │   ├── api/profileApi.js
│   │   │   ├── components/PersonalInfoForm.jsx
│   │   │   └── pages/MyProfilePage.jsx
│   │   │
│   │   ├── users/                      # STT 7, 10, 35–39 (Quản trị tài khoản & SV/GV cho ADMIN)
│   │   │   ├── api/usersApi.js
│   │   │   ├── components/             # RegisterAccountModal, EditUserModal (khóa id & ẩn personal_info)
│   │   │   └── pages/                  # StudentManagementPage, LecturerManagementPage
│   │   │
│   │   ├── majors/                     # STT 11–15 (ADMIN)
│   │   │   ├── api/majorsApi.js
│   │   │   └── pages/MajorManagementPage.jsx
│   │   │
│   │   ├── classrooms/                 # STT 16–20 (ADMIN)
│   │   │   ├── api/classroomsApi.js
│   │   │   └── pages/ClassroomManagementPage.jsx
│   │   │
│   │   ├── courses/                    # STT 21–27 (ADMIN CRUD môn; LECTURER quản lý materials; STUDENT xem)
│   │   │   ├── api/coursesApi.js
│   │   │   ├── components/CourseMaterialsSection.jsx
│   │   │   └── pages/CourseListPage.jsx
│   │   │
│   │   ├── schedules/                  # STT 28–30 (ADMIN cấu hình & sinh ca học)
│   │   │   ├── api/schedulesApi.js
│   │   │   └── pages/ScheduleConfigPage.jsx
│   │   │
│   │   ├── classes/                    # STT 32–34, 40–48 (Quản lý lớp, thành viên, gán trợ giảng)
│   │   │   ├── api/classesApi.js
│   │   │   ├── hooks/useClassContext.js # Trả về chi tiết lớp + cờ isClassAssistant cho STUDENT
│   │   │   ├── components/             # ClassFormModal, EnrollStudentModal, AssignAssistantModal, ClassMembersTab
│   │   │   └── pages/                  # ClassListPage, ClassDetailPage
│   │   │
│   │   ├── attendances/                # STT 49–55 (Điểm danh theo role + quyền Assistant)
│   │   │   ├── api/attendancesApi.js
│   │   │   ├── components/             # CreateSessionModal, AttendanceSheetTable (PUT details), StudentAttendanceHistory
│   │   │   └── pages/ClassAttendancePage.jsx
│   │   │
│   │   ├── assignments/                # STT 56–63 (Bài tập, nộp bài & chấm điểm)
│   │   │   ├── api/assignmentsApi.js
│   │   │   ├── components/             # AssignmentFormModal, SubmitAssignmentForm, SubmissionGradeList
│   │   │   └── pages/                  # ClassAssignmentsPage, AssignmentDetailPage
│   │   │
│   │   └── communications/             # STT 64–69 (Thông báo & Đơn xin nghỉ)
│   │       ├── api/communicationsApi.js
│   │       ├── components/             # NotificationBell, SendNotificationModal, AbsenceRequestModal, AbsenceRequestList
│   │       └── pages/                  # NotificationsPage, AbsenceRequestsPage
│   │
│   ├── shared/                         # UI components, hooks & utils tái sử dụng thuần túy
│   │   ├── components/
│   │   │   ├── Button/
│   │   │   ├── DataTable/              # Bảng dữ liệu hỗ trợ checkbox chọn nhiều (phục vụ các API DELETE bulk ids)
│   │   │   ├── Modal/
│   │   │   ├── SearchBar/
│   │   │   ├── StatusBadge/
│   │   │   └── Toast/
│   │   ├── hooks/
│   │   │   └── useDebounce.js          # Dùng cho các ô search (/search)
│   │   └── utils/
│   │       ├── formatDate.js
│   │       └── errorHandler.js         # Chuẩn hóa thông báo lỗi từ Response Envelope { success, message }
│   │
│   ├── styles/                         # Global CSS & Design Tokens
│   │   ├── variables.css               # Màu sắc, spacing, typography
│   │   └── global.css
│   └── main.jsx                        # Entry point
│
├── .env.example                        # VITE_API_BASE_URL=/api
├── index.html
├── package.json
└── vite.config.js
```
