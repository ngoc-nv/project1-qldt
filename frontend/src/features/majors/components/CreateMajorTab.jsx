import { useState } from "react";
import { majorsApi } from "../api/majorsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import styles from "./MajorTab.module.css";

export function CreateMajorTab() {
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedId = id.trim();
    const trimmedName = name.trim();

    if (!trimmedId || !trimmedName) {
      setErrorMsg("Vui lòng nhập đầy đủ ID và Tên chuyên ngành!");
      return;
    }

    setSubmitting(true);
    try {
      const { message } = await majorsApi.create({
        id: trimmedId,
        name: trimmedName,
      });
      setSuccessMsg(message || "Tạo chuyên ngành thành công!");
      setId("");
      setName("");
    } catch (err) {
      setErrorMsg(
        err?.message || "Không thể tạo chuyên ngành. Vui lòng thử lại!",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={`${styles.tab} ${styles.create}`} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor="major-id" className={styles.label}>
          id
        </label>
        <input
          id="major-id"
          type="text"
          value={id}
          onChange={(e) => setId(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="major-name" className={styles.label}>
          tên
        </label>
        <input
          id="major-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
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
