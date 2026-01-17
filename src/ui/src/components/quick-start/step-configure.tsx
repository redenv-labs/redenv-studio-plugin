import { motion } from "framer-motion";
import MacSnippet from "../mac-snippet";

export function StepConfigure({ variants }: { variants: any }) {
  return (
    <motion.div variants={variants} className="relative group">
      <div className="absolute -left-12 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-background border border-default-200 ring-4 ring-background group-hover:border-primary/50 transition-colors">
        <span className="font-mono text-xs font-bold text-default-500 group-hover:text-primary transition-colors">
          04
        </span>
      </div>
      <div className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight">Configure Studio</h2>
        <p className="text-sm text-default-500 max-w-lg">
          Enable the Studio interface by adding the plugin to your
          configuration.
        </p>
        <MacSnippet fileName="redenv.config.ts">
          <div>
            <span className="text-danger dark:text-[#ff7b72]">import</span>{" "}
            {"{"} defineConfig {"}"}{" "}
            <span className="text-danger dark:text-[#ff7b72]">from</span>{" "}
            <span className="text-success dark:text-[#a5d6ff]">
              "@redenv/core"
            </span>
            ;
          </div>
          <div>
            <span className="text-danger dark:text-[#ff7b72]">import</span>{" "}
            {"{"} studioPlugin {"}"}{" "}
            <span className="text-danger dark:text-[#ff7b72]">from</span>{" "}
            <span className="text-success dark:text-[#a5d6ff]">
              "@redenv/studio"
            </span>
            ;
          </div>
          <div className="h-2" />
          <div>
            <span className="text-danger dark:text-[#ff7b72]">
              export default
            </span>{" "}
            <span className="text-primary dark:text-[#79c0ff]">
              defineConfig
            </span>
            ({"{"}
          </div>
          <div className="pl-4">
            plugins: [
            <span className="text-success dark:text-[#a5d6ff]">
              studioPlugin
            </span>
            ],
          </div>
          <div>{"}"});</div>
        </MacSnippet>
      </div>
    </motion.div>
  );
}
