import { useState, useEffect, useCallback } from "react";
import styles from "./MajorTab.module.css";
import { majorsApi } from "../api/majorsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { DataTable } from "../../../shared/components/table/DataTable";
import { SearchFilterBar } from "../../../shared/components/search/SearchFilterBar";

const MAJOR_COLUMNS = [
  { key: "id", header: "id" },
  { key: "name", header: "name" },
  {
    key: "stats",
    header: "Thống kê",
    render: (row) => <span className={styles.statsBadge}>{row.stats}</span>,
  },
];

const SEARCH_FIELDS = [
  { name: "id", label: "id" },
  { name: "name", label: "tên" },
];

export function ManageMajorTab({ selectedMajor, setSelectedMajor }) {
  const [searchValues, setSearchValues] = useState({ id: "", name: "" });
  const [displayMajors, setDisplayMajors] = useState([]);
  const [deleteMajors, setDeleteMajors] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const processData = (response) => {
    const list = Array.isArray(response?.data) ? response.data : [];

    return list.map((item) => {
      const numStu = item.students?.length ?? 0;
      const numLec = item.lecturers?.length ?? 0;
      const numCou = item.courses?.length ?? 0;

      return {
        ...item,
        stats: `${numStu}sv, ${numLec}gv, ${numCou}môn`,
      };
    });
  };

  const fetchMajors = useCallback(async (idVal = "", nameVal = "") => {
    const trimmedID = idVal.trim();
    const trimmedName = nameVal.trim();

    setIsLoading(true);
    setErrorMsg("");
    try {
      const result =
        trimmedID || trimmedName
          ? await majorsApi.search({ id: trimmedID, name: trimmedName })
          : await majorsApi.getAll();

      const formatted = processData(result);
      setDisplayMajors(formatted);

      const validIds = new Set(formatted.map((m) => m.id));
      setDeleteMajors((prev) => prev.filter((id) => validIds.has(id)));
    } catch (error) {
      setErrorMsg("Không thể tải danh sách chuyên ngành!");
    } finally {
      setIsLoading(false);
      setSearchValues({ id: "", name: "" });
    }
  }, []);

  useEffect(() => {
    if (!selectedMajor) fetchMajors();
  }, [selectedMajor, fetchMajors]);

  const handleSearchChange = (name, value) => {
    setSearchValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = () => {
    fetchMajors(searchValues.id, searchValues.name);
  };

  const handleToggleDelete = (id, checked) => {
    setDeleteMajors((prev) =>
      checked ? [...prev, id] : prev.filter((itemId) => itemId !== id),
    );
  };

  const onDeleteMajors = async () => {
    if (deleteMajors.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất một chuyên ngành để xóa!");
      return;
    }

    if (
      !window.confirm(
        `Bạn có chắc muốn xóa ${deleteMajors.length} chuyên ngành đã chọn?`,
      )
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const { message } = await majorsApi.deleteBulk({ ids: deleteMajors });

      setDisplayMajors((prev) =>
        prev.filter((item) => !deleteMajors.includes(item.id)),
      );
      setSuccessMsg(message || "Xóa chuyên ngành thành công!");
    } catch (error) {
      setErrorMsg("Xóa thất bại, vui lòng thử lại!");
    } finally {
      setIsLoading(false);
      setDeleteMajors([]);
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
        columns={MAJOR_COLUMNS}
        rows={displayMajors}
        selectedIds={deleteMajors}
        onToggleSelect={handleToggleDelete}
        onRowClick={setSelectedMajor}
        isLoading={isLoading}
        emptyText="Không tìm thấy chuyên ngành phù hợp"
        styles={styles}
      />

      <button
        type="button"
        onClick={onDeleteMajors}
        disabled={isLoading}
        className={styles.submitBtn}
      >
        Gửi
      </button>
    </div>
  );
}
