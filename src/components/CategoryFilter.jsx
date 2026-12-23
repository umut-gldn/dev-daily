import { useI18n } from "../i18n";

export const ALL = "all";

export const CategoryFilter = ({ value, onChange }) => {
  const { t } = useI18n();
  const filters = [[ALL, t.all], ...Object.entries(t.categories)];
  return (
    <div className="filters" role="group" aria-label={t.filterLabel}>
      {filters.map(([key, label]) => (
        <button key={key} type="button" className="chip" aria-pressed={value === key} onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </div>
  );
};
