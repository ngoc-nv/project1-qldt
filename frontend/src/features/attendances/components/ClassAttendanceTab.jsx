import { useState } from "react";
import styles from "./Attendance.module.css";
import { CreateAttendanceSessionTab } from "./CreateAttendanceSessionTab";
import { AttendanceHistoryTab } from "./AttendanceHistoryTab";
import { AttendanceSessionModal } from "./AttendanceSessionModal";

export function ClassAttendanceTab({ classItem, mode = "LECTURER" }) {
  const isStudentMode = mode === "STUDENT";
  const [subTab, setSubTab] = useState("create"); // "history" | "create"
  const [selectedSession, setSelectedSession] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSessionFinished = () => {
    setRefreshKey((prev) => prev + 1);
  };

  if (isStudentMode) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.panel}>
          <AttendanceHistoryTab
            classItem={classItem}
            refreshKey={refreshKey}
            mode="STUDENT"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.subTabBar} role="tablist" aria-label="Điểm danh">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "create"}
          onClick={() => setSubTab("create")}
          className={`${styles.subTabBtn} ${
            subTab === "create" ? styles.subTabActive : ""
          }`}
        >
          Tạo phiên mới
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "history"}
          onClick={() => setSubTab("history")}
          className={`${styles.subTabBtn} ${
            subTab === "history" ? styles.subTabActive : ""
          }`}
        >
          Lịch sử các phiên
        </button>
      </div>

      <div className={styles.panel}>
        {subTab === "create" ? (
          <CreateAttendanceSessionTab
            classItem={classItem}
            onSessionEnded={handleSessionFinished}
          />
        ) : (
          <AttendanceHistoryTab
            classItem={classItem}
            refreshKey={refreshKey}
            onSelectSession={setSelectedSession}
            onSessionEnded={handleSessionFinished}
            mode="LECTURER"
          />
        )}
      </div>

      {selectedSession && (
        <AttendanceSessionModal
          classItem={classItem}
          session={selectedSession}
          onClose={() => setSelectedSession(null)}
          onUpdated={handleSessionFinished}
        />
      )}
    </div>
  );
}
