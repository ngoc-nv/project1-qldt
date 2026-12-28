import { useState, useEffect, useRef } from "react";
import { coursesApi } from "../api/coursesApi";
import { majorsApi } from "../../majors/api/majorsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import styles from "./CourseTab.module.css";

export function CreateCourseTab() {
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [credit, setCredit] = useState("");
  const [majorIds, setMajorIds] = useState([]);
  const [majors, setMajors] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const dropdownRef = useRef(null);

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    const controller = new AbortController();

    majorsApi
      .getAll({ signal: controller.signal })
      .then((res) => {
        const list = Array.isArray(res?.data) ? res.data : [];
        setMajors(list);
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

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
    setMajorIds((prev) =>
      prev.includes(majorId)
        ? prev.filter((item) => item !== majorId)
        : [...prev, majorId],
    );
  };

  const selectedMajors = majors.filter((m) => majorIds.includes(m.id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedId = id.trim();
    const trimmedName = name.trim();
    const numericCredit = Number(credit);

    if (!trimmedId || !trimmedName || !credit.trim()) {
      setErrorMsg("Vui lòng nhập đầy đủ ID, tên môn học và số tín chỉ!");
      return;
    }

    if (!Number.isInteger(numericCredit) || numericCredit <= 0) {
      setErrorMsg("Số tín chỉ phải là số nguyên lớn hơn 0!");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        id: trimmedId,
        name: trimmedName,
        credit: numericCredit,
        majorIds: majorIds.length > 0 ? majorIds : null,
      };
      const { message } = await coursesApi.create(payload);

      setSuccessMsg(message || "Tạo môn học thành công!");
      setId("");
      setName("");
      setCredit("");
      setMajorIds([]);
      setDropdownOpen(false);
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tạo môn học. Vui lòng thử lại!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={`${styles.tab} ${styles.create}`} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor="course-id" className={styles.label}>
          id
        </label>
        <input
          id="course-id"
          type="text"
          value={id}
          onChange={(e) => setId(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="course-name" className={styles.label}>
          name
        </label>
        <input
          id="course-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={styles.input}
          disabled={submitting}
        />
      </div>

      <div className={styles.rowFields}>
        <div className={styles.field}>
          <label htmlFor="course-credit" className={styles.label}>
            credit
          </label>
          <input
            id="course-credit"
            type="number"
            min="1"
            value={credit}
            onChange={(e) => setCredit(e.target.value)}
            className={styles.input}
            disabled={submitting}
          />
        </div>

        <div className={styles.field} ref={dropdownRef}>
          <span className={styles.label}>chuyên ngành</span>

          <div className={styles.multiSelect}>
            <button
              type="button"
              className={`${styles.input} ${styles.multiTrigger}`}
              aria-expanded={dropdownOpen}
              aria-haspopup="listbox"
              disabled={submitting}
              onClick={() => setDropdownOpen((open) => !open)}
            >
              {selectedMajors.length === 0 ? (
                <span>-- Chọn chuyên ngành --</span>
              ) : (
                <span className={styles.chips}>
                  {selectedMajors.map((m) => (
                    <span
                      key={m.id}
                      className={styles.chip}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMajor(m.id);
                      }}
                    >
                      {m.id} <i className="fa-solid fa-x"></i>
                    </span>
                  ))}
                </span>
              )}
              <span className={styles.caret} aria-hidden="true">
                {!dropdownOpen && (
                  <i className="fa-solid fa-square-caret-down"></i>
                )}
                {dropdownOpen && (
                  <i className="fa-solid fa-square-caret-up"></i>
                )}
              </span>
            </button>

            {dropdownOpen && (
              <ul
                role="listbox"
                aria-multiselectable="true"
                className={styles.menu}
              >
                {majors.length === 0 ? (
                  <li className={styles.emptyOption}>Không có chuyên ngành</li>
                ) : (
                  majors.map((m) => {
                    const selected = majorIds.includes(m.id);
                    return (
                      <li
                        key={m.id}
                        role="option"
                        aria-selected={selected}
                        className={`${styles.option} ${selected ? styles.optionSelected : ""}`}
                        onClick={() => toggleMajor(m.id)}
                      >
                        <span>{m.id}</span>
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
      </div>

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      <button type="submit" className={styles.submitBtn} disabled={submitting}>
        Gửi
      </button>
    </form>
  );
}
