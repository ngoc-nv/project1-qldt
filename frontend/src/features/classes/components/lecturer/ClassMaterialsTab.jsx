import { useCallback, useEffect, useMemo, useState } from "react";
import { coursesApi } from "../../../courses/api/coursesApi";
import { useAutoClearMessage } from "../../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../../shared/components/feedback/StatusBanner";

const isSafeHref = (value) => {
  if (!value) return false;
  try {
    const parsed = new URL(value, window.location.origin);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export function ClassMaterialsTab({ classItem, styles, mode = "LECTURER" }) {
  const isStudentMode = mode === "STUDENT";
  const courseId = classItem?.course?.id;

  const [items, setItems] = useState([]);
  const [initialIds, setInitialIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const loadMaterials = useCallback(async () => {
    if (!courseId) {
      setItems([]);
      setInitialIds([]);
      return;
    }

    setLoading(true);
    setErrorMsg("");
    try {
      const { data } = await coursesApi.getMaterials(courseId);
      const list = Array.isArray(data) ? data : [];
      setInitialIds(list.map((m) => m.id));
      setItems(list);
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tải tài liệu!");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  // Mảng ánh xạ vị trí Link1, Link2, ... sang URL thật để hiển thị và mở liên kết
  const materialLinks = useMemo(
    () =>
      items.map((row, idx) => {
        const href = (row.filePath ?? "").trim();
        return {
          key: row.id ?? `mat-${idx}`,
          label: `Link${idx + 1}`,
          href,
          safe: isSafeHref(href),
          title: row.title || "-",
        };
      }),
    [items],
  );

  const handleFieldChange = (index, field, value) => {
    if (isStudentMode) return;
    setItems((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  };

  const handleAddRow = () => {
    if (isStudentMode) return;
    setItems((prev) => [...prev, { id: null, title: "", filePath: "" }]);
  };

  const handleRemoveRow = (index) => {
    if (isStudentMode) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isStudentMode) return;

    setErrorMsg("");
    setSuccessMsg("");

    const normalized = items
      .map((row) => ({
        id: row.id,
        title: (row.title ?? "").trim(),
        filePath: (row.filePath ?? "").trim(),
      }))
      .filter((row) => row.title || row.filePath);

    if (normalized.some((row) => !row.title || !row.filePath)) {
      setErrorMsg("Mỗi tài liệu cần có đủ cả tiêu đề và đường dẫn.");
      return;
    }

    const currentIds = new Set(normalized.map((r) => r.id).filter(Boolean));
    const removedIds = initialIds.filter((id) => !currentIds.has(id));

    setSaving(true);
    try {
      const tasks = [
        removedIds.length > 0 &&
          coursesApi.deleteMaterials(courseId, { ids: removedIds }),
        ...normalized.map((row) =>
          row.id
            ? coursesApi.updateMaterial(courseId, {
                id: row.id,
                title: row.title,
                filePath: row.filePath,
              })
            : coursesApi.addMaterial(courseId, {
                title: row.title,
                filePath: row.filePath,
              }),
        ),
      ].filter(Boolean);

      await Promise.all(tasks);
      await loadMaterials();
      setSuccessMsg("Cập nhật tài liệu học tập thành công!");
    } catch (err) {
      setErrorMsg(err?.message || "Lưu tài liệu thất bại, vui lòng thử lại!");
    } finally {
      setSaving(false);
    }
  };

  if (isStudentMode) {
    return (
      <div className={styles.materialsBoard}>
        <div className={styles.materialsColHeader}>
          <span className={styles.colTitle}>Tiêu đề</span>
          <span className={styles.colTitle}>Đường dẫn</span>
        </div>

        <StatusBanner
          errorMsg={errorMsg}
          successMsg={successMsg}
          errorClass={styles.errorBox}
          successClass={styles.successBox}
        />

        {loading ? (
          <div className={styles.emptyState}>Đang tải tài liệu...</div>
        ) : materialLinks.length === 0 ? (
          <div className={styles.emptyState}>Chưa có tài liệu học tập.</div>
        ) : (
          <div className={styles.materialsRows}>
            {materialLinks.map((linkItem) => (
              <div key={linkItem.key} className={styles.materialRow}>
                <span className={styles.materialInput}>{linkItem.title}</span>
                {linkItem.safe ? (
                  <a
                    href={linkItem.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.materialInput}
                    title={linkItem.href}
                  >
                    {linkItem.label}
                  </a>
                ) : (
                  <span
                    className={styles.materialInput}
                    title={linkItem.href || "Không có đường dẫn"}
                  >
                    {linkItem.href ? "Liên kết không hợp lệ" : "-"}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <form className={styles.materialsBoard} onSubmit={handleSubmit}>
      <div className={styles.materialsColHeader}>
        <span className={styles.colTitle}>Tiêu đề</span>
        <span className={styles.colTitle}>Đường dẫn</span>
        <span aria-hidden="true" />
      </div>

      {loading ? (
        <div className={styles.emptyState}>Đang tải tài liệu...</div>
      ) : (
        <div className={styles.materialsRows}>
          {items.map((row, idx) => (
            <div key={row.id ?? `new-${idx}`} className={styles.materialRow}>
              <input
                type="text"
                aria-label={`Tiêu đề tài liệu ${idx + 1}`}
                placeholder="Nhập tiêu đề"
                value={row.title}
                onChange={(e) =>
                  handleFieldChange(idx, "title", e.target.value)
                }
                className={styles.materialInput}
                disabled={saving}
              />

              <input
                type="text"
                aria-label={`Đường dẫn tài liệu ${idx + 1}`}
                placeholder="Nhập đường dẫn"
                value={row.filePath}
                onChange={(e) =>
                  handleFieldChange(idx, "filePath", e.target.value)
                }
                className={styles.materialInput}
                disabled={saving}
              />

              <button
                type="button"
                onClick={() => handleRemoveRow(idx)}
                className={styles.removeRowBtn}
                disabled={saving}
                aria-label={`Xóa tài liệu dòng ${idx + 1}`}
                title="Xóa dòng"
              >
                X
              </button>
            </div>
          ))}
        </div>
      )}

      <div className={styles.materialsActions}>
        <button
          type="button"
          onClick={handleAddRow}
          className={styles.addRowBtn}
          disabled={saving || loading}
        >
          + Thêm
        </button>
      </div>

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      <button
        type="submit"
        className={styles.submitBtn}
        disabled={saving || loading}
      >
        Cập nhật
      </button>
    </form>
  );
}
