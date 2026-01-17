import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Select,
  SelectItem,
  Checkbox,
  ScrollShadow,
  Spinner,
} from "@heroui/react";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { getBackendUrl } from "../../utils/url";
import { Hash, Sparkles, Plus, Trash2, Database, Upload } from "lucide-react";
import { Keybindy } from "@keybindy/react";
import { useRef, useEffect } from "react";
import { parse } from "dotenv";

interface CreateEnvironmentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SecretItem {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export default function CreateEnvironmentModal({
  isOpen,
  onClose,
}: CreateEnvironmentModalProps) {
  const [key, setKey] = useState("");
  const [sourceEnv, setSourceEnv] = useState<string>("");
  const [secrets, setSecrets] = useState<SecretItem[]>([]);
  const [isFetchingSecrets, setIsFetchingSecrets] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Fetch environments for source selection
  const { data: schema } = useQuery({
    queryKey: ["schema"],
    queryFn: async () => {
      const res = await axios.get(getBackendUrl("/api/schema"));
      return res.data;
    },
    enabled: isOpen,
  });

  const environments = schema?.environments || [];

  const createEnvMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      data?: Record<string, string>;
    }) => {
      await axios.post(getBackendUrl("/api/environments"), data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schema"] });
      handleClose();
    },
  });

  const handleClose = () => {
    onClose();
    setKey("");
    setSourceEnv("");
    setSecrets([]);
    setIsFetchingSecrets(false);
    createEnvMutation.reset();
  };

  const handleSourceChange = async (env: string) => {
    setSourceEnv(env);
    if (!env) {
      setSecrets([]);
      return;
    }

    setIsFetchingSecrets(true);
    try {
      const res = await axios.get(getBackendUrl(`/api/data/${env}`));
      const fetchedSecrets = res.data._secrets || {};

      const newSecrets = Object.entries(fetchedSecrets).map(([k, v]) => ({
        id: crypto.randomUUID(),
        key: k,
        value: v as string,
        enabled: true,
      }));

      setSecrets(newSecrets);
    } catch (error) {
      console.error("Failed to fetch source secrets", error);
    } finally {
      setIsFetchingSecrets(false);
    }
  };

  const parseEnvFile = (content: string) => {
    try {
      const parsed = parse(content);
      return Object.entries(parsed).map(([key, value]) => ({
        id: crypto.randomUUID(),
        key,
        value,
        enabled: true,
      }));
    } catch (e) {
      console.error("Failed to parse env file", e);
      return [];
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const parsedSecrets = parseEnvFile(content);
        // Append new secrets to existing ones, or replace?
        // Let's append, but maybe we should deduplicate based on keys?
        // For now, let's just append and let the user manage duplicates if they occur
        // or prioritize the imported ones if keys match?
        // Let's prioritize imported ones by filtering out existing ones with same key
        // Skip existing keys (keep old values)
        const existingKeys = new Set(secrets.map((s) => s.key));
        const newUniqueSecrets = parsedSecrets.filter(
          (s) => !existingKeys.has(s.key)
        );
        setSecrets([...secrets, ...newUniqueSecrets]);
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be selected again
    e.target.value = "";
  };

  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const clipboardData = e.clipboardData;
      if (!clipboardData) return;

      const text = clipboardData.getData("text");
      if (!text) return;

      // Check if the user is focused on an input
      const activeElement = document.activeElement as HTMLElement;
      const isInputFocused =
        activeElement.tagName === "INPUT" ||
        activeElement.tagName === "TEXTAREA";

      if (isInputFocused) return;

      const parsedSecrets = parseEnvFile(text);

      if (parsedSecrets.length > 0) {
        e.preventDefault();
        const existingKeys = new Set(secrets.map((s) => s.key));
        const newUniqueSecrets = parsedSecrets.filter(
          (s) => !existingKeys.has(s.key)
        );
        setSecrets([...secrets, ...newUniqueSecrets]);
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [isOpen, secrets]);

  const handleAddVariable = () => {
    setSecrets([
      ...secrets,
      { id: crypto.randomUUID(), key: "", value: "", enabled: true },
    ]);
  };

  const handleRemoveVariable = (id: string) => {
    setSecrets(secrets.filter((s) => s.id !== id));
  };

  const updateSecret = (id: string, field: keyof SecretItem, value: any) => {
    setSecrets(
      secrets.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleSubmit = () => {
    if (!key) return;

    const initialData: Record<string, string> = {};
    secrets.forEach((s) => {
      if (s.enabled && s.key) {
        initialData[s.key] = s.value;
      }
    });

    createEnvMutation.mutate({ name: key, data: initialData });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      backdrop="blur"
      size="2xl"
      classNames={{
        base: "bg-content1 border border-default-200/50 shadow-2xl",
        header: "border-b border-default-200/50 pb-4",
        footer: "border-t border-default-200/50 pt-4",
        closeButton: "hover:bg-default-100 active:bg-default-200",
      }}
      motionProps={{
        variants: {
          enter: {
            y: 0,
            opacity: 1,
            scale: 1,
            transition: { duration: 0.3, ease: "easeOut" },
          },
          exit: {
            y: -20,
            opacity: 0,
            scale: 0.95,
            transition: { duration: 0.2, ease: "easeIn" },
          },
        },
      }}
    >
      <Keybindy
        scope="create-environment-modal"
        shortcuts={[
          {
            keys: [["Enter"], ["Numpad Enter"]],
            handler: () => {
              if (createEnvMutation.isPending) return;
              // Only submit on enter if not focused in inputs (to avoid accidental submits)
              // Or we can just let it submit. Let's stick to explicit click for safety with form data.
            },
          },
        ]}
      >
        <ModalContent>
          {() => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-brand/10 text-brand">
                    <Sparkles size={18} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-lg font-semibold">
                      New Environment
                    </span>
                    <span className="text-xs font-normal text-default-400">
                      Create a new deployment target for your secrets.
                    </span>
                  </div>
                </div>
              </ModalHeader>
              <ModalBody className="py-6 gap-6">
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Environment Key"
                    placeholder="e.g. staging"
                    value={key}
                    onValueChange={(value) => {
                      setKey(value);
                      createEnvMutation.reset();
                    }}
                    autoFocus
                    variant="bordered"
                    labelPlacement="outside"
                    startContent={
                      <Hash
                        className="text-default-400 pointer-events-none shrink-0"
                        size={16}
                      />
                    }
                    classNames={{
                      label: "text-default-300",
                      input:
                        "text-foreground font-mono placeholder:text-default-500",
                      inputWrapper:
                        "bg-default-100/50 border-default-200/50 hover:border-default-300 group-data-[focus=true]:border-brand/50",
                    }}
                  />

                  <Select
                    label="Source Environment (Optional)"
                    placeholder="None (Empty)"
                    selectedKeys={sourceEnv ? [sourceEnv] : []}
                    onChange={(e) => handleSourceChange(e.target.value)}
                    variant="bordered"
                    labelPlacement="outside"
                    startContent={
                      <Database size={16} className="text-default-400" />
                    }
                    classNames={{
                      label: "text-default-300",
                      trigger:
                        "bg-default-100/50 border-default-200/50 hover:border-default-300 rounded-medium!",
                      value: "text-foreground font-medium",
                    }}
                  >
                    {environments.map((env: any) => (
                      <SelectItem key={env.name} textValue={env.name}>
                        {env.name}
                      </SelectItem>
                    ))}
                  </Select>
                </div>

                {/* Secret Editor */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-muted-foreground">
                      Initial Variables
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="file"
                        accept=".env,text/plain"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={handleFileUpload}
                      />
                      <Button
                        size="sm"
                        variant="light"
                        startContent={<Upload size={14} />}
                        onPress={() => fileInputRef.current?.click()}
                        className="text-muted-foreground hover:text-foreground h-6 min-w-0 px-2"
                      >
                        Import .env
                      </Button>
                      <Button
                        size="sm"
                        variant="light"
                        startContent={<Plus size={14} />}
                        onPress={handleAddVariable}
                        className="text-brand h-6 min-w-0 px-2"
                      >
                        Add Variable
                      </Button>
                    </div>
                  </div>

                  <div className="border border-default-200/50 rounded-xl bg-default-50/50 overflow-hidden flex flex-col min-h-37.5">
                    <div className="flex items-center gap-2 px-4 py-2 border-b border-default-200/50 bg-default-100/50 text-xs font-medium text-default-400 uppercase tracking-wider">
                      <div className="w-8 text-center">On</div>
                      <div className="flex-1">Key</div>
                      <div className="flex-1">Value</div>
                      <div className="w-8"></div>
                    </div>

                    <ScrollShadow className="h-62.5 overflow-y-auto relative">
                      {isFetchingSecrets ? (
                        <div className="flex h-full items-center justify-center py-8 text-default-400 gap-2">
                          <Spinner size="md" color="danger" />
                        </div>
                      ) : secrets.length === 0 ? (
                        <div className="flex flex-col h-full items-center justify-center py-8 text-default-400 gap-2">
                          <Database size={24} className="opacity-20" />
                          <p className="text-xs">No variables added yet.</p>
                        </div>
                      ) : (
                        <div className="flex flex-col divide-y divide-default-200/50">
                          {secrets.map((secret) => (
                            <div
                              key={secret.id}
                              className="flex items-center gap-2 px-4 py-2 group hover:bg-default-100 transition-colors"
                            >
                              <div className="w-8 flex justify-center">
                                <Checkbox
                                  size="sm"
                                  isSelected={secret.enabled}
                                  onValueChange={(v) =>
                                    updateSecret(secret.id, "enabled", v)
                                  }
                                  classNames={{
                                    wrapper: "before:border-default-400",
                                  }}
                                />
                              </div>
                              <div className="flex-1">
                                <Input
                                  size="sm"
                                  variant="flat"
                                  value={secret.key}
                                  onValueChange={(v) =>
                                    updateSecret(
                                      secret.id,
                                      "key",
                                      v.toUpperCase().replace(/[^A-Z0-9_]/g, "")
                                    )
                                  }
                                  placeholder="KEY"
                                  classNames={{
                                    input: "font-mono text-xs",
                                    inputWrapper:
                                      "bg-transparent shadow-none hover:bg-default-100/50 h-8 min-h-0",
                                  }}
                                />
                              </div>
                              <div className="flex-1">
                                <Input
                                  size="sm"
                                  variant="flat"
                                  value={secret.value}
                                  onValueChange={(v) =>
                                    updateSecret(secret.id, "value", v)
                                  }
                                  placeholder="Value"
                                  classNames={{
                                    input: "font-mono text-xs text-brand",
                                    inputWrapper:
                                      "bg-transparent shadow-none hover:bg-default-100/50 h-8 min-h-0",
                                  }}
                                />
                              </div>
                              <div className="w-8 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button
                                  isIconOnly
                                  size="sm"
                                  variant="light"
                                  color="danger"
                                  onPress={() =>
                                    handleRemoveVariable(secret.id)
                                  }
                                  className="min-w-0 w-6 h-6"
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollShadow>
                  </div>
                </div>

                {createEnvMutation.isError && (
                  <div className="p-3 rounded-md bg-danger/10 border border-danger/20 text-danger text-sm">
                    {(createEnvMutation.error as any)?.response?.data?.error ||
                      "Failed to create environment"}
                  </div>
                )}
              </ModalBody>
              <ModalFooter>
                <Button
                  variant="light"
                  onPress={handleClose}
                  className="text-default-400 hover:text-foreground"
                >
                  Cancel
                </Button>
                <Button
                  color="primary"
                  onPress={handleSubmit}
                  isLoading={createEnvMutation.isPending}
                  isDisabled={!key}
                  className="bg-linear-to-tr from-brand to-brand/80 shadow-lg shadow-brand/20 font-medium text-white"
                  startContent={
                    !createEnvMutation.isPending && <Sparkles size={16} />
                  }
                >
                  Create
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Keybindy>
    </Modal>
  );
}
