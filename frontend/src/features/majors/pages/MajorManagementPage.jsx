import { useState } from "react";
import styles from "./MajorManagement.module.css";
import { EntityTabs } from "../../../shared/components/tabs/EntityTabs";
import { CreateMajorTab } from "../components/CreateMajorTab";
import { ManageMajorTab } from "../components/ManageMajorTab";
import { MajorDetailModal } from "../components/MajorDetailModal";

const MAJOR_TABS = [
  { key: "create", label: "Tạo chuyên ngành" },
  { key: "manage", label: "Quản lí chuyên ngành" },
];

export function MajorManagementPage() {
  const [activeTab, setActiveTab] = useState("create");
  const [selectedMajor, setSelectedMajor] = useState(null);

  return (
    <div className={styles.container}>
      <EntityTabs
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={MAJOR_TABS}
        styles={styles}
      />

      <div className={styles.tabContent}>
        {activeTab === "create" ? (
          <CreateMajorTab />
        ) : (
          <ManageMajorTab
            selectedMajor={selectedMajor}
            setSelectedMajor={setSelectedMajor}
          />
        )}
      </div>

      {selectedMajor && (
        <MajorDetailModal
          major={selectedMajor}
          onClose={() => setSelectedMajor(null)}
        />
      )}
    </div>
  );
}
