import { useState, useEffect } from "react";
import { GetServers, AddServer, RemoveServer, TestConnection } from "../../wailsjs/go/main/App";
import { useT } from "../i18n";

interface ServerInfo {
  id: string;
  name: string;
  url: string;
  username: string;
}

interface Props {
  onSelect: (server: ServerInfo) => void;
}

export default function ServerList({ onSelect }: Props) {
  const { t } = useT();
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", url: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [testing, setTesting] = useState(false);

  const load = () => {
    GetServers().then(setServers);
  };

  useEffect(load, []);

  const handleAdd = async () => {
    setError("");
    setSuccess("");
    if (!form.url || !form.username || !form.password) {
      setError(t("servers.fillAll"));
      return;
    }
    try {
      const srv = await AddServer(
        form.name || form.url,
        form.url,
        form.username,
        form.password
      );
      setServers((prev) => [...prev, srv]);
      setForm({ name: "", url: "", username: "", password: "" });
      setShowForm(false);
    } catch (e: any) {
      setError(e.toString());
    }
  };

  const handleTest = async () => {
    setError("");
    setSuccess("");
    setTesting(true);
    try {
      await TestConnection(form.url, form.username, form.password);
      setSuccess(t("servers.connectionOk"));
    } catch (e: any) {
      setError(e.toString());
    }
    setTesting(false);
  };

  const handleRemove = async (id: string) => {
    await RemoveServer(id);
    setServers((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>{t("servers.title")}</h2>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? t("servers.cancel") : t("servers.add")}
        </button>
      </div>

      {showForm && (
        <div className="form">
          <input
            placeholder={t("servers.name")}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            placeholder={t("servers.url")}
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
          />
          <input
            placeholder={t("servers.username")}
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
          <input
            type="password"
            placeholder={t("servers.password")}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <div className="form-buttons">
            <button onClick={handleTest} disabled={testing}>
              {testing ? t("servers.testing") : t("servers.test")}
            </button>
            <button className="primary" onClick={handleAdd}>
              {t("servers.submit")}
            </button>
          </div>
          {success && <p className="success">{success}</p>}
          {error && <p className="error">{error}</p>}
        </div>
      )}

      <div className="list">
        {servers.length === 0 && !showForm && (
          <p className="empty">{t("servers.empty")}</p>
        )}
        {servers.map((srv) => (
          <div key={srv.id} className="list-item" onClick={() => onSelect(srv)}>
            <div className="list-item-info">
              <strong>{srv.name}</strong>
              <span className="muted">{srv.url}</span>
            </div>
            <button
              className="danger"
              onClick={(e) => {
                e.stopPropagation();
                handleRemove(srv.id);
              }}
            >
              {t("common.remove")}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
