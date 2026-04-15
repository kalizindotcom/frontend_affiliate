import { useState, useCallback } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

const API_BASE = getControlApiBase();

export function useSendEngine() {
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);
  const [sendResults, setSendResults] = useState<{
    successCount: number;
    failCount: number;
    errors: string[];
  } | null>(null);

  const sendOffer = useCallback(
    async (
      offerId: string,
      channels: string[],
      groupIds?: string[],
      options?: {
        delay?: number;
        immediate?: boolean;
      }
    ) => {
      setSending(true);
      setSendProgress(0);
      setSendResults(null);

      try {
        const results = {
          successCount: 0,
          failCount: 0,
          errors: [] as string[],
        };

        for (let i = 0; i < channels.length; i++) {
          const channel = channels[i];
          try {
            const response = await fetch(`${API_BASE}/offers/${offerId}/queue-send`, {
              method: "POST",
              headers: buildAuthHeaders({ "Content-Type": "application/json" }),
              body: JSON.stringify({
                targetGroups: groupIds || [],
                channel,
                immediate: options?.immediate || false,
                delay: options?.delay,
              }),
            });

            if (response.ok) {
              results.successCount++;
            } else {
              results.failCount++;
              const errorText = await response.text();
              results.errors.push(`${channel}: ${errorText}`);
            }
          } catch (error) {
            results.failCount++;
            results.errors.push(`${channel}: ${String(error)}`);
          }

          setSendProgress(Math.round(((i + 1) / channels.length) * 100));
        }

        setSendResults(results);

        if (results.successCount > 0) {
          toast({
            title: "✅ Enviado com sucesso!",
            description: `${results.successCount} canal(is) enviado(s)${results.failCount > 0 ? `, ${results.failCount} falhado(s)` : ""}`,
          });
        } else {
          toast({
            title: "❌ Erro ao enviar",
            description: "Todos os canais falharam",
            variant: "destructive",
          });
        }

        return results;
      } finally {
        setSending(false);
      }
    },
    []
  );

  return {
    sendOffer,
    sending,
    sendProgress,
    sendResults,
  };
}
