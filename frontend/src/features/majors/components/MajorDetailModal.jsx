import { useEffect, useState } from "react";
import styles from "./MajorModal.module.css";
import { majorsApi } from "../api/majorsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { EntityDetailModal } from "../../../shared/components/modal/EntityDetailModal";

export function MajorDetailModal({ major, onClose }) {
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    if (major) {
      setName(major.name ?? "");
      setErrorMsg("");
    }
  }, [major]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg("Tên chuyên ngành không được để trống!");
      return;
    }

    setIsSaving(true);
    try {
      const { message } = await majorsApi.update(major.id, { name: trimmed });
      setSuccessMsg(message || "Cập nhật chuyên ngành thành công!");
    } catch (error) {
      setErrorMsg("Cập nhật thất bại, vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <EntityDetailModal
      isOpen={Boolean(major)}
      title="Chi tiết chuyên ngành"
      submitLabel="Cập nhật"
      isSubmitting={isSaving}
      onClose={onClose}
      onSubmit={handleSubmit}
      styles={styles}
    >
      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-major-id">id</label>
          <input
            id="modal-major-id"
            type="text"
            value={major?.id ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-major-name">name</label>
          <input
            id="modal-major-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={styles.modalInput}
            autoFocus
          />
        </div>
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
