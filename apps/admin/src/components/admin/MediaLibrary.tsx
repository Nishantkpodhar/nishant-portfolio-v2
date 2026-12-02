"use client";

import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  Search,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";

import { AdminApiError, adminApi, type MediaUploadSignature } from "@/lib/api/adminApi";
import {
  localeLabels,
  portfolioLocales,
  type AdminListQuery,
  type AdminRecord,
  type PortfolioLocale,
} from "@/lib/adminTypes";

import { ConfirmDialog } from "./ConfirmDialog";
import { MediaAssetCard, MediaDetailDialog } from "./MediaAssetViews";
import { useAdminToast } from "./AdminShell";

const imageMaxBytes = 10 * 1024 * 1024;
const pdfMaxBytes = 20 * 1024 * 1024;

interface PendingDelete {
  record: AdminRecord;
}

function isAllowedFile(file: File): boolean {
  const allowed: Record<string, { extension: RegExp; maxBytes: number }> = {
    "image/jpeg": { extension: /\.(jpe?g)$/i, maxBytes: imageMaxBytes },
    "image/png": { extension: /\.png$/i, maxBytes: imageMaxBytes },
    "image/webp": { extension: /\.webp$/i, maxBytes: imageMaxBytes },
    "application/pdf": { extension: /\.pdf$/i, maxBytes: pdfMaxBytes },
  };
  const rule = allowed[file.type];
  return Boolean(rule && rule.extension.test(file.name) && file.size <= rule.maxBytes);
}

function cloudinaryUpload(
  file: File,
  signature: MediaUploadSignature,
  onProgress: (progress: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const data = new FormData();
    data.append("file", file);
    data.append("api_key", signature.apiKey);
    data.append("timestamp", String(signature.timestamp));
    data.append("signature", signature.signature);
    data.append("folder", signature.folder);
    data.append("public_id", signature.publicId);
    data.append("allowed_formats", signature.allowedFormats.join(","));
    data.append("overwrite", "false");

    const request = new XMLHttpRequest();
    request.open("POST", signature.uploadUrl);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
      } else {
        reject(new Error("Cloudinary rejected the upload. Check the file and try again."));
      }
    };
    request.onerror = () => reject(new Error("Cloudinary could not be reached."));
    request.onabort = () => reject(new Error("Upload was cancelled."));
    request.send(data);
  });
}

