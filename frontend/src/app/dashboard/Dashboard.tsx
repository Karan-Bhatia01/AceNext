import { ArrowUpRight, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Community from "../../admin/Community";
import { Segmented } from "../../components/Segmented";
import { api, errorMessage } from "../../lib/api";
import { formatDate } from "../../lib/format";
import type { InterviewSummary, Job } from "../../lib/types";
import { interviewDetails, interviewLink } from "../insights";
import { ScoreTrend } from "./ScoreTrend";

type ViewMode = "board" | "list" | "trend";
type PracticeCard = {
  id: string;
  stage: "saved" | "live" | "completed" | "ready";
  company: string;
  role: string;
  meta: string;
  to: string;
};

const COLUMNS = [
  {
    id: "saved",
    title: "Saved roles",
    emptyText: "Job descriptions you save appear here.",
  },
  {
    id: "setup",
    title: "Set up interview",
    emptyText:
      "Start a new interview for a saved role or add one during setup.",
  },
  {
    id: "live",
    title: "In progress",
    emptyText: "Interviews you have started appear here.",
  },
  {
    id: "completed",
    title: "Practised",
    emptyText: "Completed interviews and scores appear here.",
  },
] as const;

function CompanyMark({ name }: { name: string }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-line bg-panel text-xs font-bold text-fg">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export default function Dashboard() {
  const [view, setView] = useState<ViewMode>("board");
  const [search, setSearch] = useState("");
  const [interviews, setInterviews] = useState<InterviewSummary[] | null>(null);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api<InterviewSummary[]>("/interviews"), api<Job[]>("/jobs")])
      .then(([loadedInterviews, loadedJobs]) => {
        if (!active) return;
        setInterviews(loadedInterviews);
        setJobs(loadedJobs);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const needle = search.trim().toLowerCase();
  const interviewCards = useMemo<PracticeCard[]>(
    () =>
      (interviews ?? []).map((interview) => ({
        id: interview.id,
        stage: interview.status,
        company: interview.company ?? "Company not stated",
        role: interview.role ?? "Interview",
        meta:
          interview.status === "completed" && interview.overall !== null
            ? `${interview.overall} / 5 · ${interviewDetails(interview)}`
            : interviewDetails(interview),
        to: interviewLink(interview),
      })),
    [interviews],
  );

  const jobCards = useMemo<PracticeCard[]>(
    () =>
      (jobs ?? []).map((job) => ({
        id: job.id,
        stage: "saved",
        company: job.requirements.company ?? "Company not stated",
        role: job.requirements.title,
        meta: `Saved ${formatDate(job.created_at)}`,
        to: "/app/interviews/new",
      })),
    [jobs],
  );

  const visibleInterviews = interviewCards.filter(
    (card) =>
      !needle ||
      `${card.company} ${card.role} ${card.meta}`
        .toLowerCase()
        .includes(needle),
  );
  const visibleJobs = jobCards.filter(
    (card) =>
      !needle ||
      `${card.company} ${card.role} ${card.meta}`
        .toLowerCase()
        .includes(needle),
  );
  const cardsByStage = {
    saved: visibleJobs,
    live: visibleInterviews.filter((card) => card.stage === "live"),
    completed: visibleInterviews.filter((card) => card.stage === "completed"),
  };

  const renderCard = (card: PracticeCard) => (
    <li key={card.id}>
      <Link
        to={card.to}
        className="group block rounded-xl border border-line bg-raised p-3.5 transition hover:border-muted"
      >
        <div className="flex items-start gap-2.5">
          <CompanyMark name={card.company} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-fg">
              {card.company}
            </p>
            <p className="truncate text-xs text-muted">{card.role}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate">{card.meta}</span>
          <ArrowUpRight
            size={13}
            className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg"
          />
        </div>
      </Link>
    </li>
  );

  return (
    <div className="flex h-full flex-col px-5 py-6 sm:px-7">
      <Community />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[22px] font-bold tracking-[-0.02em]">
            Practice Tracker
          </h1>
        </div>
        <label className="relative block">
          <span className="sr-only">Search roles or companies</span>
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies or roles"
            className="w-56 rounded-xl border border-line bg-bg py-2 pr-3 pl-9 text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none sm:w-64"
          />
        </label>
      </header>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Segmented
          label="Dashboard view"
          value={view}
          onChange={setView}
          options={[
            { value: "board", label: "Board" },
            { value: "list", label: "List" },
            { value: "trend", label: "Score trend" },
          ]}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-danger/30 bg-panel px-4 py-3 text-sm text-danger"
        >
          Couldn’t load dashboard data: {error}
        </p>
      )}
      {(!interviews || !jobs) && !error && (
        <p className="mt-6 text-sm text-muted" aria-live="polite">
          Loading your interviews and saved roles…
        </p>
      )}

      {view === "board" && interviews && jobs && (
        <div className="mt-5 flex flex-1 gap-3.5 overflow-x-auto pb-4">
          {COLUMNS.map((column) => {
            const cards = column.id === "setup" ? [] : cardsByStage[column.id];
            return (
              <section
                key={column.id}
                aria-label={column.title}
                className="flex min-h-[400px] w-[260px] shrink-0 flex-col rounded-2xl border border-line bg-panel p-3"
              >
                <div className="mb-3 flex items-center gap-2 px-1">
                  <h2 className="font-sans text-[14px] font-semibold text-fg">
                    {column.title}
                  </h2>
                  <span className="rounded-md border border-line bg-raised px-1.5 py-0.5 text-xs font-medium text-muted">
                    {column.id === "setup" ? "1" : cards.length}
                  </span>
                </div>
                {column.id === "setup" ? (
                  <div className="rounded-xl border border-line bg-raised/60 px-4 py-5 text-center text-xs leading-relaxed text-muted">
                    <p>{column.emptyText}</p>
                    <Link
                      to="/app/interviews/new"
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-fg px-3.5 py-2 text-sm font-medium text-bg transition hover:opacity-85"
                    >
                      <Plus size={15} /> Set up interview
                    </Link>
                  </div>
                ) : cards.length === 0 ? (
                  <div className="rounded-xl border border-line bg-raised/60 px-4 py-5 text-center text-xs leading-relaxed text-muted">
                    {needle ? "No matches for your search." : column.emptyText}
                  </div>
                ) : (
                  <ul className="flex flex-col gap-2.5">
                    {cards.map(renderCard)}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {view === "list" && interviews && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-raised">
          {visibleInterviews.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-muted">
              {needle ? "No sessions match your search." : "No interviews yet."}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {visibleInterviews.map((card) => (
                <li key={card.id}>
                  <Link
                    to={card.to}
                    className="group flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-panel"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CompanyMark name={card.company} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {card.company} — {card.role}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {card.meta}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="rounded-lg border border-line bg-panel px-2.5 py-1 text-xs text-muted">
                        {card.stage === "live"
                          ? "In progress"
                          : card.stage === "completed"
                            ? "Practised"
                            : "Ready"}
                      </span>
                      <ArrowUpRight
                        size={14}
                        className="text-muted group-hover:text-fg"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {view === "trend" && interviews && (
        <div className="mt-5 rounded-2xl border border-line bg-raised p-6 sm:p-8">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-[18px] font-bold tracking-[-0.015em]">
              Overall score over time
            </h2>
            <p className="text-xs text-muted">
              {
                interviews.filter(
                  (interview) =>
                    interview.status === "completed" &&
                    interview.overall !== null,
                ).length
              }{" "}
              scored sessions
            </p>
          </div>
          <ScoreTrend
            interviews={interviews.filter(
              (interview) =>
                interview.status === "completed" && interview.overall !== null,
            )}
          />
        </div>
      )}
    </div>
  );
}
