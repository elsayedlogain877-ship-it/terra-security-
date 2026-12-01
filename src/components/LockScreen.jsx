export default function LockScreen({ onLogin }) {
  return (
    <div className="pg lock">
      <div className="lock-mark" aria-hidden="true">⛨</div>
      <span className="k">Restricted</span>
      <h1>Sign in to continue</h1>
      <button className="btn lock-go" onClick={onLogin}>
        Log in
      </button>
    </div>
  );
}
