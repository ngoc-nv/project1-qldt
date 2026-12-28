import { useEffect, useState } from "react";
import styles from "./Attendance.module.css";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { attendanceApi } from "../api/attendanceApi";

const STATUS_OPTIONS = [
  { value: "PRESENT", label: "Có mặt" },
  { value: "LATE", label: "Muộn" },
  { value: "EXCUSED", label: "Có phép" },
  { value: "ABSENT", label: "Vắng" },
];

export function AttendanceSessionModal({
  classItem,
  session,
  onClose,
  onUpdated,
}) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    if (!classItem?.id || !session?.id) return;

    let active = true;
    setLoading(true);
    setErrorMsg("");

    attendanceApi
      .getSessionDetails(classItem.id, session.id)
      .then((res) => {
        if (!active) return;
        const data = res?.data;
        const list = Array.isArray(data)
          ? data
          : (data?.records ?? data?.attendances ?? []);
        setRows(list);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err?.message || "Không thể tải chi tiết phiên điểm danh!");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [classItem?.id, session?.id]);

  const handleStatusChange = (index, status) => {
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, status } : row)),
    );
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const payload = {
      records: rows.map((row) => ({
        attendanceSessionId: session.id,
        studentId: row.student?.id ?? row.studentId,
        status: row.status ?? "PRESENT",
      })),
    };

    setSaving(true);
    try {
      const res = await attendanceApi.recordAttendance(
        classItem.id,
        session.id,
        payload,
      );
      setSuccessMsg(res?.message || "Cập nhật điểm danh thành công!");
      onUpdated?.();
    } catch (err) {
      setErrorMsg(err?.message || "Cập nhật thất bại!");
    } finally {
      setSaving(false);
    }
  };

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
          <span className={styles.modalTitle}>Chi tiết phiên</span>
          <button
            type="button"
            onClick={onClose}
            className={styles.closeBtn}
            aria-label="Đóng"
          >
            X
          </button>
        </div>

        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>
                  <span>sinh viên</span>
                </th>
                <th>
                  <span>Trạng thái</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={2} className={styles.emptyCell}>
                    Đang tải chi tiết phiên...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={2} className={styles.emptyCell}>
                    Không có dữ liệu điểm danh
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const studentId = row.student?.id ?? row.studentId ?? idx;
                  const studentName =
                    row.student?.name ?? row.studentName ?? "";
                  const label = studentName
                    ? `${studentId} - ${studentName}`
                    : String(studentId);

                  return (
                    <tr key={row.id ?? `${studentId}-${idx}`}>
                      <td>
                        <span className={styles.cellBox}>{label}</span>
                      </td>
                      <td>
                        <select
                          aria-label={`Trạng thái ${label}`}
                          value={row.status ?? "PRESENT"}
                          onChange={(e) =>
                            handleStatusChange(idx, e.target.value)
                          }
                          className={styles.statusSelect}
                          disabled={saving || loading}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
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
          disabled={saving || loading || rows.length === 0}
        >
          {saving ? "Đang cập nhật..." : "Cập nhật"}
        </button>
      </form>
    </div>
  );
}
