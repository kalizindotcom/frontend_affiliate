import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, ChevronDown, Code } from "lucide-react";
import { useState } from "react";

export interface ConditionalBlock {
  id: string;
  condition: {
    variable: string;
    operator: "exists" | "equals" | "contains";
    value?: string;
  };
  thenContent: string;
  elseContent?: string;
}

interface ConditionalBlocksBuilderProps {
  blocks: ConditionalBlock[];
  onBlocksChange: (blocks: ConditionalBlock[]) => void;
  availableVariables: string[];
}

const AVAILABLE_OPERATORS = [
  { value: "exists" as const, label: "Existe", description: "Variável tem valor" },
  { value: "equals" as const, label: "Igual a", description: "Variável é exatamente igual" },
  { value: "contains" as const, label: "Contém", description: "Variável contém o texto" },
];

export function ConditionalBlocksBuilder({
  blocks,
  onBlocksChange,
  availableVariables,
}: ConditionalBlocksBuilderProps) {
  const [expanded, setExpanded] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const addBlock = () => {
    const newBlock: ConditionalBlock = {
      id: `cond_${Date.now()}`,
      condition: {
        variable: availableVariables[0] || "{title}",
        operator: "exists",
      },
      thenContent: "",
      elseContent: "",
    };
    onBlocksChange([...blocks, newBlock]);
    setEditingId(newBlock.id);
  };

  const removeBlock = (id: string) => {
    onBlocksChange(blocks.filter((b) => b.id !== id));
  };

  const updateBlock = (id: string, updates: Partial<ConditionalBlock>) => {
    onBlocksChange(
      blocks.map((b) => (b.id === id ? { ...b, ...updates } : b))
    );
  };

  return (
    <div className="neon-card p-5">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between mb-4 hover:text-primary transition"
      >
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Code className="h-4 w-4 text-primary" />
          Blocos condicionais
          {blocks.length > 0 && (
            <Badge variant="secondary" className="ml-2">
              {blocks.length}
            </Badge>
          )}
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
            className="space-y-4 border-t border-border/70 pt-4"
          >
            {blocks.length === 0 ? (
              <div className="text-xs text-muted-foreground text-center py-6 rounded-lg bg-secondary/20">
                Nenhum bloco condicional ainda. Crie um para adicionar lógica ao template.
              </div>
            ) : (
              blocks.map((block) => {
                const isEditing = editingId === block.id;
                const conditionVar = availableVariables.find(
                  (v) => v === block.condition.variable
                ) || block.condition.variable;

                return (
                  <motion.div
                    key={block.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="rounded-lg border border-border/50 bg-secondary/30 p-4"
                  >
                    {isEditing ? (
                      <div className="space-y-3">
                        <div className="text-xs font-semibold text-muted-foreground mb-2">
                          Condição
                        </div>
                        <div className="flex gap-2">
                          <select
                            value={block.condition.variable}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                condition: { ...block.condition, variable: e.target.value },
                              })
                            }
                            className="flex-1 rounded-lg border border-border/50 bg-background px-3 py-2 text-xs"
                          >
                            {availableVariables.map((v) => (
                              <option key={v} value={v}>
                                {v}
                              </option>
                            ))}
                          </select>
                          <select
                            value={block.condition.operator}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                condition: {
                                  ...block.condition,
                                  operator: e.target.value as "exists" | "equals" | "contains",
                                },
                              })
                            }
                            className="rounded-lg border border-border/50 bg-background px-3 py-2 text-xs"
                          >
                            {AVAILABLE_OPERATORS.map((op) => (
                              <option key={op.value} value={op.value}>
                                {op.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {block.condition.operator !== "exists" && (
                          <div className="text-xs font-semibold text-muted-foreground mt-3">
                            Valor
                          </div>
                        )}
                        {block.condition.operator !== "exists" && (
                          <input
                            type="text"
                            placeholder="Digite o valor"
                            value={block.condition.value || ""}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                condition: { ...block.condition, value: e.target.value },
                              })
                            }
                            className="w-full rounded-lg border border-border/50 bg-background px-3 py-2 text-xs"
                          />
                        )}

                        <div className="text-xs font-semibold text-muted-foreground mt-3">
                          Se verdadeiro
                        </div>
                        <textarea
                          placeholder="Conteúdo que aparece se a condição for verdadeira..."
                          value={block.thenContent}
                          onChange={(e) =>
                            updateBlock(block.id, { thenContent: e.target.value })
                          }
                          className="w-full rounded-lg border border-border/50 bg-background px-3 py-2 text-xs min-h-[80px] font-mono"
                        />

                        <div className="text-xs font-semibold text-muted-foreground">
                          Se falso (opcional)
                        </div>
                        <textarea
                          placeholder="Conteúdo alternativo..."
                          value={block.elseContent || ""}
                          onChange={(e) =>
                            updateBlock(block.id, { elseContent: e.target.value })
                          }
                          className="w-full rounded-lg border border-border/50 bg-background px-3 py-2 text-xs min-h-[60px] font-mono"
                        />

                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            onClick={() => setEditingId(null)}
                            className="flex-1"
                          >
                            Salvar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeBlock(block.id)}
                            className="px-3"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="text-xs">
                            <div className="font-semibold text-foreground">
                              Se {block.condition.variable}{" "}
                              {AVAILABLE_OPERATORS.find(
                                (op) => op.value === block.condition.operator
                              )?.label.toLowerCase()}
                            </div>
                            <div className="text-muted-foreground mt-0.5 line-clamp-2">
                              {block.condition.operator !== "exists" &&
                                block.condition.value &&
                                `"${block.condition.value}"`}
                            </div>
                          </div>
                          <button
                            onClick={() => setEditingId(block.id)}
                            className="px-2 py-1 rounded text-xs font-medium hover:bg-primary/20 text-primary transition"
                          >
                            Editar
                          </button>
                        </div>

                        <div className="rounded bg-background/50 p-2 text-xs text-foreground/80 font-mono mb-2 line-clamp-2">
                          {block.thenContent || "(vazio)"}
                        </div>
                        {block.elseContent && (
                          <>
                            <div className="text-[10px] text-muted-foreground mb-1">
                              Senão:
                            </div>
                            <div className="rounded bg-background/50 p-2 text-xs text-foreground/80 font-mono line-clamp-2">
                              {block.elseContent}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })
            )}

            <Button
              onClick={addBlock}
              variant="outline"
              size="sm"
              className="w-full gap-2"
            >
              <Plus className="h-4 w-4" />
              Novo bloco condicional
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { cn } from "@/lib/utils";
