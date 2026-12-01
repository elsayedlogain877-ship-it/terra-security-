import { TYPES, SEVERITIES, STATUSES, EMPTY_FILTERS, dateRangeError } from "../incidents.js";

const Sel = ({ label, value, onChange, options, any }) => (
  <label>
    <span className="fl">{label}</span>
    <select className="fld" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{any}</option>
      {options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  </label>
);

export default function FilterBar({ f, set, placeholder }) {
  const err = dateRangeError(f);
  const dirty = Object.keys(EMPTY_FILTERS).some((k) => f[k] !== EMPTY_FILTERS[k]);
  return (
    <div className="fb">
      <input
        className="search"
        type="search"
        aria-label="Search incidents"
        placeholder={"⌕  " + placeholder}
        value={f.q}
        onChange={(e) => set({ q: e.target.value })}
      />
      <div className="fgrid">
        <Sel label="Type" any="All types" value={f.type} onChange={(v) => set({ type: v })} options={Object.entries(TYPES).map(([k, t]) => [k, t.label])} />
        <Sel label="Severity" any="All severities" value={f.severity} onChange={(v) => set({ severity: v })} options={Object.entries(SEVERITIES).map(([k, t]) => [k, t.label])} />
        <Sel label="Status" any="All statuses" value={f.status} onChange={(v) => set({ status: v })} options={Object.entries(STATUSES).map(([k, t]) => [k, t.label])} />
        <label>
          <span className="fl">From</span>
          <input className="fld" type="date" value={f.from} onChange={(e) => set({ from: e.target.value })} />
        </label>
        <label>
          <span className="fl">To</span>
          <input className="fld" type="date" value={f.to} onChange={(e) => set({ to: e.target.value })} />
        </label>
      </div>
      {err && <p className="err" role="alert" style={{ margin: 0 }}>{err}</p>}
      {dirty && <button className="lnk" style={{ justifySelf: "start", padding: 0 }} onClick={() => set(EMPTY_FILTERS)}>Clear all filters</button>}
    </div>
  );
}
