import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../api/authApi";
import styles from "./AuthModal.module.css";

const TOKEN_LENGTH = 6;

export function TypeTokenModal({ identifier, onTokenLocked, onClose }) {
  const [token, setToken] = useState(() => Array(TOKEN_LENGTH).fill(""));
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const inputRefs = useRef([]);
  const navigate = useNavigate();

  const focusInput = (index) => {
    const touch = Math.max(0, Math.min(TOKEN_LENGTH - 1, index));
    inputRefs.current[touch]?.focus();
  };

  // Tự động focus vào ô đầu tiên khi mở modal lần đầu
  useEffect(() => {
    focusInput(0);
  }, []);

  useEffect(() => {
    if (!errorMsg) return;

    const timer = setTimeout(() => {
      setErrorMsg("");
    }, 2000);

    return () => clearTimeout(timer);
  }, [errorMsg]);

  const isSubmittingRef = useRef(false);
  const shouldFocusFirstOnErrorRef = useRef(false);
  const submitToken = useCallback(
    async (codeString) => {
      if (isSubmittingRef.current || codeString.length < TOKEN_LENGTH) return;

      isSubmittingRef.current = true;
      setErrorMsg("");
      setSubmitting(true);

      try {
        await authApi.checkRestoreToken({ identifier, token: codeString });
        navigate("/restore-password", {
          replace: true,
          state: { identifier, token: codeString },
        });
      } catch (err) {
        const status = err?.status;
        if (status === 403) {
          onTokenLocked(
            err?.message ||
              "Mã xác thực đã bị khóa do nhập sai quá số lần cho phép. Vui lòng tạo lại mã mới.",
          );
          return;
        }
        shouldFocusFirstOnErrorRef.current = true;
        setToken(Array(TOKEN_LENGTH).fill(""));
        setErrorMsg(err?.message || "Sai mã xác thực. Vui lòng kiểm tra lại.");
      } finally {
        isSubmittingRef.current = false;
        setSubmitting(false);
      }
    },
    [identifier, navigate, onTokenLocked],
  );

  // Sau khi lỗi và submitting đã tắt hẳn, focus lại ô đầu tiên
  useEffect(() => {
    if (!submitting && shouldFocusFirstOnErrorRef.current) {
      shouldFocusFirstOnErrorRef.current = false;
      const timer = setTimeout(() => {
        focusInput(0);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [submitting]);

  const handleChange = (idx, e) => {
    if (isSubmittingRef.current || submitting) return;

    const rawValue = e.target.value;
    const char = rawValue ? rawValue.slice(-1) : "";

    if (char && !/^[a-zA-Z0-9]$/.test(char)) return;

    const nextToken = [...token];
    nextToken[idx] = char;
    setToken(nextToken);

    if (char && idx < TOKEN_LENGTH - 1) {
      focusInput(idx + 1);
    }

    const joined = nextToken.join("");
    if (joined.length === TOKEN_LENGTH) {
      submitToken(joined);
    }
  };

  const handleKeyDown = (idx, e) => {
    if (submitting) {
      e.preventDefault();
      return;
    }

    if (e.key === "Backspace") {
      e.preventDefault();
      const nextToken = [...token];

      if (nextToken[idx]) {
        nextToken[idx] = "";
        setToken(nextToken);
      } else if (idx > 0) {
        nextToken[idx - 1] = "";
        setToken(nextToken);
        focusInput(idx - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (idx > 0) focusInput(idx - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (idx < TOKEN_LENGTH - 1) focusInput(idx + 1);
    }
  };

  // Chặn thao tác chuột / paste để chỉ ấn phím
  const blockPointer = (e) => {
    e.preventDefault();
  };

  const closeModal = (e) => {
    if (submitting) return;
    if (e.target === e.currentTarget) {
      onClose?.();
    }
  };

  return (
    <div className={styles.overlay} onMouseDown={closeModal}>
      <div className={styles.modal} onMouseDown={(e) => e.stopPropagation()}>
        <h2 className={styles.title}>Nhập mã xác thực</h2>
        <div className={styles.token}>
          {token.map((char, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              maxLength={1}
              value={char}
              disabled={submitting}
              className={styles.char}
              onChange={(e) => handleChange(idx, e)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onMouseDown={blockPointer}
              onClick={blockPointer}
              onPaste={blockPointer}
            />
          ))}
        </div>
        {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}
      </div>
    </div>
  );
}
