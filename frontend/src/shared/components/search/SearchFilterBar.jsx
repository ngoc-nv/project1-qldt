export function SearchFilterBar({
  fields, // [{ name, label, value, onChange, type = "text", placeholder }]
  values, // { id: "", name: "" }
  onChange, // (name, value) => void
  onSearch,
  disabled = false,
  submitLabel = "Tìm",
  styles,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch?.();
  };

  return (
    <form className={styles.searchGroup} onSubmit={handleSubmit}>
      {fields.map((field) => {
        const inputId = `search-${field.name}`;
        return (
          <div key={field.name} className={styles.searchBar}>
            <label htmlFor={inputId}>{field.label}</label>
            <input
              id={inputId}
              type={field.type || "text"}
              value={values?.[field.name] ?? ""}
              onChange={(e) => onChange?.(field.name, e.target.value)}
              placeholder={field.placeholder}
              disabled={disabled}
              className={styles.searchInput}
            />
          </div>
        );
      })}

      <button type="submit" disabled={disabled} className={styles.searchBtn}>
        {submitLabel}
        <i className="fa-solid fa-magnifying-glass" />
      </button>
    </form>
  );
}
