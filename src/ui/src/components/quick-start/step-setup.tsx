import { Card, CardBody, Snippet } from "@heroui/react";
import { Database, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";

export function StepSetup({ variants }: { variants: any }) {
  return (
    <motion.div variants={variants} className="relative group">
      <div className="absolute -left-12 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-background border border-default-200 ring-4 ring-background group-hover:border-primary/50 transition-colors">
        <span className="font-mono text-xs font-bold text-default-500 group-hover:text-primary transition-colors">
          02
        </span>
      </div>
      <div className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight">Setup & Register</h2>
        <p className="text-sm text-default-500 max-w-lg">
          Connect to your Upstash Redis instance and initialize a secure,
          encrypted project.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-warning/30 transition-colors">
            <CardBody className="p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-warning">
                <Database size={16} /> Connect DB
              </div>
              <Snippet
                symbol="$"
                size="sm"
                className="bg-default-100/50 dark:bg-background/40 border border-default-200/50 dark:border-default-100/50"
                classNames={{ pre: "whitespace-pre-wrap break-all" }}
              >
                redenv setup
              </Snippet>
            </CardBody>
          </Card>
          <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-primary/30 transition-colors">
            <CardBody className="p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-primary">
                <ShieldCheck size={16} /> Init Project
              </div>
              <Snippet
                symbol="$"
                size="sm"
                className="bg-default-100/50 dark:bg-background/40 border border-default-200/50 dark:border-default-100/50"
                classNames={{
                  pre: "whitespace-pre-wrap break-all",
                }}
              >
                redenv register my-app
              </Snippet>
            </CardBody>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
