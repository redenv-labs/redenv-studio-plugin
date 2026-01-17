import { Card, CardBody, Snippet } from "@heroui/react";
import { Zap, BookOpen, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import MacSnippet from "../mac-snippet";
import { REDENV_GITHUB_URL } from "../../constants";

export function StepSdk({ variants }: { variants: any }) {
  return (
    <motion.div variants={variants} className="relative group">
      <div className="absolute -left-12 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-background border border-default-200 ring-4 ring-background group-hover:border-primary/50 transition-colors">
        <span className="font-mono text-xs font-bold text-default-500 group-hover:text-primary transition-colors">
          07
        </span>
      </div>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold tracking-tight">SDK Integration</h2>
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-success bg-success/10 border border-success/20 px-2 py-0.5 rounded-full uppercase tracking-wide">
            <Zap size={10} fill="currentColor" /> Ready to Code
          </div>
        </div>

        {/* 1. Install */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-default-500 uppercase tracking-wider pl-1">
            1. Install Package
          </p>
          <Card className="bg-content1/40 backdrop-blur-md border border-default-200/50 hover:border-default-300 transition-colors">
            <CardBody className="p-3">
              <Snippet
                symbol="$"
                className="w-full bg-transparent p-0"
                classNames={{
                  pre: "font-mono whitespace-pre-wrap break-all",
                }}
              >
                npm install @redenv/client
              </Snippet>
            </CardBody>
          </Card>
        </div>

        {/* 2. Setup File */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-default-500 uppercase tracking-wider pl-1">
            2. Initialize Client
          </p>

          <MacSnippet fileName="src/lib/redenv.ts">
            <div>
              <span className="text-danger dark:text-[#ff7b72]">import</span>{" "}
              {"{ Redenv }"}{" "}
              <span className="text-danger dark:text-[#ff7b72]">from</span>{" "}
              <span className="text-success dark:text-[#a5d6ff]">
                "@redenv/client"
              </span>
              ;
            </div>
            <div className="h-4" />
            <div>
              <span className="text-danger dark:text-[#ff7b72]">
                export const
              </span>{" "}
              redenv ={" "}
              <span className="text-danger dark:text-[#ff7b72]">new</span>{" "}
              <span className="text-primary dark:text-[#79c0ff]">Redenv</span>(
              {"{"}
            </div>
            <div className="pl-4">
              project:{" "}
              <span className="text-success dark:text-[#a5d6ff]">
                "my-project"
              </span>
              ,
            </div>
            <div className="pl-4">
              tokenId: process.env.REDENV_TOKEN_ID,{" "}
              <span className="text-default-400 dark:text-[#8b949e] italic">
                // Secret Token ID
              </span>
            </div>
            <div className="pl-4">token: process.env.REDENV_TOKEN_KEY,</div>
            <div className="pl-4">upstash: {"{ url: ..., token: ... }"}</div>
            <div>{"}"});</div>
            <div className="h-4" />
            <div className="text-default-400 dark:text-[#8b949e] italic">
              // Initialize cache (Singleton pattern)
            </div>
            <div>
              <span className="text-danger dark:text-[#ff7b72]">await</span>{" "}
              redenv.
              <span className="text-secondary dark:text-[#d2a8ff]">init</span>
              ();
            </div>
          </MacSnippet>
        </div>

        {/* 3. Usage File */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-default-500 uppercase tracking-wider pl-1">
            3. Access Secrets
          </p>
          <MacSnippet fileName="src/db.ts">
            <div>
              <span className="text-danger dark:text-[#ff7b72]">import</span>{" "}
              {"{ redenv }"}{" "}
              <span className="text-danger dark:text-[#ff7b72]">from</span>{" "}
              <span className="text-success dark:text-[#a5d6ff]">
                "./lib/redenv"
              </span>
              ;
            </div>
            <div className="h-4" />
            <div className="text-default-400 dark:text-[#8b949e] italic">
              // 1. Load latest secrets (cached & decrypted)
            </div>
            <div>
              <span className="text-danger dark:text-[#ff7b72]">const</span>{" "}
              secrets ={" "}
              <span className="text-danger dark:text-[#ff7b72]">await</span>{" "}
              redenv.
              <span className="text-secondary dark:text-[#d2a8ff]">load</span>
              ();
            </div>
            <div className="h-4" />
            <div className="text-default-400 dark:text-[#8b949e] italic">
              // 2. Use in your application
            </div>
            <div>
              <span className="text-danger dark:text-[#ff7b72]">
                export const
              </span>{" "}
              db = <span className="text-danger dark:text-[#ff7b72]">new</span>{" "}
              <span className="text-primary dark:text-[#79c0ff]">Database</span>
              (secrets.DATABASE_URL);
            </div>
            <div className="h-4" />
            <div>
              console.
              <span className="text-secondary dark:text-[#d2a8ff]">log</span>(
              <span className="text-success dark:text-[#a5d6ff]">
                "Database connected!"
              </span>
              );
            </div>
          </MacSnippet>
        </div>

        <div className="flex justify-end pt-2">
          <a
            href={REDENV_GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-xs text-default-400 hover:text-foreground transition-colors"
          >
            <BookOpen size={12} /> Read full documentation{" "}
            <ArrowRight size={12} />
          </a>
        </div>
      </div>
    </motion.div>
  );
}
