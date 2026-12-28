import { useCallback, useEffect, useMemo, useState } from "react";
import { communicationApi } from "../../../features/communications/api/communicationApi";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import styles from "./NotificationsModal.module.css";

const normalizeList = (res) => {
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data?.content)) return res.data.content;
  return [];
};

const getReceiverStatus = (item) =>
  String(item?.receiver?.status ?? "").toUpperCase();

const isUnread = (item) => {
  const status = getReceiverStatus(item);
  return status === "UNREAD" || status === "NEW";
};

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const text = String(value).replace("T", " ");
    return text.length >= 16 ? text.slice(0, 16) : text;
  }

  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(
    parts.filter((p) => p.type !== "literal").map((p) => [p.type, p.value]),
  );

  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}`;
};

const isSafeHref = (href) => {
  if (!href || typeof href !== "string") return false;
  const trimmed = href.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
};

export function NotificationsModal({ isOpen, onClose }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await communicationApi.getReceivedNotifications();
      setNotifications(normalizeList(res));
    } catch (err) {
      setNotifications([]);
      setErrorMsg(err?.message || "Không thể tải danh sách thông báo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    loadNotifications();
  }, [isOpen, loadNotifications]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => isUnread(item)).length,
    [notifications],
  );

  const handleMarkAsRead = async (item, idx) => {
    const notif = item?.notification ?? {};
    const targetId =
      notif?.id ?? item?.notificationId ?? item?.receiver?.id ?? item?.id;
    const rowKey = targetId ?? idx;

    if (!targetId || updatingId === rowKey || !isUnread(item)) return;

    setUpdatingId(rowKey);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await communicationApi.updateNotificationStatus(targetId, {
        status: "READ",
      });
      setNotifications((prev) =>
        prev.map((n, i) => {
          const nKey = n?.notification?.id ?? i;
          if (nKey !== rowKey) return n;
          return {
            ...n,
            receiver: { ...(n?.receiver ?? {}), status: "READ" },
          };
        }),
      );
      setSuccessMsg("Đã đánh dấu đã đọc.");
    } catch (err) {
      setErrorMsg(err?.message || "Cập nhật trạng thái thông báo thất bại.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách thông báo"
      onClick={onClose}
    >
      <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleGroup}>
            <h2 className={styles.modalTitleText}>Thông báo</h2>
            <span className={styles.unreadBadge}>{unreadCount} chưa đọc</span>
          </div>
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            aria-label="Đóng thông báo"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <StatusBanner
          errorMsg={errorMsg}
          successMsg={successMsg}
          errorClass={styles.errorBox}
          successClass={styles.successBox}
        />

        <div className={styles.notifList}>
          {loading ? (
            <div className={styles.notifEmpty}>Đang tải thông báo...</div>
          ) : notifications.length === 0 ? (
            <div className={styles.notifEmpty}>Không có thông báo nào.</div>
          ) : (
            notifications.map((item, idx) => {
              const notif = item?.notification ?? {};
              const unread = isUnread(item);
              const title =
                notif?.title ?? `Thông báo #${notif?.id ?? idx + 1}`;
              const content = notif?.content ?? "";
              const filePath = notif?.filePath ?? "";
              const timeText = formatTime(notif?.createdAt);
              const rowKey =
                notif?.id ??
                item?.notificationId ??
                item?.receiver?.id ??
                item?.id ??
                idx;

              return (
                <div
                  key={rowKey}
                  className={`${styles.notifItem} ${
                    unread ? styles.notifUnread : ""
                  }`}
                >
                  <div className={styles.notifTop}>
                    <span className={styles.notifTitle}>{title}</span>
                    {timeText && (
                      <span className={styles.notifTime}>{timeText}</span>
                    )}
                  </div>
                  {content && <p className={styles.notifBody}>{content}</p>}
                  {filePath && (
                    <div className={styles.notifAttachment}>
                      {isSafeHref(filePath) ? (
                        <a
                          href={filePath}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.notifLink}
                        >
                          {filePath}
                        </a>
                      ) : (
                        <span className={styles.notifLink}>{filePath}</span>
                      )}
                    </div>
                  )}
                  <div className={styles.notifActions}>
                    {unread ? (
                      <button
                        type="button"
                        className={styles.markReadBtn}
                        disabled={updatingId === rowKey}
                        onClick={() => handleMarkAsRead(item, rowKey)}
                      >
                        {updatingId === rowKey
                          ? "Đang cập nhật..."
                          : "Đánh dấu đã đọc"}
                      </button>
                    ) : (
                      <span className={styles.readTag}>Đã đọc</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
