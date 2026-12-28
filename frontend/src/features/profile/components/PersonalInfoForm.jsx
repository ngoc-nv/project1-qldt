import { useEffect, useState } from "react";

const EMPTY_PERSONAL_INFO = {
  phone: "",
  address: "",
  idCard: "",
};

export function PersonalInfoForm({
  personalInfo,
  disabled = false,
  onSave,
  styles,
}) {
  const [form, setForm] = useState(EMPTY_PERSONAL_INFO);

  useEffect(() => {
    setForm({
      phone: personalInfo?.phone ?? "",
      address: personalInfo?.address ?? "",
      idCard: personalInfo?.idCard ?? "",
    });
  }, [personalInfo]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave?.({
      phone: form.phone.trim(),
      address: form.address.trim(),
      idCard: form.idCard.trim(),
    });
  };

  return (
    <form className={styles.personalBox} onSubmit={handleSubmit}>
      <h2 className={styles.personalTitle}>Thông tin cá nhân</h2>

      <div className={styles.personalRow}>
        <label htmlFor="profile-phone" className={styles.personalLabel}>
          SĐT
        </label>
        <input
          id="profile-phone"
          type="tel"
          value={form.phone}
          onChange={handleChange("phone")}
          className={styles.personalInput}
          disabled={disabled}
        />
      </div>

      <div className={styles.personalRow}>
        <label htmlFor="profile-address" className={styles.personalLabel}>
          Địa chỉ
        </label>
        <input
          id="profile-address"
          type="text"
          value={form.address}
          onChange={handleChange("address")}
          className={styles.personalInput}
          disabled={disabled}
        />
      </div>

      <div className={styles.personalRow}>
        <label htmlFor="profile-idcard" className={styles.personalLabel}>
          Số cccd
        </label>
        <input
          id="profile-idcard"
          type="text"
          value={form.idCard}
          onChange={handleChange("idCard")}
          className={styles.personalInput}
          disabled={disabled}
        />
      </div>

      <button type="submit" className={styles.updateBtn} disabled={disabled}>
        Cập nhật
      </button>
    </form>
  );
}
