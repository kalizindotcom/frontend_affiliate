import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cookie,
  Eye,
  Save,
  ShieldAlert,
  TestTube2,
  Trash2,
  WandSparkles,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { CookieSessionSnapshot, PlatformVisualMeta } from "../types";
import {
  formatRelativeTimestamp,
  sessionStatusLabel,
  sessionTone,
} from "../utils";
import {
  AutomationSurface,
  CompactActionBar,
  InlineKeyValue,
  SecondaryGhostButton,
  SectionHeader,
  StatusPill,
} from "./shared";

const placeholders: Record<string, string> = {
  mercado_livre: `[
  {
    "domain": ".mercadolivre.com.br",
    "name": "ssid",
    "path": "/",
    "secure": true,
    "httpOnly": true,
    "session": false,
    "value": "cole_o_valor_aqui"
  }
]`,
};

type ValidationResult =
  | {
      ok: true;
      message: string;
      count: number;
      validCookies: Array<Record<string, unknown>>;
      ignoredCount: number;
    }
  | {
      ok: false;
      message: string;
      validCookies: Array<Record<string, unknown>>;
      ignoredCount: number;
    };

function validateCookiesInput(raw: string): ValidationResult {
  if (!raw.trim()) {
    return {
      ok: false,
      message: "Cole os cookies em JSON antes de salvar.",
      validCookies: [],
      ignoredCount: 0,
    };
  }

  try {
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return {
        ok: false,
        message: "O conteúdo precisa ser um array JSON.",
        validCookies: [],
        ignoredCount: 0,
      };
    }

    if (!parsed.length) {
      return {
        ok: false,
        message: "O array de cookies não pode estar vazio.",
        validCookies: [],
        ignoredCount: 0,
      };
    }

    const validCookies = parsed
      .filter((item) => item && typeof item === "object")
      .map((item) => ({
        ...item,
        path:
          typeof item.path === "string" && item.path.trim().length > 0
            ? item.path
            : "/",
      }))
      .filter((item) => {
        const hasName =
          typeof item.name === "string" && item.name.trim().length > 0;
        const hasValue =
          item.value !== undefined &&
          item.value !== null &&
          String(item.value).length > 0;
        const hasDomain =
          typeof item.domain === "string" && item.domain.trim().length > 0;

        return hasName && hasValue && hasDomain;
      });

    const ignoredCount = parsed.length - validCookies.length;

    if (!validCookies.length) {
      return {
        ok: false,
        message:
          "Nenhum cookie válido foi encontrado. Cada item precisa ter pelo menos name, value e domain.",
        validCookies: [],
        ignoredCount,
      };
    }

    const message =
      ignoredCount > 0
        ? `${validCookies.length} cookies válidos prontos para salvar. ${ignoredCount} item(ns) serão ignorados.`
        : `${validCookies.length} cookies prontos para salvar.`;

    return {
      ok: true,
      message,
      count: validCookies.length,
      validCookies,
      ignoredCount,
    };
  } catch {
    return {
      ok: false,
      message: "JSON inválido. Revise a estrutura antes de salvar.",
      validCookies: [],
      ignoredCount: 0,
    };
  }
}

