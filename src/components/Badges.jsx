import { TYPES, SEVERITIES, STATUSES } from "../incidents.js";

export const TypeIcon = ({ type, size = 40 }) => (
  <div className={"ico ti " + type} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
    {TYPES[type].icon}
  </div>
);

export const SeverityBadge = ({ v }) => <span className={"bdg sv " + v}>{SEVERITIES[v].label}</span>;
export const StatusBadge = ({ v }) => <span className={"bdg ss-" + v}>{STATUSES[v].label}</span>;

export const DemoTag = ({ text = "Demo data" }) => (
  <span className="bdg demo" title="Sample data shown in the app.">{text}</span>
);
