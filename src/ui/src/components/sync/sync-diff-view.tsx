import { Button, Chip, ScrollShadow, cn } from "@heroui/react";
import { Check, Plus, RefreshCw, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

interface DiffResult {
  added: string[];
  removed: string[];
  updated: Record<string, { from: string; to: string }>;
  sourceVars: Record<string, string>;
  destVars: Record<string, string>;
}

interface SyncDiffViewProps {
  diff: DiffResult;
  selectedKeys: Set<string>;
  onSelectionChange: (keys: Set<string>) => void;
}

export default function SyncDiffView({
  diff,
  selectedKeys,
  onSelectionChange,
}: SyncDiffViewProps) {
  const toggleKey = (key: string) => {
    const newSelected = new Set(selectedKeys);
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.add(key);
    }
    onSelectionChange(newSelected);
  };

  const toggleGroup = (keys: string[], select: boolean) => {
    const newSelected = new Set(selectedKeys);
    keys.forEach((key) => {
      if (select) {
        newSelected.add(key);
      } else {
        newSelected.delete(key);
      }
    });
    onSelectionChange(newSelected);
  };

  const hasChanges =
    diff.added.length > 0 ||
    diff.removed.length > 0 ||
    Object.keys(diff.updated).length > 0;

  if (!hasChanges) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-6">
        <div className="relative">
          <div className="absolute inset-0 bg-success/20 blur-xl rounded-full animate-pulse" />
          <div className="relative w-20 h-20 rounded-full bg-linear-to-b from-success/20 to-success/5 border border-success/20 flex items-center justify-center text-success shadow-2xl shadow-success/10">
            <Check size={40} strokeWidth={3} />
          </div>
        </div>
        <div className="text-center space-y-2">
          <h3 className="text-xl font-bold text-foreground tracking-tight">
            All Systems Go
          </h3>
          <p className="text-sm text-muted-foreground/80 max-w-[200px] mx-auto leading-relaxed">
            Environments are perfectly synchronized.
          </p>
        </div>
      </div>
    );
  }

  const renderValueDiff = (
    key: string,
    type: "added" | "removed" | "updated"
  ) => {
    if (type === "updated") {
      const { from, to } = diff.updated[key];
      return (
        <div className="flex flex-col gap-1.5 w-full mt-1">
          <div className="flex items-center gap-2 text-xs font-mono group/val">
            <div className="w-1.5 h-1.5 rounded-full bg-danger/40" />
            <span className="text-muted-foreground line-through opacity-50 truncate max-w-[200px] transition-all group-hover/val:opacity-100 group-hover/val:max-w-full">
              {from}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono group/val">
            <div className="w-1.5 h-1.5 rounded-full bg-success/40" />
            <span className="text-success font-medium truncate max-w-[200px] transition-all group-hover/val:opacity-100 group-hover/val:max-w-full">
              {to}
            </span>
          </div>
        </div>
      );
    }

    const value = type === "added" ? diff.sourceVars[key] : diff.destVars[key];
    const color = type === "added" ? "text-success" : "text-danger";
    const bg = type === "added" ? "bg-success/5" : "bg-danger/5";

    return (
      <div
        className={cn(
          "text-xs font-mono px-2 py-1 rounded-md w-fit max-w-full truncate transition-all hover:max-w-full hover:z-10 relative",
          color,
          bg
        )}
      >
        {value}
      </div>
    );
  };

  const renderSection = (
    title: string,
    keys: string[],
    type: "added" | "removed" | "updated",
    colorClass: string
  ) => {
    if (keys.length === 0) return null;

    const allSelected = keys.every((k) => selectedKeys.has(k));

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur-md z-20 py-3 border-b border-border">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex items-center justify-center w-6 h-6 rounded-md bg-default-100/50 border border-border shadow-sm",
                colorClass
              )}
            >
              {type === "added" ? (
                <Plus size={14} />
              ) : type === "removed" ? (
                <Trash2 size={14} />
              ) : (
                <RefreshCw size={14} />
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {title}
              </span>
            </div>
            <Chip
              size="sm"
              variant="flat"
              className={cn(
                "h-5 text-[10px] font-mono",
                colorClass.replace("text-", "bg-").replace("500", "500/10")
              )}
            >
              {keys.length}
            </Chip>
          </div>
          <Button
            size="sm"
            variant="light"
            className="h-6 min-w-0 px-2 text-[10px] font-medium text-muted-foreground hover:text-foreground data-[hover=true]:bg-muted/50"
            onPress={() => toggleGroup(keys, !allSelected)}
          >
            {allSelected ? "Deselect All" : "Select All"}
          </Button>
        </div>

        <div className="grid gap-2">
          {keys.map((key, idx) => {
            const isSelected = selectedKeys.has(key);
            return (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.2 }}
                key={key}
                className={cn(
                  "relative group flex items-start gap-4 p-3 rounded-xl border transition-all duration-200 cursor-pointer overflow-hidden",
                  isSelected
                    ? "bg-muted/50 border-muted shadow-[0_0_15px_-5px_var(--tw-shadow-color)] shadow-primary/10"
                    : "bg-muted/25 border-muted"
                )}
                onClick={() => toggleKey(key)}
              >
                {/* Selection Indicator */}
                <div className="pt-1">
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full border flex items-center justify-center transition-all duration-300",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground scale-110"
                        : "border-default-400 text-transparent group-hover:border-default-300"
                    )}
                  >
                    <Check size={12} strokeWidth={3} />
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "font-mono text-sm font-bold tracking-tight transition-colors",
                        isSelected ? "text-primary" : "text-foreground"
                      )}
                    >
                      {key}
                    </span>
                    {type === "updated" && (
                      <Chip
                        size="sm"
                        variant="dot"
                        color="warning"
                        classNames={{
                          base: "h-5 border-0 bg-warning/5 pl-2",
                          content:
                            "text-[10px] font-bold uppercase text-warning",
                          dot: "w-1.5 h-1.5 animate-pulse",
                        }}
                      >
                        Changed
                      </Chip>
                    )}
                  </div>

                  {renderValueDiff(key, type)}
                </div>

                {/* Hover Glow Effect */}
                <div
                  className={cn(
                    "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none",
                    "bg-linear-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transform transition-transform duration-1000"
                  )}
                />
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <ScrollShadow className="h-112.5 pr-4 -mr-4">
      <div className="flex flex-col gap-8 pb-8">
        {renderSection("New Secrets", diff.added, "added", "text-success-500")}
        {renderSection(
          "Modified Secrets",
          Object.keys(diff.updated),
          "updated",
          "text-warning-500"
        )}
        {renderSection(
          "Removed Secrets",
          diff.removed,
          "removed",
          "text-danger-500"
        )}
      </div>
    </ScrollShadow>
  );
}
