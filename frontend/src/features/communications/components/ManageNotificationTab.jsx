import { useState, useEffect, useCallback } from "react";
import styles from "./NotificationTab.module.css";
import { communicationApi } from "../../communications/api/communicationApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { DataTable } from "../../../shared/components/table/DataTable";

const NOTIFICATION_COLUMNS = [
  {
    key: "title",
    header: "Tiêu đề",
    render: (row) => (
      <span className={styles.titleBadge}>
        {row.title ?? row.subject ?? ""}
      </span>
    ),
  },
];

export function ManageNotificationTab({
  selectedNotification,
  setSelectedNotification,
}) {
  const [notifications, setNotifications] = useState([]);
  const [deleteIds, setDeleteIds] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg("");
    try {
      const res = await communicationApi.getSentNotifications();
      const list = Array.isArray(res?.data) ? res.data : [];
      console.log(JSON.stringify(list));
      setNotifications(list);

      const validIds = new Set(list.map((n) => n.id));
      setDeleteIds((prev) => prev.filter((id) => validIds.has(id)));
    } catch (error) {
      setErrorMsg("Không thể tải danh sách thông báo!");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedNotification) {
      fetchNotifications();
    }
  }, [selectedNotification, fetchNotifications]);

  const handleToggleDelete = (id, checked) => {
    setDeleteIds((prev) =>
      checked ? [...prev, id] : prev.filter((itemId) => itemId !== id),
    );
  };

  const onDeleteNotifications = async () => {
    if (deleteIds.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất một thông báo để xóa!");
      return;
    }

    if (
      !window.confirm(
        `Bạn có chắc muốn xóa ${deleteIds.length} thông báo đã chọn?`,
      )
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const { message } = await communicationApi.deleteNotificationsBulk({
        ids: deleteIds,
      });

      setNotifications((prev) =>
        prev.filter((item) => !deleteIds.includes(item.id)),
      );
      setSuccessMsg(message || "Xóa thông báo thành công!");
    } catch (error) {
      setErrorMsg(error?.message || "Xóa thất bại, vui lòng thử lại!");
    } finally {
      setIsLoading(false);
      setDeleteIds([]);
    }
  };

  return (
    <div className={`${styles.tab} ${styles.manage}`}>
      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      <DataTable
        columns={NOTIFICATION_COLUMNS}
        rows={notifications}
        selectedIds={deleteIds}
        onToggleSelect={handleToggleDelete}
        onRowClick={setSelectedNotification}
        selectHeaderLabel="Xóa"
        isLoading={isLoading}
        emptyText="Chưa có thông báo nào"
        styles={styles}
      />

      <button
        type="button"
        onClick={onDeleteNotifications}
        disabled={isLoading}
        className={styles.submitBtn}
      >
        Gửi
      </button>
    </div>
  );
}
