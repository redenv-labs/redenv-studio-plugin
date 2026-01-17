import { Trash2, Download, FileText, FileJson } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Button,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
} from "@heroui/react";

interface BulkActionsProps {
  selectedCount: number;
  onDelete: () => void;
  onExport: (format: "env" | "json") => void;
  isExporting?: boolean;
}

export function BulkActions({
  selectedCount,
  onDelete,
  onExport,
  isExporting = false,
}: BulkActionsProps) {
  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 100, opacity: 0, scale: 0.9 }}
          transition={{ type: "spring", damping: 20, stiffness: 300 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 p-1.5 md:pl-4 rounded-full bg-background/80 backdrop-blur-md border border-default-200 shadow-2xl text-foreground max-w-[90%]"
        >
          <span className="text-sm font-medium pr-2 select-none not-md:hidden w-full">
            {selectedCount} selected
          </span>
          <div className="h-4 w-px bg-default-200 mx-1 not-md:hidden" />

          <Dropdown>
            <DropdownTrigger>
              <Button
                size="sm"
                variant="flat"
                className="px-3 font-medium rounded-full! bg-default-100"
                startContent={!isExporting && <Download size={14} />}
                isLoading={isExporting}
              >
                Export
              </Button>
            </DropdownTrigger>
            <DropdownMenu
              aria-label="Export options"
              onAction={(key) => onExport(key as "env" | "json")}
            >
              <DropdownItem
                key="env"
                startContent={
                  <FileText size={16} className="text-default-500" />
                }
              >
                Download .env
              </DropdownItem>
              <DropdownItem
                key="json"
                startContent={
                  <FileJson size={16} className="text-default-500" />
                }
              >
                Download JSON
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>

          <Button
            size="sm"
            color="danger"
            onPress={onDelete}
            className="px-3 font-medium  rounded-full! bg-red-500"
            startContent={<Trash2 size={14} />}
          >
            Delete
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
