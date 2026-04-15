import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Clock, RotateCcw, Trash2, GitBranch } from "lucide-react";
import { useState } from "react";

export interface TemplateVersion {
  id: string;
  timestamp: number;
  author?: string;
  changes: string;
  usedCount?: number;
  isPublished?: boolean;
}

interface TemplateVersioningProps {
  versions: TemplateVersion[];
  currentVersion?: TemplateVersion | null;
  onRestore: (versionId: string) => void;
  onDelete: (versionId: string) => void;
  onCompare?: (v1Id: string, v2Id: string) => void;
}

export function TemplateVersioning({
  versions,
  currentVersion,
  onRestore,
  onDelete,
  onCompare,
}: TemplateVersioningProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="neon-card p-5">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between mb-4 hover:text-primary transition"
      >
        <div className="flex items-center gap-2 font-semibold text-sm">
          <GitBranch className="h-4 w-4 text-primary" />
          Histórico de versões
          <Badge variant="secondary" className="ml-2">
            {versions.length}
          </Badge>
        </div>
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")}
        />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            {versions.length === 0 ? (
              <div className="text-xs text-muted-foreground text-center py-4">
                Nenhuma versão publicada ainda
              </div>
            ) : (
              versions.map((version, index) => (
                <div
                  key={version.id}
                  className={cn(
                    "rounded-lg border p-3 text-xs transition",
                    currentVersion?.id === version.id
                      ? "border-primary/50 bg-primary/15"
                      : "border-border/50 bg-secondary/20 hover:border-primary/30"
                  )}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-foreground flex items-center gap-2">
                        {version.isPublished && (
                          <Badge className="text-[9px]">publicada</Badge>
                        )}
                        v{versions.length - index}
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground mt-1">
                        <Clock className="h-3 w-3" />
                        {new Date(version.timestamp).toLocaleDateString("pt-BR")}{" "}
                        {new Date(version.timestamp).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <div className="text-right">
                      {version.usedCount !== undefined && (
                        <div className="text-[10px] text-muted-foreground">
                          Usada {version.usedCount}x
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-muted-foreground line-clamp-2 mb-3">
                    {version.changes}
                  </p>

                  <div className="flex gap-2">
                    {currentVersion?.id !== version.id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-[10px]"
                        onClick={() => onRestore(version.id)}
                      >
                        <RotateCcw className="h-3 w-3 mr-1" />
                        Restaurar
                      </Button>
                    )}
                    {onCompare && index > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-[10px]"
                        onClick={() => onCompare(version.id, versions[index - 1].id)}
                      >
                        Comparar
                      </Button>
                    )}
                    {currentVersion?.id !== version.id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-[10px] text-red-400 hover:text-red-300"
                        onClick={() => onDelete(version.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { cn } from "@/lib/utils";
