import { Card, CardBody, Snippet, Chip } from "@heroui/react";
import { motion } from "framer-motion";

export function StepInstall({ variants }: { variants: any }) {
  return (
    <motion.div variants={variants} className="relative group">
      <div className="absolute -left-12 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-background border border-default-200 ring-4 ring-background group-hover:border-primary/50 transition-colors">
        <span className="font-mono text-xs font-bold text-default-500 group-hover:text-primary transition-colors">
          01
        </span>
      </div>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold tracking-tight">Install CLI</h2>
          <Chip
            size="sm"
            variant="flat"
            color="primary"
            classNames={{ base: "h-5 text-[10px]" }}
          >
            Required
          </Chip>
        </div>
        <p className="text-sm text-default-500 max-w-lg">
          Install the global CLI tool to manage your projects and secrets from
          the terminal.
        </p>
        <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-default-300 transition-colors max-w-lg">
          <CardBody className="p-3">
            <Snippet
              symbol="$"
              className="w-full bg-default-100/50 dark:bg-transparent p-0"
              classNames={{
                pre: "font-mono whitespace-pre-wrap break-all",
              }}
            >
              npm install -g @redenv/cli
            </Snippet>
          </CardBody>
        </Card>
      </div>
    </motion.div>
  );
}
