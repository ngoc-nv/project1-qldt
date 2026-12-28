import { useState } from "react";
import styles from "./AbsenceRequest.module.css";
import { useAuth } from "../../../core/auth/AuthContext";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { communicationApi } from "../api/communicationApi";

export function CreateAbsenceRequestTab({ classItem }) {
  const { user } = useAuth();

  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedReason = reason.trim();
    if (!classItem?.id) {
      setErrorMsg("Không tìm thấy thông tin lớp học.");
      return;
    }

    if (!trimmedReason) {
      setErrorMsg("Vui lòng nhập lý do xin nghỉ.");
      return;
    }

    const payload = {
      classId: classItem.id,
      studentId: user?.id,
      reason: trimmedReason,
    };
    console.log(JSON.stringify(payload));

    setSubmitting(true);
    try {
      const res = await communicationApi.createAbsenceRequest(payload);
      setSuccessMsg(res?.message || "Gửi đơn xin nghỉ thành công!");
      setReason("");
    } catch (err) {
      setErrorMsg(err?.message || "Gửi đơn xin nghỉ thất bại!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.formStack} onSubmit={handleSubmit}>
      <div className={styles.contentRow}>
        <label htmlFor="absence-reason" className={styles.labelChip}>
          Lý do
        </label>
        <textarea
          id="absence-reason"
          placeholder="Nhập lý do xin nghỉ..."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className={styles.textarea}
          disabled={submitting}
        />
      </div>

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      <button type="submit" disabled={submitting} className={styles.endBtn}>
        {submitting ? "Đang gửi..." : "Gửi đơn"}
      </button>
    </form>
  );
}
