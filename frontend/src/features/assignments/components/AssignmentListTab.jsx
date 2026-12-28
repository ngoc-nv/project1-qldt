import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./Assignment.module.css";
import { DataTable } from "../../../shared/components/table/DataTable";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { assignmentsApi } from "../api/assignmentsApi";

const formatDateTime = (value) => {
  if (!value) return "-";
  const text = String(value).replace("T", " ");
  return text.length >= 16 ? text.slice(0, 16) : text;
};

export function AssignmentListTab({
  classItem,
  mode = "LECTURER",
  refreshKey = 0,
  onSelectAssignment,
  onUpdated,
}) {
  const isStudentMode = mode === "STUDENT";

  const [assignments, setAssignments] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedDeleteIds, setSelectedDeleteIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const fetchAssignments = useCallback(async () => {
    if (!classItem?.id || !assignmentsApi?.getByClass) {
      setAssignments([]);
      setSelectedId("");
      setSelectedDeleteIds([]);
      return;
    }

    setLoading(true);
    setErrorMsg("");
    try {
      const res = await assignmentsApi.getByClass(classItem.id);
      const list = Array.isArray(res?.data) ? res.data : [];
      setAssignments(list);

      if (isStudentMode) {
        setSelectedDeleteIds([]);
      } else {
        const idSet = new Set(list.map((item) => item.id));
        setSelectedDeleteIds((prev) => prev.filter((id) => idSet.has(id)));
      }

      if (list.length > 0) {
        setSelectedId((prev) =>
          list.some((item) => String(item.id) === String(prev))
            ? prev
            : String(list[0].id),
        );
      } else {
        setSelectedId("");
      }
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tải danh sách bài tập!");
    } finally {
      setLoading(false);
    }
  }, [classItem?.id, isStudentMode]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments, refreshKey]);

  const columns = useMemo(() => {
    const baseColumns = [
      {
        key: "title",
        header: "Tiêu đề",
        render: (asg) => (
          <span className={styles.cellBox}>{asg.title ?? ""}</span>
        ),
      },
      {
        key: "startTime",
        header: "Bắt đầu",
        render: (asg) => (
          <span className={styles.cellBox}>
            {formatDateTime(asg.startTime)}
          </span>
        ),
      },
      {
        key: "dueDate",
        header: "Kết thúc",
        render: (asg) => (
          <span className={styles.cellBox}>{formatDateTime(asg.dueTime)}</span>
        ),
      },
    ];

    if (isStudentMode) {
      return baseColumns;
    }

    return [
      {
        key: "id",
        header: "Mã",
        render: (asg) => <span className={styles.cellBox}>{asg.id}</span>,
      },
      ...baseColumns,
    ];
  }, [isStudentMode]);

  const handleToggleDelete = (assignmentId, checked) => {
    if (isStudentMode || submitting) return;
    setSelectedDeleteIds((prev) => {
      if (checked) {
        return prev.includes(assignmentId) ? prev : [...prev, assignmentId];
      }
      return prev.filter((id) => id !== assignmentId);
    });
  };

  const handleSubmit = async () => {
    if (isStudentMode) return;

    setErrorMsg("");
    setSuccessMsg("");

    if (selectedDeleteIds.length > 0) {
      setSubmitting(true);
      try {
        if (assignmentsApi?.deleteBulk) {
          const res = await assignmentsApi.deleteBulk({
            ids: selectedDeleteIds,
          });
          setSuccessMsg(res?.message || "Đã xóa bài tập đã chọn!");
        } else if (assignmentsApi?.remove) {
          await Promise.all(
            selectedDeleteIds.map((id) => assignmentsApi.remove(id)),
          );
          setSuccessMsg("Đã xóa bài tập đã chọn!");
        } else if (assignmentsApi?.delete) {
          await Promise.all(
            selectedDeleteIds.map((id) => assignmentsApi.delete(id)),
          );
          setSuccessMsg("Đã xóa bài tập đã chọn!");
        } else {
          setErrorMsg("Chưa cấu hình API xóa bài tập!");
          return;
        }
        setSelectedDeleteIds([]);
        await fetchAssignments();
        onUpdated?.();
      } catch (err) {
        setErrorMsg(err?.message || "Xóa bài tập thất bại!");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!selectedId || !assignmentsApi?.close) {
      setErrorMsg("Chọn bài tập cần xóa hoặc kiểm tra API gửi!");
      return;
    }

    setSubmitting(true);
    try {
      const res = await assignmentsApi.close(selectedId);
      setSuccessMsg(res?.message || "Đã gửi cập nhật bài tập!");
      await fetchAssignments();
      onUpdated?.();
    } catch (err) {
      setErrorMsg(err?.message || "Gửi cập nhật bài tập thất bại!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.formStack}>
      <DataTable
        columns={columns}
        rows={assignments}
        selectedIds={isStudentMode ? [] : selectedDeleteIds}
        onToggleSelect={isStudentMode ? undefined : handleToggleDelete}
        selectable={!isStudentMode}
        selectHeaderLabel="Xóa"
        isLoading={loading}
        emptyText="Chưa có bài tập nào"
        onRowClick={(asg) => {
          setSelectedId(String(asg.id));
          onSelectAssignment?.(asg);
        }}
        styles={styles}
      />

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      {!isStudentMode && (
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting}
          className={styles.endBtn}
        >
          {submitting ? "Đang gửi..." : "Gửi"}
        </button>
      )}
    </div>
  );
}
