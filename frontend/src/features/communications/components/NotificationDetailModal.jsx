import { useEffect, useState } from "react";
import styles from "./NotificationModal.module.css";
import { communicationApi } from "../../communications/api/communicationApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { EntityDetailModal } from "../../../shared/components/modal/EntityDetailModal";

export function NotificationDetailModal({ notification, onClose, hideAuthor }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [link, setLink] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    if (!notification) return;
    setTitle(notification.title ?? "");
    setContent(notification.content ?? "");
    setLink(notification.filePath ?? "");
    setErrorMsg("");
  }, [notification]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    const trimmedLink = link.trim();

    if (!trimmedTitle || !trimmedContent) {
      setErrorMsg("Tiêu đề và nội dung không được để trống!");
      return;
    }

    setIsSaving(true);
    try {
      const { message } = await communicationApi.updateNotification(
        notification.id,
        {
          title: trimmedTitle,
          content: trimmedContent,
          filePath: trimmedLink || null,
        },
      );
      setSuccessMsg(message || "Cập nhật thông báo thành công!");
    } catch (error) {
      setErrorMsg(error?.message || "Cập nhật thất bại, vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <EntityDetailModal
      isOpen={Boolean(notification)}
      title="Chi tiết thông báo"
      submitLabel="cập nhật"
      isSubmitting={isSaving}
      onClose={onClose}
      onSubmit={handleSubmit}
      styles={styles}
    >
      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-noti-id">id</label>
          <input
            id="modal-noti-id"
            type="text"
            value={notification?.id ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-noti-title">tiêu đề</label>
          <input
            id="modal-noti-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={styles.modalInput}
            autoFocus
          />
        </div>
      </div>

      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-noti-content">nội dung</label>
          <input
            id="modal-noti-content"
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={styles.modalInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-noti-link">đường dẫn</label>
          <input
            id="modal-noti-link"
            type="text"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            className={styles.modalInput}
          />
        </div>
      </div>

      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-noti-created">tạo lúc</label>
          <input
            id="modal-noti-created"
            type="text"
            value={notification?.createdAt ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        {!hideAuthor && (
          <div className={styles.modalField}>
            <label htmlFor="modal-noti-author">người tạo</label>
            <input
              id="modal-noti-author"
              type="text"
              value={notification?.actor?.id ?? ""}
              disabled
              className={styles.disabledInput}
            />
          </div>
        )}
      </div>

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />
    </EntityDetailModal>
  );
}
