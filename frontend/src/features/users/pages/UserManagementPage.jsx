import { useState } from "react";
import styles from "./UserManagement.module.css";
import { EntityTabs } from "../../../shared/components/tabs/EntityTabs";
import { CreateUserTab } from "../components/CreateUserTab";
import { ManageUserTab } from "../components/ManageUserTab";
import { UserDetailModal } from "../components/UserDetailModal";

const USER_TABS = [
  { key: "create", label: "Tạo tài khoản" },
  { key: "manage", label: "Quản lí tài khoản" },
];

export function UserManagementPage() {
  const [activeTab, setActiveTab] = useState("create");
  const [selectedUser, setSelectedUser] = useState(null);

  return (
    <div className={styles.container}>
      <EntityTabs
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={USER_TABS}
        styles={styles}
      />

      <div className={styles.tabContent}>
        {activeTab === "create" ? (
          <CreateUserTab />
        ) : (
          <ManageUserTab
            selectedUser={selectedUser}
            setSelectedUser={setSelectedUser}
          />
        )}
      </div>

      {selectedUser && (
        <UserDetailModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
        />
      )}
    </div>
  );
}
