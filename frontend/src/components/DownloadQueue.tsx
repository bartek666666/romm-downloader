import { useState, useEffect } from "react";
import {
  GetQueue,
  PauseDownload,
  ResumeDownload,
  RemoveDownload,
} from "../../wailsjs/go/main/App";
import { EventsOn } from "../../wailsjs/runtime/runtime";

interface DownloadTask {
  id: string;
  rom_name: string;
  file_name: string;
  total_bytes: number;
  done_bytes: number;
  status: string;
  error?: string;
  speed: number;
  eta: number;
}

interface ProgressEvent {
  task_id: string;
  done_bytes: number;
  total_bytes: number;
  progress: number;
  status: string;
  speed: number;
  eta: number;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

function formatSpeed(bps: number): string {
  if (bps <= 0) return "";
  if (bps < 1024) return bps + " B/s";
  if (bps < 1024 * 1024) return (bps / 1024).toFixed(0) + " KB/s";
  return (bps / (1024 * 1024)).toFixed(1) + " MB/s";
}

function formatETA(seconds: number): string {
  if (seconds <= 0) return "";
  if (seconds < 60) return seconds + "s";
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m + "m " + s + "s";
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h + "h " + m + "m";
}

function statusLabel(status: string): string {
  switch (status) {
    case "pending": return "Oczekuje";
    case "active": return "Pobieranie";
    case "paused": return "Pauza";
    case "completed": return "Gotowe";
    case "failed": return "Błąd";
    default: return status;
  }
}

export default function DownloadQueue() {
  const [tasks, setTasks] = useState<DownloadTask[]>([]);

  const load = () => {
    GetQueue().then((items: any[]) =>
      setTasks(items.map((t) => ({ ...t, speed: t.speed || 0, eta: t.eta || 0 })))
    );
  };

  useEffect(() => {
    load();
    const cancel = EventsOn("download:progress", (evt: ProgressEvent) => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === evt.task_id
            ? { ...t, done_bytes: evt.done_bytes, total_bytes: evt.total_bytes, status: evt.status, speed: evt.speed, eta: evt.eta }
            : t
        )
      );
    });
    return cancel;
  }, []);

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Pobieranie</h2>
        <button onClick={load}>Odśwież</button>
      </div>

      <div className="list">
        {tasks.length === 0 && (
          <p className="empty">Kolejka pusta. Wybierz gry do pobrania.</p>
        )}
        {tasks.map((task) => (
          <div key={task.id} className="list-item download-item">
            <div className="download-info">
              <strong>{task.rom_name}</strong>
              <span className="muted">{task.file_name}</span>
              <div className="progress-row">
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{
                      width: task.total_bytes > 0
                        ? `${(task.done_bytes / task.total_bytes) * 100}%`
                        : "0%",
                    }}
                  />
                </div>
                <span className="progress-text">
                  {formatSize(task.done_bytes)} / {formatSize(task.total_bytes)}
                  {task.status === "active" && task.speed > 0 && (
                    <> — {formatSpeed(task.speed)}</>
                  )}
                  {task.status === "active" && task.eta > 0 && (
                    <> — {formatETA(task.eta)}</>
                  )}
                </span>
              </div>
              <span className={`status status-${task.status}`}>
                {statusLabel(task.status)}
              </span>
              {task.error && <span className="error">{task.error}</span>}
            </div>
            <div className="download-actions">
              {task.status === "active" && (
                <button onClick={() => PauseDownload(task.id)}>Pauza</button>
              )}
              {task.status === "paused" && (
                <button onClick={() => ResumeDownload(task.id)}>Wznów</button>
              )}
              <button className="danger" onClick={() => {
                RemoveDownload(task.id);
                setTasks((prev) => prev.filter((t) => t.id !== task.id));
              }}>
                Usuń
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
