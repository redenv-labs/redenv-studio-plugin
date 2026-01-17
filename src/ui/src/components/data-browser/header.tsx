import { useMutation } from "@tanstack/react-query";
import {
  BreadcrumbItem,
  Breadcrumbs,
  Button,
  Tooltip,
  useDisclosure,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
} from "@heroui/react";
import {
  Plus,
  RefreshCw,
  ArrowRightLeft,
  Download,
  FileJson,
  FileText,
} from "lucide-react";
import { useStudioStore } from "../../store/useStudioStore";
import SyncModal from "../sync/sync-modal";
import axios from "axios";
import { getBackendUrl } from "../../utils/url";

interface HeaderProps {
  onRefresh: () => void;
  isRefreshing: boolean;
  onAddSecret: () => void;
}

export function Header({ onRefresh, isRefreshing, onAddSecret }: HeaderProps) {
  const { selectedKey } = useStudioStore();
  const {
    isOpen: isSyncOpen,
    onOpen: onSyncOpen,
    onClose: onSyncClose,
  } = useDisclosure();

  const exportMutation = useMutation({
    mutationFn: async ({
      envName,
      format,
    }: {
      envName: string;
      format: "env" | "json";
    }) => {
      const response = await axios.post(getBackendUrl("/api/export"), {
        env: envName,
        format,
      });
      return { data: response.data, envName, format };
    },
    onSuccess: ({ data, envName, format }) => {
      const content = format === "json" ? JSON.stringify(data, null, 2) : data;

      const type = format === "json" ? "application/json" : "text/plain";
      const extension = format === "json" ? "json" : "env";

      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${envName}.${extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    onError: (err) => {
      console.error("Export failed", err);
    },
  });

  const handleExport = (format: "env" | "json") => {
    if (!selectedKey) return;
    const envName = selectedKey.split(":")[0];
    exportMutation.mutate({ envName, format });
  };

  return (
    <div className="h-14 border-b border-default-200 flex items-center justify-between px-4 bg-background/50 backdrop-blur-md sticky top-0 z-20">
      <div className="flex items-center gap-4">
        <Breadcrumbs>
          <BreadcrumbItem>
            {selectedKey?.split(":")[1] || "Select Environment"}
          </BreadcrumbItem>
          <BreadcrumbItem>
            {selectedKey?.split(":")[0] || "Project"}
          </BreadcrumbItem>
        </Breadcrumbs>
      </div>

      <div className="flex items-center gap-2">
        <div className="h-4 w-px bg-default-200 mx-1" />

        <Tooltip content="Sync Environments" closeDelay={0}>
          <Button
            isIconOnly
            variant="light"
            size="sm"
            onPress={onSyncOpen}
            className="text-default-500"
          >
            <ArrowRightLeft size={18} />
          </Button>
        </Tooltip>

        <Dropdown>
          <DropdownTrigger>
            <Button
              isIconOnly
              variant="light"
              size="sm"
              className="text-default-500"
              startContent={!exportMutation.isPending && <Download size={16} />}
              isLoading={exportMutation.isPending}
              isDisabled={!selectedKey}
            />
          </DropdownTrigger>
          <DropdownMenu
            aria-label="Export options"
            onAction={(key) => handleExport(key as "env" | "json")}
          >
            <DropdownItem
              key="env"
              startContent={<FileText size={16} className="text-default-500" />}
            >
              Download .env
            </DropdownItem>
            <DropdownItem
              key="json"
              startContent={<FileJson size={16} className="text-default-500" />}
            >
              Download JSON
            </DropdownItem>
          </DropdownMenu>
        </Dropdown>

        <Tooltip content="Refresh Secrets" closeDelay={0}>
          <Button
            isIconOnly
            variant="light"
            size="sm"
            onPress={onRefresh}
            isLoading={isRefreshing}
            className="text-default-500"
          >
            <RefreshCw size={18} />
          </Button>
        </Tooltip>

        <div className="h-4 w-px bg-default-200 mx-1" />

        <Button
          color="primary"
          size="sm"
          startContent={<Plus size={16} />}
          onPress={onAddSecret}
          className="font-medium"
        >
          Add Secret
        </Button>
      </div>

      <SyncModal
        isOpen={isSyncOpen}
        onClose={onSyncClose}
        initialSource={selectedKey?.split(":")[0]}
      />
    </div>
  );
}
