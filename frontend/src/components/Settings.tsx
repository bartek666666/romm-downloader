import { useState, useEffect } from "react";
import {
  GetDownloadDir,
  SelectDownloadDir,
  GetSpeedLimit,
  SetSpeedLimit,
} from "../../wailsjs/go/main/App";

const SPEED_OPTIONS = [
  { label: "Bez limitu", value: 0 },
  { label: "512 KB/s", value: 512 * 1024 },
  { label: "1 MB/s", value: 1024 * 1024 },
  { label: "2 MB/s", value: 2 * 1024 * 1024 },
  { label: "5 MB/s", value: 5 * 1024 * 1024 },
  { label: "10 MB/s", value: 10 * 1024 * 1024 },
];

export default function Settings() {
  const [downloadDir, setDownloadDir] = useState("");
  const [speedLimit, setSpeedLimit] = useState(0);

  useEffect(() => {
    GetDownloadDir().then(setDownloadDir);
    GetSpeedLimit().then(setSpeedLimit);
  }, []);

  const handleSelectDir = async () => {
    try {
      const dir = await SelectDownloadDir();
      if (dir) setDownloadDir(dir);
    } catch (e: any) {
      console.error(e);
    }
  };

  const handleSpeedChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = Number(e.target.value);
    try {
      await SetSpeedLimit(val);
      setSpeedLimit(val);
    } catch (err: any) {
      console.error(err);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Ustawienia</h2>
      </div>

      <div className="settings-section">
        <label className="settings-label">Katalog pobierania</label>
        <div className="settings-row">
          <span className="settings-value">{downloadDir}</span>
          <button onClick={handleSelectDir}>Zmień</button>
        </div>
      </div>

      <div className="settings-section">
        <label className="settings-label">Limit prędkości pobierania</label>
        <div className="settings-row">
          <select value={speedLimit} onChange={handleSpeedChange} className="settings-select">
            {SPEED_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
