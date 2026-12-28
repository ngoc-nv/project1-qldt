import { useState, useEffect } from "react";
import { majorsApi } from "../../majors/api/majorsApi";
import { authApi } from "../../auth/api/authApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import styles from "./UserTab.module.css";

const ROLE_OPTIONS = [
  { value: "STUDENT", label: "student" },
  { value: "LECTURER", label: "lecturer" },
  { value: "ADMIN", label: "admin" },
];

export function CreateUserTab() {
  const [id, setId] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [majorId, setMajorId] = useState("");
  const [role, setRole] = useState("STUDENT");
  const [majors, setMajors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    let active = true;
    majorsApi
      .getAll()
      .then((res) => {
        if (!active) return;
        setMajors(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedId = id.trim();
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (!trimmedId || !trimmedEmail || !trimmedName) {
      setErrorMsg("Vui lòng nhập đầy đủ ID, email và tên tài khoản!");
      return;
    }

    setSubmitting(true);
    try {
      const { message } = await authApi.register({
        id: trimmedId,
        email: trimmedEmail,
        name: role != "ADMIN" ? trimmedName : null,
        majorId: role != "ADMIN" ? majorId : null,
        role,
      });

      setSuccessMsg(message || "Tạo tài khoản thành công!");
      setId("");
      setEmail("");
      setName("");
      setMajorId("");
      setRole("STUDENT");
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tạo tài khoản. Vui lòng thử lại!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={`${styles.tab} ${styles.create}`} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor="user-id" className={styles.label}>
          id
        </label>
        <input
          id="user-id"
          type="text"
          value={id}
          onChange={(e) => setId(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="user-email" className={styles.label}>
          email
        </label>
        <input
          id="user-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="user-name" className={styles.label}>
          tên
        </label>
        <input
          id="user-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={styles.input}
          disabled={submitting || role == "ADMIN"}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="user-major" className={styles.label}>
          Ngành
        </label>
        <select
          id="user-major"
          value={majorId}
          onChange={(e) => setMajorId(e.target.value)}
          className={styles.input}
          disabled={submitting || role == "ADMIN"}
        >
          <option value="">-- Chọn ngành --</option>
          {majors.map((m) => (
            <option key={m.id} value={m.id}>
              {m.id}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.roleRow}>
        <span className={styles.label}>role</span>
        <div className={styles.radioGroup}>
          {ROLE_OPTIONS.map((opt) => (
            <label key={opt.value} className={styles.radioLabel}>
              <input
                type="radio"
                name="user-role"
                value={opt.value}
                checked={role === opt.value}
                onChange={(e) => setRole(e.target.value)}
                disabled={submitting}
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      <button type="submit" className={styles.submitBtn} disabled={submitting}>
        Gửi
      </button>
    </form>
  );
}
