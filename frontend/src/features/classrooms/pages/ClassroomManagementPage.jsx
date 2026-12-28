import { useState } from "react";
import styles from "./ClassroomManagement.module.css";
import { EntityTabs } from "../../../shared/components/tabs/EntityTabs";
import { CreateClassroomTab } from "../components/CreateClassroomTab";
import { ManageClassroomTab } from "../components/ManageClassroomTab";
import { ClassroomDetailModal } from "../components/ClassroomDetailModal";

const CLASSROOM_TABS = [
  { key: "create", label: "Tạo phòng" },
  { key: "manage", label: "Quản lí phòng" },
];

export function ClassroomManagementPage() {
  const [activeTab, setActiveTab] = useState("create");
  const [selectedClassroom, setSelectedClassroom] = useState(null);

  return (
    <div className={styles.container}>
      <EntityTabs
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={CLASSROOM_TABS}
        styles={styles}
      />

      <div className={styles.tabContent}>
        {activeTab === "create" ? (
          <CreateClassroomTab />
        ) : (
          <ManageClassroomTab
            selectedClassroom={selectedClassroom}
            setSelectedClassroom={setSelectedClassroom}
          />
        )}
      </div>

      {selectedClassroom && (
        <ClassroomDetailModal
          classroom={selectedClassroom}
          onClose={() => setSelectedClassroom(null)}
        />
      )}
    </div>
  );
}
