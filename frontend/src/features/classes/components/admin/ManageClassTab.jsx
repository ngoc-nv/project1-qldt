import { useState, useEffect, useCallback } from "react";
import styles from "./ClassTab.module.css";
import { classesApi } from "../../api/classesApi";
import { useAutoClearMessage } from "../../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../../shared/components/feedback/StatusBanner";
import { DataTable } from "../../../../shared/components/table/DataTable";
import { SearchFilterBar } from "../../../../shared/components/search/SearchFilterBar";

const CLASS_COLUMNS = [
  { key: "id", header: "Mã lớp" },
  {
    key: "course",
    header: "Môn học",
    render: (row) => (
      <span className={styles.statsBadge}>{row.course?.id ?? "-"}</span>
    ),
  },
  {
    key: "classroom",
    header: "Phòng học",
    render: (row) => (
      <span className={styles.statsBadge}>{row.classroom?.id ?? "-"}</span>
    ),
  },
  {
    key: "enrolled",
    header: "Sinh viên đăng kí",
    render: (row) => (
      <span className={styles.statsBadge}>{row.students.length}</span>
    ),
  },
];

const SEARCH_FIELDS = [{ name: "id", label: "id" }];

export function ManageClassTab({ selectedClass, setSelectedClass }) {
  const [searchValues, setSearchValues] = useState({ id: "" });
  const [classes, setClasses] = useState([]);
  const [deleteIds, setDeleteIds] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const normalizeList = (list) =>
    list.map((item) => ({
      ...item,
      enrolledCount: item.students?.length,
    }));

  const fetchClasses = useCallback(async (idVal = "") => {
    const trimmedId = idVal.trim();
    setIsLoading(true);
    setErrorMsg("");
    try {
      let list = [];
      if (trimmedId) {
        const res = await classesApi.getById(trimmedId);
        const item = res?.data;
        list = Array.isArray(item) ? item : item ? [item] : [];
      } else {
        const res = await classesApi.getAll();
        list = Array.isArray(res?.data) ? res.data : [];
      }

      const formatted = normalizeList(list);
      setClasses(formatted);

      const validIds = new Set(formatted.map((c) => c.id));
      setDeleteIds((prev) => prev.filter((id) => validIds.has(id)));
    } catch (error) {
      setErrorMsg("Không thể tải danh sách lớp học!");
    } finally {
      setIsLoading(false);
      setSearchValues({ id: "" });
    }
  }, []);

  useEffect(() => {
    if (!selectedClass) fetchClasses();
  }, [selectedClass, fetchClasses]);

  const handleSearchChange = (name, value) => {
    setSearchValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = () => {
    fetchClasses(searchValues.id);
  };

  const handleToggleDelete = (id, checked) => {
    setDeleteIds((prev) =>
      checked ? [...prev, id] : prev.filter((itemId) => itemId !== id),
    );
  };

  const onDeleteClasses = async () => {
    if (deleteIds.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất một lớp học để xóa!");
      return;
    }
    if (!window.confirm(`Bạn có chắc muốn xóa ${deleteIds.length} lớp học?`)) {
      return;
    }

    setIsLoading(true);
    try {
      const { message } = await classesApi.deleteBulk({ ids: deleteIds });
      setClasses((prev) => prev.filter((item) => !deleteIds.includes(item.id)));
      setSuccessMsg(message || "Xóa lớp học thành công!");
    } catch (error) {
      setErrorMsg(error?.message || "Xóa thất bại, vui lòng thử lại!");
    } finally {
      setIsLoading(false);
      setDeleteIds([]);
    }
  };

  return (
    <div className={`${styles.tab} ${styles.manage}`}>
      <SearchFilterBar
        fields={SEARCH_FIELDS}
        values={searchValues}
        onChange={handleSearchChange}
        onSearch={handleSearch}
        disabled={isLoading}
        styles={styles}
      />

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      <DataTable
        columns={CLASS_COLUMNS}
        rows={classes}
        selectedIds={deleteIds}
        onToggleSelect={handleToggleDelete}
        onRowClick={setSelectedClass}
        isLoading={isLoading}
        emptyText="Không tìm thấy lớp học phù hợp"
        styles={styles}
      />

      <button
        type="button"
        onClick={onDeleteClasses}
        disabled={isLoading}
        className={styles.submitBtn}
      >
        Gửi
      </button>
    </div>
  );
}
