import { Card, CardBody, Snippet } from "@heroui/react";
import { Package } from "lucide-react";
import { motion } from "framer-motion";

export function StepInstallDeps({ variants }: { variants: any }) {
  return (
    <motion.div variants={variants} className="relative group">
      <div className="absolute -left-12 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-background border border-default-200 ring-4 ring-background group-hover:border-primary/50 transition-colors">
        <span className="font-mono text-xs font-bold text-default-500 group-hover:text-primary transition-colors">
          03
        </span>
      </div>
      <div className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight">
          Install Dependencies
        </h2>
        <p className="text-sm text-default-500 max-w-lg">
          Add the core package and studio plugin to your project as development
          dependencies.
        </p>
        <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-default-300 transition-colors max-w-lg">
          <CardBody className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-default-600">
              <Package size={16} /> Dev Dependencies
            </div>
            <Snippet
              symbol="$"
              className="w-full bg-default-100/50 dark:bg-transparent p-0"
              classNames={{
                pre: "font-mono whitespace-pre-wrap break-all",
              }}
            >
              npm install -D @redenv/core @redenv/studio
            </Snippet>
          </CardBody>
        </Card>
      </div>
    </motion.div>
  );
}
