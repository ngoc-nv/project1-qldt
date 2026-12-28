import { useState } from "react";
import styles from "./ClassManagement.module.css";
import { EntityTabs } from "../../../shared/components/tabs/EntityTabs";
import { CreateClassTab } from "../components/admin/CreateClassTab";
import { ManageClassTab } from "../components/admin/ManageClassTab";
import { ClassDetailModal } from "../components/admin/ClassDetailModal";

const CLASS_TABS = [
  { key: "create", label: "Tạo lớp học" },
  { key: "manage", label: "Quản lí lớp học" },
];

export function ClassManagementPage() {
  const [activeTab, setActiveTab] = useState("create");
  const [selectedClass, setSelectedClass] = useState(null);

  return (
    <div className={styles.container}>
      <EntityTabs
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={CLASS_TABS}
        styles={styles}
      />

      <div className={styles.tabContent}>
        {activeTab === "create" ? (
          <CreateClassTab />
        ) : (
          <ManageClassTab
            selectedClass={selectedClass}
            setSelectedClass={setSelectedClass}
          />
        )}
      </div>

      {selectedClass && (
        <ClassDetailModal
          classItem={selectedClass}
          onClose={() => setSelectedClass(null)}
        />
      )}
    </div>
  );
}
