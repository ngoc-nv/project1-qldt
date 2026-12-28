import { useCallback, useEffect, useState } from "react";
import styles from "./MyProfile.module.css";
import { usersApi } from "../../users/api/usersApi";
import { useAutoClearMessage } from "../../../shared/hooks/useAutoClearMessage";
import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import { PersonalInfoForm } from "../components/PersonalInfoForm";

export function MyProfilePage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useAutoClearMessage(errorMsg, setErrorMsg);
  useAutoClearMessage(successMsg, setSuccessMsg);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await usersApi.getMe();
      const data = res?.data ?? null;
      setProfile(data);
    } catch (err) {
      setErrorMsg(err?.message || "Không thể tải hồ sơ cá nhân!");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSavePersonalInfo = async (personalInfoPayload) => {
    if (!profile?.id) {
      setErrorMsg("Không xác định được tài khoản hiện tại.");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await usersApi.update(profile.id, {
        personalInfo: personalInfoPayload,
      });

      setProfile((prev) => ({
        ...prev,
        personalInfo: {
          ...(prev?.personalInfo ?? {}),
          ...personalInfoPayload,
        },
      }));

      setSuccessMsg(res?.message || "Cập nhật thông tin cá nhân thành công!");
    } catch (err) {
      setErrorMsg(err?.message || "Cập nhật thất bại, vui lòng thử lại!");
    } finally {
      setSaving(false);
    }
  };

  const fullName = profile?.name ?? (loading ? "Đang tải..." : "");
  const majorID = profile?.major?.id ?? (loading ? "Đang tải..." : "");
  const majorName = profile?.major?.name ?? (loading ? "Đang tải..." : "");
  const avatarUrl = "/fake-avatar.png";
  const personalInfo = profile?.personalInfo ?? {};
  console.log(JSON.stringify(personalInfo));

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.headerGrid}>
          <div className={styles.avatarBox}>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName || "Ảnh đại diện"}
                className={styles.avatarImg}
              />
            ) : (
              <i
                className={`fa-solid fa-user ${styles.avatarPlaceholder}`}
                aria-hidden="true"
              />
            )}
          </div>

          <div className={styles.identityCol}>
            <div className={styles.infoBadge}>
              <span className={styles.infoLabel}>Mã số</span>
              <span className={styles.infoValue}>{profile?.id}</span>
            </div>
            <div className={styles.infoBadge}>
              <span className={styles.infoLabel}>Họ tên</span>
              <span className={styles.infoValue}>{fullName}</span>
            </div>

            <div className={styles.infoBadge}>
              <span className={styles.infoLabel}>Ngành</span>
              <span className={styles.infoValue}>
                {majorID}-{majorName}
              </span>
            </div>
          </div>
        </div>

        <PersonalInfoForm
          personalInfo={personalInfo}
          disabled={loading || saving}
          onSave={handleSavePersonalInfo}
          styles={styles}
        />

        <StatusBanner
          errorMsg={errorMsg}
          successMsg={successMsg}
          errorClass={styles.errorBox}
          successClass={styles.successBox}
        />
      </div>
    </div>
  );
}
