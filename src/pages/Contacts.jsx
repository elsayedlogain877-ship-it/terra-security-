import PageHead from "../components/PageHead.jsx";
import { DemoTag } from "../components/Badges.jsx";
import { EMERGENCY_CONTACTS } from "../data.js";
import { initials, phoneHref } from "../team.js";

export default function Contacts({ team, toast }) {
  return (
    <div className="pg cont">
      <PageHead
        k="Emergency services"
        title="Emergency Contacts"
        sub="The on-site security team and the official Egyptian emergency numbers."
      >
        <DemoTag />
      </PageHead>

      <div className="sec">
        <b>Security team</b>
        <span className="mono" style={{ cursor: "default", color: "var(--mut)" }}>
          {team.filter((m) => m.active).length} active
        </span>
      </div>
      <div className="card" style={{ padding: "4px 16px" }}>
        {team.map((m) => (
          <div className="li" key={m.id}>
            <div className="ico">{initials(m.name)}</div>
            <div style={{ minWidth: 0 }}>
              <b>{m.name}</b>
              <span>
                {m.role}
                {m.title ? " · " + m.title : ""} · {m.active ? "On duty" : "Disabled"}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="card note">
        ☎{" "}
        <span>
          These are the official Egyptian emergency numbers. Every button only opens your phone dialler — Terra Security never
          contacts emergency services on its own, and no call is placed automatically.
        </span>
      </div>

      <div className="ecards">
        {EMERGENCY_CONTACTS.map((c) => (
          <article className="card ec" key={c.id} aria-label={c.name}>
            <div className="ec-top">
              <div className="ico" style={{ color: c.tone }}>{c.icon}</div>
              <span className="bdg">{c.id === "fire" ? "Civil protection" : c.id}</span>
            </div>
            <b>{c.name}</b>
            <p className="sub">{c.desc}</p>
            {c.number ? (
              <>
                <a className="ec-num mono" href={phoneHref(c.number)} aria-label={"Call " + c.name + " on " + c.number}>
                  {c.number}
                </a>
                <a
                  className="btn"
                  href={phoneHref(c.number)}
                  onClick={() => toast("Dialling " + c.number + " · " + c.name)}
                >
                  ☎ Call Now
                </a>
              </>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}
