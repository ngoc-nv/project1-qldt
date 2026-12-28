export function EntityTabs({ activeTab, onChangeTab, tabs, styles }) {
  return (
    <div className={styles.tabHeader} role="tablist">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`${styles.tabBtn} ${isActive ? styles.activeTab : ""}`}
            onClick={() => onChangeTab(tab.key)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
