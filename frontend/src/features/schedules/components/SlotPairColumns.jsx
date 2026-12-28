// components/SlotPairColumns.jsx
import styles from "./SchedulePreviewPanel.module.css";

export function SlotPairColumns({ slots, prefix }) {
  return (
    <div className={styles.slotColumns}>
      <div className={styles.slotColumn}>
        {slots.map((slot) => (
          <div
            key={`${prefix}-p-${slot.period}-${slot.range}`}
            className={styles.slotCell}
          >
            {slot.period}
          </div>
        ))}
      </div>
      <div className={styles.slotColumn}>
        {slots.map((slot) => (
          <div
            key={`${prefix}-r-${slot.period}-${slot.range}`}
            className={styles.slotCell}
          >
            {slot.range}
          </div>
        ))}
      </div>
    </div>
  );
}
