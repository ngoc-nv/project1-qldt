import { useState } from "react";
import styles from "./Assignment.module.css";
import { CreateAssignmentTab } from "./CreateAssignmentTab";
import { AssignmentListTab } from "./AssignmentListTab";
import { AssignmentSubmissionsModal } from "./AssignmentSubmissionsModal";

export function ClassAssignmentsTab({ classItem, mode = "LECTURER" }) {
  const isStudentMode = mode === "STUDENT";
  const [subTab, setSubTab] = useState("create"); // "list" | "create"
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  if (isStudentMode) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.panel}>
          <AssignmentListTab
            classItem={classItem}
            refreshKey={refreshKey}
            onSelectAssignment={setSelectedAssignment}
            onUpdated={handleRefresh}
            mode="STUDENT"
          />
        </div>

        {selectedAssignment && (
          <AssignmentSubmissionsModal
            classItem={classItem}
            assignment={selectedAssignment}
            mode="STUDENT"
            onClose={() => setSelectedAssignment(null)}
            onUpdated={handleRefresh}
          />
        )}
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.subTabBar} role="tablist" aria-label="Bài tập">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "create"}
          onClick={() => setSubTab("create")}
          className={`${styles.subTabBtn} ${
            subTab === "create" ? styles.subTabActive : ""
          }`}
        >
          Tạo bài tập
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
          Danh sách các bài
        </button>
      </div>

      <div className={styles.panel}>
        {subTab === "create" ? (
          <CreateAssignmentTab
            classItem={classItem}
            onCreated={handleRefresh}
          />
        ) : (
          <AssignmentListTab
            classItem={classItem}
            refreshKey={refreshKey}
            onSelectAssignment={setSelectedAssignment}
            onUpdated={handleRefresh}
            mode="LECTURER"
          />
        )}
      </div>

      {selectedAssignment && (
        <AssignmentSubmissionsModal
          classItem={classItem}
          assignment={selectedAssignment}
          mode="LECTURER"
          onClose={() => setSelectedAssignment(null)}
          onUpdated={handleRefresh}
        />
      )}
    </div>
  );
}
