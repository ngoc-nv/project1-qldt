import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./Attendance.module.css";
import { DataTable } from "../../../shared/components/table/DataTable"; // chỉnh đúng path nếu khác
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { attendanceApi } from "../api/attendanceApi";

const STATUS_LABELS = {
  PRESENT: "Có mặt",
  ABSENT: "Vắng",
  LATE: "Đi muộn",
  EXCUSED: "Có phép",
};

const WEEKDAY = {
  2: "Thứ hai",
  3: "Thứ ba",
  4: "Thứ tư",
  5: "Thứ năm",
  6: "Thứ sáu",
  7: "Thứ bảy",
  8: "Chủ nhật",
};
const formatRange = (session) => {
  const schedule = session?.classSchedule?.schedule;
  const start = schedule?.startTime ?? session?.startTime ?? "";
  if (!start) return "-";

  const startText = String(start).slice(0, 5);
  const periodsCount = session?.classSchedule?.periodsCount;

  return periodsCount
    ? `${WEEKDAY[session.classSchedule.schedule.weekday]} ${startText} (${periodsCount} tiết)`
    : startText;
};

const extractStudentStatus = (item) => {
  const raw =
    item?.status ??
    item?.attendanceStatus ??
    item?.record?.status ??
    item?.attendance?.status ??
    "";
  return String(raw).toUpperCase();
};

const normalizeStudentHistoryRow = (item) => {
  const session = item?.session ?? item?.attendanceSession ?? item;
  return {
    ...session,
    id: session?.id ?? item?.sessionId ?? item?.id,
    weekNumber: session?.weekNumber ?? item?.weekNumber,
    startTime: session?.startTime ?? item?.startTime,
    classSchedule: session?.classSchedule ?? item?.classSchedule,
    studentStatus: extractStudentStatus(item),
  };
};

export function AttendanceHistoryTab({
  classItem,
  mode = "LECTURER",
  refreshKey = 0,
  onSelectSession,
  onSessionsDeleted,
}) {
  const isStudentMode = mode === "STUDENT";

  const [sessions, setSessions] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const fetchSessions = useCallback(async () => {
    if (!classItem?.id) {
      setSessions([]);
      setSelectedIds([]);
      return;
    }

    setLoading(true);
    setErrorMsg("");
    try {
      const res = isStudentMode
        ? await attendanceApi.getMyHistory(classItem.id)
        : await attendanceApi.getSessionsByClass(classItem.id);

      const rawList = Array.isArray(res?.data) ? res.data : [];
      const list = isStudentMode
        ? rawList.map(normalizeStudentHistoryRow)
        : rawList;

      setSessions(list);
      if (isStudentMode) {
        setSelectedIds([]);
      } else {
        setSelectedIds((prev) =>
          prev.filter((id) => list.some((session) => session.id === id)),
        );
      }
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tải lịch sử phiên điểm danh!");
    } finally {
      setLoading(false);
    }
  }, [classItem?.id, isStudentMode]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions, refreshKey]);

  const columns = useMemo(() => {
    const baseColumns = [
      {
        key: "weekNumber",
        header: "Tuần",
        render: (session) => (
          <span className={styles.cellBox}>{session.weekNumber ?? "-"}</span>
        ),
      },
      {
        key: "timeRange",
        header: "Thời gian",
        render: (session) => (
          <span className={styles.cellBox}>{formatRange(session)}</span>
        ),
      },
    ];

    if (isStudentMode) {
      baseColumns.push({
        key: "status",
        header: "Trạng thái",
        render: (session) => {
          const code = session.studentStatus;
          const label = STATUS_LABELS[code] ?? (code || "Chưa ghi nhận");
          return <span className={styles.cellBox}>{label}</span>;
        },
      });
    }

    return baseColumns;
  }, [isStudentMode]);

  const handleToggleSelect = (sessionId) => {
    if (isStudentMode || deleting) return;
    setSelectedIds((prev) =>
      prev.includes(sessionId)
        ? prev.filter((id) => id !== sessionId)
        : [...prev, sessionId],
    );
  };

  const handleDeleteSessions = async () => {
    if (isStudentMode || selectedIds.length === 0) return;

    setDeleting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await attendanceApi.deleteSessionsBulk({
        ids: selectedIds,
      });
      setSuccessMsg(res?.message || "Đã xóa phiên điểm danh thành công!");
      setSelectedIds([]);
      await fetchSessions();
      onSessionsDeleted?.(selectedIds);
    } catch (err) {
      setErrorMsg(err?.message || "Xóa phiên điểm danh thất bại!");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={styles.formStack}>
      <DataTable
        columns={columns}
        rows={sessions}
        selectedIds={isStudentMode ? [] : selectedIds}
        onToggleSelect={isStudentMode ? undefined : handleToggleSelect}
        onRowClick={
          isStudentMode ? undefined : (session) => onSelectSession?.(session)
        }
        selectable={!isStudentMode}
        selectHeaderLabel="Xóa"
        isLoading={loading}
        emptyText="Chưa có phiên điểm danh nào"
        styles={styles}
      />

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      {!isStudentMode && (
        <button
          type="button"
          onClick={handleDeleteSessions}
          disabled={deleting}
          className={styles.endBtn}
        >
          {deleting ? "Đang xóa..." : "Gửi"}
        </button>
      )}
    </div>
  );
}
