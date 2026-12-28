import { useState, useEffect, useCallback } from "react";
import styles from "./UserTab.module.css";
import { usersApi } from "../api/usersApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { DataTable } from "../../../shared/components/table/DataTable";
import { SearchFilterBar } from "../../../shared/components/search/SearchFilterBar";
import { authApi } from "../../auth/api/authApi";

const SEARCH_FIELDS = [
  { name: "id", label: "id" },
  { name: "name", label: "name" },
];

function isAccountLocked(user) {
  const status = user?.account?.status ?? user?.status;
  if (status === "LOCKED") return true;

  const lockedUntil = user?.account?.lockedUntil ?? user?.lockedUntil;
  if (!lockedUntil) return false;

  const untilMs = new Date(lockedUntil).getTime();
  return Number.isFinite(untilMs) && untilMs > Date.now();
}

export function ManageUserTab({ selectedUser, setSelectedUser }) {
  const [roleFilter, setRoleFilter] = useState("STUDENT"); // "STUDENT" | "LECTURER"
  const [searchValues, setSearchValues] = useState({ id: "", name: "" });
  const [users, setUsers] = useState([]);
  const [deleteIds, setDeleteIds] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const fetchUsers = useCallback(async (roleVal, idVal = "", nameVal = "") => {
    const trimmedId = idVal.trim();
    const trimmedName = nameVal.trim();
    const hasQuery = Boolean(trimmedId || trimmedName);

    setIsLoading(true);
    setErrorMsg("");
    try {
      let res;
      if (roleVal === "LECTURER") {
        res = hasQuery
          ? await usersApi.searchLecturers({ id: trimmedId, name: trimmedName })
          : await usersApi.getLecturers();
      } else {
        res = hasQuery
          ? await usersApi.searchStudents({ id: trimmedId, name: trimmedName })
          : await usersApi.getStudents();
      }

      const list = Array.isArray(res?.data) ? res.data : [];
      setUsers(list);

      const validIds = new Set(list.map((u) => u.id));
      setDeleteIds((prev) => prev.filter((id) => validIds.has(id)));
    } catch (error) {
      setErrorMsg("Không thể tải danh sách tài khoản!");
    } finally {
      setIsLoading(false);
      setSearchValues({ id: "", name: "" });
    }
  }, []);

  useEffect(() => {
    if (!selectedUser) {
      fetchUsers(roleFilter);
    }
  }, [selectedUser, roleFilter, fetchUsers]);

  const handleSearchChange = (name, value) => {
    setSearchValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSearch = () => {
    fetchUsers(roleFilter, searchValues.id, searchValues.name);
  };

  const handleToggleDelete = (id, checked) => {
    setDeleteIds((prev) =>
      checked ? [...prev, id] : prev.filter((itemId) => itemId !== id),
    );
  };

  const onDeleteUsers = async () => {
    if (deleteIds.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất một tài khoản để xóa!");
      return;
    }

    if (
      !window.confirm(
        `Bạn có chắc muốn xóa ${deleteIds.length} tài khoản đã chọn?`,
      )
    ) {
      return;
    }

    setIsLoading(true);
    try {
      const { message } = await authApi.deleteBulk({ ids: deleteIds });
      setUsers((prev) => prev.filter((item) => !deleteIds.includes(item.id)));
      setSuccessMsg(message || "Xóa tài khoản thành công!");
    } catch (error) {
      setErrorMsg(error?.message || "Xóa thất bại, vui lòng thử lại!");
    } finally {
      setIsLoading(false);
      setDeleteIds([]);
    }
  };

  const columns = [
    { key: "id", header: "id" },
    { key: "name", header: "name" },
    {
      key: "major",
      header: "ngành",
      render: (row) => <span>{row.major?.id ?? "-"}</span>,
    },
    {
      key: "online",
      header: "online",
      render: (row) => <span>{row.isOnline ? "Online" : "Offline"}</span>,
    },
    {
      key: "lock",
      header: "Trạng thái khóa",
      render: (row) => (
        <span>{isAccountLocked(row) ? "Đã khóa" : "Bình thường"}</span>
      ),
    },
  ];

  return (
    <div className={`${styles.tab} ${styles.manage}`}>
      <div className={styles.filterRow}>
        <select
          aria-label="Loại tài khoản"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className={styles.roleSelect}
          disabled={isLoading}
        >
          <option value="STUDENT">stud</option>
          <option value="LECTURER">lec</option>
        </select>

        <SearchFilterBar
          fields={SEARCH_FIELDS}
          values={searchValues}
          onChange={handleSearchChange}
          onSearch={handleSearch}
          disabled={isLoading}
          styles={styles}
        />
      </div>

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />

      <DataTable
        columns={columns}
        rows={users}
        selectedIds={deleteIds}
        onToggleSelect={handleToggleDelete}
        onRowClick={setSelectedUser}
        isLoading={isLoading}
        emptyText="Không tìm thấy tài khoản phù hợp"
        styles={styles}
      />

      <button
        type="button"
        onClick={onDeleteUsers}
        disabled={isLoading}
        className={styles.submitBtn}
      >
        Gửi
      </button>
    </div>
  );
}
