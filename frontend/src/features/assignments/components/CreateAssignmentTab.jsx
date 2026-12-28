import { useState } from "react";
import styles from "./Assignment.module.css";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { assignmentsApi } from "../api/assignmentsApi";

export function CreateAssignmentTab({ classItem, onCreated }) {
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      setErrorMsg("Vui lòng nhập đầy đủ tiêu đề và nội dung bài tập!");
      return;
    }

    if (startTime && dueDate && new Date(dueDate) < new Date(startTime)) {
      setErrorMsg("Thời gian hết hạn phải sau hoặc bằng thời gian bắt đầu!");
      return;
    }

    const payload = {
      classId: classItem?.id,
      title: trimmedTitle,
      filePath: trimmedContent,
      startTime: startTime ? new Date(startTime).toISOString() : null,
      dueTime: dueDate ? new Date(dueDate).toISOString() : null,
    };

    setSubmitting(true);
    try {
      const res = await assignmentsApi.create(payload);
      setSuccessMsg(res?.message || "Tạo bài tập thành công!");

      setTitle("");
      setStartTime("");
      setDueDate("");
      setContent("");
      onCreated?.();
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tạo bài tập, vui lòng thử lại!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.formStack} onSubmit={handleSubmit}>
      <div className={styles.topRow}>
        <div className={styles.fieldInline}>
          <label htmlFor="asg-title" className={styles.labelChip}>
            Tiêu đề
          </label>
          <input
            id="asg-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={styles.inlineInput}
            disabled={submitting}
          />
        </div>

        <div className={styles.dateSplitRow}>
          <div className={styles.fieldInline}>
            <label htmlFor="asg-start-time" className={styles.labelChip}>
              Bắt đầu
            </label>
            <input
              id="asg-start-time"
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={styles.dateInput}
              disabled={submitting}
            />
          </div>

          <div className={styles.fieldInline}>
            <label htmlFor="asg-due-date" className={styles.labelChip}>
              Hết hạn
            </label>
            <input
              id="asg-due-date"
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={styles.dateInput}
              disabled={submitting}
            />
          </div>
        </div>
      </div>

      <div className={styles.contentRow}>
        <label htmlFor="asg-content" className={styles.labelChip}>
          Đường dẫn
        </label>
        <textarea
          id="asg-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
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

      <button type="submit" className={styles.endBtn} disabled={submitting}>
        Gửi
      </button>
    </form>
  );
}
