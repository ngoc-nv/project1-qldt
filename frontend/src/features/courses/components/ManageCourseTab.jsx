import { useState, useEffect, useCallback } from "react";
import styles from "./CourseTab.module.css";
import { coursesApi } from "../api/coursesApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { DataTable } from "../../../shared/components/table/DataTable";
import { SearchFilterBar } from "../../../shared/components/search/SearchFilterBar";

const COURSE_COLUMNS = [
  { key: "id", header: "id" },
  { key: "name", header: "name" },
  { key: "credit", header: "số tín" },
  { key: "majors", header: "ngành" },
  {
    key: "stats",
    header: "thống kê",
    render: (row) => <span className={styles.statsBadge}>{row.stats}</span>,
  },
];

const SEARCH_FIELDS = [
  { name: "id", label: "id" },
  { name: "name", label: "name" },
];

export function ManageCourseTab({ selectedCourse, setSelectedCourse }) {
  const [searchValues, setSearchValues] = useState({ id: "", name: "" });
  const [displayCourses, setDisplayCourses] = useState([]);
  const [deleteCourses, setDeleteCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const processData = (response) => {
    const list = Array.isArray(response?.data) ? response.data : [];
    return list.map((item) => {
      const numClasses = item.classes?.length;
      const rawMajors = Array.isArray(item.majors) ? item.majors : [];
      const majorIds = rawMajors.map((major) => major.id);
      return {
        ...item,
        stats: item.stats ?? `${numClasses} lớp`,
        majors: majorIds.join(","),
      };
    });
  };

  const fetchCourses = useCallback(async (idVal = "", nameVal = "") => {
    const trimmedId = idVal.trim();
    const trimmedName = nameVal.trim();

    setIsLoading(true);
    setErrorMsg("");
    try {
      const result =
        trimmedId || trimmedName
          ? await coursesApi.search({ id: trimmedId, name: trimmedName })
          : await coursesApi.getAll();

      const formatted = processData(result);
      setDisplayCourses(formatted);

      const validIds = new Set(formatted.map((c) => c.id));
      setDeleteCourses((prev) => prev.filter((id) => validIds.has(id)));
    } catch (error) {
      setErrorMsg("Không thể tải danh sách môn học!");
    } finally {
      setIsLoading(false);
      setSearchValues({ id: "", name: "" });
    }
  }, []);

  useEffect(() => {
    if (!selectedCourse) fetchCourses();
  }, [selectedCourse, fetchCourses]);

  const handleSearchChange = (name, value) => {
    setSearchValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = () => {
    fetchCourses(searchValues.id, searchValues.name);
  };

  const handleToggleDelete = (id, checked) => {
    setDeleteCourses((prev) =>
      checked ? [...prev, id] : prev.filter((itemId) => itemId !== id),
    );
  };

  const onDeleteCourses = async () => {
    if (deleteCourses.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất một môn học để xóa!");
      return;
    }

    if (
      !window.confirm(
        `Bạn có chắc muốn xóa ${deleteCourses.length} môn học đã chọn?`,
      )
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const { message } = await coursesApi.deleteBulk(deleteCourses);

      setDisplayCourses((prev) =>
        prev.filter((item) => !deleteCourses.includes(item.id)),
      );
      setSuccessMsg(message || "Xóa môn học thành công!");
    } catch (error) {
      setErrorMsg("Xóa thất bại, vui lòng thử lại!");
    } finally {
      setIsLoading(false);
      setDeleteCourses([]);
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
        columns={COURSE_COLUMNS}
        rows={displayCourses}
        selectedIds={deleteCourses}
        onToggleSelect={handleToggleDelete}
        onRowClick={setSelectedCourse}
        isLoading={isLoading}
        emptyText="Không tìm thấy môn học phù hợp"
        styles={styles}
      />

      <button
        type="button"
        onClick={onDeleteCourses}
        disabled={isLoading}
        className={styles.submitBtn}
      >
        Gửi
      </button>
    </div>
  );
}
