import { useState, useEffect } from "react";
import { GetServers, AddServer, RemoveServer, TestConnection } from "../../wailsjs/go/main/App";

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
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", url: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [testing, setTesting] = useState(false);

  const load = () => {
    GetServers().then(setServers);
  };

  useEffect(load, []);

  const handleAdd = async () => {
    setError("");
    if (!form.url || !form.username || !form.password) {
      setError("Wypełnij wszystkie pola");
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
    setTesting(true);
    try {
      await TestConnection(form.url, form.username, form.password);
      setError("Połączenie OK!");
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
        <h2>Serwery RomM</h2>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? "Anuluj" : "+ Dodaj serwer"}
        </button>
      </div>

      {showForm && (
        <div className="form">
          <input
            placeholder="Nazwa (opcjonalnie)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            placeholder="URL (np. http://romm.local:8080)"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
          />
          <input
            placeholder="Użytkownik"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
          <input
            type="password"
            placeholder="Hasło"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <div className="form-buttons">
            <button onClick={handleTest} disabled={testing}>
              {testing ? "Testuję..." : "Test połączenia"}
            </button>
            <button className="primary" onClick={handleAdd}>
              Dodaj
            </button>
          </div>
          {error && <p className={error === "Połączenie OK!" ? "success" : "error"}>{error}</p>}
        </div>
      )}

      <div className="list">
        {servers.length === 0 && !showForm && (
          <p className="empty">Brak serwerów. Dodaj pierwszy serwer RomM.</p>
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
              Usuń
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
