import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./ClassModal.module.css";

export function SearchableUserSelect({
  id,
  label,
  options = [],
  value,
  onChange,
  placeholder = "-- Chọn --",
  searchPlaceholder = "Tìm ID hoặc tên...",
  disabled = false,
  actions = null,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = useMemo(
    () => options.find((item) => String(item.id) === String(value)),
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter((item) => {
      const itemId = String(item.id ?? "").toLowerCase();
      const itemName = String(item.name ?? item.fullName ?? "").toLowerCase();
      return itemId.includes(normalized) || itemName.includes(normalized);
    });
  }, [options, query]);

  const handleSelect = (itemId) => {
    onChange(String(itemId));
    setOpen(false);
    setQuery("");
  };

  return (
    <div className={styles.modalField} ref={containerRef}>
      {label && <label htmlFor={id}>{label}</label>}

      <div className={styles.inlineAction}>
        <div className={styles.pickerWrapper}>
          <button
            id={id}
            type="button"
            className={styles.pickerTrigger}
            onClick={() => setOpen((prev) => !prev)}
            disabled={disabled}
            aria-expanded={open}
          >
            <span className={styles.pickerText}>
              {selectedOption
                ? `${selectedOption.id} - ${selectedOption.name ?? selectedOption.fullName ?? ""}`
                : placeholder}
            </span>
            <span aria-hidden="true">
              {open ? (
                <i className="fa-solid fa-square-caret-up"></i>
              ) : (
                <i className="fa-solid fa-square-caret-down"></i>
              )}
            </span>
          </button>

          {open && (
            <div className={styles.pickerMenu}>
              <div className={styles.pickerSearchRow}>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className={styles.pickerSearchInput}
                  autoFocus
                />
                {value && (
                  <button
                    type="button"
                    className={styles.pickerClearBtn}
                    onClick={() => handleSelect("")}
                  >
                    Xóa
                  </button>
                )}
              </div>

              <div className={styles.pickerList}>
                {filteredOptions.length > 0 ? (
                  filteredOptions.map((item) => {
                    const isSelected = String(item.id) === String(value);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`${styles.pickerOption} ${
                          isSelected ? styles.pickerOptionActive : ""
                        }`}
                        onClick={() => handleSelect(item.id)}
                      >
                        <span className={styles.pickerOptionId}>{item.id}</span>
                        <span className={styles.pickerOptionName}>
                          {item.name ?? item.fullName ?? ""}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className={styles.pickerEmpty}>
                    Không có kết quả phù hợp
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {actions}
      </div>
    </div>
  );
}
