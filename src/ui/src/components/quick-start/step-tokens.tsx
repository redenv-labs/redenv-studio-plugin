import { Card, CardBody, Snippet, Button } from "@heroui/react";
import { Terminal, MousePointer2, ArrowRight, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { useStudioStore } from "../../store/useStudioStore";

export function StepTokens({ variants }: { variants: any }) {
  const { setActiveTab } = useStudioStore();

  return (
    <motion.div variants={variants} className="relative group">
      <div className="absolute -left-12 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-background border border-default-200 ring-4 ring-background group-hover:border-primary/50 transition-colors">
        <span className="font-mono text-xs font-bold text-default-500 group-hover:text-primary transition-colors">
          06
        </span>
      </div>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold tracking-tight">
            Create Access Token
          </h2>
        </div>
        <p className="text-sm text-default-500 max-w-lg">
          Generate a secure service token to authenticate your applications
          using the SDK.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 not-md:gap-10">
          <div className="space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-default-400 flex items-center gap-2 pl-1">
              <Terminal size={12} /> Via CLI
            </span>
            <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-default-300 transition-colors">
              <CardBody className="p-4 flex flex-col gap-4">
                <p className="text-xs text-default-500">
                  Generates ID & Key instantly.
                </p>
                <Snippet
                  symbol="$"
                  size="sm"
                  className="bg-default-100/50 dark:bg-background/40 border border-default-200/50 dark:border-default-100/50 whitespace-normal h-auto py-3"
                  classNames={{
                    pre: "whitespace-pre-wrap break-all",
                  }}
                >
                  redenv token create --name app
                </Snippet>
              </CardBody>
            </Card>
          </div>

          <div className="space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-default-400 flex items-center gap-2 pl-1">
              <MousePointer2 size={12} /> Via Studio
            </span>
            <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-default-300 transition-colors">
              <CardBody className="p-4 flex flex-col gap-4">
                <p className="text-xs text-default-500">
                  Manage permissions & expiry visually.
                </p>
                <div className="flex items-center gap-2 text-sm font-medium bg-default-100/50 dark:bg-background/40 p-2 rounded-lg border border-default-200/50 dark:border-default-100/50 text-foreground/80">
                  <Button
                    size="sm"
                    variant="flat"
                    color="primary"
                    className="h-7 text-xs"
                    onPress={() => setActiveTab("tokens")}
                  >
                    Open Access Tokens
                  </Button>
                  <ArrowRight size={12} className="text-default-400" />
                  <span className="text-xs font-bold text-primary">
                    "Create Token"
                  </span>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 rounded-lg bg-warning/10 border border-warning/20 text-warning-600">
          <div className="mt-0.5 p-1 rounded-full bg-warning/20 text-warning">
            <ShieldCheck size={12} />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-warning">
              Secret Key Visibility
            </p>
            <p className="text-xs text-warning/80 leading-relaxed">
              The secret token key is shown <strong>only once</strong> upon
              creation. Please ensure you copy and store it securely
              immediately.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
