import { useEffect, useState } from "react";
import styles from "./ClassroomModal.module.css";
import { classroomsApi } from "../api/classroomsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { EntityDetailModal } from "../../../shared/components/modal/EntityDetailModal";

export function ClassroomDetailModal({ classroom, onClose }) {
  const [capacity, setCapacity] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    if (classroom) {
      setCapacity(String(classroom.capacity ?? ""));
      setErrorMsg("");
    }
  }, [classroom]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericCapacity = Number(capacity);
    if (
      !capacity.trim() ||
      !Number.isFinite(numericCapacity) ||
      numericCapacity <= 0
    ) {
      setErrorMsg("Sức chứa phải là số lớn hơn 0!");
      return;
    }

    setIsSaving(true);
    try {
      const { message } = await classroomsApi.update(classroom.id, {
        capacity: numericCapacity,
      });
      setSuccessMsg(message || "Cập nhật phòng học thành công!");
    } catch (error) {
      setErrorMsg("Cập nhật thất bại, vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <EntityDetailModal
      isOpen={Boolean(classroom)}
      title="Chi tiết phòng học"
      submitLabel="cập nhật"
      isSubmitting={isSaving}
      onClose={onClose}
      onSubmit={handleSubmit}
      styles={styles}
    >
      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-classroom-id">id</label>
          <input
            id="modal-classroom-id"
            type="text"
            value={classroom?.id ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-classroom-capacity">sức chứa</label>
          <input
            id="modal-classroom-capacity"
            type="number"
            min="1"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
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