export function MediaLibrary() {
  const notify = useAdminToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [records, setRecords] = useState<AdminRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [resourceType, setResourceType] = useState<"image" | "raw" | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [altText, setAltText] = useState<Record<PortfolioLocale, string>>({
    en: "",
    hi: "",
    de: "",
    fr: "",
    es: "",
  });
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState<AdminRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query: AdminListQuery = {
        page,
        limit: 12,
        sortBy: "createdAt",
        sortOrder: "desc",
        ...(resourceType ? { resourceType } : {}),
        ...(search ? { search } : {}),
      };
      const result = await adminApi.list("media", query);
      setRecords(result.items);
      setTotal(result.pagination.total);
      setPages(result.pagination.pages);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "The Media Library is unavailable.");
      setRecords([]);
      setTotal(0);
      setPages(0);
    } finally {
      setLoading(false);
    }
  }, [page, resourceType, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, reloadCount]);

  function chooseFile(nextFile: File | undefined) {
    setUploadError("");
    if (!nextFile) return;
    if (!isAllowedFile(nextFile)) {
      setFile(null);
      setUploadError("Choose a JPEG, PNG, WebP image (up to 10 MiB) or PDF (up to 20 MiB).");
      return;
    }
    setFile(nextFile);
    setProgress(0);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function upload() {
    setUploadError("");
    if (!file) {
      setUploadError("Choose a file to upload.");
      return;
    }
    if (portfolioLocales.some((locale) => !altText[locale].trim())) {
      setUploadError("Add alternative text in all five languages before uploading.");
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const signature = await adminApi.createMediaUploadSignature({
        filename: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });
      await cloudinaryUpload(file, signature, setProgress);
      const record = await adminApi.confirmMediaUpload({
        uploadIntent: signature.uploadIntent,
        altText: portfolioLocales.map((language_id) => ({
          language_id,
          altText: altText[language_id].trim(),
        })),
      });
      notify(`${record.filename ?? "Media"} uploaded and verified.`);
      setFile(null);
      setAltText({ en: "", hi: "", de: "", fr: "", es: "" });
      setReloadCount((count) => count + 1);
    } catch (uploadFailure) {
      setUploadError(
        uploadFailure instanceof AdminApiError || uploadFailure instanceof Error
          ? uploadFailure.message
          : "Upload failed. Try again.",
      );
      notify("Media upload failed.", "error");
    } finally {
      setUploading(false);
    }
  }

  async function removeMedia() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await adminApi.remove("media", pendingDelete.record._id);
      notify("Media deleted.");
      setPendingDelete(null);
      if (selected?._id === pendingDelete.record._id) setSelected(null);
      setReloadCount((count) => count + 1);
    } catch (deleteError) {
      notify(deleteError instanceof Error ? deleteError.message : "Media could not be deleted.", "error");
    } finally {
      setDeleting(false);
    }
  }

  const confirm = pendingDelete
    ? {
        title: "Delete this media asset?",
        description: "The asset will be deleted from Cloudinary and the library. Deletion is blocked while any draft, staged, or published content references it.",
        confirmLabel: "Delete asset",
        destructive: true,
      }
    : null;

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div>
          <p className="eyebrow">CONTENT MODULE</p>
          <h2>Media Library</h2>
          <p>Upload images and PDFs, manage verified metadata, and select images for content.</p>
        </div>
        <span className="placeholder-badge">Signed uploads · server verified</span>
      </section>

      <section className="media-upload-card">
        <div className="media-upload-heading">
          <div><h3>Upload media</h3><p>JPEG, PNG, WebP up to 10 MiB; PDF up to 20 MiB.</p></div>
          <Upload size={19} aria-hidden="true" />
        </div>
        <div
          className={`media-dropzone ${dragging ? "media-dropzone-active" : ""}`}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={fileInput}
            className="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={onFileChange}
            aria-label="Choose an image or PDF to upload"
          />
          {file ? (
            <div className="media-selected-file">
              {file.type.startsWith("image/") ? <ImageIcon size={22} /> : <FileText size={22} />}
              <span><strong>{file.name}</strong><small>{(file.size / (1024 * 1024)).toFixed(2)} MiB</small></span>
              <button className="icon-button" type="button" aria-label="Remove selected file" onClick={() => setFile(null)} disabled={uploading}><X size={17} /></button>
            </div>
          ) : (
            <>
              <Upload size={24} aria-hidden="true" />
              <strong>Drop a file here or choose a file</strong>
              <span>Only supported formats and size limits are accepted.</span>
              <button className="button button-quiet" type="button" onClick={() => fileInput.current?.click()} disabled={uploading}>Choose file</button>
            </>
          )}
        </div>
        <p className="field-hint">Before upload, add required alternative text in English, Hindi, German, French, and Spanish.</p>
        {file && (
          <>
            <div className="media-alt-grid">
              {portfolioLocales.map((locale) => (
                <label className="form-field" key={locale} htmlFor={`media-alt-${locale}`}>
                  <span className="form-label">Alt text · {localeLabels[locale]} ({locale})</span>
                  <input
                    id={`media-alt-${locale}`}
                    value={altText[locale]}
                    maxLength={300}
                    required
                    onChange={(event) => setAltText((current) => ({ ...current, [locale]: event.target.value }))}
                    disabled={uploading}
                  />
                </label>
              ))}
            </div>
            {uploadError && <p className="field-error" role="alert">{uploadError}</p>}
            {uploading && <div className="media-progress" role="status"><span style={{ width: `${progress}%` }} /><small>{progress}% uploaded · verifying with backend</small></div>}
            <div className="button-row">
              <button className="button button-primary" type="button" onClick={() => void upload()} disabled={uploading}>
                {uploading ? <><LoaderCircle size={16} className="spin" /> Uploading…</> : <><Upload size={16} /> Upload and verify</>}
              </button>
            </div>
          </>
        )}
        {!file && uploadError && <p className="field-error" role="alert">{uploadError}</p>}
      </section>

      <section className="table-card">
        <div className="table-toolbar">
          <div className="table-count">{loading ? "Loading media…" : `${total} ${total === 1 ? "asset" : "assets"}`}</div>
          <div className="toolbar-controls">
            <form className="search-form" onSubmit={submitSearch}>
              <Search size={16} aria-hidden="true" />
              <label className="visually-hidden" htmlFor="media-search">Search media</label>
              <input id="media-search" type="search" placeholder="Search media…" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
              <button className="visually-hidden" type="submit">Search</button>
            </form>
            <label className="visually-hidden" htmlFor="media-type-filter">Filter by file type</label>
            <select id="media-type-filter" className="filter-select" value={resourceType} onChange={(event) => { setResourceType(event.target.value as "image" | "raw" | ""); setPage(1); }}>
              <option value="">All file types</option>
              <option value="image">Images</option>
              <option value="raw">Documents</option>
            </select>
            <button className="icon-button" type="button" onClick={() => setReloadCount((count) => count + 1)} aria-label="Refresh media" disabled={loading}>
              <LoaderCircle size={16} className={loading ? "spin" : ""} />
            </button>
          </div>
        </div>
        {error && <div className="table-error" role="alert"><CircleAlert size={18} /><div><strong>Could not load media</strong><p>{error}</p></div><button className="button button-quiet" type="button" onClick={() => setReloadCount((count) => count + 1)}>Retry</button></div>}
        {!error && loading && <div className="table-skeleton" aria-label="Loading media">{Array.from({ length: 4 }, (_, index) => <div className="skeleton-row" key={index}><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /></div>)}</div>}
        {!error && !loading && records.length === 0 && <div className="empty-state"><span className="empty-icon"><ImageIcon size={22} /></span><h3>{search || resourceType ? "No matching media" : "Your library is empty"}</h3><p>{search || resourceType ? "Try another search or file type." : "Upload your first image or PDF to get started."}</p></div>}
        {!error && !loading && records.length > 0 && (
          <>
            <div className="media-grid">
              {records.map((record) => (
                <MediaAssetCard
                  record={record}
                  key={record._id}
                  onDetails={() => setSelected(record)}
                  onDelete={() => setPendingDelete({ record })}
                />
              ))}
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

      {selected && (
        <MediaDetailDialog record={selected} onClose={() => setSelected(null)} />
      )}

      {confirm && pendingDelete && (
        <ConfirmDialog
          {...confirm}
          busy={deleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void removeMedia()}
        />
      )}
    </div>
  );
}
