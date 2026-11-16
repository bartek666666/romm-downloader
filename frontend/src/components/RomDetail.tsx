import { useState, useEffect } from "react";
import { GetRomDetail, EnqueueDownload } from "../../wailsjs/go/main/App";

interface RomDetailInfo {
  id: number;
  name: string;
  file_name: string;
  size_bytes: number;
  summary: string;
  cover_url: string;
  regions: string[];
  languages: string[];
  tags: string[];
}

interface Props {
  serverID: string;
  platformID: number;
  romID: number;
  romName: string;
  onBack: () => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

export default function RomDetail({ serverID, platformID, romID, romName, onBack }: Props) {
  const [detail, setDetail] = useState<RomDetailInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [queued, setQueued] = useState(false);

  useEffect(() => {
    setLoading(true);
    GetRomDetail(serverID, romID)
      .then((d: RomDetailInfo) => setDetail(d))
      .catch((e: any) => setError(e.toString()))
      .finally(() => setLoading(false));
  }, [serverID, romID]);

  const handleDownload = () => {
    if (!detail) return;
    EnqueueDownload(serverID, platformID, detail.id, detail.name, detail.file_name, detail.size_bytes);
    setQueued(true);
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <button onClick={onBack}>← Wstecz</button>
        <h2>{romName}</h2>
      </div>

      {loading && <p className="loading">Ładowanie szczegółów...</p>}
      {error && <p className="error">{error}</p>}

      {detail && (
        <div className="rom-detail">
          <div className="rom-detail-top">
            {detail.cover_url ? (
              <img className="rom-detail-cover" src={detail.cover_url} alt="" />
            ) : (
              <div className="rom-detail-cover rom-cover-placeholder" />
            )}
            <div className="rom-detail-meta">
              <h3>{detail.name}</h3>
              <p className="muted">{detail.file_name} — {formatSize(detail.size_bytes)}</p>

              {detail.regions && detail.regions.length > 0 && (
                <div className="rom-detail-tags">
                  {detail.regions.map((r) => <span key={r} className="badge">{r}</span>)}
                </div>
              )}

              {detail.languages && detail.languages.length > 0 && (
                <div className="rom-detail-tags">
                  {detail.languages.map((l) => <span key={l} className="badge">{l}</span>)}
                </div>
              )}

              {detail.tags && detail.tags.length > 0 && (
                <div className="rom-detail-tags">
                  {detail.tags.map((t) => <span key={t} className="badge badge-tag">{t}</span>)}
                </div>
              )}

              <button
                className="primary"
                disabled={queued}
                onClick={handleDownload}
                style={{ marginTop: 12 }}
              >
                {queued ? "W kolejce" : "Pobierz"}
              </button>
            </div>
          </div>

          {detail.summary && (
            <div className="rom-detail-summary">
              <p>{detail.summary}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
