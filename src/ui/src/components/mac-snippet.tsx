import { Card, CardBody } from "@heroui/react";

const MacSnippet = ({
  fileName,
  children,
}: {
  fileName?: string;
  children?: React.ReactNode;
}) => {
  return (
    <Card className="bg-content1 dark:bg-[#0f1117] border border-default-200 dark:border-default-300/20 overflow-hidden shadow-sm dark:shadow-lg hover:border-default-300 dark:hover:border-primary/30 transition-colors">
      <div className="flex items-center justify-between px-4 py-2.5 bg-default-100/50 dark:bg-white/5 border-b border-default-200/50 dark:border-white/5">
        <div className="flex gap-1.5 align-middle">
          <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
        </div>
        <span className="text-[10px] font-mono text-default-500 dark:text-default-400 opacity-70">
          {fileName}
        </span>
      </div>
      <CardBody className="p-0 overflow-x-auto bg-content1/20 dark:bg-transparent">
        <div className="p-5 font-mono text-xs leading-relaxed text-default-700 dark:text-[#e6edf3]">
          {children}
        </div>
      </CardBody>
    </Card>
  );
};

export default MacSnippet;
