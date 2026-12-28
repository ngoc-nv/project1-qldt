import { useEffect } from "react";

export function EntityDetailModal({
  isOpen,
  title,
  submitLabel = "Cập nhật",
  isSubmitting = false,
  onClose,
  onSubmit,
  children,
  styles,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={styles.closeModalBtn}
          onClick={onClose}
          aria-label="Đóng modal"
        >
          <i className="fa-solid fa-xmark" />
        </button>

        <div className={styles.modalHeader}>{title}</div>

        <form onSubmit={onSubmit} className={styles.modalForm}>
          {children}
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={isSubmitting}
          >
            {submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}
