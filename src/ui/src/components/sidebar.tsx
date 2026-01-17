import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Database, FileCode, Key, ArchiveRestore, Rocket } from "lucide-react";
import { useStudioStore } from "../store/useStudioStore";
import { useSidebarConnection } from "../hooks/useSidebarConnection";
import { useSidebarResize } from "../hooks/useSidebarResize";
import { useIsMobile } from "../hooks/useIsMobile";
import { SidebarCollapsed } from "./sidebar/SidebarCollapsed";
import { SidebarExpanded } from "./sidebar/SidebarExpanded";

const NAV_ITEMS = [
  { id: "quick-start", label: "Quick Start", icon: Rocket },
  { id: "data", label: "Data Browser", icon: Database },
  { id: "schema", label: "Schema", icon: FileCode },
  { id: "tokens", label: "Access Tokens", icon: Key },
  { id: "backup-restore", label: "Backup & Restore", icon: ArchiveRestore },
];

export default function Sidebar() {
  const {
    activeTab,
    setActiveTab,
    isSidebarOpen,
    toggleSidebar,
    projectInfo,
    isConnected,
    isSessionExpired,
  } = useStudioStore();

  useSidebarConnection(); // Manages WS connection
  const { sidebarRef, startResizing, sidebarWidth } = useSidebarResize();
  const isMobile = useIsMobile();

  // Force collapse on mobile
  useEffect(() => {
    if (isMobile && isSidebarOpen) {
      toggleSidebar();
    }
  }, [isMobile, isSidebarOpen, toggleSidebar]);

  return (
    <motion.aside
      initial={false}
      animate={{
        width: isSidebarOpen && !isMobile ? sidebarWidth : 56,
      }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="h-full border-r border-default-200 flex flex-col relative overflow-hidden z-50"
      ref={sidebarRef as React.RefObject<HTMLDivElement>}
    >
      <AnimatePresence mode="wait">
        {!isSidebarOpen || isMobile ? (
          <motion.div
            key="collapsed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="h-full w-full"
          >
            <SidebarCollapsed
              navItems={NAV_ITEMS}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              toggleSidebar={toggleSidebar}
              isConnected={isConnected}
              projectInfo={projectInfo}
              isMobile={isMobile}
            />
          </motion.div>
        ) : (
          <motion.div
            key="expanded"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="h-full w-full"
          >
            <SidebarExpanded
              navItems={NAV_ITEMS}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              toggleSidebar={toggleSidebar}
              isConnected={isConnected}
              sidebarRef={sidebarRef as React.RefObject<HTMLDivElement>}
              sidebarWidth={sidebarWidth}
              startResizing={startResizing}
              isSessionExpired={isSessionExpired}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
}
