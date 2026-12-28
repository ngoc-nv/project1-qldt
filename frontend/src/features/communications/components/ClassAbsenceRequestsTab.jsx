import { useState } from "react";
import styles from "./AbsenceRequest.module.css";
import { CreateAbsenceRequestTab } from "./CreateAbsenceRequestTab";
import { AbsenceRequestListTab } from "./AbsenceRequestListTab";

export function ClassAbsenceRequestsTab({ classItem, mode = "LECTURER" }) {
  const isStudentMode = mode === "STUDENT";
  const [subTab, setSubTab] = useState("create"); // "create" | "list"
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  if (!isStudentMode) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.panel}>
          <AbsenceRequestListTab
            classItem={classItem}
            mode="LECTURER"
            refreshKey={refreshKey}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.subTabBar}
        role="tablist"
        aria-label="Đơn xin nghỉ"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "create"}
          onClick={() => setSubTab("create")}
          className={`${styles.subTabBtn} ${
            subTab === "create" ? styles.subTabActive : ""
          }`}
        >
          Tạo đơn xin nghỉ
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "list"}
          onClick={() => setSubTab("list")}
          className={`${styles.subTabBtn} ${
            subTab === "list" ? styles.subTabActive : ""
          }`}
        >
          Đơn đã gửi
        </button>
      </div>

      <div className={styles.panel}>
        {subTab === "create" ? (
          <CreateAbsenceRequestTab classItem={classItem} />
        ) : (
          <AbsenceRequestListTab
            classItem={classItem}
            mode="STUDENT"
            refreshKey={refreshKey}
          />
        )}
      </div>
    </div>
  );
}
