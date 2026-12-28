import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./TimetablePage.module.css";
import { classesApi } from "../../classes/api/classesApi";
import { schedulesApi } from "../api/schedulesApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { WeekdayTabs, WEEKDAY_OPTIONS } from "../components/WeekdayTabs";

const formatTime = (timeStr = "") => String(timeStr).slice(0, 5);

const WEEKDAY_MAP = {
  "thứ hai": 2,
  "thứ ba": 3,
  "thứ tư": 4,
  "thứ năm": 5,
  "thứ sáu": 6,
  "thứ bảy": 7,
  "chủ nhật": 8,
};

const normalizeWeekday = (rawWeekday) => {
  if (typeof rawWeekday === "number") return rawWeekday;
  if (rawWeekday === null || rawWeekday === undefined || rawWeekday === "") {
    return null;
  }

  const parsed = Number(rawWeekday);
  if (!Number.isNaN(parsed)) return parsed;

  const normalized = String(rawWeekday).trim().toLowerCase();
  return WEEKDAY_MAP[normalized] ?? null;
};

const formatTimeSlot = (startTime, endTime) => {
  const start = formatTime(startTime);
  const end = formatTime(endTime);
  if (start && end) return `${start} - ${end}`;
  return start || end || "-";
};

export function TimetablePage({ mode = "LECTURER" }) {
  const [selectedWeekday, setSelectedWeekday] = useState(2);
  const [classes, setClasses] = useState([]);
  const [scheduleLookup, setScheduleLookup] = useState(() => new Map());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const [classesRes, schedulesRes] = await Promise.allSettled([
        classesApi.getAll(),
        schedulesApi.getSchedules(),
      ]);

      if (classesRes.status === "fulfilled") {
        const list = Array.isArray(classesRes.value?.data)
          ? classesRes.value.data
          : [];
        setClasses(list);
      } else {
        setClasses([]);
        setErrorMsg("Không thể tải danh sách lớp học!");
      }

      if (schedulesRes.status === "fulfilled") {
        const list = Array.isArray(schedulesRes.value?.data)
          ? schedulesRes.value.data
          : [];
        const map = new Map();
        list.forEach((item) => {
          if (item?.id != null) {
            map.set(String(item.id), item);
          }
        });
        setScheduleLookup(map);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rowsForSelectedDay = useMemo(() => {
    const entries = [];

    classes.forEach((classItem) => {
      const scheduleList = Array.isArray(classItem.schedules)
        ? classItem.schedules
        : [];

      scheduleList.forEach((schedule, idx) => {
        const rawStart = schedule?.startSchedule;
        const startSchedule =
          typeof rawStart === "object" && rawStart !== null
            ? rawStart
            : scheduleLookup.get(String(rawStart ?? ""));

        if (!startSchedule) return;

        const dayNum = normalizeWeekday(startSchedule.weekday);
        if (dayNum !== selectedWeekday) return;

        const periodsCount = Number(schedule?.periodsCount) || 1;
        const startIdNum = Number(startSchedule.id);
        const endSchedule = !Number.isNaN(startIdNum)
          ? scheduleLookup.get(String(startIdNum + periodsCount - 1))
          : null;

        entries.push({
          key: `${classItem.id}-${startSchedule.id ?? idx}`,
          class: { id: classItem.id },
          course: {
            name: classItem.course?.name ?? "",
            id: classItem.course?.id ?? "",
          },
          timeText: formatTimeSlot(
            startSchedule.startTime,
            endSchedule?.endTime ?? startSchedule.endTime,
          ),
          startTime: startSchedule.startTime ?? "",
          location: classItem.classroom?.id ?? "-",
          role: classItem.assistant ? "Trợ giảng" : "Học",
        });
      });
    });

    return entries.sort((a, b) =>
      String(a.startTime).localeCompare(String(b.startTime)),
    );
  }, [classes, scheduleLookup, selectedWeekday]);

  const activeDayLabel =
    WEEKDAY_OPTIONS.find((d) => d.value === selectedWeekday)?.label ?? "";

  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <WeekdayTabs
          selectedWeekday={selectedWeekday}
          onSelect={setSelectedWeekday}
          styles={styles}
        />

        <StatusBanner
          errorMsg={errorMsg}
          errorClass={styles.errorBox}
          successClass={styles.successBox}
        />

        <div className={styles.board}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>
                  <span>Mã lớp</span>
                </th>
                <th>
                  <span>Môn học</span>
                </th>
                <th>
                  <span>Thời gian</span>
                </th>
                <th>
                  <span>Địa điểm</span>
                </th>
                {mode == "STUDENT" && (
                  <th>
                    <span>Vai trò</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className={styles.emptyCell}>
                    Đang tải thời khóa biểu...
                  </td>
                </tr>
              ) : rowsForSelectedDay.length > 0 ? (
                rowsForSelectedDay.map((row) => (
                  <tr key={row.key}>
                    <td>
                      <span>{row.class.id}</span>
                    </td>
                    <td>
                      <span>
                        {row.course.id} - {row.course.name}
                      </span>
                    </td>
                    <td>
                      <span>{row.timeText}</span>
                    </td>
                    <td>
                      <span>{row.location}</span>
                    </td>
                    {mode == "STUDENT" && (
                      <td>
                        <span>{row.role}</span>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={mode == "STUDENT" ? 5 : 4}
                    className={styles.emptyCell}
                  >
                    Không có lớp nào vào {activeDayLabel}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
