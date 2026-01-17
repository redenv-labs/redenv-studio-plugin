import { Card, CardBody, Snippet, Button } from "@heroui/react";
import { Terminal, MousePointer2, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useStudioStore } from "../../store/useStudioStore";

export function StepAddSecrets({ variants }: { variants: any }) {
  const { setActiveTab } = useStudioStore();

  return (
    <motion.div variants={variants} className="relative group">
      <div className="absolute -left-12 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-background border border-default-200 ring-4 ring-background group-hover:border-primary/50 transition-colors">
        <span className="font-mono text-xs font-bold text-default-500 group-hover:text-primary transition-colors">
          05
        </span>
      </div>
      <div className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight">Add Secrets</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 not-md:gap-10">
          <div className="space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-default-400 flex items-center gap-2 pl-1">
              <Terminal size={12} /> Via CLI
            </span>
            <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-default-300 transition-colors h-full">
              <CardBody className="px-3 py-1 flex flex-col justify-center gap-4">
                <p className="text-xs text-default-500">
                  Perfect for scripts & CI/CD workflows.
                </p>
                <Snippet
                  symbol="$"
                  size="sm"
                  className="bg-default-100/50 dark:bg-background/40 border border-default-200/50 dark:border-default-100/50 whitespace-normal h-auto py-3"
                  classNames={{
                    pre: "whitespace-pre-wrap break-all",
                  }}
                >
                  redenv add DATABASE_URL
                </Snippet>
              </CardBody>
            </Card>
          </div>

          <div className="space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-default-400 flex items-center gap-2 pl-1">
              <MousePointer2 size={12} /> Via Studio
            </span>
            <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-default-300 transition-colors h-full">
              <CardBody className="px-3 py-1! flex flex-col justify-center gap-4">
                <p className="text-xs text-default-500">
                  Visual management with input validation.
                </p>
                <div className="flex items-center gap-2 text-sm font-medium bg-default-100/50 dark:bg-background/40 p-2 rounded-lg border border-default-200/50 dark:border-default-100/50 text-foreground/80">
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    className="h-7 text-xs"
                    onPress={() => setActiveTab("data")}
                  >
                    Open Data Browser
                  </Button>
                  <ArrowRight size={12} className="text-default-400" />
                  <span className="text-xs font-bold text-primary">
                    "Add Secret"
                  </span>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
