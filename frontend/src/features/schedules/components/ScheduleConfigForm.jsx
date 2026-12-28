import { StatusBanner } from "../../../shared/components/feedback/StatusBanner";
import styles from "./ScheduleConfigForm.module.css";

export function ScheduleConfigForm({
  form,
  setField,
  submitting,
  errorMsg,
  successMsg,
  onSubmit,
}) {
  return (
    <form className={styles.configPanel} onSubmit={onSubmit}>
      <div className={styles.sessionGrid}>
        <div className={styles.cornerSpacer} />
        <div className={styles.headerBadge}>Sáng</div>
        <div className={styles.headerBadge}>Chiều</div>

        <div className={styles.rowLabel}>Thời gian bắt đầu</div>
        <input
          type="time"
          value={form.startTimeMorning}
          onChange={(e) => setField("startTimeMorning")(e.target.value)}
          className={styles.timeInput}
          disabled={submitting}
        />
        <input
          type="time"
          value={form.startTimeAfternoon}
          onChange={(e) => setField("startTimeAfternoon")(e.target.value)}
          className={styles.timeInput}
          disabled={submitting}
        />

        <div className={styles.rowLabel}>Thời gian kết thúc</div>
        <input
          type="time"
          value={form.endTimeMorning}
          onChange={(e) => setField("endTimeMorning")(e.target.value)}
          className={styles.timeInput}
          disabled={submitting}
        />
        <input
          type="time"
          value={form.endTimeAfternoon}
          onChange={(e) => setField("endTimeAfternoon")(e.target.value)}
          className={styles.timeInput}
          disabled={submitting}
        />
      </div>

      <div className={styles.divider} />

      <div className={styles.periodBlock}>
        <div className={styles.headerBadge}>Thời lượng 1 tiết</div>
        <input
          type="number"
          min="1"
          value={form.duration}
          onChange={(e) => setField("duration")(e.target.value)}
          className={styles.smallInput}
          disabled={submitting}
        />
      </div>

      <div className={styles.divider} />

      <div className={styles.breakBlock}>
        <div className={styles.headerBadge}>Giải lao</div>
        <div className={styles.breakRow}>
          <span className={styles.breakLabel}>Khoảng cách</span>
          <div>
            <input
              type="number"
              min="0"
              value={form.numScheduleToBreak}
              onChange={(e) => setField("numScheduleToBreak")(e.target.value)}
              className={styles.smallInput}
              disabled={submitting}
            />
            <span className={styles.unit}>Tiết</span>
          </div>
        </div>
        <div className={styles.breakRow}>
          <span className={styles.breakLabel}>Thời lượng giải lao</span>
          <input
            type="number"
            min="0"
            value={form.breakDuration}
            onChange={(e) => setField("breakDuration")(e.target.value)}
            className={styles.smallInput}
            disabled={submitting}
          />
        </div>
      </div>

      <div className={styles.submitWrap}>
        <StatusBanner
          errorMsg={errorMsg}
          successMsg={successMsg}
          errorClass={styles.errorBox}
          successClass={styles.successBox}
        />
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={submitting}
        >
          Gửi
        </button>
      </div>
    </form>
  );
}
