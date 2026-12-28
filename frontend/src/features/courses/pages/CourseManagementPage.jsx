import { useState } from "react";
import styles from "./CourseManagement.module.css";
import { EntityTabs } from "../../../shared/components/tabs/EntityTabs";
import { CreateCourseTab } from "../components/CreateCourseTab";
import { ManageCourseTab } from "../components/ManageCourseTab";
import { CourseDetailModal } from "../components/CourseDetailModal";

const COURSE_TABS = [
  { key: "create", label: "Tạo môn học" },
  { key: "manage", label: "Quản lí môn học" },
];

export function CourseManagementPage() {
  const [activeTab, setActiveTab] = useState("create");
  const [selectedCourse, setSelectedCourse] = useState(null);

  return (
    <div className={styles.container}>
      <EntityTabs
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={COURSE_TABS}
        styles={styles}
      />

      <div className={styles.tabContent}>
        {activeTab === "create" ? (
          <CreateCourseTab />
        ) : (
          <ManageCourseTab
            selectedCourse={selectedCourse}
            setSelectedCourse={setSelectedCourse}
          />
        )}
      </div>

      {selectedCourse && (
        <CourseDetailModal
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
        />
      )}
    </div>
  );
}
