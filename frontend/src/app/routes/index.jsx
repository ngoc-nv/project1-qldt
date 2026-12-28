import { Routes, Route, Navigate } from "react-router-dom";
import { ROLES } from "../../core/constants/roles";

import { AuthLayout } from "../../layouts/AuthLayout/AuthLayout";
import { AuthGuard } from "../guards/AuthGuard";
import { RoleGuard } from "../guards/RoleGuard";

import { LoginPage } from "../../features/auth/pages/LoginPage";
import { ForgotPasswordPage } from "../../features/auth/pages/ForgotPasswordPage";
import { RestorePasswordPage } from "../../features/auth/pages/RestorePasswordPage";
import { ForbiddenPage } from "../../features/errors/pages/ForbiddenPage";

import { AdminRoutes } from "./admin.routes";
import { LecturerRoutes } from "./lecturer.routes";
import { StudentRoutes } from "./student.routes";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/restore-password" element={<RestorePasswordPage />} />
      </Route>

      <Route element={<AuthGuard />}>
        <Route path="/forbidden" element={<ForbiddenPage />} />

        <Route element={<RoleGuard allowedRoles={[ROLES.ADMIN]} />}>
          {AdminRoutes()}
        </Route>
        <Route element={<RoleGuard allowedRoles={[ROLES.LECTURER]} />}>
          {LecturerRoutes()}
        </Route>
        <Route element={<RoleGuard allowedRoles={[ROLES.STUDENT]} />}>
          {StudentRoutes()}
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
