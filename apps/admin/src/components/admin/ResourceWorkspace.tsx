"use client";

import {
  Archive,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Eye,
  LoaderCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { adminApi } from "@/lib/api/adminApi";
import {
  type AdminRecord,
  type AdminResource,
  type AdminStatus,
  type PublishingAction,
} from "@/lib/adminTypes";

import { ConfirmDialog } from "./ConfirmDialog";
import { ContentEditor } from "./ContentEditor";
import { useAdminToast } from "./AdminShell";
import { resourcePageInfo } from "./resourcePageInfo";

interface Intent {
  record: AdminRecord;
  action: PublishingAction | "delete" | "archive-message";
}

function recordLabel(resource: AdminResource, record: AdminRecord): string {
  if (resource === "messages") return record.subject || "Untitled message";
  if (resource === "media") return record.filename || "Unnamed media";
  return record.slug || record.key || record._id;
}

function statusLabel(status?: AdminStatus): string {
  if (!status) return "Unknown";
  return status.replace("-", " ");
}

function dateLabel(date?: string): string {
  if (!date) return "—";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(parsed);
}

function actionPrompt(action: Intent["action"], record: AdminRecord, resource: AdminResource) {
  const label = recordLabel(resource, record);
  if (action === "draft" && record.status === "archived") {
    return {
      title: "Restore this record as a draft?",
      description: `${label} will return to draft status and remain hidden from public responses.`,
      confirmLabel: "Restore as draft",
    };
  }
  const prompts: Record<Intent["action"], { title: string; description: string; confirmLabel: string; destructive?: boolean }> = {
    publish: {
      title: "Publish this content?",
      description: `${label} will become publicly visible in the portfolio.`,
      confirmLabel: "Publish",
    },
    republish: {
      title: "Republish updated content?",
      description: `Staged changes to ${label} will replace the public version.`,
      confirmLabel: "Republish",
    },
    unpublish: {
      title: "Unpublish this content?",
      description: `${label} will be removed from public portfolio responses immediately.`,
      confirmLabel: "Unpublish",
      destructive: true,
    },
    archive: {
      title: "Archive this content?",
      description: `${label} will be excluded from public reads. You can restore it as a draft later.`,
      confirmLabel: "Archive",
      destructive: true,
    },
    draft: {
      title: "Save this record as a draft?",
      description: `${label} will no longer be publicly visible. Staged edits will be applied to the draft.`,
      confirmLabel: "Save as draft",
      destructive: true,
    },
    delete: {
      title: "Delete this record?",
      description: `${label} will be permanently removed. This action cannot be undone.`,
      confirmLabel: "Delete record",
      destructive: true,
    },
    "archive-message": {
      title: "Archive this message?",
      description: `${label} will be moved out of the active inbox.`,
      confirmLabel: "Archive message",
      destructive: true,
    },
  };
  return prompts[action];
}

export function ResourceWorkspace({
  resource,
  initialStatus = "",
}: {
  resource: AdminResource;
  initialStatus?: string;
}) {
  const info = resourcePageInfo[resource];
  const notify = useAdminToast();
  const [records, setRecords] = useState<AdminRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [messageCounts, setMessageCounts] = useState<Record<string, number>>({});
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uniqueExists, setUniqueExists] = useState(false);
  const [editorRecord, setEditorRecord] = useState<AdminRecord | null | undefined>();
  const [intent, setIntent] = useState<Intent | null>(null);
  const [acting, setActing] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const activeRequestId = ++requestId.current;
    setLoading(true);
    setError("");
    if (resource === "messages" && Boolean(dateFrom) !== Boolean(dateTo)) {
      setError("Choose both a start and end date to filter messages.");
      setLoading(false);
      setRecords([]);
      setTotal(0);
      setPages(0);
      return;
    }
    if (resource === "messages" && dateFrom && dateTo && dateFrom > dateTo) {
      setError("The message start date must be on or before the end date.");
      setLoading(false);
      setRecords([]);
      setTotal(0);
      setPages(0);
      return;
    }
    try {
      const query = {
        page,
        limit: 10,
        sortBy: "updatedAt",
        sortOrder: "desc" as const,
        ...(statusFilter ? { status: statusFilter as AdminStatus } : {}),
        ...(search ? { search } : {}),
        ...(resource === "messages" && dateFrom && dateTo
          ? { from: dateFrom, to: dateTo }
          : {}),
        ...(resource === "settings" ? { key: "portfolio-ui" } : {}),
      };
      const summaryStatuses = ["new", "read", "replied", "archived"] as const;
      const [result, uniqueResult, summaries] = await Promise.all([
        adminApi.list(resource, query),
        resource === "about"
          ? adminApi.list(resource, { limit: 1 })
          : resource === "settings"
            ? adminApi.list(resource, { limit: 1, key: "portfolio-ui" })
            : Promise.resolve(null),
        resource === "messages"
          ? Promise.all(
              summaryStatuses.map((status) =>
                adminApi.list(resource, { ...query, status, page: 1, limit: 1 }),
              ),
            )
          : Promise.resolve([]),
      ]);
      if (requestId.current !== activeRequestId) return;
      setRecords(result.items);
      setTotal(result.pagination.total);
      setPages(result.pagination.pages);
      setUniqueExists(Boolean(uniqueResult?.pagination.total));
      setMessageCounts(
        Object.fromEntries(
          summaryStatuses.map((status, index) => [
            status,
            summaries[index]?.pagination.total ?? 0,
          ]),
        ),
      );
    } catch (loadError) {
      if (requestId.current !== activeRequestId) return;
      setError(loadError instanceof Error ? loadError.message : "The content list is unavailable.");
      setRecords([]);
      setTotal(0);
      setPages(0);
      setMessageCounts({});
    } finally {
      if (requestId.current === activeRequestId) setLoading(false);
    }
  }, [dateFrom, dateTo, page, resource, search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => {
      window.clearTimeout(timer);
      requestId.current += 1;
    };
  }, [load]);

  const isPublishable = resource !== "messages";
  const canCreate = !["about", "settings"].includes(resource) || !uniqueExists;
  const statusOptions = resource === "messages"
    ? ["new", "read", "replied", "archived"]
    : ["draft", "published", "archived"];

  const confirm = useMemo(
    () => intent ? actionPrompt(intent.action, intent.record, resource) : null,
    [intent, resource],
  );
  const closeEditor = useCallback(() => setEditorRecord(undefined), []);
  const cancelIntent = useCallback(() => setIntent(null), []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function saveRecord(payload: Record<string, unknown>): Promise<void> {
    if (editorRecord === null) {
      await adminApi.create(resource, payload);
      notify(`${info.title} saved as a draft.`);
      await load();
      return;
    }
    if (editorRecord) {
      await adminApi.update(resource, editorRecord._id, payload);
      notify(
        editorRecord.status === "published"
          ? "Changes staged. Republish to apply them publicly."
          : "Changes saved.",
      );
      await load();
    }
  }

  async function runIntent() {
    if (!intent) return;
    setActing(true);
    try {
      if (intent.action === "delete") {
        await adminApi.remove(resource, intent.record._id);
      } else if (intent.action === "archive-message") {
        await adminApi.update(resource, intent.record._id, { status: "archived" });
      } else {
        await adminApi.transition(resource, intent.record._id, intent.action);
      }

      const messages: Record<Intent["action"], string> = {
        publish: "Content published.",
        republish: "Staged changes are now published.",
        unpublish: "Content unpublished.",
        archive: "Content archived.",
        draft: "Record saved as a draft.",
        delete: "Record deleted.",
        "archive-message": "Message archived.",
      };
      notify(messages[intent.action]);
      setIntent(null);
      await load();
    } catch (actionError) {
      notify(
        actionError instanceof Error ? actionError.message : "The requested action failed.",
        "error",
      );
    } finally {
      setActing(false);
    }
  }

  async function toggleMessageStatus(record: AdminRecord) {
    try {
      const status = record.status === "read" || record.status === "replied"
        ? "unread"
        : "read";
      await adminApi.update(resource, record._id, { status });
      notify(status === "read" ? "Message marked as read." : "Message marked as unread.");
      await load();
    } catch (actionError) {
      notify(actionError instanceof Error ? actionError.message : "Message status could not be updated.", "error");
    }
  }

  function renderActions(record: AdminRecord) {
    const pending = Boolean(record.pendingChanges && Object.keys(record.pendingChanges).length);
    return (
      <div className="row-actions">
        {(resource === "messages" || record.status !== "archived") && (
          <button className="small-action" type="button" onClick={() => setEditorRecord(record)} aria-label={`${resource === "messages" ? "View" : "Edit"} ${recordLabel(resource, record)}`}>
            <Eye size={14} /> {resource === "messages" ? "View" : "Edit"}
          </button>
        )}
        {resource === "messages" ? (
          <>
            {record.status !== "archived" && (
              <button className="small-action" type="button" onClick={() => void toggleMessageStatus(record)}>
                {record.status === "read" ? "Mark unread" : "Mark read"}
              </button>
            )}
            {record.status === "archived" && (
              <button className="small-action" type="button" onClick={() => void toggleMessageStatus(record)}>
                <RotateCcw size={14} /> Restore to inbox
              </button>
            )}
            {record.status !== "archived" && (
              <button
                className="small-action"
                type="button"
                onClick={() => void adminApi.update(resource, record._id, { status: "replied" }).then(() => {
                  notify("Message marked as replied.");
                  return load();
                }).catch((actionError: unknown) => {
                  notify(actionError instanceof Error ? actionError.message : "Message status could not be updated.", "error");
                })}
              >
                Mark replied
              </button>
            )}
            {record.status !== "archived" && (
              <button className="small-action" type="button" onClick={() => setIntent({ record, action: "archive-message" })}>
                <Archive size={14} /> Archive
              </button>
            )}
          </>
        ) : (
          <>
            {record.status === "draft" && (
              <button className="small-action small-action-publish" type="button" onClick={() => setIntent({ record, action: "publish" })}>
                <Send size={14} /> Publish
              </button>
            )}
            {record.status === "published" && pending && (
              <button className="small-action small-action-publish" type="button" onClick={() => setIntent({ record, action: "republish" })}>
                <Send size={14} /> Republish
              </button>
            )}
            {record.status === "published" && (
              <>
                <button className="small-action" type="button" onClick={() => setIntent({ record, action: "draft" })}>
                  <Clock3 size={14} /> Save as draft
                </button>
                <button className="small-action" type="button" onClick={() => setIntent({ record, action: "unpublish" })}>
                  <X size={14} /> Unpublish
                </button>
              </>
            )}
            {record.status !== "archived" && (
              <button className="small-action" type="button" onClick={() => setIntent({ record, action: "archive" })}>
                <Archive size={14} /> Archive
              </button>
            )}
            {record.status === "archived" && (
              <button className="small-action" type="button" onClick={() => setIntent({ record, action: "draft" })}>
                <RotateCcw size={14} /> Restore as draft
              </button>
            )}
          </>
        )}
        <button className="small-action small-action-danger" type="button" onClick={() => setIntent({ record, action: "delete" })} aria-label={`Delete ${recordLabel(resource, record)}`}>
          <Trash2 size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div>
          <p className="eyebrow">{resource === "messages" ? "INBOX" : "CONTENT MODULE"}</p>
          <h2>{info.title}</h2>
          <p>{info.description}</p>
        </div>
        {resource === "media" && <span className="placeholder-badge">Metadata only · no uploads</span>}
        {resource !== "messages" && canCreate && (
          <button className="button button-primary" type="button" onClick={() => setEditorRecord(null)}>
            <Plus size={17} /> New {resource === "experiences" ? "experience" : resource === "media" ? "media metadata" : resource.slice(0, -1)}
          </button>
        )}
      </section>

      {resource === "messages" && (
        <div className="stat-grid message-summary-grid">
          {[
            ["new", "New"],
            ["read", "Read"],
            ["replied", "Replied"],
            ["archived", "Archived"],
          ].map(([status, label]) => (
            <div className="stat-card" key={status}>
              <span className="stat-label">{label} messages</span>
              <strong className="stat-value">{messageCounts[status] ?? 0}</strong>
            </div>
          ))}
        </div>
      )}

      {resource === "skills" && (
        <div className="info-strip">
          The current backend Skill model supports title, description, tags, icon, and order. Category and proficiency fields are not part of its API contract.
        </div>
      )}

      <section className="table-card">
        <div className="table-toolbar">
          <div className="table-count">{loading ? "Loading records…" : `${total} ${total === 1 ? "record" : "records"}`}</div>
          <div className="toolbar-controls">
            <form className="search-form" onSubmit={submitSearch}>
              <Search size={16} aria-hidden="true" />
              <label className="visually-hidden" htmlFor={`${resource}-search`}>Search {info.title.toLowerCase()}</label>
              <input
                id={`${resource}-search`}
                type="search"
                placeholder="Search…"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
              <button className="visually-hidden" type="submit">Search</button>
            </form>
            <label className="visually-hidden" htmlFor={`${resource}-status`}>Filter by status</label>
            <select
              id={`${resource}-status`}
              className="filter-select"
              value={statusFilter}
              onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
            >
              <option value="">All statuses</option>
              {statusOptions.map((status) => <option value={status} key={status}>{statusLabel(status as AdminStatus)}</option>)}
            </select>
            {resource === "messages" && (
              <>
                <label className="visually-hidden" htmlFor="messages-from">From date</label>
                <input id="messages-from" className="filter-select" type="date" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} />
                <label className="visually-hidden" htmlFor="messages-to">To date</label>
                <input id="messages-to" className="filter-select" type="date" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} />
              </>
            )}
            <button className="icon-button" type="button" onClick={() => void load()} aria-label="Refresh records" disabled={loading}>
              <RefreshCw size={16} className={loading ? "spin" : ""} />
            </button>
          </div>
        </div>

        {error && (
          <div className="table-error" role="alert">
            <CircleAlert size={18} />
            <div><strong>Could not load {info.title.toLowerCase()}</strong><p>{error}</p></div>
            <button className="button button-quiet" type="button" onClick={() => void load()}>Retry</button>
          </div>
        )}

        {!error && loading && (
          <div className="table-skeleton" aria-label="Loading records">
            {Array.from({ length: 5 }, (_, index) => <div className="skeleton-row" key={index}><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /></div>)}
          </div>
        )}

        {!error && !loading && records.length === 0 && (
          <div className="empty-state">
            <span className="empty-icon"><Eye size={22} /></span>
            <h3>{search || statusFilter ? "No matching records" : info.emptyTitle}</h3>
            <p>{search || statusFilter ? "Change your search or status filter and try again." : info.emptyDescription}</p>
            {!search && !statusFilter && resource !== "messages" && canCreate && (
              <button className="button button-primary" type="button" onClick={() => setEditorRecord(null)}>
                <Plus size={16} /> Create first record
              </button>
            )}
          </div>
        )}

        {!loading && !error && records.length > 0 && (
          <>
            <div className="table-scroll">
              <table className="content-table">
                <thead>
                  <tr><th scope="col">Content</th><th scope="col">Status</th><th scope="col">Updated</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr>
                </thead>
                <tbody>
                  {records.map((record) => {
                    const pending = Boolean(record.pendingChanges && Object.keys(record.pendingChanges).length);
                    return (
                      <tr key={record._id}>
                        <td>
                          <div className="record-title">{recordLabel(resource, record)}</div>
                          {resource === "messages" && <div className="record-subtitle">{record.name} · {record.email}</div>}
                          {resource === "media" && <div className="record-subtitle">{record.mimeType} · {record.sizeBytes?.toLocaleString()} bytes</div>}
                          {pending && <span className="pending-chip">Staged changes</span>}
                          <span className="record-id">ID · {record._id.slice(-8)}</span>
                        </td>
                        <td><span className={`status-pill status-${record.status ?? "unknown"}`}>{statusLabel(record.status)}</span></td>
                        <td className="date-cell">{dateLabel(record.updatedAt ?? record.createdAt)}</td>
                        <td>{renderActions(record)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>Page {page} of {Math.max(pages, 1)}</span>
              <div>
                <button className="icon-button" type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={17} /></button>
                <button className="icon-button" type="button" aria-label="Next page" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}><ChevronRight size={17} /></button>
              </div>
            </div>
          </>
        )}
      </section>

      {editorRecord !== undefined && (
        <ContentEditor
          key={`${resource}-${editorRecord?._id ?? "new"}`}
          resource={resource}
          record={editorRecord}
          onClose={closeEditor}
          onSave={saveRecord}
        />
      )}
      {confirm && intent && (
        <ConfirmDialog
          {...confirm}
          busy={acting}
          onCancel={cancelIntent}
          onConfirm={() => void runIntent()}
        />
      )}
      {isPublishable && <p className="footnote"><LoaderCircle size={13} /> Draft and archived records are excluded by the backend public API; publishing requires an explicit confirmed action.</p>}
    </div>
  );
}
