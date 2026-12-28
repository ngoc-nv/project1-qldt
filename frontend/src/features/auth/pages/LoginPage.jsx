import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../core/auth/AuthContext";
import { ROLE_HOME_PATH } from "../../../core/constants/roles";
import styles from "./AuthPages.module.css";

function canAccessPath(role, pathname) {
  if (!pathname || !pathname.startsWith("/") || pathname.startsWith("/login")) {
    return false;
  }
  if (pathname.startsWith("/admin")) {
    return role === "ADMIN";
  }
  if (pathname.startsWith("/student")) {
    return role === "STUDENT";
  }
  if (pathname.startsWith("/lecturer")) {
    return role === "LECTURER";
  }
  return true;
}

function getDeviceInfo() {
  return `${navigator.platform || "Web"} - ${navigator.userAgent.slice(0, 80)}`;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!errorMsg) return;

    const timer = setTimeout(() => {
      setErrorMsg("");
    }, 2000);

    return () => clearTimeout(timer);
  }, [errorMsg]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!identifier.trim() || !password) {
      setErrorMsg("Vui lòng nhập đầy đủ mã định danh/email và mật khẩu.");
      return;
    }

    setIdentifier("");
    setPassword("");
    setSubmitting(true);
    try {
      const { user } = await login({
        identifier: identifier.trim(),
        password,
        deviceInfo: getDeviceInfo(),
      });
      if (user) {
        const role = user.role;
        const fallbackPath = ROLE_HOME_PATH[role];
        const fromPath = location.state?.from?.pathname;
        const targetPath = canAccessPath(role, fromPath)
          ? fromPath
          : fallbackPath;
        navigate(targetPath, { replace: true });
      }
    } catch (err) {
      setErrorMsg(
        err.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.card}>
      <h1 className={styles.title}>Đăng nhập</h1>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="login-identifier">
            Mã định danh hoặc Email
          </label>
          <i className="fa-solid fa-user"></i>
          <input
            id="login-identifier"
            type="text"
            className={styles.input}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="VD: 20220001 hoặc user@lms.edu.vn"
            autoComplete="username"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="login-password">
            Mật khẩu
          </label>
          <span onClick={() => setShowPassword((prev) => !prev)}>
            {showPassword ? (
              <i className="fa-solid fa-unlock"></i>
            ) : (
              <i className="fa-solid fa-lock"></i>
            )}
          </span>
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            className={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </div>
        <Link className={styles.link} to="/forgot-password">
          Quên mật khẩu?
        </Link>
        {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={submitting}
        >
          Xác nhận
        </button>
      </form>
    </div>
  );
}
