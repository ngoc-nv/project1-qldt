import { Route } from "react-router-dom";

import { ROLES } from "../../core/constants/roles";
import { MainLayout } from "../../layouts/MainLayout/MainLayout";

import { DashboardPage } from "../../features/dashboard/pages/DashboardPage";
import { MyProfilePage } from "../../features/profile/pages/MyProfilePage";
import { MyClassesPage } from "../../features/classes/pages/MyClassesPage";
import { TimetablePage } from "../../features/schedules/pages/TimetablePage";
import { NotificationManagementPage } from "../../features/communications/pages/NotificationManagementPage";

export function LecturerRoutes() {
  return (
    <Route path="/lecturer" element={<MainLayout role={ROLES.LECTURER} />}>
      <Route index element={<DashboardPage />} />
      <Route path="profile" element={<MyProfilePage />} />
      <Route path="classes" element={<MyClassesPage />} />
      <Route path="timetable" element={<TimetablePage />} />
      <Route
        path="notifications"
        element={<NotificationManagementPage mode="LECTURER" />}
      />
    </Route>
  );
}
