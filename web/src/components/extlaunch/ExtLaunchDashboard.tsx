"use client";

import { SignOutButton, UserButton } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, useTransition } from "react";
import type { CSSProperties } from "react";

import { clerkAuthPaths } from "@/lib/clerk-paths";

import { NICHES_ALL, NICHE_COLORS } from "@/lib/niches";
import {
  addCustomIdea,
  deleteCustomIdea,
  pickRandomIdea,
  saveDailyLog,
  setAttendanceDay,
  setCatalogIdeaDone,
  setCustomIdeaDone,
  setDashCheck,
  toggleAttendanceDay,
} from "@/server/actions/dashboard";
import { PostProdSection, WorkflowSection } from "@/components/extlaunch/sections";

import "./extlaunch.css";
import type { DashboardState } from "@/server/load-dashboard";

export type { DashboardState };

type ViewId = "dashboard" | "ideas" | "workflow" | "postprod" | "log";

export default function ExtLaunchDashboard({
  initial,
}: {
  initial: DashboardState;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const refresh = () =>
    startTransition(() => {
      router.refresh();
    });

  const run = async (fn: () => Promise<void>) => {
    await fn();
    refresh();
  };

  const [view, setView] = useState<ViewId>("dashboard");
  const [openPhases, setOpenPhases] = useState<Record<string, boolean>>({
    p0: false,
    p1: false,
    p2: false,
    p3: false,
    p4: false,
  });
  const [q, setQ] = useState("");
  const [nicheFilter, setNicheFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toast, setToast] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newNiche, setNewNiche] = useState<string>(NICHES_ALL[0]);
  const [newScore, setNewScore] = useState(72);

  const [logExt, setLogExt] = useState("");
  const [logDay, setLogDay] = useState(initial.currDay.toString());
  const [logCto, setLogCto] = useState("Build complete");
  const [logCeo, setLogCeo] = useState("Posted on X+LinkedIn");
  const [logInstalls, setLogInstalls] = useState("");
  const [logNotes, setLogNotes] = useState("");

  const toastMsg = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2000);
  }, []);

  const bs = useCallback((n: string): CSSProperties => {
    const c = NICHE_COLORS[n] ?? "#94a3b8";
    return {
      background: `${c}18`,
      color: c,
      border: `1px solid ${c}33`,
    };
  }, []);

  const sc = useCallback((s: number) => {
    return s >= 85 ? "#4ade80" : s >= 70 ? "#60a5fa" : "#a0a09a";
  }, []);

  const mergedStats = useMemo(() => {
    const done = initial.ideas.filter((i) => i.done).length;
    const total = initial.ideas.length;
    return {
      total,
      done,
      pending: total - done,
    };
  }, [initial.ideas]);

  const filteredIdeas = useMemo(() => {
    const ql = q.toLowerCase();
    return initial.ideas.filter((e) => {
      const mq =
        !ql ||
        e.name.toLowerCase().includes(ql) ||
        e.desc.toLowerCase().includes(ql) ||
        e.niche.toLowerCase().includes(ql);
      const mf = !nicheFilter || e.niche === nicheFilter;
      const sf =
        !statusFilter ||
        (statusFilter === "done" && e.done) ||
        (statusFilter === "pending" && !e.done);
      return mq && mf && sf;
    });
  }, [initial.ideas, q, nicheFilter, statusFilter]);

  const medals = ["🥇", "🥈", "🥉"];

  async function toggleIdea(row: DashboardState["ideas"][number], done: boolean) {
    await run(async () => {
      if (row.source === "catalog" && row.catalogId != null) {
        await setCatalogIdeaDone(row.catalogId, done);
      } else if (row.customId) {
        await setCustomIdeaDone(row.customId, done);
      }
      if (done && row.source === "catalog") {
        toastMsg(`Marked "${row.name}" executed → Post Production`);
      } else if (done) {
        toastMsg(`Marked "${row.name}" executed`);
      } else toastMsg(`Unmarked ${row.name}`);
    });
  }

  async function onSaveLog(e: React.FormEvent) {
    e.preventDefault();
    const ext = logExt.trim();
    if (!ext) {
      toastMsg("Enter an extension name.");
      return;
    }
    await run(async () => {
      await saveDailyLog({
        ext,
        day: Number(logDay) || initial.currDay,
        cto: logCto,
        ceo: logCeo,
        installs: parseInt(logInstalls || "0", 10) || 0,
        notes: logNotes,
      });
      setLogExt("");
      setLogInstalls("");
      setLogNotes("");
      toastMsg("Log entry saved!");
    });
  }

  async function onAddIdea(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) {
      toastMsg("Give your idea a name.");
      return;
    }
    await run(async () => {
      await addCustomIdea({
        name: newName,
        description: newDesc || "—",
        niche: newNiche,
        viralScore: newScore,
      });
      toastMsg(`Added "${newName}" to your vault`);
      setAddOpen(false);
      setNewName("");
      setNewDesc("");
      setNewScore(72);
    });
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(initial, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "extlaunch-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
    toastMsg("Exported JSON backup.");
  }

  const presentDays = Object.values(initial.attendance).filter(
    (x) => x === "present"
  ).length;
  const progPct = Math.min(100, presentDays);

  return (
    <div className={`extlaunch${isPending ? " opacity-95" : ""}`}>
      <h2 className="sr-only">
        Chrome Extension 100-Day Challenge — ExtLaunch Dashboard
      </h2>

      <div className="nav">
        <div className="nav-title">🧩 ExtLaunch</div>
        <button
          type="button"
          className={`nav-btn${view === "dashboard" ? " active" : ""}`}
          onClick={() => setView("dashboard")}
        >
          Dashboard
        </button>
        <button
          type="button"
          className={`nav-btn${view === "ideas" ? " active" : ""}`}
          onClick={() => setView("ideas")}
        >
          Ideas Vault
        </button>
        <button
          type="button"
          className={`nav-btn${view === "workflow" ? " active" : ""}`}
          onClick={() => setView("workflow")}
        >
          Daily Workflow
        </button>
        <button
          type="button"
          className={`nav-btn${view === "postprod" ? " active" : ""}`}
          onClick={() => setView("postprod")}
        >
          Post Production
        </button>
        <button
          type="button"
          className={`nav-btn${view === "log" ? " active" : ""}`}
          onClick={() => setView("log")}
        >
          Daily Log
        </button>
        <div className="nav-actions">
          <button type="button" className="ghost-btn" onClick={exportBackup}>
            Export backup
          </button>
          <UserButton />
          <SignOutButton redirectUrl={clerkAuthPaths.afterSignOut}>
            <button type="button" className="ghost-btn">
              Sign out
            </button>
          </SignOutButton>
        </div>
      </div>

      {/* DASHBOARD */}
      <div
        className={`view${view === "dashboard" ? " active" : ""}`}
        id="view-dashboard"
      >
        <div className="page-hero">
          <div className="page-emoji">🚀</div>
          <div className="page-title">100-Day Chrome Extension Challenge</div>
          <div className="page-meta">
            Goal: Ship 1 extension per day · Grow organically on X & LinkedIn ·
            Track everything
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Day</div>
            <div className="stat-val">{initial.currDay}</div>
            <div className="stat-sub">of 100</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Executed</div>
            <div className="stat-val" style={{ color: "var(--green)" }}>
              {mergedStats.done}
            </div>
            <div className="stat-sub">extensions tracked</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-val" style={{ color: "var(--accent)" }}>
              {mergedStats.pending}
            </div>
            <div className="stat-sub">ideas queued</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Days Present</div>
            <div className="stat-val">{presentDays}</div>
            <div className="stat-sub">attendance</div>
          </div>
        </div>

        <div className="today-pick">
          <div className="today-pick-title">Today&apos;s Idea to Build</div>
          <div className="today-pick-name">
            {initial.todayPick?.name ?? "—"}
          </div>
          <div className="today-pick-desc">{initial.todayPick?.desc ?? ""}</div>
          <button
            type="button"
            className="pick-btn"
            onClick={() =>
              run(async () => {
                await pickRandomIdea();
                toastMsg("Picked another idea");
              })
            }
          >
            ↻ Pick different idea
          </button>
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 14,
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 15 }}>
              Attendance Tracker — Day{" "}
              <span>{initial.currDay}</span> of 100
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="execute-btn"
                style={{ background: "var(--green)" }}
                onClick={() =>
                  run(async () => {
                    await setAttendanceDay(initial.currDay, "present");
                    toastMsg("Marked present today!");
                  })
                }
              >
                ✓ Present
              </button>
              <button
                type="button"
                className="execute-btn"
                style={{ background: "var(--red)" }}
                onClick={() =>
                  run(async () => {
                    await setAttendanceDay(initial.currDay, "absent");
                    toastMsg("Marked absent today.");
                  })
                }
              >
                ✗ Absent
              </button>
            </div>
          </div>
          <div className="prog-bar-bg">
            <div
              className="prog-bar-fill"
              style={{ width: `${progPct}%` }}
            />
          </div>
          <div
            style={{ fontSize: 11, color: "var(--text3)", marginBottom: 12 }}
          >
            {presentDays} days present / {Math.max(initial.currDay - 1, 0)}{" "}
            days elapsed
          </div>
          <div className="day-labels">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="day-lbl">
                {d}
              </div>
            ))}
          </div>
          <div className="att-grid">
            {Array.from({ length: 100 }, (_, i) => i + 1).map((day) => {
              const status = initial.attendance[day];
              const isToday = day === initial.currDay;
              const isFuture = day > initial.currDay;
              const cls =
                "att-day" +
                (status === "present"
                  ? " present"
                  : status === "absent"
                    ? " absent"
                    : "") +
                (isToday ? " today" : "") +
                (isFuture ? " future" : "");
              return (
                <div
                  key={day}
                  className={cls}
                  title={`Day ${day}`}
                  onClick={() =>
                    !isFuture &&
                    run(async () => {
                      await toggleAttendanceDay(day);
                    })
                  }
                >
                  {day}
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: "flex",
              gap: 16,
              marginTop: 8,
              fontSize: 11,
              color: "var(--text3)",
            }}
          >
            <span>
              <span style={{ color: "var(--green)" }}>■</span> Present
            </span>
            <span>
              <span style={{ color: "var(--red)" }}>■</span> Absent
            </span>
            <span>
              <span style={{ color: "var(--accent)" }}>■</span> Today
            </span>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div className="card">
            <div
              style={{
                fontSize: 11,
                color: "var(--purple)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                fontWeight: 600,
                marginBottom: 8,
              }}
            >
              CTO Phase (0–5 hrs)
            </div>
            {(
              [
                ["cto1", "Pick today's idea"],
                ["cto2", "Build production-ready extension"],
                ["cto3", "Debug & QA testing"],
                ["cto4", "CEO designs logo & reviews UI/UX"],
                ["cto5", "Publish to Chrome Web Store"],
              ] as const
            ).map(([k, lbl]) => (
              <div
                key={k}
                className="check-item"
                onClick={() =>
                  run(async () => {
                    await setDashCheck(
                      k,
                      !initial.dashChecks[k]
                    );
                  })
                }
              >
                <div
                  className={
                    "check-box" +
                    (initial.dashChecks[k] ? " done" : "")
                  }
                />
                <div>
                  <div
                    className={
                      "check-label" +
                      (initial.dashChecks[k] ? " done" : "")
                    }
                  >
                    {lbl}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="card">
            <div
              style={{
                fontSize: 11,
                color: "var(--orange)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                fontWeight: 600,
                marginBottom: 8,
              }}
            >
              CEO Phase (5–10 hrs)
            </div>
            {(
              [
                ["ceo1", "Manage extension inventory"],
                ["ceo2", "Write X (Twitter) post"],
                ["ceo3", "Write LinkedIn article"],
                ["ceo4", "Engage with audience / replies"],
                ["ceo5", "Track organic growth metrics"],
              ] as const
            ).map(([k, lbl]) => (
              <div
                key={k}
                className="check-item"
                onClick={() =>
                  run(async () => {
                    await setDashCheck(
                      k,
                      !initial.dashChecks[k]
                    );
                  })
                }
              >
                <div
                  className={
                    "check-box" +
                    (initial.dashChecks[k] ? " done" : "")
                  }
                />
                <div>
                  <div
                    className={
                      "check-label" +
                      (initial.dashChecks[k] ? " done" : "")
                    }
                  >
                    {lbl}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* IDEAS */}
      <div
        className={`view${view === "ideas" ? " active" : ""}`}
        id="view-ideas"
      >
        <div className="page-hero">
          <div className="page-emoji">💡</div>
          <div className="page-title">Ideas Vault</div>
          <div className="page-meta">
            {initial.totals.catalog + " library"} + yours · Ranked by viral
            potential
          </div>
        </div>
        <div className="toolbar">
          <input
            className="search-box"
            placeholder="Search ideas..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select
            className="sel"
            value={nicheFilter}
            onChange={(e) => setNicheFilter(e.target.value)}
          >
            <option value="">All niches</option>
            {NICHES_ALL.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <select
            className="sel"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All status</option>
            <option value="pending">Pending</option>
            <option value="done">Executed</option>
          </select>
          <button
            type="button"
            className="add-idea-btn"
            onClick={() => setAddOpen(true)}
          >
            + Add idea
          </button>
        </div>
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Total ideas</div>
            <div className="stat-val">{mergedStats.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Executed</div>
            <div className="stat-val" style={{ color: "var(--green)" }}>
              {mergedStats.done}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-val" style={{ color: "var(--accent)" }}>
              {mergedStats.pending}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Showing</div>
            <div className="stat-val">{filteredIdeas.length}</div>
          </div>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 32 }}>#</th>
                <th style={{ width: 175 }}>Extension Name</th>
                <th>What it does</th>
                <th style={{ width: 115 }}>Niche</th>
                <th style={{ width: 72 }}>Source</th>
                <th style={{ width: 90 }}>Viral Score</th>
                <th style={{ width: 84, textAlign: "center" }}>Done</th>
              </tr>
            </thead>
            <tbody>
              {filteredIdeas.map((e, i) => (
                <tr
                  key={e.stableKey}
                  className={e.done ? "done-row" : undefined}
                >
                  <td className="rank-cell">
                    {i < 3 && !nicheFilter && !q ? medals[i] ?? i + 1 : i + 1}
                  </td>
                  <td className="name-cell">
                    {e.name}
                    {e.source === "custom" ? (
                      <button
                        type="button"
                        className="del-btn"
                        style={{ marginLeft: 8 }}
                        title="Remove"
                        onClick={() =>
                          e.customId &&
                          run(async () => {
                            if (
                              !confirm(`Delete "${e.name}" from your vault?`)
                            )
                              return;
                            await deleteCustomIdea(e.customId!);
                            toastMsg(`Deleted "${e.name}"`);
                          })
                        }
                      >
                        ✕
                      </button>
                    ) : null}
                  </td>
                  <td className="desc-cell">{e.desc}</td>
                  <td>
                    <span className="niche-badge" style={bs(e.niche)}>
                      {e.niche}
                    </span>
                  </td>
                  <td>
                    <span className="niche-badge">
                      {e.source === "catalog" ? "Library" : "Yours"}
                    </span>
                  </td>
                  <td className="score-cell">
                    <div className="score-wrap">
                      <div className="score-bg">
                        <div
                          className="score-fill"
                          style={{
                            width: `${e.score}%`,
                            background: sc(e.score),
                          }}
                        />
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          color: "var(--text3)",
                          minWidth: 24,
                          textAlign: "right",
                        }}
                      >
                        {e.score}
                      </span>
                    </div>
                  </td>
                  <td className="chk-cell">
                    <input
                      type="checkbox"
                      className="idea-check"
                      checked={e.done}
                      onChange={(ev) =>
                        toggleIdea(e, ev.target.checked)
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredIdeas.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              color: "var(--text3)",
              padding: 40,
              fontSize: 13,
            }}
          >
            No ideas match your filters.
          </div>
        ) : null}
      </div>

      {/* Workflow */}
      <WorkflowSection
        active={view === "workflow"}
        openPhases={openPhases}
        setOpenPhases={setOpenPhases}
        checks={initial.checks}
        run={run}
      />

      <PostProdSection
        active={view === "postprod"}
        initial={initial}
        nicheStyleFn={bs}
        run={run}
      />

      {/* Log */}
      <div className={`view${view === "log" ? " active" : ""}`} id="view-log">
        <div className="page-hero">
          <div className="page-emoji">📋</div>
          <div className="page-title">Daily Log Database</div>
          <div className="page-meta">
            Automatic record of every day&apos;s activities
          </div>
        </div>
        <form className="card" style={{ marginBottom: 20 }} onSubmit={onSaveLog}>
          <div
            style={{ fontWeight: 600, marginBottom: 12, fontSize: 15 }}
          >
            Log Today&apos;s Entry
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 10,
              marginBottom: 10,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text3)",
                  marginBottom: 4,
                }}
              >
                Extension Built
              </div>
              <input
                className="search-box"
                style={{ width: "100%" }}
                placeholder="Extension name..."
                value={logExt}
                onChange={(e) => setLogExt(e.target.value)}
              />
            </div>
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text3)",
                  marginBottom: 4,
                }}
              >
                Day #
              </div>
              <input
                className="search-box"
                type="number"
                style={{ width: "100%" }}
                placeholder="1"
                min={1}
                max={100}
                value={logDay}
                onChange={(e) => setLogDay(e.target.value)}
              />
            </div>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text3)",
                  marginBottom: 4,
                }}
              >
                CTO Status
              </div>
              <select
                className="sel"
                style={{ width: "100%" }}
                value={logCto}
                onChange={(e) => setLogCto(e.target.value)}
              >
                <option>Build complete</option>
                <option>Debug needed</option>
                <option>Blocked</option>
                <option>Published</option>
              </select>
            </div>
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text3)",
                  marginBottom: 4,
                }}
              >
                CEO Status
              </div>
              <select
                className="sel"
                style={{ width: "100%" }}
                value={logCeo}
                onChange={(e) => setLogCeo(e.target.value)}
              >
                <option>Posted on X+LinkedIn</option>
                <option>Only X posted</option>
                <option>Scheduled</option>
                <option>In progress</option>
              </select>
            </div>
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text3)",
                  marginBottom: 4,
                }}
              >
                Installs Today
              </div>
              <input
                className="search-box"
                type="number"
                style={{ width: "100%" }}
                placeholder="0"
                value={logInstalls}
                onChange={(e) => setLogInstalls(e.target.value)}
              />
            </div>
          </div>
          <div style={{ marginBottom: 10 }}>
            <div
              style={{
                fontSize: 11,
                color: "var(--text3)",
                marginBottom: 4,
              }}
            >
              Notes
            </div>
            <input
              className="search-box"
              style={{ width: "100%" }}
              placeholder="Any blockers, wins, ideas..."
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
            />
          </div>
          <button type="submit" className="execute-btn" style={{ width: "100%", padding: 8 }}>
            + Save Log Entry
          </button>
        </form>
        <div id="log-list">
          {initial.logs.length === 0 ? (
            <div
              style={{
                color: "var(--text3)",
                fontSize: 13,
                textAlign: "center",
                padding: 40,
              }}
            >
              No log entries yet.
            </div>
          ) : (
            initial.logs.map((l) => (
              <div key={l.id} className="log-entry">
                <div className="log-date">
                  Day {l.day} · {l.dateLabel}
                </div>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 15,
                    marginBottom: 8,
                  }}
                >
                  {l.ext}
                </div>
                <div className="log-item">
                  <span className="log-role role-cto">CTO</span>
                  {l.cto}
                </div>
                <div className="log-item">
                  <span className="log-role role-ceo">CEO</span>
                  {l.ceo}
                </div>
                <div className="log-item">
                  <span className="log-role role-design">📊</span>
                  {l.installs} installs today
                </div>
                {l.notes ? (
                  <div
                    className="log-item"
                    style={{
                      marginTop: 4,
                      color: "var(--text2)",
                      fontStyle: "italic",
                    }}
                  >
                    &ldquo;{l.notes}&rdquo;
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>

      {addOpen ? (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal
          onClick={() => setAddOpen(false)}
        >
          <div className="modal" onClick={(ev) => ev.stopPropagation()}>
            <h3>Add a new idea</h3>
            <form onSubmit={onAddIdea}>
              <label>Name</label>
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
              <label>Description</label>
              <textarea
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
              <label>Niche</label>
              <select
                value={newNiche}
                onChange={(e) => setNewNiche(e.target.value)}
              >
                {NICHES_ALL.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <label>Viral score (0–100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={newScore}
                onChange={(e) => setNewScore(Number(e.target.value))}
              />
              <div className="modal-actions">
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => setAddOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="add-idea-btn">
                  Save idea
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <div className={`toast${toast ? " show" : ""}`} id="toast">
        {toast}
      </div>
    </div>
  );
}


