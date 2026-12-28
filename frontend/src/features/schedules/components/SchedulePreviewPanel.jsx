// components/SchedulePreviewPanel.jsx
import { useMemo } from "react";
import { splitSlotsInHalf } from "../utils/scheduleSlots";
import { SlotPairColumns } from "./SlotPairColumns";
import styles from "./SchedulePreviewPanel.module.css";

export function SchedulePreviewPanel({ morningSlots, afternoonSlots }) {
  const morningSplit = useMemo(
    () => splitSlotsInHalf(morningSlots),
    [morningSlots],
  );
  const afternoonSplit = useMemo(
    () => splitSlotsInHalf(afternoonSlots),
    [afternoonSlots],
  );

  return (
    <div className={styles.previewPanel}>
      <div className={styles.previewHeaderRow}>
        <div className={styles.sessionSpacer} />
        <div className={styles.colBadge}>Tiết</div>
        <div className={styles.colBadge}>Khoảng thời gian</div>
        <div className={styles.divider} />
        <div className={styles.colBadge}>Tiết</div>
        <div className={styles.colBadge}>Khoảng thời gian</div>
      </div>

      <div className={styles.previewSession}>
        <div className={styles.sessionTag}>Sáng</div>
        <SlotPairColumns slots={morningSplit.left} prefix="m-l" />
        <div className={styles.divider} />
        <SlotPairColumns slots={morningSplit.right} prefix="m-r" />
      </div>

      <div className={styles.horizontalDivider} />

      <div className={styles.previewSession}>
        <div className={styles.sessionTag}>Chiều</div>
        <SlotPairColumns slots={afternoonSplit.left} prefix="a-l" />
        <div className={styles.divider} />
        <SlotPairColumns slots={afternoonSplit.right} prefix="a-r" />
      </div>
    </div>
  );
}
