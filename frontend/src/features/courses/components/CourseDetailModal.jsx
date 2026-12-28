import { useEffect, useRef, useState } from "react";
import styles from "./CourseModal.module.css";
import { coursesApi } from "../api/coursesApi";
import { majorsApi } from "../../majors/api/majorsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { EntityDetailModal } from "../../../shared/components/modal/EntityDetailModal";

export function CourseDetailModal({ course, onClose }) {
  const [name, setName] = useState("");
  const [credit, setCredit] = useState("");
  const [majorIds, setMajorIds] = useState([]);
  const [majorOptions, setMajorOptions] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const dropdownRef = useRef(null);

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    let active = true;
    majorsApi
      .getAll()
      .then((res) => {
        if (!active) return;
        const ids = Array.isArray(res?.data)
          ? res.data.map((m) => String(m?.id ?? m).trim()).filter(Boolean)
          : [];
        setMajorOptions([...new Set(ids)]);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (course) {
      setName(course.name ?? "");
      setCredit(String(course.credit ?? ""));
      const initialIds =
        typeof course.majors === "string" && course.majors.trim()
          ? course.majors
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
      setMajorIds([...new Set(initialIds)]);
      setErrorMsg("");
      setDropdownOpen(false);
    } else {
      setMajorIds([]);
      setDropdownOpen(false);
    }
  }, [course]);

  useEffect(() => {
    if (!dropdownOpen) return;

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  const toggleMajor = (majorId) => {
    const key = String(majorId);
    setMajorIds((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const options = [...new Set([...majorIds, ...majorOptions])];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericCredit = Number(credit);

    if (!trimmedName) {
      setErrorMsg("Tên môn học không được để trống!");
      return;
    }

    if (!Number.isInteger(numericCredit) || numericCredit <= 0) {
      setErrorMsg("Số tín chỉ phải là số nguyên lớn hơn 0!");
      return;
    }

    setIsSaving(true);
    try {
      const { message } = await coursesApi.update(course.id, {
        name: trimmedName,
        credit: numericCredit,
        majorIds: majorIds.length > 0 ? majorIds : null,
      });
      setSuccessMsg(message || "Cập nhật môn học thành công!");
      setDropdownOpen(false);
    } catch (error) {
      setErrorMsg("Cập nhật thất bại, vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <EntityDetailModal
      isOpen={Boolean(course)}
      title="Chi tiết môn học"
      submitLabel="cập nhật"
      isSubmitting={isSaving}
      onClose={onClose}
      onSubmit={handleSubmit}
      styles={styles}
    >
      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-course-id">id</label>
          <input
            id="modal-course-id"
            type="text"
            value={course?.id ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-course-name">tên</label>
          <input
            id="modal-course-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={styles.modalInput}
            autoFocus
          />
        </div>

        <div className={styles.modalField} ref={dropdownRef}>
          <span className={styles.label}>ngành</span>
          <div className={styles.multiSelect}>
            <div
              role="combobox"
              tabIndex={isSaving ? -1 : 0}
              aria-expanded={dropdownOpen}
              aria-haspopup="listbox"
              aria-disabled={isSaving}
              className={`${styles.modalInput} ${styles.multiTrigger}`}
              onClick={() => !isSaving && setDropdownOpen((open) => !open)}
              onKeyDown={(e) => {
                if (!isSaving && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  setDropdownOpen((open) => !open);
                }
              }}
            >
              {majorIds.length === 0 ? (
                <span className={styles.placeholder}>-- Chọn ngành --</span>
              ) : (
                <span className={styles.chips}>
                  {majorIds.map((majorId) => (
                    <span
                      key={majorId}
                      role="button"
                      tabIndex={0}
                      className={styles.chip}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMajor(majorId);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleMajor(majorId);
                        }
                      }}
                    >
                      {majorId} <i className="fa-solid fa-x"></i>
                    </span>
                  ))}
                </span>
              )}
              <span className={styles.caret} aria-hidden="true">
                <i
                  className={`fa-solid ${
                    dropdownOpen ? "fa-square-caret-up" : "fa-square-caret-down"
                  }`}
                ></i>
              </span>
            </div>

            {dropdownOpen && (
              <ul
                role="listbox"
                aria-multiselectable="true"
                className={styles.menu}
              >
                {options.length === 0 ? (
                  <li className={styles.emptyOption}>Không có ngành</li>
                ) : (
                  options.map((majorId) => {
                    const selected = majorIds.includes(majorId);
                    return (
                      <li
                        key={majorId}
                        role="option"
                        aria-selected={selected}
                        className={`${styles.option} ${selected ? styles.optionSelected : ""}`}
                        onClick={() => toggleMajor(majorId)}
                      >
                        <span>{majorId}</span>
                        <span className={styles.check}>
                          {selected ? (
                            <i className="fa-solid fa-check"></i>
                          ) : (
                            ""
                          )}
                        </span>
                      </li>
                    );
                  })
                )}
              </ul>
            )}
          </div>
        </div>
        <div className={styles.modalField}>
          <label htmlFor="modal-course-credit">tín</label>
          <input
            id="modal-course-credit"
            type="number"
            min="1"
            value={credit}
            onChange={(e) => setCredit(e.target.value)}
            className={styles.modalInput}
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
