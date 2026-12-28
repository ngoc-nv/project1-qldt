import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../core/auth/AuthContext";
import { SIDEBAR_CONFIG } from "./sidebarConfig";
import { ChangePasswordModal } from "../../features/auth/components/ChangePasswordModal";
import { NotificationsModal } from "../../shared/components/modal/NotificationsModal";
import { useTheme } from "../../core/theme/ThemeContext";
import styles from "./MainLayout.module.css";

export function MainLayout({ role }) {
  const { user, logout, logoutAll } = useAuth();
  const navigate = useNavigate();
  const [isChangePwOpen, setIsChangePwOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [logoutOpt, setLogoutOpt] = useState("logout");
  const [busy, setBusy] = useState(false);
  const { changeTheme } = useTheme();
  const [isOpenSidebar, setIsOpenSidebar] = useState(true);

  const activeRole = role || user?.role;
  const navItems = SIDEBAR_CONFIG[activeRole] || [];

  const handleLogout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await logout();
      navigate("/login", { replace: true, state: null });
    } finally {
      setBusy(false);
    }
  };

  const handleLogoutAll = async () => {
    const accountId = user?.id;
    if (!accountId || busy) return;
    setBusy(true);
    try {
      await logoutAll(accountId);
      navigate("/login", { replace: true, state: null });
    } finally {
      setBusy(false);
    }
  };

  const handleLogoutSelect = async () => {
    if (logoutOpt === "logout") {
      await handleLogout();
    } else if (logoutOpt === "logout-all") {
      await handleLogoutAll();
    }
  };

  return (
    <div className={styles.shell} data-open={isOpenSidebar}>
      <aside className={styles.sidebar}>
        <div className={styles.title}>
          {navItems[0] && (
            <NavLink
              to={navItems[0].path}
              className={styles.roleBadge}
              title="Dashboard"
            >
              {navItems[0].label}
            </NavLink>
          )}
          <button
            type="button"
            className={styles.toggleSidebar}
            aria-expanded={isOpenSidebar}
            aria-label={
              isOpenSidebar
                ? "Thu gọn thanh điều hướng"
                : "Mở rộng thanh điều hướng"
            }
            onClick={() => setIsOpenSidebar((prev) => !prev)}
          >
            <i
              className={`fa-solid fa-arrow-right ${styles.open}`}
              aria-hidden="true"
            />
            <i
              className={`fa-solid fa-arrow-left ${styles.close}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <nav className={styles.navList} aria-label="Sidebar navigation">
          {navItems.slice(1).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.navItemActive : ""}`
              }
              title={item.label}
            >
              <span className={styles.label}>{item.label}</span>
              <i className={item.icon} aria-hidden="true"></i>
            </NavLink>
          ))}
        </nav>

        <div className={styles.options}>
          <div className={styles.themePwRow}>
            <div
              role="button"
              tabIndex={0}
              className={styles.bttnStimulate}
              title="Đổi màu nền"
              aria-label="Đổi màu nền"
              onClick={changeTheme}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  changeTheme();
                }
              }}
            >
              <div className={styles.circleWrapper}>
                <div className={styles.circle} />
              </div>
              <i
                className={`fa-regular fa-sun ${styles.iconDark}`}
                aria-hidden="true"
              />
              <i
                className={`fa-regular fa-moon ${styles.iconLight}`}
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              className={styles.action}
              onClick={() => setIsChangePwOpen(true)}
              title="Đổi mật khẩu"
              aria-label="Đổi mật khẩu"
            >
              <i className="fa-solid fa-key" aria-hidden="true" />
            </button>
          </div>

          <div className={styles.footerRow}>
            <div className={styles.logoutGroup}>
              <button
                type="button"
                className={styles.action}
                onClick={handleLogoutSelect}
                disabled={busy}
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <i
                  className="fa-solid fa-right-from-bracket"
                  aria-hidden="true"
                />
              </button>
              <select
                defaultValue="logout"
                onChange={(e) => {
                  setLogoutOpt(e.target.value);
                }}
                disabled={busy}
                className={styles.logoutSelect}
                aria-label="Chọn kiểu đăng xuất"
              >
                <option value="logout" className={styles.logoutOpt}>
                  Logout
                </option>
                <option value="logout-all" className={styles.logoutOpt}>
                  Logout All
                </option>
              </select>
            </div>

            {activeRole !== "ADMIN" && (
              <button
                type="button"
                className={styles.notifBtn}
                onClick={() => setIsNotifOpen(true)}
                title="Thông báo"
                aria-label="Mở danh sách thông báo"
              >
                <i className="fa-solid fa-bell" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className={styles.content}>
        <Outlet />
      </div>

      <ChangePasswordModal
        isOpen={isChangePwOpen}
        onClose={() => setIsChangePwOpen(false)}
      />

      <NotificationsModal
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        role={activeRole}
      />
    </div>
  );
}
