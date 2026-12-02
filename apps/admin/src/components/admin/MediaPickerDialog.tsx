"use client";

import { ChevronLeft, ChevronRight, CircleAlert, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";

import { adminApi } from "@/lib/api/adminApi";
import type { AdminRecord } from "@/lib/adminTypes";

export function MediaPickerDialog({
  onSelect,
  onClose,
}: {
  onSelect: (record: AdminRecord) => void;
  onClose: () => void;
}) {
  const [records, setRecords] = useState<AdminRecord[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      void adminApi.list("media", {
        page,
        limit: 12,
        sortBy: "createdAt",
        sortOrder: "desc",
        resourceType: "image",
        ...(search ? { search } : {}),
      }).then((result) => {
        if (!active) return;
        setRecords(result.items.filter((record) => record.resourceType === "image" && typeof record.url === "string"));
        setPages(result.pagination.pages);
      }).catch((loadError: unknown) => {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "The Media Library is unavailable.");
        setRecords([]);
        setPages(0);
      }).finally(() => {
        if (active) setLoading(false);
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, search]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        className="confirm-modal media-picker-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-picker-title"
      >
        <header className="editor-header">
          <div>
            <p className="eyebrow">MEDIA LIBRARY</p>
            <h2 id="media-picker-title">Choose an image</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Close media picker" onClick={onClose}>
            <X size={19} />
          </button>
        </header>
        <form className="search-form media-picker-search" onSubmit={submitSearch}>
          <label className="visually-hidden" htmlFor="media-picker-search">Search images</label>
          <input
            id="media-picker-search"
            type="search"
            placeholder="Search images…"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
          <button className="button button-quiet" type="submit">Search</button>
        </form>
        {error && <div className="table-error" role="alert"><CircleAlert size={18} />{error}</div>}
        {!error && loading && <p className="field-hint" role="status">Loading images…</p>}
        {!error && !loading && records.length === 0 && (
          <div className="empty-state">
            <h3>No images available</h3>
            <p>Upload an image to the Media Library before selecting it.</p>
          </div>
        )}
        {!error && !loading && records.length > 0 && (
          <div className="media-picker-grid">
            {records.map((record) => (
              <button
                type="button"
                className="media-picker-item"
                key={record._id}
                onClick={() => onSelect(record)}
              >
                {record.url
                  ? <Image src={record.url} alt={record.altText?.find((translation) => translation.language_id === "en")?.altText ?? record.filename ?? "Portfolio image"} width={240} height={160} unoptimized />
                  : <span className="media-picker-unavailable">Preview unavailable</span>}
                <span>{record.filename}</span>
              </button>
            ))}
          </div>
        )}
        <footer className="pagination">
          <span>Page {page} of {Math.max(pages, 1)}</span>
          <div>
            <button className="icon-button" type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}>
              <ChevronLeft size={17} />
            </button>
            <button className="icon-button" type="button" aria-label="Next page" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>
              <ChevronRight size={17} />
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
