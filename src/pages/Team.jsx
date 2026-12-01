import { useState } from "react";
import PageHead from "../components/PageHead.jsx";
import Sheet from "../components/Sheet.jsx";
import { EmptyState } from "../components/Empty.jsx";
import { DemoTag } from "../components/Badges.jsx";
import { ROLES, initials, nextId, saveTeam, validateMember } from "../team.js";
import { store } from "../utils.js";

const BLANK = { name: "", phone: "", email: "", role: "Security Member", title: "", notif: true, active: true };

function MemberForm({ member, team, onSave, onClose }) {
  const [m, setM] = useState(member);
  const [err, setErr] = useState({});
  const set = (p) => setM((x) => ({ ...x, ...p }));
  const existing = team.find((x) => x.id === member.id);

  const submit = () => {
    const e = validateMember(m, team);
    setErr(e);
    if (Object.keys(e).length) return;
    onSave({
      ...m,
      id: existing ? existing.id : nextId(),
      name: m.name.trim(),
      email: m.email.trim(),
      phone: m.phone.trim(),
      title: m.title.trim(),
    });
  };

  return (
    <Sheet
      k={existing ? "Edit member" : "New member"}
      title={existing ? m.name || "Edit member" : "Add team member"}
      sub="Only administrators can change the roster."
      onClose={onClose}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "16px 0 4px" }}>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>Full name *</span>
          <input className="fld" value={m.name} placeholder="e.g. Admin 6" onChange={(e) => set({ name: e.target.value })} />
          {err.name && <p className="err">{err.name}</p>}
        </label>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>Phone number (optional)</span>
          <input className="fld" inputMode="tel" value={m.phone} placeholder="+20 100 123 4567" onChange={(e) => set({ phone: e.target.value })} />
          {err.phone && <p className="err">{err.phone}</p>}
        </label>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>Email *</span>
          <input className="fld" type="email" value={m.email} placeholder="name@terra.security" onChange={(e) => set({ email: e.target.value })} />
          {err.email && <p className="err">{err.email}</p>}
        </label>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>Role *</span>
          <select className="fld" value={m.role} onChange={(e) => set({ role: e.target.value })}>
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          {err.role && <p className="err">{err.role}</p>}
        </label>
        <label>
          <span className="lbl" style={{ marginTop: 0 }}>Job title</span>
          <input className="fld" value={m.title} placeholder="e.g. Patrol, parking" onChange={(e) => set({ title: e.target.value })} />
        </label>
      </div>

      <button
        className="member"
        style={{ cursor: "pointer", marginTop: 12 }}
        aria-pressed={m.notif}
        onClick={() => set({ notif: !m.notif })}
      >
        <div className="ico">{m.notif ? "🔔" : "🔇"}</div>
        <div style={{ flex: 1, textAlign: "left" }}>
          <b>Emergency notifications</b>
          <span>{m.notif ? "Enabled for this member" : "Disabled for this member"}</span>
        </div>
        <span className="bdg">{m.notif ? "On" : "Off"}</span>
      </button>

      <button className="member" style={{ cursor: "pointer" }} aria-pressed={m.active} onClick={() => set({ active: !m.active })}>
        <div className="ico">{m.active ? "●" : "○"}</div>
        <div style={{ flex: 1, textAlign: "left" }}>
          <b>Member status</b>
          <span>{m.active ? "Active and assignable" : "Disabled — not offered for assignment"}</span>
        </div>
        <span className="bdg">{m.active ? "Active" : "Disabled"}</span>
      </button>

      <button className="btn" style={{ marginTop: 18 }} onClick={submit}>
        {existing ? "Save changes" : "Add member"}
      </button>
      <button className="btn gh" style={{ marginTop: 10 }} onClick={onClose}>Cancel</button>
    </Sheet>
  );
}

