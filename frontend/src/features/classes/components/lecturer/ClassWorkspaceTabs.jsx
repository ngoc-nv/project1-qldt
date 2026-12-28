export function ClassWorkspaceTabs({
  tabs = [],
  activeTab,
  onChangeTab,
  onBack,
  classInfo,
  styles,
}) {
  return (
    <div className={styles.workspaceHeader}>
      <button
        type="button"
        className={styles.backBtn}
        onClick={onBack}
        aria-label="Quay lại danh sách lớp"
        title="Quay lại danh sách lớp"
      >
        <i className="fa-solid fa-left-long"></i>
      </button>

      <div
        className={styles.subTabs}
        role="tablist"
        aria-label="Chức năng lớp học"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeTab(tab.key)}
              className={`${styles.subTabBtn} ${isActive ? styles.subTabActive : ""}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {classInfo?.id && (
        <span className={styles.classBadge}>Lớp: {classInfo.id}</span>
      )}
    </div>
  );
}
