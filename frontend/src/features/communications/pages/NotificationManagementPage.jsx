import { useState } from "react";
import styles from "./NotificationManagement.module.css";
import { EntityTabs } from "../../../shared/components/tabs/EntityTabs";
import { CreateNotificationTab } from "../components/CreateNotificationTab";
import { ManageNotificationTab } from "../components/ManageNotificationTab";
import { NotificationDetailModal } from "../components/NotificationDetailModal";

const NOTIFICATION_TABS = [
  { key: "create", label: "Tạo thông báo" },
  { key: "manage", label: "Quản lí thông báo" },
];

export function NotificationManagementPage({ mode = "ADMIN" }) {
  const [activeTab, setActiveTab] = useState("create");
  const [selectedNotification, setSelectedNotification] = useState(null);

  return (
    <div className={styles.container}>
      <EntityTabs
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={NOTIFICATION_TABS}
        styles={styles}
      />

      <div className={styles.tabContent}>
        {activeTab === "create" ? (
          <CreateNotificationTab mode={mode} />
        ) : (
          <ManageNotificationTab
            selectedNotification={selectedNotification}
            setSelectedNotification={setSelectedNotification}
          />
        )}
      </div>

      {selectedNotification && (
        <NotificationDetailModal
          notification={selectedNotification}
          hideAuthor={mode === "LECTURER"}
          onClose={() => setSelectedNotification(null)}
        />
      )}
    </div>
  );
}
