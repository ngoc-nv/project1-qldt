import { useEffect, useState } from "react";
import styles from "./ClassModal.module.css";
import { classesApi } from "../../api/classesApi";
import { coursesApi } from "../../../courses/api/coursesApi";
import { classroomsApi } from "../../../classrooms/api/classroomsApi";
import { usersApi } from "../../../users/api/usersApi";
import { schedulesApi } from "../../../schedules/api/schedulesApi";
import { useAutoClearMessage } from "../../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../../shared/components/feedback/StatusBanner";
import { EntityDetailModal } from "../../../../shared/components/modal/EntityDetailModal";
import { SearchableUserSelect } from "./SearchableUserSelect";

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
const createEmptyScheduleRow = () => ({ scheduleId: "", periodsCount: "" });

export function ClassDetailModal({ classItem, onClose }) {
  const [courseId, setCourseId] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const [lecturerId, setLecturerId] = useState("");
  const [assistantId, setAssistantId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [maxStudents, setMaxStudents] = useState("");
  const [scheduleRows, setScheduleRows] = useState([createEmptyScheduleRow()]);

  const [courses, setCourses] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [students, setStudents] = useState([]);
  const [allSchedules, setAllSchedules] = useState([]);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  // Tải toàn bộ danh mục phục vụ dropdown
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
        setStudents(Array.isArray(stuRes.value?.data) ? stuRes.value.data : []);
      }
      if (schRes.status === "fulfilled") {
        setAllSchedules(
          Array.isArray(schRes.value?.data) ? schRes.value.data : [],
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Đổ dữ liệu lớp học đang chọn vào form
  useEffect(() => {
    if (!classItem) return;

    setCourseId(
      typeof classItem.course === "object"
        ? (classItem.course?.id ?? "")
        : (classItem.course ?? classItem.courseId ?? ""),
    );
    setClassroomId(
      typeof classItem.classroom === "object"
        ? (classItem.classroom?.id ?? "")
        : (classItem.classroom ?? classItem.classroomId ?? ""),
    );
    setLecturerId(
      typeof classItem.lecturer === "object"
        ? (classItem.lecturer?.id ?? "")
        : (classItem.lecturer ?? classItem.lecturerId ?? ""),
    );
    setAssistantId(
      typeof classItem.assistant === "object"
        ? (classItem.assistant?.id ?? "")
        : (classItem.assistant ?? classItem.assistantId ?? ""),
    );
    setMaxStudents(String(classItem.maxStudents ?? ""));

    if (Array.isArray(classItem.schedules) && classItem.schedules.length > 0) {
      setScheduleRows(
        classItem.schedules.map((item) => ({
          scheduleId: String(
            typeof item.startSchedule === "object"
              ? (item.startSchedule?.id ?? "")
              : (item.startSchedule ?? item.scheduleId ?? ""),
          ),
          periodsCount: String(item.periodsCount ?? ""),
        })),
      );
    } else {
      setScheduleRows([createEmptyScheduleRow()]);
    }

    setSelectedStudentId("");
    setErrorMsg("");
  }, [classItem]);

  const handleAddScheduleRow = () => {
    setScheduleRows((prev) => [...prev, createEmptyScheduleRow()]);
  };

  const handleRemoveScheduleRow = (idx) => {
    setScheduleRows((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev,
    );
  };

  const handleScheduleChange = (idx, field, value) => {
    setScheduleRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    );
  };

  const handleAssignAssistant = async () => {
    if (!assistantId) {
      setErrorMsg("Vui lòng chọn trợ giảng!");
      return;
    }
    setIsSaving(true);
    try {
      await classesApi.assignAssistant(classItem.id, { assistantId });
      setSuccessMsg(`Đã phân công trợ giảng ${assistantId}!`);
    } catch (err) {
      setErrorMsg(err?.message || "Phân công trợ giảng thất bại!");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddStudent = async () => {
    if (!selectedStudentId) {
      setErrorMsg("Vui lòng chọn sinh viên cần thêm!");
      return;
    }
    setIsSaving(true);
    try {
      await classesApi.addStudent(classItem.id, {
        studentId: selectedStudentId,
      });
      setSuccessMsg(`Đã thêm sinh viên ${selectedStudentId} vào lớp!`);
      setSelectedStudentId("");
    } catch (err) {
      setErrorMsg(err?.message || "Thêm sinh viên thất bại!");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveStudent = async () => {
    if (!selectedStudentId) {
      setErrorMsg("Vui lòng chọn sinh viên cần xóa!");
      return;
    }
    setIsSaving(true);
    try {
      console.log(classItem.id, selectedStudentId);
      await classesApi.removeStudent(classItem.id, selectedStudentId);
      setSuccessMsg(`Đã xóa sinh viên ${selectedStudentId} khỏi lớp!`);
      setSelectedStudentId("");
    } catch (err) {
      setErrorMsg(err?.message || "Xóa sinh viên thất bại!");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericMax = Number(maxStudents);
    if (!Number.isInteger(numericMax) || numericMax <= 0) {
      setErrorMsg("Số học sinh tối đa phải là số nguyên lớn hơn 0!");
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

    setIsSaving(true);
    try {
      const { message } = await classesApi.update(classItem.id, {
        courseId,
        classroomId,
        lecturerId,
        assistantId: assistantId || null,
        maxStudents: numericMax,
        scheduleItems,
      });
      setSuccessMsg(message || "Cập nhật lớp học thành công!");
    } catch (err) {
      setErrorMsg(err?.message || "Cập nhật thất bại, vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <EntityDetailModal
      isOpen={Boolean(classItem)}
      title="Chi tiết lớp học"
      submitLabel="cập nhật"
      isSubmitting={isSaving}
      onClose={onClose}
      onSubmit={handleSubmit}
      styles={styles}
    >
      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-class-id">Mã lớp</label>
          <input
            id="modal-class-id"
            type="text"
            value={classItem?.id ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-class-course">Môn học</label>
          <select
            id="modal-class-course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className={styles.modalInput}
            disabled={isSaving}
          >
            <option value="">-- Chọn môn --</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} - {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-class-room">Phòng học</label>
          <select
            id="modal-class-room"
            value={classroomId}
            onChange={(e) => setClassroomId(e.target.value)}
            className={styles.modalInput}
            disabled={isSaving}
          >
            <option value="">-- Chọn phòng --</option>
            {classrooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id}-{r.capacity ?? "?"} chỗ
              </option>
            ))}
          </select>
        </div>

        <SearchableUserSelect
          id="modal-class-lecturer"
          label="Giảng viên"
          options={lecturers}
          value={lecturerId}
          onChange={setLecturerId}
          placeholder="-- Chọn giảng viên --"
          searchPlaceholder="Tìm mã hoặc tên GV..."
          disabled={isSaving}
        />
      </div>

      <div className={styles.modalRow}>
        <SearchableUserSelect
          id="modal-class-assistant"
          label="Trợ giảng"
          options={students}
          value={assistantId}
          onChange={setAssistantId}
          placeholder="-- Chọn trợ giảng --"
          searchPlaceholder="Tìm mã hoặc tên trợ giảng..."
          disabled={isSaving}
          actions={
            <button
              type="button"
              onClick={handleAssignAssistant}
              className={styles.miniBtn}
              disabled={isSaving}
            >
              Gán
            </button>
          }
        />

        <SearchableUserSelect
          id="modal-class-student"
          label="Sinh viên"
          options={students}
          value={selectedStudentId}
          onChange={setSelectedStudentId}
          placeholder="-- Chọn sinh viên --"
          searchPlaceholder="Tìm mã hoặc tên SV..."
          disabled={isSaving}
          actions={
            <>
              <button
                type="button"
                onClick={handleAddStudent}
                className={styles.miniBtn}
                disabled={isSaving}
              >
                +SV
              </button>
              <button
                type="button"
                onClick={handleRemoveStudent}
                className={styles.miniBtn}
                disabled={isSaving}
              >
                -SV
              </button>
            </>
          }
        />
      </div>

      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-class-max">Số học sinh tối đa</label>
          <input
            id="modal-class-max"
            type="number"
            min="1"
            value={maxStudents}
            onChange={(e) => setMaxStudents(e.target.value)}
            className={styles.modalInput}
            disabled={isSaving}
          />
        </div>
        <div className={styles.scheduleSection}>
          <span>Lịch học</span>
          <div className={styles.scheduleBox}>
            {scheduleRows.map((row, idx) => (
              <div key={idx} className={styles.scheduleRow}>
                <select
                  aria-label={`Lịch học dòng ${idx + 1}`}
                  value={row.scheduleId}
                  onChange={(e) =>
                    handleScheduleChange(idx, "scheduleId", e.target.value)
                  }
                  className={styles.modalInput}
                  disabled={isSaving}
                >
                  <option value="">-- Chọn lịch --</option>
                  {allSchedules.map((s) => (
                    <option key={s.id} value={s.id}>
                      {WEEKDAY[s.weekday] ?? s.weekday} {" : "}
                      {formatTime(s.startTime)} - {formatTime(s.endTime)}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min="1"
                  placeholder="Số tiết"
                  value={row.periodsCount}
                  onChange={(e) =>
                    handleScheduleChange(idx, "periodsCount", e.target.value)
                  }
                  className={styles.periodsInput}
                  disabled={isSaving}
                />

                {scheduleRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveScheduleRow(idx)}
                    className={styles.miniBtn}
                    disabled={isSaving}
                  >
                    x
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={handleAddScheduleRow}
              className={styles.miniBtn}
              disabled={isSaving}
            >
              + Thêm lịch
            </button>
          </div>
        </div>
      </div>

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />
    </EntityDetailModal>
  );
}
