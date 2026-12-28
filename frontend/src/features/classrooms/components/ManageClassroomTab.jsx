import { useState, useEffect, useCallback } from "react";
import styles from "./ClassroomTab.module.css";
import { classroomsApi } from "../api/classroomsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { DataTable } from "../../../shared/components/table/DataTable";
import { SearchFilterBar } from "../../../shared/components/search/SearchFilterBar";

const CLASSROOM_COLUMNS = [
  { key: "id", header: "id" },
  { key: "capacity", header: "sc" },
  {
    key: "stats",
    header: "thống kê",
    render: (row) => <span className={styles.statsBadge}>{row.stats}</span>,
  },
];

const SEARCH_FIELDS = [
  { name: "id", label: "id" },
  { name: "minCapacity", label: "sc", type: "number" },
];

export function ManageClassroomTab({
  selectedClassroom,
  setSelectedClassroom,
}) {
  const [searchValues, setSearchValues] = useState({ id: "", minCapacity: "" });
  const [displayClassrooms, setDisplayClassrooms] = useState([]);
  const [deleteClassrooms, setDeleteClassrooms] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const processData = (response) => {
    const list = Array.isArray(response?.data) ? response.data : [];

    return list.map((item) => {
      const numClasses = item.classes?.length ?? item.classCount ?? 0;
      const capacity = item.capacity ?? item.sc ?? "";

      return {
        ...item,
        capacity,
        stats: item.stats ?? `${numClasses} lớp`,
      };
    });
  };

  const fetchClassrooms = useCallback(async (idVal = "", capacityVal = "") => {
    const trimmedId = idVal.trim();
    const trimmedCapacity = String(capacityVal).trim();

    setIsLoading(true);
    setErrorMsg("");
    try {
      const result =
        trimmedId || trimmedCapacity
          ? await classroomsApi.search({
              id: trimmedId,
              minCapacity: trimmedCapacity,
            })
          : await classroomsApi.getAll();

      const formatted = processData(result);
      setDisplayClassrooms(formatted);

      const validIds = new Set(formatted.map((c) => c.id));
      setDeleteClassrooms((prev) => prev.filter((id) => validIds.has(id)));
    } catch (error) {
      setErrorMsg("Không thể tải danh sách phòng học!");
    } finally {
      setIsLoading(false);
      setSearchValues({ id: "", minCapacity: "" });
    }
  }, []);

  useEffect(() => {
    if (!selectedClassroom) fetchClassrooms();
  }, [selectedClassroom, fetchClassrooms]);

  const handleSearchChange = (name, value) => {
    setSearchValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = () => {
    fetchClassrooms(searchValues.id, searchValues.minCapacity);
  };

  const handleToggleDelete = (id, checked) => {
    setDeleteClassrooms((prev) =>
      checked ? [...prev, id] : prev.filter((itemId) => itemId !== id),
    );
  };

  const onDeleteClassrooms = async () => {
    if (deleteClassrooms.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất một phòng học để xóa!");
      return;
    }

    if (
      !window.confirm(
        `Bạn có chắc muốn xóa ${deleteClassrooms.length} phòng học đã chọn?`,
      )
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const { message } = await classroomsApi.deleteBulk({
        ids: deleteClassrooms,
      });

      setDisplayClassrooms((prev) =>
        prev.filter((item) => !deleteClassrooms.includes(item.id)),
      );
      setSuccessMsg(message || "Xóa phòng học thành công!");
    } catch (error) {
      setErrorMsg("Xóa thất bại, vui lòng thử lại!");
    } finally {
      setIsLoading(false);
      setDeleteClassrooms([]);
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
        columns={CLASSROOM_COLUMNS}
        rows={displayClassrooms}
        selectedIds={deleteClassrooms}
        onToggleSelect={handleToggleDelete}
        onRowClick={setSelectedClassroom}
        isLoading={isLoading}
        emptyText="Không tìm thấy phòng học phù hợp"
        styles={styles}
      />

      <button
        type="button"
        onClick={onDeleteClassrooms}
        disabled={isLoading}
        className={styles.submitBtn}
      >
        Gửi
      </button>
    </div>
  );
}
