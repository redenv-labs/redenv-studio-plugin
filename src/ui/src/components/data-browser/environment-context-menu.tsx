import {
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
  DropdownSection,
} from "@heroui/react";
import {
  Trash2,
  Pencil,
  Copy,
  ArrowRightLeft,
  FileText,
  FileJson,
  Plus,
} from "lucide-react";

interface EnvironmentContextMenuProps {
  children?: React.ReactNode;
  onDelete: () => void;
  onRename?: () => void;
  onSync: () => void;
  onExport: (format: "env" | "json") => void;
  onAddSecret: () => void;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  position?: { x: number; y: number } | null;
  envName: string;
}

export default function EnvironmentContextMenu({
  children,
  onDelete,
  onRename,
  onSync,
  onExport,
  onAddSecret,
  isOpen,
  onOpenChange,
  position,
  envName,
}: EnvironmentContextMenuProps) {
  return (
    <Dropdown
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="bottom-start"
      classNames={{
        content:
          "min-w-[220px] border-small border-default-100 bg-content1 p-1 shadow-medium rounded-medium",
      }}
      triggerScaleOnOpen={false}
      closeOnSelect={true}
    >
      <DropdownTrigger>
        {position ? (
          <div
            className="fixed w-0 h-0"
            style={{ top: position.y, left: position.x }}
          />
        ) : (
          children
        )}
      </DropdownTrigger>
      <DropdownMenu
        aria-label="Environment Actions"
        variant="flat"
        disabledKeys={["rename"]}
        itemClasses={{
          base: "rounded-md",
        }}
      >
        <DropdownSection title={envName} showDivider>
          <DropdownItem
            key="add_secret"
            startContent={<Plus size={16} className="text-default-500" />}
            onPress={onAddSecret}
          >
            Add Secret
          </DropdownItem>
          <DropdownItem
            key="sync"
            startContent={
              <ArrowRightLeft size={16} className="text-default-500" />
            }
            onPress={onSync}
          >
            Sync Keys
          </DropdownItem>
        </DropdownSection>

        <DropdownSection title="Export" showDivider>
          <DropdownItem
            key="export_env"
            startContent={<FileText size={16} className="text-default-500" />}
            onPress={() => onExport("env")}
          >
            Download .env
          </DropdownItem>
          <DropdownItem
            key="export_json"
            startContent={<FileJson size={16} className="text-default-500" />}
            onPress={() => onExport("json")}
          >
            Download JSON
          </DropdownItem>
        </DropdownSection>

        <DropdownSection showDivider>
          {/** TODO: implement it in future update */}
          <DropdownItem
            key="rename"
            startContent={<Pencil size={16} className="text-default-500" />}
            onPress={onRename}
          >
            Rename
          </DropdownItem>
          <DropdownItem
            key="copy"
            startContent={<Copy size={16} className="text-default-500" />}
            onPress={() => {
              navigator.clipboard.writeText(envName);
            }}
          >
            Copy ID
          </DropdownItem>
        </DropdownSection>

        <DropdownSection className="m-0">
          <DropdownItem
            key="delete"
            className="text-danger"
            color="danger"
            startContent={<Trash2 size={16} className="text-danger" />}
            onPress={onDelete}
          >
            Delete
          </DropdownItem>
        </DropdownSection>
      </DropdownMenu>
    </Dropdown>
  );
}
