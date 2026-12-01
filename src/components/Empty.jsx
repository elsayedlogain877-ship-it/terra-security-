export function EmptyState({ icon = "◌", title, text, action, onAction }) {
  return (
    <div className="card empty" role="status">
      <div className="ico">{icon}</div>
      <b>{title}</b>
      {text && <p className="sub">{text}</p>}
      {action && <button className="chip on" onClick={onAction}>{action}</button>}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", text, action, onAction }) {
  return (
    <div className="card empty err-s" role="alert">
      <div className="ico" style={{ color: "var(--red)" }}>⚠</div>
      <b>{title}</b>
      {text && <p className="sub">{text}</p>}
      {action && <button className="chip on" onClick={onAction}>{action}</button>}
    </div>
  );
}

export const Skeleton = ({ h = 80, style }) => <div className="skel" style={{ height: h, ...style }} aria-hidden="true" />;
