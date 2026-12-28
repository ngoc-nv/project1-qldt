import { ROLES } from "../../core/constants/roles";

export const SIDEBAR_CONFIG = {
  [ROLES.ADMIN]: [
    { label: "ADMIN", path: "/admin", icon: "fa-solid fa-gauge" },
    {
      label: "Quản lí tài khoản",
      path: "/admin/users",
      icon: "fa-solid fa-circle-user",
    },
    {
      label: "Quản lí chuyên ngành",
      path: "/admin/majors",
      icon: "fa-solid fa-graduation-cap",
    },
    {
      label: "Quản lí phòng học",
      path: "/admin/classrooms",
      icon: "fa-solid fa-door-open",
    },
    {
      label: "Quản lí môn học",
      path: "/admin/courses",
      icon: "fa-solid fa-book",
    },
    {
      label: "Quản lí lịch học",
      path: "/admin/schedules",
      icon: "fa-solid fa-calendar-days",
    },
    {
      label: "Quản lí lớp học",
      path: "/admin/classes",
      icon: "fa-solid fa-users",
    },
    {
      label: "Quản lí thông báo",
      path: "/admin/notifications",
      icon: "fa-solid fa-bell",
    },
  ],
  [ROLES.LECTURER]: [
    { label: "LECTURER", path: "/lecturer", icon: "fa-solid fa-gauge" },
    {
      label: "Hồ sơ của tôi",
      path: "/lecturer/profile",
      icon: "fa-solid fa-circle-user",
    },
    {
      label: "Lớp của tôi",
      path: "/lecturer/classes",
      icon: "fa-solid fa-users",
    },
    {
      label: "Thời khóa biểu",
      path: "/lecturer/timetable",
      icon: "fa-solid fa-calendar-days",
    },
    {
      label: "Quản lí thông báo",
      path: "/lecturer/notifications",
      icon: "fa-solid fa-bell",
    },
  ],
  [ROLES.STUDENT]: [
    { label: "STUDENT", path: "/student", icon: "fa-solid fa-gauge" },
    {
      label: "Hồ sơ của tôi",
      path: "/student/profile",
      icon: "fa-solid fa-circle-user",
    },
    {
      label: "Lớp của tôi",
      path: "/student/classes",
      icon: "fa-solid fa-users",
    },
    {
      label: "Thời khóa biểu",
      path: "/student/timetable",
      icon: "fa-solid fa-calendar-days",
    },
  ],
};
