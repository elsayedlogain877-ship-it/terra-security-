export default function PageHead({ k, title, sub, children }) {
  return (
    <div className="row ph">
      <div style={{ minWidth: 0 }}>
        <span className="k">{k}</span>
        <h1 style={{ fontSize: 32 }}>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {children && <div className="pha">{children}</div>}
    </div>
  );
}

export const RefreshBtn = ({ busy, onClick, label = "Refresh" }) => (
  <button className={"chip" + (busy ? " spin" : "")} onClick={onClick} disabled={busy} aria-busy={busy}>
    <span aria-hidden="true">⟳</span> {busy ? "Refreshing…" : label}
  </button>
);