export default function Team({ team, onChange, user, toast }) {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("All");
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const [demoAdmin, setDemoAdmin] = useState(() => store.get("terra_demo_admin", false));

  const adminMember = team.find((m) => m.role === "Admin" && m.active);
  const canManage =
    demoAdmin ||
    (!!user && user.role === "Admin") ||
    (!!user && !!adminMember && user.email && user.email.toLowerCase() === adminMember.email.toLowerCase());

  const gate = () => {
    const next = !demoAdmin;
    setDemoAdmin(next);
    store.set("terra_demo_admin", next);
    toast(next ? "Demo administrator access enabled" : "Demo administrator access disabled");
  };

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = team.filter(
    (m) =>
      (role === "All" || m.role === role) &&
      words.every((w) => [m.name, m.email, m.phone, m.role, m.title].join(" ").toLowerCase().includes(w))
  );

  const commit = (m) => {
    const i = team.findIndex((x) => x.id === m.id);
    if (i >= 0) team[i] = m;
    else team.push(m);
    saveTeam();
    onChange();
    setEdit(null);
    toast(i >= 0 ? m.name + " updated" : m.name + " added to the team");
  };

  const remove = () => {
    const i = team.findIndex((x) => x.id === del.id);
    if (i < 0) return;
    const [gone] = team.splice(i, 1);
    saveTeam();
    onChange();
    setDel(null);
    toast(gone.name + " removed from the team");
  };

  const toggleNotif = (m) => {
    const i = team.findIndex((x) => x.id === m.id);
    team[i] = { ...m, notif: !m.notif };
    saveTeam();
    onChange();
    toast(team[i].name + " notifications " + (team[i].notif ? "enabled" : "disabled"));
  };

  return (
    <div className="pg team">
      <PageHead k="Roster" title="Security Team" sub="Manage members, roles and who receives emergency notifications.">
        <DemoTag />
        {canManage && (
          <button className="chip on" onClick={() => setEdit({ ...BLANK })}>
            + Add Member
          </button>
        )}
      </PageHead>

      {!canManage && (
        <div className="warn">
          <b style={{ display: "block", marginBottom: 6 }}>Administrator access required</b>
          Managing members needs an administrator role. Sign in with an administrator account, or use the demo switch below to
          review the management screens.
          <br />
          <button className="lnk" style={{ paddingLeft: 0 }} onClick={gate}>
            Enable demo administrator access
          </button>
        </div>
      )}
      {canManage && (
        <p className="sub" style={{ fontSize: 11 }}>
          {demoAdmin ? "Demo administrator access is on" : "Signed in as administrator"} — authorisation is checked here and in the
          save/delete handlers.
        </p>
      )}

      <input className="search" type="search" placeholder="⌕  Search by name, email, phone or role" value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="chips" role="group" aria-label="Filter by role">
        {["All", ...ROLES].map((r) => (
          <button key={r} className={"chip" + (role === r ? " on" : "")} aria-pressed={role === r} onClick={() => setRole(r)}>
            {r}
            <em>{r === "All" ? team.length : team.filter((m) => m.role === r).length}</em>
          </button>
        ))}
      </div>

      <div className="sec">
        <b>Members</b>
        <span className="mono" style={{ cursor: "default", color: "var(--mut)" }}>
          {list.length} shown · {team.filter((m) => m.notif && m.active).length} receive notifications
        </span>
      </div>

      {list.length ? (
        list.map((m) => (
          <article className="card mrow" key={m.id}>
            <div className="member" style={{ margin: 0, cursor: "default", background: "none", border: 0, padding: 0 }}>
              <div className="ico">{initials(m.name)}</div>
              <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
                <b>{m.name}</b>
                <span>
                  {m.role}
                  {m.title ? " · " + m.title : ""}
                </span>
                <span className="mono" style={{ fontSize: 10 }}>{m.phone ? m.phone + " · " : ""}{m.email}</span>
              </div>
              <span className={"bdg " + (m.active ? "ss-resolved" : "")}>{m.active ? "Active" : "Disabled"}</span>
            </div>
            <div className="mact">
              <button className="chip sm" onClick={() => toggleNotif(m)} aria-pressed={m.notif}>
                {m.notif ? "🔔 Notifications on" : "🔇 Notifications off"}
              </button>
              {canManage && (
                <>
                  <button className="chip sm" onClick={() => setEdit({ ...m })}>✎ Edit</button>
                  <button className="chip sm" onClick={() => setDel(m)}>🗑 Delete</button>
                </>
              )}
            </div>
          </article>
        ))
      ) : (
        <EmptyState
          icon="⛨"
          title="No members match"
          text="Try another search or role filter."
          action={q || role !== "All" ? "Clear filters" : undefined}
          onAction={() => {
            setQ("");
            setRole("All");
          }}
        />
      )}

      {edit && <MemberForm member={edit} team={team} onSave={(m) => (canManage ? commit(m) : toast("Administrator access required", "err"))} onClose={() => setEdit(null)} />}

      {del && (
        <Sheet k="Confirm" title={"Delete " + del.name + "?"} sub="The member is removed from assignment lists and contacts." onClose={() => setDel(null)}>
          <div className="warn">
            Incidents already assigned to this member keep their history. New assignments will no longer offer them.
          </div>
          <button className="btn red" onClick={() => (canManage ? remove() : toast("Administrator access required", "err"))}>Delete member</button>
          <button className="btn gh" style={{ marginTop: 10 }} onClick={() => setDel(null)}>Cancel</button>
        </Sheet>
      )}
    </div>
  );
}
