import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../api/authApi";
import styles from "./AuthPages.module.css";
import { TypeTokenModal } from "../components/TypeTokenModal";

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [submittedIdentifier, setSubmittedIdentifier] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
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

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setErrorMsg("Vui lòng nhập mã tài khoản hoặc email.");
      return;
    }

    setSubmitting(true);
    try {
      await authApi.forgotPassword({
        identifier: cleanIdentifier,
      });
      setSubmittedIdentifier(cleanIdentifier);
      setIdentifier("");
      setIsSent(true);
    } catch (err) {
      setErrorMsg(err?.message || "Không thể gửi yêu cầu đặt lại mật khẩu.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.card}>
      <h1 className={styles.title}>Quên mật khẩu</h1>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="forgot-identifier">
            Mã tài khoản hoặc Email
          </label>
          <input
            id="forgot-identifier"
            type="text"
            className={styles.input}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Nhập mã định danh hoặc email"
            disabled={submitting}
          />
        </div>

        {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}

        <button
          type="submit"
          className={styles.submitBtn}
          disabled={submitting}
        >
          Xác nhận
        </button>
      </form>

      <Link className={styles.link} to="/login">
        Quay lại đăng nhập
      </Link>

      {isSent && (
        <TypeTokenModal
          identifier={submittedIdentifier}
          onClose={() => setIsSent(false)}
          onTokenLocked={(msg) => {
            setIsSent(false);
            setErrorMsg(msg);
          }}
        />
      )}
    </div>
  );
}
