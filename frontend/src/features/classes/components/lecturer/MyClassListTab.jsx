export function MyClassListTab({
  classes = [],
  loading = false,
  onSelectClass,
  styles,
}) {
  return (
    <section className={styles.listPanel} aria-label="Danh sách lớp của tôi">
      <div className={styles.listHeaderRow}>
        <span className={styles.headerChip}>Mã lớp</span>
        <span className={styles.headerChip}>Môn</span>
      </div>

      {loading ? (
        <div className={styles.emptyState}>Đang tải danh sách lớp...</div>
      ) : classes.length === 0 ? (
        <div className={styles.emptyState}>
          Bạn chưa được phân công lớp nào.
        </div>
      ) : (
        <div className={styles.classRows}>
          {classes.map((cls) => {
            return (
              <div key={cls.id} type="button" className={styles.classRowBtn}>
                <span className={styles.cell}>{cls.id}</span>
                <span className={styles.cell}>
                  {cls.course?.id}- {cls.course?.name}
                </span>
                <button
                  onClick={() => onSelectClass(cls)}
                  className={styles.cell}
                >
                  <i className="fa-solid fa-circle-info"></i>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
