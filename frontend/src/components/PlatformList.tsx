import { useState, useEffect } from "react";
import { GetPlatforms } from "../../wailsjs/go/main/App";
import { useT } from "../i18n";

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
  const { t, tn } = useT();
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
        <button onClick={onBack}>{t("common.back")}</button>
        <h2>{t("platforms.title", { server: serverName })}</h2>
      </div>

      {loading && <p className="loading">{t("platforms.loading")}</p>}
      {error && <p className="error">{error}</p>}

      <div className="list">
        {platforms.map((p) => (
          <div key={p.id} className="list-item" onClick={() => onSelect(p)}>
            <div className="list-item-info">
              <strong>{p.name}</strong>
              <span className="muted">{tn("games", p.rom_count)}</span>
            </div>
            <span className="badge">{p.slug}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
