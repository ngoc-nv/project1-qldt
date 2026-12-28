import { useEffect, useMemo, useState } from "react";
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

const WEEKDAY = {
  2: "Thứ hai",
  3: "Thứ ba",
  4: "Thứ tư",
  5: "Thứ năm",
  6: "Thứ sáu",
  7: "Thứ bảy",
  8: "Chủ nhật",
};

const formatScheduleOption = (sch, index) => {
  const start = sch?.startSchedule;
  const count = sch?.periodsCount;
  if (start && count) {
    return `${WEEKDAY[start.weekday] ?? start.weekday}, bắt đầu: ${start.startTime.slice(0, 5)} (${count} tiết)`;
  }
  return `Buổi ${index + 1}`;
};

export function CreateAttendanceSessionTab({ classItem, onSessionEnded }) {
  const students = useMemo(
    () => (Array.isArray(classItem?.students) ? classItem.students : []),
    [classItem],
  );

  const schedules = useMemo(
    () => (Array.isArray(classItem?.schedules) ? classItem.schedules : []),
    [classItem],
  );

  const [week, setWeek] = useState("1");
  const [selectedScheduleIndex, setSelectedScheduleIndex] = useState(
    schedules.length > 0 ? "0" : "",
  );

  const [sessionId, setSessionId] = useState(null);
  const [records, setRecords] = useState({});

  const [creating, setCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    setSelectedScheduleIndex(schedules.length > 0 ? "0" : "");
    setSessionId(null);
    setRecords({});
  }, [classItem?.id, schedules]);

  const buildAllPresentMap = () => {
    const map = {};
    students.forEach((student, idx) => {
      const id = String(student?.id ?? idx);
      map[id] = "PRESENT";
    });
    return map;
  };

  const buildRecordsPayload = (targetSessionId, recordMap) => ({
    records: students.map((student, idx) => {
      const key = String(student?.id ?? idx);
      return {
        attendanceSessionId: targetSessionId,
        studentId: student?.id ?? key,
        status: recordMap[key] ?? "PRESENT",
      };
    }),
  });

  const handleCreateSession = async () => {
    setErrorMsg("");
    setSuccessMsg("");

    const parsedWeek = Number(week);
    if (!Number.isFinite(parsedWeek) || parsedWeek < 1) {
      setErrorMsg("Vui lòng nhập số tuần hợp lệ!");
      return;
    }

    const selectedSchedule =
      selectedScheduleIndex !== ""
        ? (schedules[Number(selectedScheduleIndex)] ?? null)
        : null;

    if (schedules.length > 0 && !selectedSchedule) {
      setErrorMsg("Vui lòng chọn lịch học cho phiên điểm danh!");
      return;
    }

    const payload = {
      weekNumber: parsedWeek,
      startScheduleId: selectedSchedule?.startSchedule?.id ?? null,
    };

    setCreating(true);
    try {
      const res = await attendanceApi.createSession(classItem?.id, payload);
      const createdSessionId = res?.data?.attendanceSessionId;

      if (!createdSessionId) {
        setErrorMsg("Không nhận được mã phiên điểm danh từ máy chủ!");
        return;
      }

      const defaultMap = buildAllPresentMap();
      setSessionId(createdSessionId);
      setRecords(defaultMap);

      if (students.length > 0) {
        await attendanceApi.recordAttendance(
          classItem?.id,
          createdSessionId,
          buildRecordsPayload(createdSessionId, defaultMap),
        );
      }

      setSuccessMsg(
        res?.message ||
          "Đã tạo phiên và ghi nhận mặc định tất cả sinh viên có mặt.",
      );
      onSessionEnded?.();
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tạo phiên điểm danh!");
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = (studentId, status) => {
    setRecords((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSubmitAttendance = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!sessionId) {
      setErrorMsg("Vui lòng tạo phiên điểm danh trước khi gửi!");
      return;
    }

    setSubmitting(true);
    try {
      const res = await attendanceApi.recordAttendance(
        classItem?.id,
        sessionId,
        buildRecordsPayload(sessionId, records),
      );
      setSuccessMsg(res?.message || "Đã ghi nhận điểm danh thành công!");
      onSessionEnded?.();
    } catch (err) {
      setErrorMsg(err?.message || "Ghi nhận điểm danh thất bại!");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = creating || submitting;

  return (
    <form className={styles.formStack} onSubmit={handleSubmitAttendance}>
      <div className={styles.metaBar}>
        <div>
          <label htmlFor="att-schedule" className={styles.metaLabel}>
            Lịch học
          </label>
          <select
            id="att-schedule"
            value={selectedScheduleIndex}
            onChange={(e) => {
              setSelectedScheduleIndex(e.target.value);
              setSessionId(null);
            }}
            className={styles.scheduleInput}
            disabled={isBusy || schedules.length === 0}
          >
            {schedules.length === 0 ? (
              <option value="">Không có lịch học</option>
            ) : (
              schedules.map((sch, idx) => (
                <option
                  key={`${sch.startSchedule?.id ?? idx}-${sch.periodsCount}-${idx}`}
                  value={String(idx)}
                >
                  {formatScheduleOption(sch, idx)}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label htmlFor="att-week" className={styles.metaLabel}>
            Tuần
          </label>
          <input
            id="att-week"
            type="number"
            min="1"
            value={week}
            onChange={(e) => {
              setWeek(e.target.value);
              setSessionId(null);
            }}
            className={styles.weekInput}
            disabled={isBusy}
          />
        </div>

        <button
          type="button"
          onClick={handleCreateSession}
          className={styles.createBtn}
          disabled={isBusy || schedules.length === 0}
        >
          {creating ? "Đang tạo..." : "Tạo"}
        </button>
      </div>

      {sessionId && (
        <>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>
                    <span>Sinh viên</span>
                  </th>
                  <th>
                    <span>Trạng thái</span>
                  </th>
                </tr>
              </thead>
              <tbody className={styles.tableBody}>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={2} className={styles.emptyRow}>
                      Không có dữ liệu sinh viên trong lớp
                    </td>
                  </tr>
                ) : (
                  students.map((student, idx) => {
                    const key = String(student?.id ?? idx);
                    const label = student?.name
                      ? `${student.id} - ${student.name}`
                      : String(student?.id ?? `SV ${idx + 1}`);
                    return (
                      <tr key={key} className={styles.tableRow}>
                        <td>
                          <span className={styles.cellBox}>{label}</span>
                        </td>
                        <td>
                          <select
                            aria-label={`Trạng thái ${label}`}
                            value={records[key] ?? "PRESENT"}
                            onChange={(e) =>
                              handleStatusChange(key, e.target.value)
                            }
                            className={styles.statusSelect}
                            disabled={isBusy}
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
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={isBusy || students.length === 0}
          >
            {submitting ? "Đang gửi..." : "Gửi"}
          </button>
        </>
      )}

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />
    </form>
  );
}
