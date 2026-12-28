import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./NotificationTab.module.css";

export function RecipientMultiSelect({
  recipients = [],
  selectedIds = [],
  onChangeSelectedIds,
  roleFilters = null,
  loading = false,
  disabled = false,
  placeholder = "Chọn người nhận",
}) {
  const [open, setOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState("ALL");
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

  const filteredRecipients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipients.filter((user) => {
      if (roleFilters && roleFilter !== "ALL" && user.role !== roleFilter) {
        return false;
      }
      if (!q) return true;
      const id = String(user.id ?? "").toLowerCase();
      const name = String(user.name ?? user.fullName ?? "").toLowerCase();
      return id.includes(q) || name.includes(q);
    });
  }, [recipients, roleFilters, roleFilter, query]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const allFilteredSelected =
    filteredRecipients.length > 0 &&
    filteredRecipients.every((u) => selectedSet.has(u.id));

  const toggleOne = (id) => {
    onChangeSelectedIds(
      selectedSet.has(id)
        ? selectedIds.filter((item) => item !== id)
        : [...selectedIds, id],
    );
  };

  const toggleAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredIds = new Set(filteredRecipients.map((u) => u.id));
      onChangeSelectedIds(selectedIds.filter((id) => !filteredIds.has(id)));
    } else {
      const next = new Set(selectedIds);
      filteredRecipients.forEach((u) => next.add(u.id));
      onChangeSelectedIds(Array.from(next));
    }
  };

  const summary = useMemo(() => {
    if (selectedIds.length === 0) return placeholder;
    if (recipients.length > 0 && selectedIds.length === recipients.length) {
      return `Tất cả (${selectedIds.length})`;
    }
    return `Đã chọn ${selectedIds.length} người nhận`;
  }, [selectedIds.length, recipients.length, placeholder]);

  return (
    <div className={styles.multiSelect} ref={containerRef}>
      <button
        type="button"
        className={styles.multiSelectTrigger}
        onClick={() => setOpen((prev) => !prev)}
        disabled={disabled || loading}
        aria-expanded={open}
      >
        <span>{loading ? "Đang tải..." : summary}</span>
        <span aria-hidden="true">
          {open ? (
            <i className="fa-solid fa-square-caret-up" />
          ) : (
            <i className="fa-solid fa-square-caret-down" />
          )}
        </span>
      </button>

      {open && (
        <div className={styles.multiSelectMenu}>
          {roleFilters && (
            <div className={styles.roleTabs}>
              {roleFilters.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`${styles.roleTabBtn} ${
                    roleFilter === tab.key ? styles.roleTabActive : ""
                  }`}
                  onClick={() => setRoleFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          <div className={styles.multiSelectToolbar}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm ID hoặc tên"
              className={styles.filterInput}
            />
            <button
              type="button"
              className={styles.selectAllBtn}
              onClick={toggleAllFiltered}
            >
              {allFilteredSelected ? "Bỏ chọn" : "Chọn hết"}
            </button>
          </div>

          <div className={styles.multiSelectList}>
            {filteredRecipients.length > 0 ? (
              filteredRecipients.map((user) => (
                <label
                  key={`${user.role ?? "USER"}-${user.id}`}
                  className={styles.recipientOption}
                >
                  <div>
                    <input
                      type="checkbox"
                      checked={selectedSet.has(user.id)}
                      onChange={() => toggleOne(user.id)}
                    />
                    <span className={styles.recipientId}>{user.id}</span>
                    <span> - </span>
                    <span className={styles.recipientName}>
                      {user.name ?? user.fullName ?? ""}
                    </span>
                  </div>
                </label>
              ))
            ) : (
              <div className={styles.emptyRecipients}>
                Không có người nhận phù hợp
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
