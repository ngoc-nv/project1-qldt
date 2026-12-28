import { useCallback, useEffect, useState } from "react";
import styles from "./MyClass.module.css";
import { classesApi } from "../api/classesApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { MyClassListTab } from "../components/lecturer/MyClassListTab";
import { ClassWorkspaceTabs } from "../components/lecturer/ClassWorkspaceTabs";
import { ClassMaterialsTab } from "../components/lecturer/ClassMaterialsTab";
import { ClassAttendanceTab } from "../../attendances/components/ClassAttendanceTab";
import { ClassAssignmentsTab } from "../../assignments/components/ClassAssignmentsTab";
import { ClassAbsenceRequestsTab } from "../../communications/components/ClassAbsenceRequestsTab";

const WORKSPACE_TABS = [
  { key: "materials", label: "Tài liệu học tập" },
  { key: "attendance", label: "Điểm danh" },
  { key: "assignments", label: "Bài tập" },
  { key: "absences", label: "Đơn xin nghỉ" },
];

export function MyClassesPage({ mode = "LECTURER" }) {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState("materials");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);

  const fetchMyClasses = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await classesApi.getAll();
      const list = Array.isArray(res?.data) ? res.data : [];
      setClasses(list);
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tải danh sách lớp học!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyClasses();
  }, [fetchMyClasses]);

  const handleSelectClass = (classItem) => {
    setSelectedClass(classItem);
    setActiveSubTab("materials");
  };

  const handleBackToList = () => {
    setSelectedClass(null);
  };

  return (
    <div className={styles.page}>
      <StatusBanner
        errorMsg={errorMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      {!selectedClass ? (
        <MyClassListTab
          classes={classes}
          loading={loading}
          onSelectClass={handleSelectClass}
          styles={styles}
        />
      ) : (
        <div className={styles.workspaceCard}>
          <ClassWorkspaceTabs
            tabs={WORKSPACE_TABS}
            activeTab={activeSubTab}
            onChangeTab={setActiveSubTab}
            onBack={handleBackToList}
            classInfo={selectedClass}
            styles={styles}
          />

          <div className={styles.workspaceBody}>
            {activeSubTab === "materials" && (
              <ClassMaterialsTab
                classItem={selectedClass}
                styles={styles}
                mode={mode}
              />
            )}

            {activeSubTab === "attendance" && (
              <ClassAttendanceTab
                classItem={selectedClass}
                styles={styles}
                mode={mode}
              />
            )}

            {activeSubTab === "assignments" && (
              <ClassAssignmentsTab
                classItem={selectedClass}
                styles={styles}
                mode={mode}
              />
            )}

            {activeSubTab === "absences" && (
              <ClassAbsenceRequestsTab
                classItem={selectedClass}
                styles={styles}
                mode={mode}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
