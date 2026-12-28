import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../../core/auth/AuthContext";
import { ROLE_HOME_PATH } from "../../../core/constants/roles";
import styles from "./ForbiddenPage.module.css";

export function ForbiddenPage() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const attemptedPath = location.state?.from?.pathname;
  const homePath = isAuthenticated ? ROLE_HOME_PATH[user.role] : "/login";

  const handleGoBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate(homePath, { replace: true });
    }
  };

  return (
    <main className={styles.container}>
      <div className={styles.card}>
        <p className={styles.code}>403</p>
        <h1 className={styles.title}>Không có quyền truy cập</h1>
        <p className={styles.description}>
          Tài khoản hiện tại không đủ quyền để xem tài nguyên này.
        </p>

        {attemptedPath && (
          <p className={styles.path}>
            Đường dẫn bị chặn: <code>{attemptedPath}</code>
          </p>
        )}

        <div className={styles.actions}>
          <Link to={homePath} replace className={styles.primaryBtn}>
            Về trang chính
          </Link>
          <button
            type="button"
            onClick={handleGoBack}
            className={styles.secondaryBtn}
          >
            Quay lại
          </button>
        </div>
      </div>
    </main>
  );
}
