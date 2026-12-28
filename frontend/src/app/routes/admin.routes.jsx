import { Route } from "react-router-dom";

import { ROLES } from "../../core/constants/roles";
import { MainLayout } from "../../layouts/MainLayout/MainLayout";

import { DashboardPage } from "../../features/dashboard/pages/DashboardPage";
import { UserManagementPage } from "../../features/users/pages/UserManagementPage";
import { MajorManagementPage } from "../../features/majors/pages/MajorManagementPage";
import { ClassroomManagementPage } from "../../features/classrooms/pages/ClassroomManagementPage";
import { ScheduleManagementPage } from "../../features/schedules/pages/ScheduleManagementPage";
import { CourseManagementPage } from "../../features/courses/pages/CourseManagementPage";
import { ClassManagementPage } from "../../features/classes/pages/ClassManagementPage";
import { NotificationManagementPage } from "../../features/communications/pages/NotificationManagementPage";

export function AdminRoutes() {
  return (
    <Route path="/admin" element={<MainLayout role={ROLES.ADMIN} />}>
      <Route index element={<DashboardPage />} />
      <Route path="users" element={<UserManagementPage />} />
      <Route path="majors" element={<MajorManagementPage />} />
      <Route path="classrooms" element={<ClassroomManagementPage />} />
      <Route path="courses" element={<CourseManagementPage />} />
      <Route path="schedules" element={<ScheduleManagementPage />} />
      <Route path="classes" element={<ClassManagementPage />} />
      <Route
        path="notifications"
        element={<NotificationManagementPage mode="ADMIN" />}
      />
    </Route>
  );
}
