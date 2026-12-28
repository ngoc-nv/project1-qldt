import { useState, useEffect } from "react";
import { communicationApi } from "../../communications/api/communicationApi";
import { usersApi } from "../../users/api/usersApi";
import { classesApi } from "../../classes/api/classesApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { RecipientMultiSelect } from "./RecipientMultiSelect";
import styles from "./NotificationTab.module.css";

const ADMIN_ROLE_FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "STUDENT", label: "SV" },
  { key: "LECTURER", label: "GV" },
];

export function CreateNotificationTab({ mode = "ADMIN" }) {
  const isLecturer = mode === "LECTURER";

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [link, setLink] = useState("");

  const [recipients, setRecipients] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loadingRecipients, setLoadingRecipients] = useState(false);

  const [lecturerClasses, setLecturerClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    let active = true;
    setLoadingRecipients(true);

    const requests = isLecturer
      ? [usersApi.getStudentsByTeacher(), classesApi.getAll()]
      : [usersApi.getStudents(), usersApi.getLecturers()];

    Promise.allSettled(requests)
      .then((results) => {
        if (!active) return;

        if (!isLecturer) {
          const [stuRes, lecRes] = results;
          const students =
            stuRes.status === "fulfilled" && Array.isArray(stuRes.value?.data)
              ? stuRes.value.data.map((u) => ({ ...u, role: "STUDENT" }))
              : [];
          const lecturers =
            lecRes.status === "fulfilled" && Array.isArray(lecRes.value?.data)
              ? lecRes.value.data.map((u) => ({ ...u, role: "LECTURER" }))
              : [];

          const map = new Map();
          [...students, ...lecturers].forEach((u) => {
            if (u?.id != null && !map.has(u.id)) map.set(u.id, u);
          });
          setRecipients(Array.from(map.values()));

          if (stuRes.status === "rejected" && lecRes.status === "rejected") {
            setErrorMsg("Không thể tải danh sách giảng viên và sinh viên!");
          }
          return;
        }

        const [stuRes, clsRes] = results;
        const students =
          stuRes.status === "fulfilled" && Array.isArray(stuRes.value?.data)
            ? stuRes.value.data.map((u) => ({ ...u, role: "STUDENT" }))
            : [];
        setRecipients(students);

        const myClasses =
          clsRes.status === "fulfilled" && Array.isArray(clsRes.value?.data)
            ? clsRes.value.data.filter((c) => c?.id != null)
            : [];
        setLecturerClasses(myClasses);

        if (stuRes.status === "rejected" && clsRes.status === "rejected") {
          setErrorMsg("Không thể tải danh sách sinh viên và lớp học!");
        } else if (stuRes.status === "rejected") {
          setErrorMsg("Không thể tải danh sách sinh viên!");
        }
      })
      .finally(() => {
        if (active) setLoadingRecipients(false);
      });

    return () => {
      active = false;
    };
  }, [isLecturer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    const trimmedLink = link.trim();

    if (!trimmedTitle || (!trimmedContent && !trimmedLink)) {
      setErrorMsg(
        "Vui lòng nhập đầy đủ tiêu đề và nội dung/ đường dẫn thông báo!",
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: trimmedTitle,
        content: trimmedContent,
        filePath: trimmedLink || null,
        receiverIds: selectedIds,
        ...(isLecturer && selectedClassId ? { classId: selectedClassId } : {}),
      };

      const { message } = await communicationApi.createNotification(payload);
      setSuccessMsg(message || "Tạo thông báo thành công!");
      setTitle("");
      setContent("");
      setLink("");
      setSelectedIds([]);
      setSelectedClassId("");
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tạo thông báo. Vui lòng thử lại!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={`${styles.tab} ${styles.create}`} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor="noti-title" className={styles.label}>
          tiêu đề
        </label>
        <input
          id="noti-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="noti-content" className={styles.label}>
          nội dung
        </label>
        <input
          id="noti-content"
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
      </div>

      {isLecturer ? (
        <>
          <div className={styles.field}>
            <label htmlFor="noti-link" className={styles.label}>
              đường dẫn
            </label>
            <input
              id="noti-link"
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className={styles.input}
              disabled={submitting}
            />
          </div>

          <div className={styles.splitRow}>
            <div className={`${styles.field}`}>
              <span className={styles.label}>người nhận</span>
              <RecipientMultiSelect
                recipients={recipients}
                selectedIds={selectedIds}
                onChangeSelectedIds={setSelectedIds}
                loading={loadingRecipients}
                disabled={submitting}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="noti-class" className={styles.label}>
                lớp
              </label>
              <select
                id="noti-class"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className={styles.input}
                disabled={submitting || loadingRecipients}
              >
                <option value="">-- Chọn lớp --</option>
                {lecturerClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.id} - {cls.course?.name ?? cls.courseId ?? ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </>
      ) : (
        <div className={styles.splitRow}>
          <div className={styles.field}>
            <label htmlFor="noti-link" className={styles.label}>
              đường dẫn
            </label>
            <input
              id="noti-link"
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className={styles.input}
              disabled={submitting}
            />
          </div>

          <div className={styles.field}>
            <span className={styles.label}>người nhận</span>
            <RecipientMultiSelect
              recipients={recipients}
              selectedIds={selectedIds}
              onChangeSelectedIds={setSelectedIds}
              roleFilters={ADMIN_ROLE_FILTERS}
              loading={loadingRecipients}
              disabled={submitting}
            />
          </div>
        </div>
      )}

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
