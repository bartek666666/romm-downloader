import { useState, useEffect } from "react";
import { GetDownloadDir, SelectDownloadDir } from "../../wailsjs/go/main/App";

export default function Settings() {
  const [downloadDir, setDownloadDir] = useState("");

  useEffect(() => {
    GetDownloadDir().then(setDownloadDir);
  }, []);

  const handleSelectDir = async () => {
    try {
      const dir = await SelectDownloadDir();
      if (dir) setDownloadDir(dir);
    } catch (e: any) {
      console.error(e);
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
    </div>
  );
}
