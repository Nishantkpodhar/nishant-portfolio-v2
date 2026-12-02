"use client";

import { FileText, Trash2, X } from "lucide-react";
import Image from "next/image";

import type { AdminRecord } from "@/lib/adminTypes";

export function MediaAssetCard({
  record,
  onDetails,
  onDelete,
}: {
  record: AdminRecord;
  onDetails: () => void;
  onDelete: () => void;
}) {
  const filename = record.filename ?? "Unnamed media";
  const altText = record.altText?.find((translation) => translation.language_id === "en")?.altText;
  return (
    <article className="media-card">
      <button className="media-preview" type="button" onClick={onDetails} aria-label={`View ${filename}`}>
        {record.resourceType === "image" && record.url
          ? <Image src={record.url} alt={altText ?? filename} width={480} height={320} unoptimized />
          : <FileText size={34} aria-hidden="true" />}
      </button>
      <div className="media-card-meta">
        <strong title={filename}>{filename}</strong>
        <span>{record.format?.toUpperCase() ?? record.mimeType} · {record.sizeBytes?.toLocaleString()} bytes</span>
      </div>
      <div className="media-card-actions">
        <button className="small-action" type="button" onClick={onDetails}>Details</button>
        <button className="small-action small-action-danger" type="button" aria-label={`Delete ${filename}`} onClick={onDelete}>
          <Trash2 size={14} /> Delete
        </button>
      </div>
    </article>
  );
}

export function MediaDetailDialog({
  record,
  onClose,
}: {
  record: AdminRecord;
  onClose: () => void;
}) {
  const altText = record.altText?.find((translation) => translation.language_id === "en")?.altText;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="confirm-modal media-detail-modal" role="dialog" aria-modal="true" aria-labelledby="media-detail-title">
        <header className="editor-header">
          <div><p className="eyebrow">MEDIA DETAILS</p><h2 id="media-detail-title">{record.filename}</h2></div>
          <button className="icon-button" type="button" aria-label="Close media details" onClick={onClose}><X size={19} /></button>
        </header>
        {record.resourceType === "image" && record.url
          ? <Image className="media-detail-preview" src={record.url} alt={altText ?? record.filename ?? "Portfolio image"} width={720} height={480} unoptimized />
          : record.url
            ? <a className="button button-quiet" href={record.url} target="_blank" rel="noreferrer">Open PDF</a>
            : <p className="field-hint">Preview unavailable because this record has no URL.</p>}
        <dl className="media-detail-list">
          <div><dt>Format</dt><dd>{record.format ?? record.mimeType}</dd></div>
          <div><dt>Size</dt><dd>{record.sizeBytes?.toLocaleString()} bytes</dd></div>
          <div><dt>Dimensions</dt><dd>{record.width && record.height ? `${record.width} × ${record.height}` : "Not applicable"}</dd></div>
          <div><dt>Public ID</dt><dd>{record.publicId ?? "Unavailable"}</dd></div>
        </dl>
        <div className="button-row"><button className="button button-quiet" type="button" onClick={onClose}>Close</button></div>
      </section>
    </div>
  );
}
