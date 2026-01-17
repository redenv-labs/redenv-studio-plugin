import NavigationBar from "./components/navigation-bar";
import Sidebar from "./components/sidebar";
import { useStudioStore } from "./store/useStudioStore";
import SchemaVisualizer from "./components/schema-visualizer";

import DataBrowser from "./components/data-browser";
import { useUrlSync } from "./hooks/useUrlSync";
import SessionExpiredModal from "./components/session-expired-modal";
import BackupRestore from "./components/backup-restore";

import TokenManager from "./components/tokens/token-manager";
import { Keybindy } from "@keybindy/react";
import { useTheme } from "next-themes";
import QuickStart from "./components/quick-start";

function App() {
  useUrlSync();
  const { activeTab } = useStudioStore();
  const { setTheme, theme } = useTheme();

  return (
    <Keybindy
      shortcuts={[
        {
          keys: ["F2"],
          handler: () => {
            setTheme(theme === "dark" ? "light" : "dark");
          },
        },
      ]}
    >
      <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
        <NavigationBar />
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />
          <main className="flex-1 relative overflow-hidden">
            {activeTab === "quick-start" && <QuickStart />}
            {activeTab === "data" && <DataBrowser />}
            {activeTab === "schema" && <SchemaVisualizer />}
            {activeTab === "tokens" && <TokenManager />}
            {activeTab === "backup-restore" && <BackupRestore />}
          </main>
        </div>
        <SessionExpiredModal />
      </div>
    </Keybindy>
  );
}

export default App;
