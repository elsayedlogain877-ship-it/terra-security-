// Small dependency-free charts (CSS bars). Values are also printed as text for accessibility.
export function BarList({ items, color = "var(--lime)" }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="bl" role="list">
      {items.map((i) => (
        <div className="r" key={i.label} role="listitem" aria-label={i.label + ": " + i.value}>
          <span>{i.label}</span>
          <div className="t"><i style={{ width: (i.value / max) * 100 + "%", background: i.color || color }} /></div>
          <b className="mono">{i.value}</b>
        </div>
      ))}
    </div>
  );
}

export function Columns({ items }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="cols" role="list">
      {items.map((i) => (
        <div className="c" key={i.label} role="listitem" aria-label={i.label + ": " + i.value}>
          <b className="mono">{i.value}</b>
          <i style={{ height: (i.value / max) * 78 + "%", opacity: i.value ? 1 : 0.25 }} />
          <span>{i.label}</span>
        </div>
      ))}
    </div>
  );
}
