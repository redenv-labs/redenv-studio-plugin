import { useState, useRef } from "react";
import { Input, Button, Tabs, Tab, cn } from "@heroui/react";
import {
  Lock,
  Download,
  Upload,
  ArchiveRestore,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileKey,
  Laptop,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { getBackendUrl } from "../utils/url";
import { useQueryClient } from "@tanstack/react-query";

// Animation variants
const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: { duration: 0.3 },
};

export default function BackupRestore() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Restore state
  const [restorePassword, setRestorePassword] = useState("");
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const queryClient = useQueryClient();

  const handleBackup = async () => {
    setError(null);
    setSuccess(null);

    if (!password) return setError("Password is required.");
    if (password.length < 8)
      return setError("Password must be at least 8 characters long.");
    if (password !== confirmPassword)
      return setError("Passwords do not match.");

    setIsProcessing(true);

    try {
      const response = await axios.post(getBackendUrl("/api/backup"), {
        password,
      });

      const backupData = response.data;
      const jsonString = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `redenv-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.enc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess("Backup downloaded successfully!");
      setPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      console.error("Backup failed", err);
      setError(err.response?.data?.error || "Failed to create backup.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setRestoreFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith(".enc") || file.name.endsWith(".json")) {
        setRestoreFile(file);
        setError(null);
      } else {
        setError("Invalid file type. Please upload a .enc file.");
      }
    }
  };

  const handleRestore = async () => {
    setError(null);
    setSuccess(null);

    if (!restoreFile) return setError("Please select a backup file.");
    if (!restorePassword)
      return setError("Please enter the password for this backup file.");

    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const fileContent = e.target?.result as string;
        const backupData = JSON.parse(fileContent);

        const response = await axios.post(getBackendUrl("/api/restore"), {
          backupFile: backupData,
          password: restorePassword,
        });

        setSuccess(`Restore successful! ${response.data.count} keys restored.`);
        setRestorePassword("");
        setRestoreFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";

        queryClient.invalidateQueries({ queryKey: ["schema"] });
      } catch (err: any) {
        console.error("Restore failed", err);
        if (err instanceof SyntaxError) {
          setError("Invalid backup file format.");
        } else {
          setError(err.response?.data?.error || "Failed to restore backup.");
        }
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsText(restoreFile);
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-background">
      {/* Header Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-8 py-6 border-b border-default-100 flex items-center justify-between"
      >
        <div className="flex items-center gap-4">
          <div className="p-3 bg-linear-to-br from-primary/20 to-primary/5 rounded-xl border border-primary/10 shadow-sm backdrop-blur-md">
            <ArchiveRestore className="text-primary" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-linear-to-r from-foreground to-default-500">
              Backup & Restore
            </h1>
            <p className="text-small text-default-500 mt-0.5">
              Manage secure snapshots of your project data
            </p>
          </div>
        </div>
      </motion.div>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Warning Alert */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="group relative overflow-hidden rounded-xl bg-warning/5 border border-warning/20 p-5 pl-6"
          >
            <div className="absolute top-0 left-0 w-1.5 h-full bg-warning/60" />
            <div className="flex items-start gap-4 relaltive z-10">
              <div className="p-2 bg-warning/10 rounded-lg text-warning shrink-0 mt-1">
                <AlertTriangle size={20} />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-warning-600 dark:text-warning-400">
                  Scope Limitation: Active Project Only
                </h3>
                <p className="text-sm text-default-600 leading-relaxed max-w-3xl">
                  This tool creates backups solely for the currently active
                  project. It does{" "}
                  <span className="font-semibold text-warning-600 dark:text-warning-400">
                    not
                  </span>{" "}
                  include other projects or system-wide configurations. For full
                  instance backups, please utilize the CLI commands.
                </p>
              </div>
            </div>
            <motion.div
              className="absolute -right-10 -bottom-10 opacity-5 group-hover:opacity-10 transition-opacity"
              initial={false}
              animate={{ rotate: 10 }}
            >
              <Laptop size={150} />
            </motion.div>
          </motion.div>

          {/* Main Content Tabs */}
          <Tabs
            aria-label="Backup Restore Tabs"
            variant="light"
            color="primary"
            onSelectionChange={() => {
              setError(null);
              setSuccess(null);
            }}
            classNames={{
              tabList:
                "p-1 bg-default-100/50 backdrop-blur-sm rounded-xl border border-default-200/50 mb-6",
              cursor: "shadow-sm bg-background border border-default-200",
              tab: "h-10 px-6",
              tabContent:
                "font-medium text-default-500 group-data-[selected=true]:text-foreground",
              panel: "pt-2",
              base: "not-lg:mb-0",
            }}
          >
            <Tab
              key="backup"
              title={
                <div className="flex items-center gap-2">
                  <Download size={18} />
                  <span>Create Backup</span>
                </div>
              }
            >
              <motion.div
                variants={fadeInUp}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                  {/* Left Side: Info */}
                  <div className="space-y-6 pt-4">
                    <div className="space-y-2">
                      <h2 className="text-xl font-semibold">
                        Generate Encrypted Snapshot
                      </h2>
                      <p className="text-default-500 leading-relaxed">
                        Your data is encrypted using AES-256-GCM before
                        download. The generated <code>.enc</code> file contains
                        all environment variables and metadata for this project.
                      </p>
                    </div>

                    <div className="bg-primary/5 border border-primary/10 rounded-xl p-4 flex items-center gap-3">
                      <ShieldCheck className="text-primary" size={24} />
                      <div>
                        <p className="font-medium text-primary">
                          Zero-Knowledge Encryption
                        </p>
                        <p className="text-xs text-primary/70">
                          Your password never leaves your browser.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Form */}
                  <div className="bg-content1/50 backdrop-blur-md border border-default-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="space-y-6">
                      <div className="space-y-4">
                        <Input
                          label="Encryption Password"
                          placeholder="Create a strong password"
                          type="password"
                          variant="bordered"
                          classNames={{
                            inputWrapper:
                              "bg-default-50/50 hover:bg-default-100/50 transition-colors border-default-200 shadow-none",
                            label: "text-default-500",
                          }}
                          value={password}
                          onValueChange={(v) => {
                            setPassword(v);
                          }}
                          startContent={
                            <Lock className="text-default-400" size={18} />
                          }
                          errorMessage={
                            error &&
                            error.includes("Password") &&
                            !error.includes("match")
                              ? error
                              : ""
                          }
                          isInvalid={
                            !!(
                              error &&
                              error.includes("Password") &&
                              !error.includes("match")
                            )
                          }
                        />
                        <Input
                          label="Confirm Password"
                          placeholder="Re-enter password"
                          type="password"
                          variant="bordered"
                          classNames={{
                            inputWrapper:
                              "bg-default-50/50 hover:bg-default-100/50 transition-colors border-default-200 shadow-none",
                            label: "text-default-500",
                          }}
                          value={confirmPassword}
                          onValueChange={setConfirmPassword}
                          startContent={
                            <Lock className="text-default-400" size={18} />
                          }
                          errorMessage={
                            error && error.includes("match") ? error : ""
                          }
                          isInvalid={!!(error && error.includes("match"))}
                        />
                      </div>

                      {error &&
                        !error.includes("Password") &&
                        !error.includes("match") && (
                          <div className="px-4 py-3 bg-danger/10 border border-danger/20 rounded-xl text-danger text-sm flex items-center gap-2">
                            <AlertTriangle size={16} />
                            {error}
                          </div>
                        )}

                      {success && (
                        <div className="px-4 py-3 bg-success/10 border border-success/20 rounded-xl text-success text-sm flex items-center gap-2">
                          <CheckCircle2 size={16} />
                          {success}
                        </div>
                      )}

                      <Button
                        color="primary"
                        size="lg"
                        className="w-full font-medium shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all font-sans"
                        onPress={handleBackup}
                        isLoading={isProcessing}
                        startContent={!isProcessing && <Download size={20} />}
                      >
                        Download
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </Tab>

            <Tab
              key="restore"
              title={
                <div className="flex items-center gap-2">
                  <Upload size={18} />
                  <span>Restore Backup</span>
                </div>
              }
            >
              <motion.div
                variants={fadeInUp}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                  {/* Left Side: Info */}
                  <div className="space-y-6 pt-4">
                    <div className="space-y-2">
                      <h2 className="text-xl font-semibold">
                        Restore Project Data
                      </h2>
                      <p className="text-default-500 leading-relaxed">
                        Recover your project state from an encrypted backup
                        file. This process will decrypt your data and overwrite
                        the current active environment variables.
                      </p>
                    </div>

                    <div className="bg-danger/5 border border-danger/10 rounded-xl p-4 flex items-start gap-3">
                      <AlertTriangle
                        className="text-danger shrink-0 mt-0.5"
                        size={24}
                      />
                      <div>
                        <p className="font-medium text-danger">
                          Irreversible Action
                        </p>
                        <p className="text-xs text-danger/80 mt-1 leading-relaxed">
                          Restoring will permanently overwrite existing secrets
                          in this project. Please ensure you have a backup of
                          the current state if needed.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Form */}
                  <div className="bg-content1/50 backdrop-blur-md border border-default-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="space-y-6">
                      {/* Drag & Drop Zone */}
                      <div
                        className={cn(
                          "relative border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 transition-all duration-300 cursor-pointer overflow-hidden group",
                          isDragging
                            ? "border-primary bg-primary/5 scale-[1.01]"
                            : "border-default-300 hover:border-default-400 hover:bg-default-50",
                          restoreFile ? "border-success/50 bg-success/5" : ""
                        )}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <input
                          type="file"
                          ref={fileInputRef}
                          className="hidden"
                          accept=".enc,.json"
                          onChange={handleFileChange}
                        />

                        {restoreFile ? (
                          <>
                            <div className="p-3 rounded-full bg-success/10 text-success mb-1">
                              <FileKey size={24} />
                            </div>
                            <div className="text-center">
                              <p className="font-semibold text-foreground text-sm truncate max-w-50">
                                {restoreFile.name}
                              </p>
                              <p className="text-success text-xs font-medium mt-0.5">
                                Ready to decrypt
                              </p>
                            </div>
                          </>
                        ) : (
                          <>
                            <div
                              className={cn(
                                "p-3 rounded-full transition-colors mb-1",
                                isDragging
                                  ? "bg-primary/10 text-primary"
                                  : "bg-default-100 text-default-500"
                              )}
                            >
                              <Upload size={24} />
                            </div>
                            <div className="text-center">
                              <p className="font-medium text-foreground text-sm group-hover:text-primary transition-colors">
                                {isDragging
                                  ? "Drop file here"
                                  : "Click to upload"}
                              </p>
                              <p className="text-xs text-default-400 mt-0.5">
                                .enc files
                              </p>
                            </div>
                          </>
                        )}
                      </div>

                      <AnimatePresence>
                        {restoreFile && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                          >
                            <Input
                              label="Decryption Password"
                              placeholder="Enter the backup password"
                              type="password"
                              variant="bordered"
                              classNames={{
                                inputWrapper:
                                  "bg-default-50/50 border-default-200",
                              }}
                              value={restorePassword}
                              onValueChange={(v) => {
                                setRestorePassword(v);
                                setError(null);
                              }}
                              startContent={
                                <Lock className="text-default-400" size={18} />
                              }
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {error && (
                        <div className="px-4 py-3 bg-danger/10 border border-danger/20 rounded-xl text-danger text-sm flex items-center gap-2">
                          <AlertTriangle size={16} />
                          {error}
                        </div>
                      )}

                      {success && (
                        <div className="px-4 py-3 bg-success/10 border border-success/20 rounded-xl text-success text-sm flex items-center gap-2">
                          <CheckCircle2 size={16} />
                          {success}
                        </div>
                      )}

                      <Button
                        color="danger"
                        variant="shadow"
                        size="lg"
                        className="w-full font-medium shadow-lg shadow-danger/20 hover:shadow-danger/30 transition-all"
                        onPress={handleRestore}
                        isLoading={isProcessing}
                        isDisabled={!restoreFile || !restorePassword}
                        startContent={
                          !isProcessing && <ArchiveRestore size={20} />
                        }
                      >
                        Restore Data
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </Tab>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
