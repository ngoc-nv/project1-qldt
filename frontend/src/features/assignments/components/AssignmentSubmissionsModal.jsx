import { useEffect, useMemo, useState } from "react";
import styles from "./Assignment.module.css";
import { DataTable } from "../../../shared/components/table/DataTable";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { assignmentsApi } from "../api/assignmentsApi";
import { useAuth } from "../../../core/auth/AuthContext";

export function AssignmentSubmissionsModal({
  assignment,
  mode = "LECTURER",
  onClose,
  onUpdated,
}) {
  const isStudentMode = mode === "STUDENT";

  const [submissions, setSubmissions] = useState([]);
  const [grades, setGrades] = useState({});
  const [filePath, setFilePath] = useState("");
  const [myGrade, setMyGrade] = useState(null);
  const [submissionStatus, setSubmissionStatus] = useState("NOT_SUBMITTED");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const { user } = useAuth();

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    const assignmentId = assignment?.id;
    if (!assignmentId) {
      setSubmissions([]);
      setGrades({});
      setFilePath("");
      setMyGrade(null);
      setSubmissionStatus("NOT_SUBMITTED");
      return;
    }

    let active = true;

    const loadSubmissions = async () => {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await assignmentsApi.getSubmissions(assignmentId);
        if (!active) return;

        if (isStudentMode) {
          const mySub = res?.data[0];
          console.log(mySub);
          if (mySub == null) {
            setFilePath("");
            setMyGrade(null);
            setSubmissionStatus("NOT_SUBMITTED");
            return;
          }

          const grade = mySub?.grade;
          setFilePath(mySub?.filePath ?? "");
          if (grade === null || grade === undefined || grade === "") {
            setMyGrade(null);
            setSubmissionStatus("SUBMITTED");
          } else {
            setMyGrade(grade);
            setSubmissionStatus("GRADED");
          }
          return;
        }

        const list = Array.isArray(res?.data) ? res.data : [];
        const nextGrades = {};
        list.forEach((sub, idx) => {
          const key = String(sub.student?.id ?? idx);
          nextGrades[key] = sub.grade ?? "";
        });

        setSubmissions(list);
        setGrades(nextGrades);
      } catch (err) {
        if (!active) return;
        if (isStudentMode) {
          setFilePath("");
          setMyGrade(null);
          setSubmissionStatus("NOT_SUBMITTED");
        } else {
          setSubmissions([]);
          setGrades({});
        }
        setErrorMsg(err?.message || "Không thể tải danh sách nộp bài!");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSubmissions();

    return () => {
      active = false;
    };
  }, [assignment?.id, isStudentMode]);

  const handleGradeChange = (key, value) => {
    setGrades((prev) => ({ ...prev, [key]: value }));
  };

  const columns = useMemo(
    () => [
      {
        key: "student",
        header: "Sinh viên",
        render: (sub) => {
          return (
            <span className={styles.cellBox}>
              {sub.student.id} - {sub.student.name}
            </span>
          );
        },
      },
      {
        key: "submission",
        header: "Bài làm",
        render: (sub) => {
          const submissionLabel = sub.filePath ?? "Không có";
          return <span className={styles.cellBox}>{submissionLabel}</span>;
        },
      },
      {
        key: "grade",
        header: "Điểm",
        render: (sub) => {
          const key = String(sub.student?.id ?? "");
          const studentName = sub.student?.name ?? "sinh viên";
          return (
            <input
              type="number"
              step="0.1"
              min="0"
              max="10"
              aria-label={`Điểm ${studentName}`}
              value={grades[key] ?? ""}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => handleGradeChange(key, e.target.value)}
              className={styles.gradeInput}
              disabled={saving}
            />
          );
        },
      },
    ],
    [grades, saving],
  );

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedPath = filePath.trim();
    if (!trimmedPath) {
      setErrorMsg("Vui lòng nhập đường dẫn bài làm trước khi gửi!");
      return;
    }

    setSaving(true);
    try {
      const res = await assignmentsApi.submit(assignment.id, {
        studentId: user.id,
        filePath: trimmedPath,
      });
      setSuccessMsg(res?.message || "Nộp bài thành công!");
      setSubmissionStatus((prev) =>
        prev === "GRADED" ? "GRADED" : "SUBMITTED",
      );
      onUpdated?.();
    } catch (err) {
      setErrorMsg(err?.message || "Nộp bài thất bại!");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const items = [];
    for (let idx = 0; idx < submissions.length; idx += 1) {
      const sub = submissions[idx];
      const key = String(sub.student?.id ?? idx);
      const raw = grades[key];
      if (raw === "" || raw === undefined) continue;

      const numericGrade = Number(raw);
      if (Number.isNaN(numericGrade) || numericGrade < 0 || numericGrade > 10) {
        setErrorMsg("Điểm phải là số hợp lệ trong khoảng từ 0 đến 10!");
        return;
      }

      const studentId = sub.student?.id;
      if (!studentId) continue;

      items.push({
        key,
        studentId,
        payload: {
          grade: numericGrade,
        },
      });
    }

    if (items.length === 0) {
      setErrorMsg("Vui lòng nhập ít nhất một mức điểm trước khi cập nhật!");
      return;
    }

    setSaving(true);
    try {
      const results = await Promise.allSettled(
        items.map((item) =>
          assignmentsApi.gradeSubmission(
            assignment.id,
            item.studentId,
            item.payload,
          ),
        ),
      );

      const failedCount = results.filter((r) => r.status === "rejected").length;
      if (failedCount === 0) {
        setSuccessMsg("Cập nhật điểm thành công!");
        onUpdated?.();
      } else if (failedCount < results.length) {
        setSuccessMsg(
          `Đã cập nhật ${results.length - failedCount}/${results.length} bài nộp.`,
        );
        setErrorMsg(`Có ${failedCount} bài nộp cập nhật thất bại.`);
        onUpdated?.();
      } else {
        setErrorMsg("Cập nhật điểm thất bại!");
      }
    } catch (err) {
      setErrorMsg(err?.message || "Cập nhật điểm thất bại!");
    } finally {
      setSaving(false);
    }
  };

  const activeContent = assignment?.filePath ?? "";

  if (isStudentMode) {
    const statusText =
      submissionStatus === "GRADED"
        ? `Điểm: ${myGrade}`
        : submissionStatus === "SUBMITTED"
          ? "Đã nộp"
          : "Chưa nộp";

    const statusClass =
      submissionStatus === "GRADED"
        ? styles.statusGraded
        : submissionStatus === "SUBMITTED"
          ? styles.statusSubmitted
          : styles.statusNotSubmitted;

    return (
      <div
        className={styles.modalOverlay}
        role="dialog"
        aria-modal="true"
        onClick={onClose}
      >
        <form
          className={styles.studentModalBox}
          onSubmit={handleStudentSubmit}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={styles.modalHeader}>
            <span className={styles.modalTitle}>Nộp bài tập</span>
            <button
              type="button"
              onClick={onClose}
              className={styles.closeBtn}
              aria-label="Đóng"
            >
              X
            </button>
          </div>

          <div className={styles.submissionContentBox}>
            <div className={styles.submissionContentTitle}>Đường dẫn</div>
            <div className={styles.submissionContentBody}>
              {activeContent || "Chưa có nội dung"}
            </div>
          </div>

          <div className={styles.statusRow}>
            <span className={styles.statusLabel}>Trạng thái</span>
            <span className={`${styles.statusBadge} ${statusClass}`}>
              {statusText}
            </span>
          </div>

          <div className={styles.submissionContentBox}>
            <label
              htmlFor="student-submission-path"
              className={styles.submissionContentTitle}
            >
              Bài làm
            </label>
            <input
              id="student-submission-path"
              type="text"
              placeholder="Nhập đường dẫn bài làm"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              className={styles.studentFileInput}
              disabled={saving}
            />
          </div>

          <StatusBanner
            errorMsg={errorMsg}
            successMsg={successMsg}
            errorClass={styles.errorBox}
            successClass={styles.successBox}
          />

          <button
            type="submit"
            className={styles.updateBtn}
            disabled={saving || loading}
          >
            {saving ? "Đang nộp..." : "Nộp"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div
      className={styles.modalOverlay}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        className={styles.modalBox}
        onSubmit={handleUpdate}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <span className={styles.modalTitle}>Chi tiết nộp bài</span>
          <button
            type="button"
            onClick={onClose}
            className={styles.closeBtn}
            aria-label="Đóng"
          >
            X
          </button>
        </div>

        <DataTable
          columns={columns}
          rows={submissions}
          getRowId={(sub, idx) => String(sub.student?.id ?? idx)}
          selectable={false}
          isLoading={loading}
          emptyText="Chưa có sinh viên nộp bài"
          styles={styles}
        />

        <StatusBanner
          errorMsg={errorMsg}
          successMsg={successMsg}
          errorClass={styles.errorBox}
          successClass={styles.successBox}
        />

        <button
          type="submit"
          className={styles.updateBtn}
          disabled={saving || loading}
        >
          {saving ? "Đang gửi..." : "Gửi"}
        </button>

        <div className={styles.submissionContentBox}>
          <div className={styles.submissionContentTitle}>Đường dẫn</div>
          <div className={styles.submissionContentBody}>
            {activeContent || "Chưa có nội dung"}
          </div>
        </div>
      </form>
    </div>
  );
}
