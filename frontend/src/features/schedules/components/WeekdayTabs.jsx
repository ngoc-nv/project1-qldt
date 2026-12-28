export const WEEKDAY_OPTIONS = [
  { value: 2, label: "Thứ hai" },
  { value: 3, label: "Thứ ba" },
  { value: 4, label: "Thứ tư" },
  { value: 5, label: "Thứ năm" },
  { value: 6, label: "Thứ sáu" },
  { value: 7, label: "Thứ bảy" },
  { value: 8, label: "Chủ nhật" },
];

export function WeekdayTabs({ selectedWeekday, onSelect, styles }) {
  return (
    <div className={styles.weekdayBar} role="tablist" aria-label="Chọn thứ">
      {WEEKDAY_OPTIONS.map((day) => {
        const isActive = selectedWeekday === day.value;
        return (
          <button
            key={day.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(day.value)}
            className={`${styles.dayBtn} ${isActive ? styles.activeDay : ""}`}
          >
            {day.label}
          </button>
        );
      })}
    </div>
  );
}
