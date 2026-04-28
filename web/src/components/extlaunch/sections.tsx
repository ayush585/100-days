"use client";

import type { Dispatch, SetStateAction } from "react";
import type { DashboardState } from "@/server/load-dashboard";
import type { PostProdPayload } from "@/server/db/schema";
import { setWorkflowCheck, updatePostProdData } from "@/server/actions/dashboard";

type Run = (fn: () => Promise<void>) => Promise<void>;

export function WorkflowSection({
  active,
  openPhases,
  setOpenPhases,
  checks,
  run,
}: {
  active: boolean;
  openPhases: Record<string, boolean>;
  setOpenPhases: Dispatch<SetStateAction<Record<string, boolean>>>;
  checks: Record<string, boolean>;
  run: Run;
}) {
  const togglePhase = (id: keyof typeof openPhases) => {
    setOpenPhases((o) => ({ ...o, [id]: !o[id] }));
  };

  const flip = (key: string) =>
    run(async () => setWorkflowCheck(key, !checks[key]));

  const check = (
    key: string,
    label: string,
    note?: string,
  ): React.ReactNode => (
    <div key={key} className="check-item" role="presentation" onClick={() => flip(key)}>
      <div className={"check-box" + (checks[key] ? " done" : "")} />
      <div>
        <div className={"check-label" + (checks[key] ? " done" : "")}>{label}</div>
        {note ? (
          <div className="check-note">{note}</div>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className={`view${active ? " active" : ""}`} id="view-workflow">
      <div className="page-hero">
        <div className="page-emoji">⚙️</div>
        <div className="page-title">Daily Workflow</div>
        <div className="page-meta">
          10-hour production pipeline · CTO builds · CEO grows
        </div>
      </div>

      <div className="phase-block">
        <div className="phase-header" onClick={() => togglePhase("p0")}>
          <div className="phase-dot" style={{ background: "var(--accent)" }} />
          <div className="phase-title">Phase 0 — Idea Selection</div>
          <div
            className="phase-badge"
            style={{
              background: "var(--accent)22",
              color: "var(--accent)",
              border: "1px solid var(--accent)44",
            }}
          >
            Start of Day
          </div>
          <span style={{ color: "var(--text3)", fontSize: 16 }}>{openPhases.p0 ? "▾" : "▸"}</span>
        </div>
        <div className={"phase-body" + (openPhases.p0 ? " open" : "")} id="p0">
          <div className="phase-time">⏱ 09:00 — 09:15</div>
          {check(
            "w0a",
            "Open Ideas Vault and pick today's extension",
            "Sort by viral score. Pick from top undone ideas.",
          )}
          {check("w0b", 'Mark idea as "In Progress" in vault')}
          {check("w0c", "Brief 15-min team standup / idea alignment")}
        </div>
      </div>

      <div className="phase-block">
        <div className="phase-header" onClick={() => togglePhase("p1")}>
          <div className="phase-dot" style={{ background: "var(--purple)" }} />
          <div className="phase-title">Phase 1 — CTO: Build & Debug</div>
          <div
            className="phase-badge"
            style={{
              background: "var(--purple)22",
              color: "var(--purple)",
              border: "1px solid var(--purple)44",
            }}
          >
            0–5 hours
          </div>
          <span style={{ color: "var(--text3)", fontSize: 16 }}>{openPhases.p1 ? "▾" : "▸"}</span>
        </div>
        <div className={"phase-body" + (openPhases.p1 ? " open" : "")} id="p1">
          <div className="phase-time">⏱ 09:15 — 14:15 · CTO Responsibility</div>
          {check(
            "w1a",
            "Set up Chrome extension boilerplate",
            "manifest.json, popup.html, background.js structure",
          )}
          {check(
            "w1b",
            "Implement core functionality",
            "Primary feature must be production-ready",
          )}
          {check("w1c", "Test on 3+ websites for edge cases")}
          {check("w1d", "Debug: fix all console errors & warnings")}
          {check("w1e", "Write clear extension description & permissions list")}
          {check("w1f", "Package as .zip for store submission")}
        </div>
      </div>

      <div className="phase-block">
        <div className="phase-header" onClick={() => togglePhase("p2")}>
          <div className="phase-dot" style={{ background: "var(--blue)" }} />
          <div className="phase-title">Phase 1.5 — CEO: Logo & UI/UX Review</div>
          <div
            className="phase-badge"
            style={{
              background: "var(--blue)22",
              color: "var(--blue)",
              border: "1px solid var(--blue)44",
            }}
          >
            After build
          </div>
          <span style={{ color: "var(--text3)", fontSize: 16 }}>{openPhases.p2 ? "▾" : "▸"}</span>
        </div>
        <div className={"phase-body" + (openPhases.p2 ? " open" : "")} id="p2">
          <div className="phase-time">⏱ ~13:30 — 14:15 · CEO Responsibility</div>
          {check(
            "w2a",
            "Design 128×128px extension logo",
            "Must match extension's purpose visually",
          )}
          {check(
            "w2b",
            "Examine popup UI/UX flow",
            "Check clarity, spacing, button accessibility",
          )}
          {check("w2c", "Request CTO fixes before submission if needed")}
          {check("w2d", "Approve final build for store submission")}
        </div>
      </div>

      <div className="phase-block">
        <div className="phase-header" onClick={() => togglePhase("p3")}>
          <div className="phase-dot" style={{ background: "var(--green)" }} />
          <div className="phase-title">Phase 2 — CTO: Chrome Web Store Publish</div>
          <div
            className="phase-badge"
            style={{
              background: "var(--green)22",
              color: "var(--green)",
              border: "1px solid var(--green)44",
            }}
          >
            After approval
          </div>
          <span style={{ color: "var(--text3)", fontSize: 16 }}>{openPhases.p3 ? "▾" : "▸"}</span>
        </div>
        <div className={"phase-body" + (openPhases.p3 ? " open" : "")} id="p3">
          <div className="phase-time">⏱ 14:15 — 15:00 · CTO Responsibility</div>
          {check("w3a", "Upload .zip to Chrome Developer Dashboard")}
          {check("w3b", "Fill in store listing: title, description, category")}
          {check("w3c", "Upload screenshots & promotional images")}
          {check("w3d", "Submit for Google review")}
          {check("w3e", "Add to Post Production tracker")}
        </div>
      </div>

      <div className="phase-block">
        <div className="phase-header" onClick={() => togglePhase("p4")}>
          <div className="phase-dot" style={{ background: "var(--orange)" }} />
          <div className="phase-title">Phase 3 — CEO: Growth & Distribution</div>
          <div
            className="phase-badge"
            style={{
              background: "var(--orange)22",
              color: "var(--orange)",
              border: "1px solid var(--orange)44",
            }}
          >
            5–10 hours
          </div>
          <span style={{ color: "var(--text3)", fontSize: 16 }}>{openPhases.p4 ? "▾" : "▸"}</span>
        </div>
        <div className={"phase-body" + (openPhases.p4 ? " open" : "")} id="p4">
          <div className="phase-time">⏱ 14:00 — 19:00 · CEO Responsibility</div>
          {check("w4a", "Update extension inventory spreadsheet")}
          {check(
            "w4b",
            "Write Twitter/X thread (3–5 tweets) about today's extension",
            "Include demo GIF, value prop, store link",
          )}
          {check(
            "w4c",
            "Post LinkedIn article about today's extension",
            "Behind-the-scenes angle, target devs & PMs",
          )}
          {check("w4d", "Reply to all comments & DMs from yesterday's posts")}
          {check("w4e", "Submit to ProductHunt / Reddit r/chrome if applicable")}
          {check("w4f", "Log today's user install numbers")}
          {check("w4g", "Record EOD summary in Daily Log")}
        </div>
      </div>
    </div>
  );
}

export function PostProdSection({
  active,
  initial,
  nicheStyleFn,
  run,
}: {
  active: boolean;
  initial: DashboardState;
  nicheStyleFn: (n: string) => React.CSSProperties;
  run: Run;
}) {
  const prod = initial.postProd;
  const totalInstalls = prod.reduce((s, p) => s + (p.installs ?? 0), 0);

  async function patch(
    pid: string,
    fn: (prev: PostProdPayload) => PostProdPayload,
  ) {
    await run(async () => updatePostProdData(pid, fn));
  }

  return (
    <div className={`view${active ? " active" : ""}`} id="view-postprod">
      <div className="page-hero">
        <div className="page-emoji">📦</div>
        <div className="page-title">Post Production</div>
        <div className="page-meta">
          Track growth, schedule posts, monitor live extensions
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">In Production</div>
          <div className="stat-val">{prod.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Live</div>
          <div className="stat-val" style={{ color: "var(--green)" }}>
            {prod.filter((p) => p.status === "Live").length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Installs</div>
          <div className="stat-val">{totalInstalls}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">X Posts</div>
          <div className="stat-val">{prod.reduce((s, p) => s + p.xPosts, 0)}</div>
        </div>
      </div>
      <div id="prod-list">
        {prod.length === 0 ? (
          <div
            style={{
              color: "var(--text3)",
              fontSize: 13,
              textAlign: "center",
              padding: 40,
            }}
          >
            No extensions in post production yet.
          </div>
        ) : (
          prod.map((p) => (
            <div key={p.id} className="prod-card">
              <div className="prod-header">
                <div style={{ flex: 1 }}>
                  <div className="prod-name">{p.name}</div>
                  <div style={{ fontSize: 12, color: "var(--text3)" }}>
                    Day {p.dayAdded} ·{" "}
                    <span
                      className="niche-badge"
                      style={nicheStyleFn(p.niche)}
                    >
                      {p.niche}
                    </span>
                  </div>
                </div>
                <select
                  className="sel"
                  value={p.status}
                  onChange={(ev) =>
                    patch(p.id, (prev) => ({ ...prev, status: ev.target.value }))
                  }
                >
                  <option>Developing</option>
                  <option>Review</option>
                  <option>Live</option>
                </select>
              </div>
              <div className="growth-row">
                <div className="growth-stat">
                  <div className="growth-val">{p.installs}</div>
                  <div className="growth-lbl">Installs</div>
                </div>
                <div className="growth-stat">
                  <div className="growth-val">{p.xPosts}</div>
                  <div className="growth-lbl">X Posts</div>
                </div>
                <div className="growth-stat">
                  <div className="growth-val">{p.linkedinPosts}</div>
                  <div className="growth-lbl">LinkedIn</div>
                </div>
                <div className="growth-stat">
                  <div className="growth-val">{p.score}</div>
                  <div className="growth-lbl">Viral Score</div>
                </div>
              </div>
              <div className="sched-row" style={{ marginBottom: 10 }}>
                <span>📅 Schedule X/LinkedIn post:</span>
                <input
                  type="date"
                  className="sched-input"
                  value={p.publishDate ?? ""}
                  onChange={(ev) =>
                    patch(p.id, (prev) => ({ ...prev, publishDate: ev.target.value }))
                  }
                />
                <input
                  className="sched-input"
                  style={{ flex: 1 }}
                  placeholder="Chrome Store URL"
                  value={p.storeUrl ?? ""}
                  onChange={(ev) =>
                    patch(p.id, (prev) => ({ ...prev, storeUrl: ev.target.value }))
                  }
                />
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: 8,
                }}
              >
                <div className="card-sm">
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--text3)",
                      marginBottom: 6,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    Today&apos;s Checklist
                  </div>
                  {(
                    ["logo", "ui", "store"] as const
                  ).map((k) => (
                    <div
                      key={k}
                      className="check-item"
                      role="presentation"
                      onClick={() =>
                        patch(p.id, (prev) => {
                          const base = prev.dailyChecks ?? {};
                          return {
                            ...prev,
                            dailyChecks: {
                              ...base,
                              [k]: !base[k],
                            },
                          };
                        })
                      }
                    >
                      <div
                        className={
                          "check-box" + (p.dailyChecks?.[k] ? " done" : "")
                        }
                      />
                      <div>
                        <div
                          className={
                            "check-label" +
                            (p.dailyChecks?.[k] ? " done" : "")
                          }
                        >
                          {k === "logo"
                            ? "Logo designed"
                            : k === "ui"
                              ? "UI/UX reviewed"
                              : "Published to store"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="card-sm">
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--text3)",
                      marginBottom: 6,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    CEO Actions
                  </div>
                  {(
                    [
                      ["xpost", "X post written"],
                      ["li", "LinkedIn posted"],
                      ["engage", "Engaged replies"],
                    ] as const
                  ).map(([k, label]) => (
                    <div
                      key={k}
                      className="check-item"
                      role="presentation"
                      onClick={() =>
                        patch(p.id, (prev) => {
                          const base = prev.dailyChecks ?? {};
                          return {
                            ...prev,
                            dailyChecks: {
                              ...base,
                              [k]: !base[k],
                            },
                          };
                        })
                      }
                    >
                      <div
                        className={
                          "check-box" + (p.dailyChecks?.[k] ? " done" : "")
                        }
                      />
                      <div
                        className={
                          "check-label" + (p.dailyChecks?.[k] ? " done" : "")
                        }
                      >
                        {label}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="card-sm">
                  <div
                    style={{
                      fontSize: 10,
                      color: "var(--text3)",
                      marginBottom: 6,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    Growth Metrics
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                    <span style={{ fontSize: 11, color: "var(--text2)" }}>Installs:</span>
                    <input
                      type="number"
                      className="sched-input"
                      style={{ width: 70 }}
                      value={p.installs}
                      onChange={(ev) =>
                        patch(p.id, (prev) => ({
                          ...prev,
                          installs: Number(ev.target.value) || 0,
                        }))
                      }
                      min={0}
                    />
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                    <span style={{ fontSize: 11, color: "var(--text2)" }}>X posts:</span>
                    <input
                      type="number"
                      className="sched-input"
                      style={{ width: 70 }}
                      value={p.xPosts}
                      onChange={(ev) =>
                        patch(p.id, (prev) => ({
                          ...prev,
                          xPosts: Number(ev.target.value) || 0,
                        }))
                      }
                      min={0}
                    />
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: "var(--text2)" }}>LinkedIn:</span>
                    <input
                      type="number"
                      className="sched-input"
                      style={{ width: 70 }}
                      value={p.linkedinPosts}
                      onChange={(ev) =>
                        patch(p.id, (prev) => ({
                          ...prev,
                          linkedinPosts: Number(ev.target.value) || 0,
                        }))
                      }
                      min={0}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
