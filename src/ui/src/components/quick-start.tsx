import { ScrollShadow } from "@heroui/react";
import { motion } from "framer-motion";
import { QuickStartHeader } from "./quick-start/header";
import { StepInstall } from "./quick-start/step-install";
import { StepSetup } from "./quick-start/step-setup";
import { StepInstallDeps } from "./quick-start/step-install-deps";
import { StepConfigure } from "./quick-start/step-configure";
import { StepAddSecrets } from "./quick-start/step-add-secrets";
import { StepTokens } from "./quick-start/step-tokens";
import { StepSdk } from "./quick-start/step-sdk";

export default function QuickStart() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.15 } },
  };

  const stepVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.5 } },
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-background relative selection:bg-primary/20">
      {/* Background Elements for "Pro" feel */}
      <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-150 h-150 bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-125 h-125 bg-secondary/5 rounded-full blur-[100px] pointer-events-none" />

      <QuickStartHeader />

      <ScrollShadow className="flex-1 p-8 pt-6 z-10">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="max-w-4xl mx-auto w-full pb-20"
        >
          <div className="relative pl-8 border-l border-default-200/50 space-y-16">
            <StepInstall variants={stepVariants} />
            <StepSetup variants={stepVariants} />
            <StepInstallDeps variants={stepVariants} />
            <StepConfigure variants={stepVariants} />
            <StepAddSecrets variants={stepVariants} />
            <StepTokens variants={stepVariants} />
            <StepSdk variants={stepVariants} />
          </div>
        </motion.div>
      </ScrollShadow>
    </div>
  );
}
