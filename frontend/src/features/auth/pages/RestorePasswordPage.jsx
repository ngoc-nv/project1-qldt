import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { authApi } from "../api/authApi";
import styles from "./AuthPages.module.css";

export function RestorePasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (!errorMsg) return;

    const timer = setTimeout(() => {
      setErrorMsg("");
    }, 2000);

    return () => clearTimeout(timer);
  }, [errorMsg]);

  useEffect(() => {
    if (!successMsg) return;

    const timer = setTimeout(() => {
      setSuccessMsg("");
    }, 1000);

    return () => clearTimeout(timer);
  }, [successMsg]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!newPassword || !confirmPassword) {
      setErrorMsg("Vui lòng nhập đầy đủ mật khẩu mới.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.restorePassword({
        identifier: location.state?.identifier,
        token: location.state?.token,
        newPassword,
      });
      setSuccessMsg(
        res?.message ||
          "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập lại.",
      );
      setTimeout(() => navigate("/login", { replace: true }), 1200);
    } catch (err) {
      setErrorMsg(err?.message || "Đặt lại mật khẩu thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.card}>
      <h1 className={styles.title}>Khôi phục mật khẩu</h1>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="restore-new-password">
            Mật khẩu mới
          </label>
          <input
            id="restore-new-password"
            type="password"
            className={styles.input}
            value={newPassword}
            disabled={submitting}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nhập mật khẩu mới"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="restore-confirm-password">
            Xác nhận mật khẩu mới
          </label>
          <input
            id="restore-confirm-password"
            type="password"
            className={styles.input}
            value={confirmPassword}
            disabled={submitting}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu mới"
          />
        </div>

        {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}
        {successMsg && <div className={styles.successBox}>{successMsg}</div>}

        <button
          type="submit"
          className={styles.submitBtn}
          disabled={submitting}
        >
          Xác nhận
        </button>
      </form>

      <div className={styles.footerLinks}>
        <Link className={styles.link} to="/login">
          Quay lại đăng nhập
        </Link>
      </div>
    </div>
  );
}
