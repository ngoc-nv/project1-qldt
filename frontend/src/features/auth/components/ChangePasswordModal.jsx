import { useState } from "react";
import { useAuth } from "../../../core/auth/AuthContext";
import { authApi } from "../api/authApi";
import styles from "./AuthModal.module.css";

export function ChangePasswordModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!oldPassword || !newPassword) {
      setErrorMsg("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.changePassword({
        identifier: user.id,
        oldPassword,
        newPassword,
      });
      setSuccessMsg(res?.message || "Đổi mật khẩu thành công.");
      setOldPassword("");
      setNewPassword("");
    } catch (err) {
      setErrorMsg(err?.message || "Đổi mật khẩu thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = (e) => {
    if (submitting) return;
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className={styles.overlay} onClick={closeModal}>
      <div className={styles.modal}>
        <h2 className={styles.title}>Đổi mật khẩu</h2>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="change-pw-old">
              Mật khẩu hiện tại
            </label>
            <input
              id="change-pw-old"
              type="password"
              className={styles.input}
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="change-pw-new">
              Mật khẩu mới
            </label>
            <input
              id="change-pw-new"
              type="password"
              className={styles.input}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}
          {successMsg && <div className={styles.successBox}>{successMsg}</div>}

          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <i className="fa-solid fa-xmark"></i>
          </button>
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting}
          >
            Xác nhận
          </button>
        </form>
      </div>
    </div>
  );
}
