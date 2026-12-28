import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./AbsenceRequest.module.css";
import { DataTable } from "../../../shared/components/table/DataTable";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { communicationApi } from "../api/communicationApi";
import { useAuth } from "../../../core/auth/AuthContext";

const STATUS_LABELS = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Đã từ chối",
};

const getRequestStudentId = (req) =>
  req?.student?.id ?? req?.studentId ?? req?.userId ?? null;

export function AbsenceRequestListTab({
  classItem,
  mode = "LECTURER",
  refreshKey = 0,
}) {
  const isStudentMode = mode === "STUDENT";

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const { user } = useAuth();

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const fetchRequests = useCallback(async () => {
    if (!classItem?.id || !communicationApi?.getAbsenceRequests) {
      setRequests([]);
      return;
    }

    setLoading(true);
    setErrorMsg("");
    try {
      const res = await communicationApi.getAbsenceRequests({
        classId: classItem.id,
      });
      const list = Array.isArray(res?.data) ? res.data : [];

      if (isStudentMode && user?.id != null) {
        const mine = list.filter(
          (req) => String(getRequestStudentId(req)) === String(user.id),
        );
        setRequests(mine);
      } else {
        setRequests(list);
      }
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tải danh sách đơn xin nghỉ!");
    } finally {
      setLoading(false);
    }
  }, [classItem?.id, isStudentMode, user?.id]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests, refreshKey]);

  const handleDecision = useCallback(
    async (request, decision) => {
      // decision: "APPROVED" | "REJECTED"
      if (isStudentMode || !request?.id) return;

      const lecturerId = user?.id;
      if (!lecturerId) {
        setErrorMsg("Không tìm thấy mã giảng viên trên đơn xin nghỉ!");
        return;
      }

      setProcessingId(request.id);
      setErrorMsg("");
      setSuccessMsg("");

      try {
        const res = await communicationApi.respondAbsence(request.id, {
          lecturerId,
          status: decision,
        });
        setSuccessMsg(
          res?.message ||
            (decision === "APPROVED"
              ? "Đã duyệt đơn xin nghỉ."
              : "Đã từ chối đơn xin nghỉ."),
        );

        setRequests((prev) =>
          prev.map((item) =>
            item.id === request.id ? { ...item, status: decision } : item,
          ),
        );
      } catch (err) {
        setErrorMsg(err?.message || "Xử lý đơn xin nghỉ thất bại!");
      } finally {
        setProcessingId(null);
      }
    },
    [isStudentMode, user?.id],
  );

  const columns = useMemo(() => {
    const baseColumns = [];

    if (!isStudentMode) {
      baseColumns.push({
        key: "student",
        header: "Sinh viên",
        render: (req, idx) => {
          const studentLabel = req.student?.name
            ? `${req.student.id ?? ""} - ${req.student.name}`
            : (req.studentName ?? req.studentId ?? `SV ${idx + 1}`);
          return (
            <span className={styles.cellBox} title={studentLabel}>
              {studentLabel}
            </span>
          );
        },
      });
    }

    baseColumns.push({
      key: "reason",
      header: "Lí do",
      render: (req) => {
        const reason = req.reason ?? req.note ?? "";
        return (
          <span className={styles.cellBox} title={reason}>
            {reason}
          </span>
        );
      },
    });

    if (isStudentMode) {
      baseColumns.push({
        key: "status",
        header: "Trạng thái",
        render: (req) => {
          const status = req.status || "PENDING";
          const label = STATUS_LABELS[status] ?? status;
          return (
            <span className={styles.cellBox}>
              <span className={styles.statusTag}>{label}</span>
            </span>
          );
        },
      });
      return baseColumns;
    }

    baseColumns.push({
      key: "actions",
      header: "Thao tác",
      render: (req, idx) => {
        const studentLabel = req.student?.name
          ? `${req.student.id ?? ""} - ${req.student.name}`
          : (req.studentName ?? req.studentId ?? `SV ${idx + 1}`);
        const isBusy = processingId === req.id;

        if (req.status && req.status !== "PENDING") {
          return (
            <span className={styles.statusTag}>
              {req.status === "APPROVED" ? "Đã duyệt" : "Đã từ chối"}
            </span>
          );
        }

        return (
          <div className={styles.actions} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.rejectBtn}
              disabled={isBusy}
              onClick={() => handleDecision(req, "REJECTED")}
              aria-label={`Từ chối đơn của ${studentLabel}`}
              title="Từ chối"
            >
              X
            </button>
            <button
              type="button"
              className={styles.approveBtn}
              disabled={isBusy}
              onClick={() => handleDecision(req, "APPROVED")}
              aria-label={`Duyệt đơn của ${studentLabel}`}
              title="Duyệt"
            >
              ✓
            </button>
          </div>
        );
      },
    });

    return baseColumns;
  }, [handleDecision, isStudentMode, processingId]);

  return (
    <div className={styles.formStack}>
      <DataTable
        columns={columns}
        rows={requests}
        getRowId={(req, idx) => req.id ?? idx}
        selectable={false}
        isLoading={loading}
        emptyText={
          isStudentMode
            ? "Bạn chưa gửi đơn xin nghỉ nào."
            : "Không có đơn xin nghỉ nào."
        }
        styles={styles}
      />

      <StatusBanner
        errorMsg={errorMsg}
        successMsg={successMsg}
        errorClass={styles.errorBox}
        successClass={styles.successBox}
      />
    </div>
  );
}
