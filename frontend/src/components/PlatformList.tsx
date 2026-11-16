import { useState, useEffect } from "react";
import { GetPlatforms } from "../../wailsjs/go/main/App";

interface PlatformInfo {
  id: number;
  name: string;
  slug: string;
  rom_count: number;
}

interface Props {
  serverID: string;
  serverName: string;
  onSelect: (platform: PlatformInfo) => void;
  onBack: () => void;
}

export default function PlatformList({ serverID, serverName, onSelect, onBack }: Props) {
  const [platforms, setPlatforms] = useState<PlatformInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    GetPlatforms(serverID)
      .then(setPlatforms)
      .catch((e: any) => setError(e.toString()))
      .finally(() => setLoading(false));
  }, [serverID]);

  return (
    <div className="panel">
      <div className="panel-header">
        <button onClick={onBack}>← Wstecz</button>
        <h2>{serverName} — Platformy</h2>
      </div>

      {loading && <p className="loading">Ładowanie platform...</p>}
      {error && <p className="error">{error}</p>}

      <div className="list">
        {platforms.map((p) => (
          <div key={p.id} className="list-item" onClick={() => onSelect(p)}>
            <div className="list-item-info">
              <strong>{p.name}</strong>
              <span className="muted">{p.rom_count} gier</span>
            </div>
            <span className="badge">{p.slug}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
