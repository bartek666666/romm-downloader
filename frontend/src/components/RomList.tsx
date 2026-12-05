import { useState, useEffect } from "react";
import { GetRoms, EnqueueDownload, GetCovers } from "../../wailsjs/go/main/App";
import { useT } from "../i18n";

interface RomInfo {
  id: number;
  name: string;
  file_name: string;
  size_bytes: number;
  summary: string;
  cover_path: string;
}

interface RomPage {
  items: RomInfo[];
  total: number;
  limit: number;
  offset: number;
}

interface Props {
  serverID: string;
  platformID: number;
  platformName: string;
  onSelect: (rom: { id: number; name: string }) => void;
  onBack: () => void;
}

const PAGE_SIZE = 50;

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

export default function RomList({ serverID, platformID, platformName, onSelect, onBack }: Props) {
  const { t, tn } = useT();
  const [roms, setRoms] = useState<RomInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [queued, setQueued] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [covers, setCovers] = useState<Record<string, string>>({});

  const loadPage = (newOffset: number, term: string) => {
    setLoading(true);
    setError("");
    GetRoms(serverID, platformID, PAGE_SIZE, newOffset, term)
      .then((page: RomPage) => {
        const items = page.items || [];
        setRoms(items);
        setTotal(page.total);
        setOffset(newOffset);
        const paths = items.map((r) => r.cover_path).filter(Boolean);
        if (paths.length > 0) {
          GetCovers(serverID, paths).then((data) => {
            if (data) setCovers(data);
          });
        } else {
          setCovers({});
        }
      })
      .catch((e: any) => setError(e.toString()))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPage(0, "");
  }, [serverID, platformID]);

  const handleSearch = () => {
    setSearch(searchInput);
    loadPage(0, searchInput);
  };

  const handleClear = () => {
    setSearchInput("");
    setSearch("");
    loadPage(0, "");
  };

  const handleDownload = (rom: RomInfo) => {
    EnqueueDownload(serverID, platformID, rom.id, rom.name, rom.file_name, rom.size_bytes);
    setQueued((prev) => new Set(prev).add(rom.id));
  };

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="panel">
      <div className="panel-header">
        <button onClick={onBack}>{t("common.back")}</button>
        <h2>{platformName}</h2>
        <span className="muted">{tn("games", total)}</span>
      </div>

      <div className="search-bar">
        <input
          placeholder={t("roms.search")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        />
        <button className="primary" onClick={handleSearch}>{t("roms.searchButton")}</button>
        {search && <button onClick={handleClear}>{t("roms.clear")}</button>}
      </div>

      {loading && <p className="loading">{t("roms.loading")}</p>}
      {error && <p className="error">{error}</p>}

      <div className="list">
        {roms.map((rom) => (
          <div key={rom.id} className="list-item" onClick={() => onSelect({ id: rom.id, name: rom.name })}>
            {rom.cover_path && covers[rom.cover_path] ? (
              <img className="rom-cover" src={covers[rom.cover_path]} alt="" />
            ) : (
              <div className="rom-cover rom-cover-placeholder" />
            )}
            <div className="list-item-info">
              <strong>{rom.name}</strong>
              <span className="muted">
                {rom.file_name} — {formatSize(rom.size_bytes)}
              </span>
            </div>
            <button
              className="primary"
              disabled={queued.has(rom.id)}
              onClick={(e) => { e.stopPropagation(); handleDownload(rom); }}
            >
              {queued.has(rom.id) ? t("common.queued") : t("common.download")}
            </button>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            disabled={offset === 0}
            onClick={() => loadPage(offset - PAGE_SIZE, search)}
          >
            {t("roms.prev")}
          </button>
          <span className="muted">
            {t("roms.page", { page: currentPage, pages: totalPages })}
          </span>
          <button
            disabled={offset + PAGE_SIZE >= total}
            onClick={() => loadPage(offset + PAGE_SIZE, search)}
          >
            {t("roms.next")}
          </button>
        </div>
      )}
    </div>
  );
}
