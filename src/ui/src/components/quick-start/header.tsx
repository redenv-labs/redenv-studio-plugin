import { Chip, Divider } from "@heroui/react";

export function QuickStartHeader() {
  return (
    <div className="flex-none p-8 pb-0 z-10 w-full">
      <div className="max-w-4xl mx-auto w-full space-y-6">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Chip
              size="sm"
              variant="dot"
              color="primary"
              classNames={{ base: "border-primary/20 bg-primary/10" }}
            >
              Documentation
            </Chip>
          </div>
          <h1 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-linear-to-r from-foreground to-default-500 pb-1">
            Getting Started
          </h1>
          <p className="text-default-500 text-lg max-w-2xl leading-relaxed">
            Your end-to-end guide for securing application secrets. Learn how to
            install, configure, and integrate Redenv into your development
            workflow in minutes.
          </p>
        </div>
        <Divider className="bg-default-100" />
      </div>
    </div>
  );
}
