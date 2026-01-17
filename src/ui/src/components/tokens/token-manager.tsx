import { useState } from "react";
import {
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Snippet,
  useDisclosure,
} from "@heroui/react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Key,
  Plus,
  Trash2,
  Shield,
  AlertTriangle,
  Check,
  RefreshCw,
} from "lucide-react";
import axios from "axios";
import { getBackendUrl } from "../../utils/url";
import { useStudioStore } from "../../store/useStudioStore";

interface Token {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  lastUsedAt?: string;
  createdBy: string;
}

export default function TokenManager() {
  const { isSessionExpired } = useStudioStore();
  const queryClient = useQueryClient();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [newToken, setNewToken] = useState<{
    id: string;
    secret: string;
    name: string;
  } | null>(null);

  // Fetch Tokens
  const { data, isLoading, error, refetch, isRefetching } = useQuery<{
    tokens: Token[];
  }>({
    queryKey: ["tokens"],
    queryFn: async () => {
      const res = await axios.get(getBackendUrl("/api/tokens"));
      return res.data;
    },
    enabled: !isSessionExpired,
  });

  // Create Token Mutation
  const createMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      const res = await axios.post(getBackendUrl("/api/tokens"), data);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["tokens"] });
      setNewToken(data.token);
      // Don't close modal yet, we need to show the secret
    },
  });

  // Revoke Token Mutation
  const revokeMutation = useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(getBackendUrl(`/api/tokens/${id}`));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tokens"] });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    createMutation.mutate({
      name: formData.get("name") as string,
      description: formData.get("description") as string,
    });
  };

  const handleClose = () => {
    onClose();
    setNewToken(null);
    createMutation.reset();
  };

  if (isSessionExpired) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6">
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-red-500/20 blur-xl rounded-full" />
          <div className="relative w-20 h-20 rounded-2xl bg-linear-to-br from-zinc-800 to-zinc-900 border border-white/10 flex items-center justify-center shadow-inner">
            <Shield className="w-8 h-8 text-red-500" />
          </div>
        </div>
        <h3 className="text-xl font-bold mb-2">Session Expired</h3>
        <p className="text-muted-foreground text-center max-w-xs">
          Please restore your session to manage access tokens.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background p-6 overflow-hidden">
      <div className="flex items-center justify-between mb-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Key className="text-brand" />
            Access Tokens
          </h1>
          <p className="text-muted-foreground text-sm">
            Manage service tokens for programmatic access to your secrets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            isIconOnly
            variant="light"
            onPress={() => refetch()}
            isLoading={isRefetching}
            className="text-muted-foreground hover:text-foreground"
          >
            <RefreshCw size={20} />
          </Button>
          <Button
            color="primary"
            startContent={<Plus size={16} />}
            onPress={onOpen}
            className="font-medium"
          >
            Create Token
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Spinner size="lg" className="[&_i]:border-b-red-500!" />
        </div>
      ) : error ? (
        <div className="p-4 bg-danger/10 text-danger rounded-lg border border-danger/20">
          Failed to load tokens.
        </div>
      ) : (
        <div className="flex-1 overflow-auto rounded-xl border border-default-200 bg-content1/50">
          <Table
            aria-label="Access Tokens"
            removeWrapper
            classNames={{
              base: "min-h-[400px]",
              th: "bg-default-100 text-default-500 text-xs uppercase tracking-wider font-semibold",
              td: "py-4 border-b border-default-100 group-last:border-none",
              tr: "hover:bg-default-50 transition-colors",
              thead: "after:hidden",
            }}
          >
            <TableHeader>
              <TableColumn>TOKEN</TableColumn>
              <TableColumn>DESCRIPTION</TableColumn>
              <TableColumn>CREATED</TableColumn>
              <TableColumn>CREATED BY</TableColumn>
              <TableColumn align="end">ACTIONS</TableColumn>
            </TableHeader>
            <TableBody
              emptyContent={
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 bg-default-100 rounded-full flex items-center justify-center mb-4">
                    <Key size={32} className="text-default-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">
                    No Access Tokens
                  </h3>
                  <p className="text-muted-foreground max-w-xs mt-2 mb-6">
                    Create a token to authenticate your applications and scripts
                    programmatically.
                  </p>
                  <Button
                    color="primary"
                    variant="flat"
                    startContent={<Plus size={16} />}
                    onPress={onOpen}
                  >
                    Create your first token
                  </Button>
                </div>
              }
            >
              {(data?.tokens || []).map((token) => (
                <TableRow key={token.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        <Key size={18} />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">
                          {token.name}
                        </span>
                        <Snippet
                          symbol=""
                          codeString={token.id}
                          className="bg-transparent p-0 text-xs text-muted-foreground font-mono hover:text-foreground transition-colors"
                          hideCopyButton
                        >
                          {token.id}
                        </Snippet>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-muted-foreground text-sm">
                      {token.description || (
                        <span className="italic opacity-50">
                          No description
                        </span>
                      )}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">
                        {new Date(token.createdAt).toLocaleDateString(
                          undefined,
                          {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          }
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(token.createdAt).toLocaleTimeString(
                          undefined,
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">
                      {token.createdBy || "Unknown"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <Button
                        isIconOnly
                        size="sm"
                        color="danger"
                        variant="light"
                        onPress={() => revokeMutation.mutate(token.id)}
                        isLoading={revokeMutation.isPending}
                        className="opacity-50 hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={18} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create Token Modal */}
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        size="2xl"
        backdrop="blur"
        hideCloseButton={!!newToken}
        isDismissable={!newToken}
      >
        <ModalContent>
          {newToken ? (
            <>
              <ModalHeader className="flex flex-col gap-1">
                <div className="flex items-center gap-2 text-success">
                  <Check size={24} />
                  <h2 className="text-xl font-bold">Token Created</h2>
                </div>
              </ModalHeader>
              <ModalBody>
                <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg flex gap-3 text-warning mb-4">
                  <AlertTriangle className="shrink-0" />
                  <div className="text-sm">
                    <p className="font-bold">Save this secret immediately!</p>
                    <p>
                      It will never be shown again. If you lose it, you will
                      need to create a new token.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase mb-1.5 block">
                      Public Token ID
                    </label>
                    <Snippet
                      symbol=""
                      className="w-full bg-default-100"
                      codeString={newToken.id}
                    >
                      {newToken.id}
                    </Snippet>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase mb-1.5 block">
                      Secret Token Key
                    </label>
                    <Snippet
                      symbol=""
                      className="w-full bg-default-100"
                      codeString={newToken.secret}
                      color="success"
                    >
                      {newToken.secret}
                    </Snippet>
                  </div>
                </div>
              </ModalBody>
              <ModalFooter>
                <Button color="primary" onPress={handleClose}>
                  I have saved the secret
                </Button>
              </ModalFooter>
            </>
          ) : (
            <form onSubmit={handleCreate}>
              <ModalHeader>Create Access Token</ModalHeader>
              <ModalBody className="gap-4">
                <Input
                  name="name"
                  label="Token Name"
                  placeholder="e.g. Vercel Production"
                  variant="bordered"
                  isRequired
                  autoFocus
                />
                <Input
                  name="description"
                  label="Description"
                  placeholder="Optional description"
                  variant="bordered"
                />
                {createMutation.isError && (
                  <div className="text-danger text-sm">
                    {(createMutation.error as any)?.response?.data?.error ||
                      "Failed to create token"}
                  </div>
                )}
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={handleClose}>
                  Cancel
                </Button>
                <Button
                  color="primary"
                  type="submit"
                  isLoading={createMutation.isPending}
                >
                  Create Token
                </Button>
              </ModalFooter>
            </form>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
