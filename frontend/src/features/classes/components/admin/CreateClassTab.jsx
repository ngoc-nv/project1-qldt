import { useState, useEffect } from "react";
import { classesApi } from "../../api/classesApi";
import { coursesApi } from "../../../courses/api/coursesApi";
import { classroomsApi } from "../../../classrooms/api/classroomsApi";
import { usersApi } from "../../../users/api/usersApi";
import { schedulesApi } from "../../../schedules/api/schedulesApi";
import { useAutoClearMessage } from "../../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../../shared/components/feedback/StatusBanner";
import styles from "./ClassTab.module.css";

const createEmptyScheduleRow = () => ({ scheduleId: "", periodsCount: "" });
const WEEKDAY = {
  2: "Thứ hai",
  3: "Thứ ba",
  4: "Thứ tư",
  5: "Thứ năm",
  6: "Thứ sáu",
  7: "Thứ bảy",
  8: "Chủ nhật",
};

const formatTime = (timeStr = "") => String(timeStr).slice(0, 5);

export function CreateClassTab() {
  const [courseId, setCourseId] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const [lecturerId, setLecturerId] = useState("");
  const [assistantId, setAssistantId] = useState("");
  const [scheduleRows, setScheduleRows] = useState([createEmptyScheduleRow()]);
  const [maxStudents, setMaxStudents] = useState("");

  const [courses, setCourses] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [assistants, setAssistants] = useState([]);
  const [schedules, setSchedules] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      coursesApi.getAll(),
      classroomsApi.getAll(),
      usersApi.getLecturers(),
      usersApi.getStudents(),
      schedulesApi.getSchedules(),
    ]).then(([couRes, roomRes, lecRes, stuRes, schRes]) => {
      if (!active) return;
      if (couRes.status === "fulfilled") {
        setCourses(Array.isArray(couRes.value?.data) ? couRes.value.data : []);
      }
      if (roomRes.status === "fulfilled") {
        setClassrooms(
          Array.isArray(roomRes.value?.data) ? roomRes.value.data : [],
        );
      }
      if (lecRes.status === "fulfilled") {
        setLecturers(
          Array.isArray(lecRes.value?.data) ? lecRes.value.data : [],
        );
      }
      if (stuRes.status === "fulfilled") {
        setAssistants(
          Array.isArray(stuRes.value?.data) ? stuRes.value.data : [],
        );
      }
      if (schRes.status === "fulfilled") {
        setSchedules(
          Array.isArray(schRes.value?.data) ? schRes.value.data : [],
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleScheduleChange = (index, field, value) => {
    setScheduleRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  };

  const handleAddScheduleRow = () => {
    setScheduleRows((prev) => [...prev, createEmptyScheduleRow()]);
  };

  const handleRemoveScheduleRow = (index) => {
    setScheduleRows((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev,
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const numericMax = Number(maxStudents);
    if (!courseId || !classroomId || !lecturerId) {
      setErrorMsg("Vui lòng chọn môn học, phòng học và giảng viên!");
      return;
    }
    if (!Number.isInteger(numericMax) || numericMax <= 0) {
      setErrorMsg("Số lượng sinh viên tối đa phải là số nguyên lớn hơn 0!");
      return;
    }

    const activeRows = scheduleRows.filter(
      (row) => row.scheduleId !== "" || String(row.periodsCount).trim() !== "",
    );

    const scheduleItems = [];
    for (const row of activeRows) {
      const periodsCount = Number(row.periodsCount);
      if (!row.scheduleId) {
        setErrorMsg("Vui lòng chọn lịch học cho từng dòng đã nhập!");
        return;
      }
      if (!Number.isInteger(periodsCount) || periodsCount <= 0) {
        setErrorMsg("Số tiết phải là số nguyên lớn hơn 0!");
        return;
      }
      scheduleItems.push({
        scheduleId: row.scheduleId,
        periodsCount,
      });
    }

    setSubmitting(true);
    try {
      const payload = {
        courseId,
        classroomId,
        lecturerId,
        assistantId: assistantId ? assistantId : null,
        scheduleItems,
        maxStudents: numericMax,
      };
      const { message } = await classesApi.create(payload);
      setSuccessMsg(message || "Tạo lớp học thành công!");
      setCourseId("");
      setClassroomId("");
      setLecturerId("");
      setAssistantId("");
      setScheduleRows([createEmptyScheduleRow()]);
      setMaxStudents("");
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tạo lớp học. Vui lòng thử lại!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={`${styles.tab} ${styles.create}`} onSubmit={handleSubmit}>
      <div className={styles.gridFields}>
        <div className={styles.field}>
          <label htmlFor="class-course" className={styles.label}>
            Môn học
          </label>
          <select
            id="class-course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className={styles.input}
            disabled={submitting}
          >
            <option value="">-- Chọn môn --</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}-{c.name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="class-room" className={styles.label}>
            Phòng học
          </label>
          <select
            id="class-room"
            value={classroomId}
            onChange={(e) => setClassroomId(e.target.value)}
            className={styles.input}
            disabled={submitting}
          >
            <option value="">-- Chọn phòng --</option>
            {classrooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id}-{r.capacity ?? "?"} chỗ
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="class-lecturer" className={styles.label}>
            Giảng viên
          </label>
          <select
            id="class-lecturer"
            value={lecturerId}
            onChange={(e) => setLecturerId(e.target.value)}
            className={styles.input}
            disabled={submitting}
          >
            <option value="">-- Chọn giảng viên --</option>
            {lecturers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id}-{l.name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="class-assistant" className={styles.label}>
            Trợ giảng
          </label>
          <select
            id="class-assistant"
            value={assistantId}
            onChange={(e) => setAssistantId(e.target.value)}
            className={styles.input}
            disabled={submitting}
          >
            <option value="">-- Chọn trợ giảng --</option>
            {assistants.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id}-{l.name}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="class-max-students" className={styles.label}>
            Số lượng sinh viên
          </label>
          <input
            id="class-max-students"
            type="number"
            min="1"
            value={maxStudents}
            onChange={(e) => setMaxStudents(e.target.value)}
            className={styles.input}
            disabled={submitting}
          />
        </div>
        <div className={`${styles.field} ${styles.scheduleField}`}>
          <span className={styles.label}>Lịch học</span>

          <div className={styles.scheduleList}>
            {scheduleRows.map((row, index) => (
              <div key={index} className={styles.scheduleItemRow}>
                <select
                  aria-label={`Lịch học dòng ${index + 1}`}
                  value={row.scheduleId}
                  onChange={(e) =>
                    handleScheduleChange(index, "scheduleId", e.target.value)
                  }
                  className={styles.periodsInput}
                  disabled={submitting}
                >
                  <option value="">-- Chọn lịch --</option>
                  {schedules.map((s) => (
                    <option key={s.id} value={s.id}>
                      <option key={s.id} value={s.id}>
                        {WEEKDAY[s.weekday] ?? s.weekday} {" : "}
                        {formatTime(s.startTime)} - {formatTime(s.endTime)}
                      </option>
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min="1"
                  aria-label={`Số tiết dòng ${index + 1}`}
                  placeholder="Số tiết"
                  value={row.periodsCount}
                  onChange={(e) =>
                    handleScheduleChange(index, "periodsCount", e.target.value)
                  }
                  className={styles.periodsInput}
                  disabled={submitting}
                />

                {scheduleRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveScheduleRow(index)}
                    className={styles.removeScheduleBtn}
                    disabled={submitting}
                  >
                    <i className="fa-solid fa-x"></i>
                  </button>
                )}
              </div>
            ))}
            <div className={styles.scheduleItemRow}>
              <button
                type="button"
                onClick={handleAddScheduleRow}
                className={styles.addScheduleBtn}
                disabled={submitting}
              >
                <i className="fa-solid fa-plus"></i>Thêm lịch
              </button>
            </div>
          </div>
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
