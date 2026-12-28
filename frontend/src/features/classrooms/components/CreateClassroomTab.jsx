import { useState } from "react";
import { classroomsApi } from "../api/classroomsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import styles from "./ClassroomTab.module.css";

export function CreateClassroomTab() {
  const [id, setId] = useState("");
  const [capacity, setCapacity] = useState("");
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
    const numericCapacity = Number(capacity);

    if (!trimmedId || !capacity.trim()) {
      setErrorMsg("Vui lòng nhập đầy đủ ID và sức chứa phòng học!");
      return;
    }

    if (!Number.isFinite(numericCapacity) || numericCapacity <= 0) {
      setErrorMsg("Sức chứa phải là số lớn hơn 0!");
      return;
    }

    setSubmitting(true);
    try {
      const payload = { id: trimmedId, capacity: numericCapacity };
      const { message } = await classroomsApi.create(payload);
      setSuccessMsg(message || "Tạo phòng học thành công!");
      setId("");
      setCapacity("");
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tạo phòng học. Vui lòng thử lại!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={`${styles.tab} ${styles.create}`} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor="classroom-id" className={styles.label}>
          id
        </label>
        <input
          id="classroom-id"
          type="text"
          value={id}
          onChange={(e) => setId(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="classroom-capacity" className={styles.label}>
          sức chứa
        </label>
        <input
          id="classroom-capacity"
          type="number"
          min="1"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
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
