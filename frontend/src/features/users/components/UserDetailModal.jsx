import { useEffect, useState } from "react";
import styles from "./UserModal.module.css";
import { usersApi } from "../api/usersApi";
import { authApi } from "../../auth/api/authApi";
import { majorsApi } from "../../majors/api/majorsApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { EntityDetailModal } from "../../../shared/components/modal/EntityDetailModal";

function getAccountId(user) {
  return user?.account?.id ?? user?.accountId ?? user?.id;
}

export function UserDetailModal({ user, onClose, onUserUpdated }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("STUDENT");
  const [majorId, setMajorId] = useState("");
  const [lockMode, setLockMode] = useState("PERMANENT"); // "PERMANENT" | "TEMPORARY"
  const [lockMinutes, setLockMinutes] = useState("30");
  const [accountStatus, setAccountStatus] = useState("ACTIVE");
  const [lockedUntil, setLockedUntil] = useState(null);
  const [majors, setMajors] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocking, setIsLocking] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  useEffect(() => {
    let active = true;
    majorsApi
      .getAll()
      .then((res) => {
        if (!active) return;
        setMajors(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name ?? "");
      setEmail(user.account?.email ?? "");
      setRole(user.role ?? "STUDENT");
      setMajorId(user.major?.id ?? "");
      setAccountStatus(user.account?.status ?? user.status ?? "ACTIVE");
      setLockedUntil(user.account?.lockedUntil ?? user.lockedUntil ?? null);
      setLockMode("PERMANENT");
      setLockMinutes("30");
      setErrorMsg("");
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail) {
      setErrorMsg("Tên và email không được để trống!");
      return;
    }

    setIsSaving(true);
    try {
      const { message } = await usersApi.update(user.id, {
        name: trimmedName,
        email: trimmedEmail,
        role,
        majorId: majorId || null,
      });
      setSuccessMsg(message || "Cập nhật tài khoản thành công!");
      onUserUpdated?.();
    } catch (error) {
      setErrorMsg(error?.message || "Cập nhật thất bại, vui lòng thử lại!");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLock = async () => {
    const accountId = getAccountId(user);
    if (!accountId) {
      setErrorMsg("Không xác định được mã tài khoản!");
      return;
    }

    setIsLocking(true);
    setErrorMsg("");
    try {
      if (lockMode === "TEMPORARY") {
        const mins = Number(lockMinutes);
        if (!Number.isFinite(mins) || mins <= 0) {
          setErrorMsg("Số phút khóa tạm thời phải lớn hơn 0!");
          return;
        }
        const res = await authApi.lockTemporary(accountId, mins);
        const until = new Date(Date.now() + mins * 60_000).toISOString();
        setLockedUntil(until);
        setSuccessMsg(res?.message || `Đã khóa tạm thời ${mins} phút!`);
      } else {
        const res = await authApi.lockAccount(accountId);
        setAccountStatus("LOCKED");
        setLockedUntil(null);
        setSuccessMsg(res?.message || "Đã khóa tài khoản!");
      }
      onUserUpdated?.();
    } catch (error) {
      setErrorMsg(error?.message || "Khóa tài khoản thất bại!");
    } finally {
      setIsLocking(false);
    }
  };

  const handleUnlock = async () => {
    const accountId = getAccountId(user);
    if (!accountId) {
      setErrorMsg("Không xác định được mã tài khoản!");
      return;
    }

    setIsLocking(true);
    setErrorMsg("");
    try {
      const res = await authApi.unlockAccount(accountId);
      setAccountStatus("ACTIVE");
      setLockedUntil(null);
      setSuccessMsg(res?.message || "Đã mở khóa tài khoản!");
      onUserUpdated?.();
    } catch (error) {
      setErrorMsg(error?.message || "Mở khóa tài khoản thất bại!");
    } finally {
      setIsLocking(false);
    }
  };

  const isTempLocked =
    lockedUntil && new Date(lockedUntil).getTime() > Date.now();
  const isLocked = accountStatus === "LOCKED" || isTempLocked;

  return (
    <EntityDetailModal
      isOpen={Boolean(user)}
      title="Chi tiết tài khoản"
      submitLabel="cập nhật"
      isSubmitting={isSaving || isLocking}
      onClose={onClose}
      onSubmit={handleSubmit}
      styles={styles}
    >
      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-user-id">id</label>
          <input
            id="modal-user-id"
            type="text"
            value={user?.id ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-user-email">email</label>
          <input
            id="modal-user-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={styles.modalInput}
          />
        </div>
      </div>

      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-user-role">role</label>
          <input
            id="modal-user-role"
            type="text"
            value={user?.role ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-user-name">name</label>
          <input
            id="modal-user-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={styles.modalInput}
            autoFocus
          />
        </div>
      </div>

      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-user-major">ngành</label>
          <select
            id="modal-user-major"
            value={majorId}
            onChange={(e) => setMajorId(e.target.value)}
            className={styles.modalInput}
          >
            <option value="">-- Chọn ngành --</option>
            {majors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.modalField}>
          <label>trạng thái khóa</label>
          <input
            type="text"
            value={
              accountStatus === "LOCKED"
                ? "Khóa vĩnh viễn"
                : isTempLocked
                  ? `Khóa tạm đến ${new Date(lockedUntil).toLocaleString("vi-VN")}`
                  : "Bình thường"
            }
            disabled
            className={styles.disabledInput}
          />
        </div>
      </div>

      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-lock-mode">hình thức khóa</label>
          <select
            id="modal-lock-mode"
            value={lockMode}
            onChange={(e) => setLockMode(e.target.value)}
            className={styles.modalInput}
            disabled={isLocking}
          >
            <option value="PERMANENT">Khóa thô</option>
            <option value="TEMPORARY">Khóa tạm thời</option>
          </select>
        </div>

        {lockMode === "TEMPORARY" && (
          <div className={styles.modalField}>
            <label htmlFor="modal-lock-minutes">số phút khóa</label>
            <input
              id="modal-lock-minutes"
              type="number"
              min="1"
              value={lockMinutes}
              onChange={(e) => setLockMinutes(e.target.value)}
              className={styles.modalInput}
              disabled={isLocking}
            />
          </div>
        )}
      </div>

      <div className={styles.modalRow}>
        <button
          type="button"
          onClick={handleLock}
          disabled={isLocking || isSaving}
          className={styles.lockBtn}
        >
          {lockMode === "TEMPORARY" ? "Khóa tạm thời" : "Khóa tài khoản"}
        </button>

        {isLocked && (
          <button
            type="button"
            onClick={handleUnlock}
            disabled={isLocking || isSaving}
            className={styles.unlockBtn}
          >
            Mở khóa
          </button>
        )}
      </div>

      <div className={styles.modalRow}>
        <div className={styles.modalField}>
          <label htmlFor="modal-user-created">tạo lúc</label>
          <input
            id="modal-user-created"
            type="text"
            value={user?.account?.createdAt ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>

        <div className={styles.modalField}>
          <label htmlFor="modal-user-login">lần đăng nhập cuối</label>
          <input
            id="modal-user-login"
            type="text"
            value={user?.account?.lastLoginAt ?? ""}
            disabled
            className={styles.disabledInput}
          />
        </div>
      </div>

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />
    </EntityDetailModal>
  );
}
