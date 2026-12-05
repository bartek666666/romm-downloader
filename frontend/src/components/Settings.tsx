import { useState, useEffect } from "react";
import {
  GetDownloadDir,
  SelectDownloadDir,
  GetSpeedLimit,
  SetSpeedLimit,
} from "../../wailsjs/go/main/App";
import { useT, LangPref } from "../i18n";

const SPEED_OPTIONS = [
  { label: "512 KB/s", value: 512 * 1024 },
  { label: "1 MB/s", value: 1024 * 1024 },
  { label: "2 MB/s", value: 2 * 1024 * 1024 },
  { label: "5 MB/s", value: 5 * 1024 * 1024 },
  { label: "10 MB/s", value: 10 * 1024 * 1024 },
];

export default function Settings() {
  const { t, pref, setPref } = useT();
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
        <h2>{t("settings.title")}</h2>
      </div>

      <div className="settings-section">
        <label className="settings-label">{t("settings.downloadDir")}</label>
        <div className="settings-row">
          <span className="settings-value">{downloadDir}</span>
          <button onClick={handleSelectDir}>{t("settings.change")}</button>
        </div>
      </div>

      <div className="settings-section">
        <label className="settings-label">{t("settings.speedLimit")}</label>
        <div className="settings-row">
          <select value={speedLimit} onChange={handleSpeedChange} className="settings-select">
            <option value={0}>{t("settings.noLimit")}</option>
            {SPEED_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="settings-section">
        <label className="settings-label">{t("settings.language")}</label>
        <div className="settings-row">
          <select
            value={pref}
            onChange={(e) => setPref(e.target.value as LangPref)}
            className="settings-select"
          >
            <option value="">{t("settings.languageAuto")}</option>
            <option value="en">English</option>
            <option value="pl">Polski</option>
          </select>
        </div>
      </div>
    </div>
  );
}
