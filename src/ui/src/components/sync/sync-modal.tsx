import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Select,
  SelectItem,
  Spinner,
  Card,
  CardBody,
} from "@heroui/react";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, Check, AlertCircle, Database } from "lucide-react";
import axios from "axios";
import SyncDiffView from "./sync-diff-view";
import { getBackendUrl } from "../../utils/url";

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSource?: string;
}

type SyncStep = "SELECT" | "REVIEW" | "SYNCING" | "RESULT";

interface DiffResult {
  added: string[];
  removed: string[];
  updated: Record<string, { from: string; to: string }>;
  sourceVars: Record<string, string>;
  destVars: Record<string, string>;
}

export default function SyncModal({
  isOpen,
  onClose,
  initialSource,
}: SyncModalProps) {
  const [step, setStep] = useState<SyncStep>("SELECT");
  const [sourceEnv, setSourceEnv] = useState<string>("");
  const [destEnv, setDestEnv] = useState<string>("");
  const [diff, setDiff] = useState<DiffResult | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Fetch environments
  const { data: schema } = useQuery({
    queryKey: ["schema"],
    queryFn: async () => {
      const res = await axios.get(getBackendUrl("/api/schema"));
      return res.data;
    },
  });

  const environments = schema?.environments || [];

  // Reset state on open
  useEffect(() => {
    if (isOpen) {
      setStep("SELECT");
      setDiff(null);
      setSelectedKeys(new Set());
      setSourceEnv(initialSource || "");
      setDestEnv("");
      setError(null);
    }
  }, [isOpen, initialSource]);

  const handleSwap = () => {
    setSourceEnv(destEnv);
    setDestEnv(sourceEnv);
  };

  const handleCompare = async () => {
    if (!sourceEnv || !destEnv) return;
    if (sourceEnv === destEnv) {
      setError("Source and Destination cannot be the same.");
      return;
    }
    setError(null);
    setStep("REVIEW");

    try {
      const timestamp = Date.now();
      const [sourceRes, destRes] = await Promise.all([
        axios.get(getBackendUrl(`/api/data/${sourceEnv}?t=${timestamp}`)),
        axios.get(getBackendUrl(`/api/data/${destEnv}?t=${timestamp}`)),
      ]);

      const sourceVars = sourceRes.data._secrets || {};
      const destVars = destRes.data._secrets || {};

      const allKeys = new Set([
        ...Object.keys(sourceVars),
        ...Object.keys(destVars),
      ]);

      const added: string[] = [];
      const removed: string[] = [];
      const updated: Record<string, { from: string; to: string }> = {};

      allKeys.forEach((key) => {
        const sourceVal = sourceVars[key];
        const destVal = destVars[key];

        if (sourceVal !== undefined && destVal === undefined) {
          added.push(key);
        } else if (sourceVal === undefined && destVal !== undefined) {
          removed.push(key);
        } else if (sourceVal !== destVal) {
          updated[key] = { from: destVal, to: sourceVal };
        }
      });

      setDiff({ added, removed, updated, sourceVars, destVars });

      // Select all changes by default
      const allChangeKeys = new Set([
        ...added,
        ...removed,
        ...Object.keys(updated),
      ]);
      setSelectedKeys(allChangeKeys);
    } catch (error) {
      console.error("Failed to compare environments", error);
      setError("Failed to fetch environment data.");
      setStep("SELECT");
    }
  };

  const syncMutation = useMutation({
    mutationFn: async () => {
      if (!diff) return;

      const promises = [];

      // Add/Update
      const keysToUpsert = [...diff.added, ...Object.keys(diff.updated)].filter(
        (key) => selectedKeys.has(key)
      );

      for (const key of keysToUpsert) {
        promises.push(
          axios.post(getBackendUrl(`/api/data/${destEnv}`), {
            key,
            value: diff.sourceVars[key],
          })
        );
      }

      // Remove
      const keysToRemove = diff.removed.filter((key) => selectedKeys.has(key));
      if (keysToRemove.length > 0) {
        promises.push(
          axios.delete(getBackendUrl(`/api/data/${destEnv}`), {
            data: { keys: keysToRemove },
          })
        );
      }

      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["secrets", destEnv] });
      setStep("RESULT");
    },
    onError: () => {
      setError("Failed to sync secrets.");
      setStep("REVIEW");
    },
  });

  const handleSync = () => {
    setStep("SYNCING");
    syncMutation.mutate();
  };

  const getTitle = () => {
    switch (step) {
      case "SELECT":
        return "Sync Environments";
      case "REVIEW":
        return "Review Changes";
      case "SYNCING":
        return "Syncing Secrets";
      case "RESULT":
        return "Sync Complete";
      default:
        return "Sync Environments";
    }
  };

  const getDescription = () => {
    switch (step) {
      case "SELECT":
        return "Select the source and destination environments to synchronize.";
      case "REVIEW":
        return "Review the differences between the environments before syncing.";
      case "SYNCING":
        return "Please wait while the secrets are being synchronized.";
      case "RESULT":
        return "The synchronization process has been completed successfully.";
      default:
        return "Synchronize secrets between environments";
    }
  };

  const renderContent = () => {
    switch (step) {
      case "SELECT":
        return (
          <div className="flex flex-col gap-6 py-4">
            <div className="flex items-center gap-4">
              <Card className="flex-1 dark:bg-muted/25 bg-primary/4 border dark:border-muted border-primary/7 shadow-sm transition-all">
                <CardBody className="gap-3 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Database size={14} />
                    <label className="text-xs font-semibold uppercase tracking-wider">
                      Source
                    </label>
                  </div>
                  <Select
                    placeholder="Select environment"
                    selectedKeys={sourceEnv ? [sourceEnv] : []}
                    onChange={(e) => setSourceEnv(e.target.value)}
                    disabledKeys={destEnv ? [destEnv] : []}
                    classNames={{
                      trigger: "bg-background shadow-sm",
                      value: "font-medium",
                    }}
                    size="sm"
                    aria-label="Source Environment"
                  >
                    {environments.map((env: any) => (
                      <SelectItem key={env.name}>{env.name}</SelectItem>
                    ))}
                  </Select>
                </CardBody>
              </Card>

              <Button
                isIconOnly
                className="rounded-full dark:bg-muted/50 bg-primary/7 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all shadow-sm duration-200"
                onPress={handleSwap}
                size="lg"
              >
                <ArrowRightLeft size={20} />
              </Button>

              <Card className="flex-1 dark:bg-muted/25 bg-primary/4 border dark:border-muted border-primary/7 shadow-sm transition-all">
                <CardBody className="gap-3 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Database size={14} />
                    <label className="text-xs font-semibold uppercase tracking-wider">
                      Destination
                    </label>
                  </div>
                  <Select
                    placeholder="Select environment"
                    selectedKeys={destEnv ? [destEnv] : []}
                    disabledKeys={sourceEnv ? [sourceEnv] : []}
                    onChange={(e) => setDestEnv(e.target.value)}
                    classNames={{
                      trigger: "bg-background shadow-sm",
                      value: "font-medium",
                    }}
                    size="sm"
                    aria-label="Destination Environment"
                  >
                    {environments.map((env: any) => (
                      <SelectItem key={env.name}>{env.name}</SelectItem>
                    ))}
                  </Select>
                </CardBody>
              </Card>
            </div>

            {error && (
              <div className="flex items-center gap-3 text-danger text-sm bg-danger/5 border border-danger/10 p-3 rounded-medium animate-appearance-in">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
          </div>
        );

      case "REVIEW":
        return diff ? (
          <SyncDiffView
            diff={diff}
            selectedKeys={selectedKeys}
            onSelectionChange={setSelectedKeys}
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Spinner size="lg" color="primary" />
            <p className="text-muted-foreground font-medium animate-pulse">
              Analyzing differences...
            </p>
          </div>
        );

      case "SYNCING":
        return (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Spinner size="lg" color="warning" />
            <p className="text-muted-foreground font-medium animate-pulse">
              Syncing secrets...
            </p>
          </div>
        );

      case "RESULT":
        return (
          <div className="flex flex-col items-center justify-center py-12 gap-6">
            <div className="relative">
              <div className="absolute inset-0 bg-success/20 blur-xl rounded-full animate-pulse" />
              <div className="relative w-20 h-20 rounded-full bg-linear-to-b from-success/20 to-success/5 border border-success/20 flex items-center justify-center text-success shadow-2xl shadow-success/10">
                <Check size={40} strokeWidth={3} />
              </div>
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-2xl font-bold tracking-tight">
                Sync Complete!
              </h3>
              <p className="text-muted-foreground max-w-xs mx-auto">
                Successfully synced{" "}
                <span className="text-foreground font-bold">
                  {selectedKeys.size}
                </span>{" "}
                changes from{" "}
                <span className="text-primary font-medium">{sourceEnv}</span> to{" "}
                <span className="text-primary font-medium">{destEnv}</span>.
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="3xl"
      classNames={{
        base: "bg-background border dark:border-border/50 border-border shadow-2xl",
        header: "border-b dark:border-border/50 border-border pb-4",
        footer: "border-t dark:border-border/50 border-border pt-4",
        body: "py-0",
      }}
      hideCloseButton={step === "SYNCING"}
      backdrop="blur"
    >
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader className="flex flex-col gap-1">
              <h2 className="text-xl font-bold">{getTitle()}</h2>
              <p className="text-sm font-normal text-muted-foreground">
                {getDescription()}
              </p>
            </ModalHeader>
            <ModalBody>{renderContent()}</ModalBody>
            <ModalFooter>
              <Button
                variant={step === "RESULT" ? "flat" : "light"}
                onPress={step === "REVIEW" ? () => setStep("SELECT") : onClose}
                isDisabled={step === "SYNCING"}
              >
                {step === "RESULT"
                  ? "Close"
                  : step === "REVIEW"
                  ? "Back"
                  : "Cancel"}
              </Button>
              {step === "SELECT" && (
                <Button
                  color="primary"
                  onPress={handleCompare}
                  isDisabled={!sourceEnv || !destEnv || sourceEnv === destEnv}
                  startContent={<ArrowRightLeft size={16} />}
                  className="bg-linear-to-tr from-brand to-brand/80 shadow-lg shadow-brand/20 font-medium text-white"
                >
                  Compare
                </Button>
              )}
              {step === "REVIEW" && diff && (
                <Button
                  color="primary"
                  onPress={handleSync}
                  isDisabled={selectedKeys.size === 0}
                  isLoading={syncMutation.isPending}
                  className="bg-linear-to-tr from-brand to-brand/80 shadow-lg shadow-brand/20 font-medium text-white"
                >
                  Sync
                </Button>
              )}
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
