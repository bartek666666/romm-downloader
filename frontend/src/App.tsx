import { useState } from "react";
import ServerList from "./components/ServerList";
import PlatformList from "./components/PlatformList";
import RomList from "./components/RomList";
import RomDetail from "./components/RomDetail";
import DownloadQueue from "./components/DownloadQueue";
import Settings from "./components/Settings";
import { useT } from "./i18n";

type View =
  | { page: "servers" }
  | { page: "platforms"; serverID: string; serverName: string }
  | { page: "roms"; serverID: string; platformID: number; platformName: string }
  | { page: "romDetail"; serverID: string; platformID: number; platformName: string; romID: number; romName: string };

function App() {
  const { t } = useT();
  const [view, setView] = useState<View>({ page: "servers" });
  const [tab, setTab] = useState<"browse" | "downloads" | "settings">("browse");

  return (
    <div className="app">
      <nav className="tabs">
        <button
          className={tab === "browse" ? "tab active" : "tab"}
          onClick={() => setTab("browse")}
        >
          {t("tab.browse")}
        </button>
        <button
          className={tab === "downloads" ? "tab active" : "tab"}
          onClick={() => setTab("downloads")}
        >
          {t("tab.downloads")}
        </button>
        <button
          className={tab === "settings" ? "tab active" : "tab"}
          onClick={() => setTab("settings")}
        >
          {t("tab.settings")}
        </button>
      </nav>

      <main className="content">
        {tab === "settings" ? (
          <Settings />
        ) : tab === "downloads" ? (
          <DownloadQueue />
        ) : view.page === "servers" ? (
          <ServerList
            onSelect={(srv) =>
              setView({ page: "platforms", serverID: srv.id, serverName: srv.name })
            }
          />
        ) : view.page === "platforms" ? (
          <PlatformList
            serverID={view.serverID}
            serverName={view.serverName}
            onSelect={(p) =>
              setView({
                page: "roms",
                serverID: view.serverID,
                platformID: p.id,
                platformName: p.name,
              })
            }
            onBack={() => setView({ page: "servers" })}
          />
        ) : view.page === "roms" ? (
          <RomList
            serverID={view.serverID}
            platformID={view.platformID}
            platformName={view.platformName}
            onSelect={(rom) =>
              setView({
                page: "romDetail",
                serverID: view.serverID,
                platformID: view.platformID,
                platformName: view.platformName,
                romID: rom.id,
                romName: rom.name,
              })
            }
            onBack={() =>
              setView({
                page: "platforms",
                serverID: view.serverID,
                serverName: "",
              })
            }
          />
        ) : (
          <RomDetail
            serverID={view.serverID}
            platformID={view.platformID}
            romID={view.romID}
            romName={view.romName}
            onBack={() =>
              setView({
                page: "roms",
                serverID: view.serverID,
                platformID: view.platformID,
                platformName: view.platformName,
              })
            }
          />
        )}
      </main>
    </div>
  );
}

export default App;