export function CookieSessionPanel({
  platform,
  session,
  savePending,
  testPending,
  deletePending,
  onSave,
  onTest,
  onDelete,
}: {
  platform: PlatformVisualMeta;
  session: CookieSessionSnapshot;
  savePending?: boolean;
  testPending?: boolean;
  deletePending?: boolean;
  onSave?: (rawCookies: string) => void | Promise<void>;
  onTest?: () => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
}) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorValue, setEditorValue] = useState("");
  const tone = useMemo(() => sessionTone(session.status), [session.status]);
  const validation = useMemo(
    () => validateCookiesInput(editorValue),
    [editorValue]
  );

  useEffect(() => {
    if (!editorOpen && !editorValue.trim()) {
      setEditorValue(placeholders[platform.id] ?? placeholders.mercado_livre);
    }
  }, [editorOpen, editorValue, platform.id]);

  async function handleSaveFromEditor() {
    if (!validation.ok || !onSave) return;
    await onSave(JSON.stringify(validation.validCookies));
    setEditorOpen(false);
  }

  return (
    <AutomationSurface className="p-4 lg:p-5">
      <SectionHeader
        title="Gerenciamento de cookies e sessão"
        description="Cada marketplace mantém sua sessão autenticada de forma isolada. Cole os cookies exportados em JSON, valide, salve, inspecione, teste ou apague a sessão sem afetar as demais rotas."
        action={<StatusPill tone={tone} label={session.lastTestResultLabel} />}
      />

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                <Cookie className="h-3.5 w-3.5" />
                Status da sessão
              </div>
              <div className="flex items-center gap-2">
                <StatusPill
                  tone={tone}
                  label={sessionStatusLabel(session.status)}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
              <div className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Última atualização
              </div>
              <div className="text-sm text-foreground">
                {formatRelativeTimestamp(session.lastSavedAt)}
              </div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
              <div className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Entradas de cookie
              </div>
              <div className="text-sm text-foreground">
                {session.totalCookieEntries}
              </div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
              <div className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Integridade
              </div>
              <div className="text-sm text-foreground">
                {session.integrityScore}/100
              </div>
            </div>
          </div>

          {session.isReauthRecommended ? (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-sm text-amber-200">
              <div className="mb-1 flex items-center gap-2 font-medium">
                <ShieldAlert className="h-4 w-4" />
                Reautenticação recomendada
              </div>
              <p className="text-xs leading-6 text-amber-100/85">
                A sessão atual da {platform.name} ainda pode funcionar, mas o
                painel detectou risco de expiração ou instabilidade. Salve uma
                sessão atualizada antes de ativar uma automação mais pesada.
              </p>
            </div>
          ) : null}

          <div className="rounded-2xl border border-white/8 bg-black/20 p-4 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-foreground">
                  Prévia dos cookies salvos
                </div>
                <div className="text-xs text-muted-foreground">
                  Somente valores mascarados para verificação rápida do operador.
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  className="h-8 rounded-xl px-3 text-primary hover:bg-primary/10 hover:text-primary"
                  onClick={() => setEditorOpen(true)}
                >
                  <WandSparkles className="h-4 w-4" />
                  Editor JSON
                </Button>

                <Button
                  variant="ghost"
                  className="h-8 rounded-xl px-3 text-primary hover:bg-primary/10 hover:text-primary"
                  onClick={() => setViewerOpen(true)}
                >
                  <Eye className="h-4 w-4" />
                  Visualizar
                </Button>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {session.previewMasked.map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 font-mono text-xs text-foreground/90"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Metadados da sessão" compact />
            <div>
              <InlineKeyValue
                label="Último salvamento"
                value={formatRelativeTimestamp(session.lastSavedAt)}
              />
              <InlineKeyValue
                label="Último teste"
                value={formatRelativeTimestamp(session.lastTestedAt)}
              />
              <InlineKeyValue
                label="Expira em"
                value={formatRelativeTimestamp(session.expiresAt)}
              />
              <InlineKeyValue
                label="Linhas visíveis"
                value={`${
                  session.previewMasked.filter(
                    (item) => item !== "Nenhum cookie salvo ainda"
                  ).length
                } linhas`}
              />
            </div>
          </AutomationSurface>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Último resultado do teste" compact />
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                {tone === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                )}
                <span className="text-sm font-medium text-foreground">
                  {session.lastTestResultLabel}
                </span>
              </div>
              <p className="text-xs leading-6 text-muted-foreground">
                {session.lastTestMessage}
              </p>
            </div>
          </AutomationSurface>

          <AutomationSurface className="bg-white/[0.02] p-4">
            <SectionHeader title="Ações" compact />
            <CompactActionBar className="grid grid-cols-2 gap-2">
              <SecondaryGhostButton
                className="justify-start"
                disabled={savePending}
                onClick={() => setEditorOpen(true)}
              >
                <Save className="h-4 w-4" />
                {savePending ? "Salvando..." : "Salvar cookies"}
              </SecondaryGhostButton>

              <SecondaryGhostButton
                className="justify-start"
                onClick={() => setViewerOpen(true)}
              >
                <Eye className="h-4 w-4" />
                Visualizar cookies
              </SecondaryGhostButton>

              <SecondaryGhostButton
                className="justify-start"
                disabled={testPending}
                onClick={onTest}
              >
                <TestTube2 className="h-4 w-4" />
                {testPending ? "Testando..." : "Testar cookies"}
              </SecondaryGhostButton>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-9 justify-start rounded-xl border-destructive/30 bg-destructive/5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={deletePending}
                  >
                    <Trash2 className="h-4 w-4" />
                    {deletePending
                      ? "Excluindo..."
                      : "Deletar cookies atuais"}
                  </Button>
                </AlertDialogTrigger>

                <AlertDialogContent className="rounded-2xl border-white/10 bg-card/95 backdrop-blur-xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Deletar cookies atuais da {platform.name}?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Isso remove apenas a sessão autenticada armazenada desta
                      plataforma. O roteamento dos Trackers continua preparado,
                      mas a rota de automação exigirá um novo salvamento antes
                      de voltar a funcionar.
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-xl border-white/10 bg-white/[0.03] text-foreground hover:bg-white/[0.06]">
                      Cancelar
                    </AlertDialogCancel>
                    <AlertDialogAction
                      className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={onDelete}
                    >
                      Deletar cookies
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CompactActionBar>
          </AutomationSurface>
        </div>
      </div>

      <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent className="max-w-2xl rounded-3xl border-white/10 bg-card/95 p-0 backdrop-blur-2xl">
          <div className="border-b border-white/8 p-6 pb-4">
            <DialogHeader>
              <DialogTitle className="text-left text-xl">
                Prévia da sessão armazenada de {platform.name}
              </DialogTitle>
              <DialogDescription className="text-left">
                Somente uma parte mascarada é exibida aqui para inspeção segura
                dentro do dashboard.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="max-h-[65vh] space-y-2 overflow-auto p-6 pt-4">
            {session.previewMasked.map((row) => (
              <div
                key={row}
                className="rounded-xl border border-white/8 bg-black/20 px-3 py-3 font-mono text-xs text-foreground"
              >
                {row}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-4xl rounded-3xl border-white/10 bg-card/95 p-0 backdrop-blur-2xl">
          <div className="border-b border-white/8 p-6 pb-4">
            <DialogHeader>
              <DialogTitle className="text-left text-xl">
                Editor de cookies — {platform.name}
              </DialogTitle>
              <DialogDescription className="text-left">
                Cole aqui o JSON exportado do navegador ou do Playwright. O
                painel valida a estrutura antes de salvar na API.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="space-y-4 p-6 pt-4">
            <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
              <div className="space-y-3">
                <Textarea
                  value={editorValue}
                  onChange={(event) => setEditorValue(event.target.value)}
                  className="min-h-[360px] rounded-2xl border-white/10 bg-black/25 font-mono text-xs leading-6 text-foreground"
                  placeholder={
                    placeholders[platform.id] ?? placeholders.mercado_livre
                  }
                />

                <div
                  className={`rounded-2xl border px-3 py-2 text-xs ${
                    validation.ok
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-200"
                      : "border-amber-500/20 bg-amber-500/10 text-amber-200"
                  }`}
                >
                  {validation.message}
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4 text-xs leading-6 text-muted-foreground">
                  <div className="mb-2 text-sm font-medium text-foreground">
                    Formato aceito
                  </div>
                  <p>
                    Array JSON de cookies, como exportado por extensões do
                    Chrome ou Playwright.
                  </p>

                  <div className="mt-3 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                    Campos mínimos
                  </div>

                  <ul className="mt-2 space-y-1 font-mono text-[11px] text-foreground/85">
                    <li>name</li>
                    <li>value</li>
                    <li>domain</li>
                    <li>path opcional (assume "/")</li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4 text-xs leading-6 text-muted-foreground">
                  <div className="mb-2 text-sm font-medium text-foreground">
                    Dica
                  </div>
                  <p>
                    Para Mercado Livre, exporte a sessão já logada.
                    Cookies-chave como{" "}
                    <span className="font-mono text-foreground">ssid</span>,{" "}
                    <span className="font-mono text-foreground">
                      nsa_rotok
                    </span>{" "}
                    e{" "}
                    <span className="font-mono text-foreground">_csrf</span>{" "}
                    ajudam na automação.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-4">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="rounded-xl border-white/10 bg-white/[0.03]"
                  onClick={() =>
                    setEditorValue(
                      placeholders[platform.id] ?? placeholders.mercado_livre
                    )
                  }
                >
                  Modelo
                </Button>

                <Button
                  variant="outline"
                  className="rounded-xl border-white/10 bg-white/[0.03]"
                  onClick={() => setEditorValue("")}
                >
                  Limpar
                </Button>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="rounded-xl border-white/10 bg-white/[0.03]"
                  onClick={() => setEditorOpen(false)}
                >
                  Cancelar
                </Button>

                <Button
                  className="rounded-xl"
                  disabled={!validation.ok || savePending}
                  onClick={handleSaveFromEditor}
                >
                  {savePending ? "Salvando..." : "Validar e salvar"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AutomationSurface>
  );
}