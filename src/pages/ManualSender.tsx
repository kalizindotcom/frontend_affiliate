import { AnimatePresence, motion } from "framer-motion";
import {
  AudioLines,
  Check,
  Copy,
  Eye,
  FileImage,
  ImageIcon,
  Layers,
  Link2,
  Loader2,
  PencilRuler,
  Plus,
  Search,
  Send,
  Sparkles,
  Tag,
  Ticket,
  Upload,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { getControlApiBase } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import { WhatsAppPreview } from "@/features/manual-center/WhatsAppPreview";
import {
  DEFAULT_ANNOUNCE_FOOTER,
  SenderMode,
  TemplatePreviewMedia,
  authHeaders,
  buildReadiness,
  cleanText,
  extractTemplateTokens,
  fileToDataUrl,
  insertAtCursor,
  renderTemplate,
  useManualCenterData,
} from "@/features/manual-center/shared";

const API_BASE = getControlApiBase();
type DispatchMode = SenderMode | "free";

const DISPATCH_MODE_LABEL: Record<DispatchMode, string> = {
  offer: "Oferta",
  coupon: "Cupom",
  free: "Mensagem livre",
};

function isSupportedManualMedia(file?: File | null) {
  if (!file) return false;
  const type = String(file.type || "").toLowerCase();
  return type.startsWith("image/") || type.startsWith("video/") || type.startsWith("audio/");
}

function inferFreeMessageTitle(text: string) {
  const firstLine = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return "Mensagem livre";
  return firstLine.slice(0, 90);
}

function describeMedia(mime: string) {
  const normalized = String(mime || "").toLowerCase();
  if (normalized.startsWith("video/")) return "Video";
  if (normalized.startsWith("audio/")) return "Audio";
  if (normalized.startsWith("image/")) return "Imagem";
  return "Midia";
}

export default function ManualSender() {
  const { templates, announceFooter, groups, groupsLoading, templatesLoading, stats } = useManualCenterData();

  const [mode, setMode] = useState<DispatchMode>("offer");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupSearch, setGroupSearch] = useState("");
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [descricao, setDescricao] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState("");
  const [couponDescription, setCouponDescription] = useState("");
  const [link, setLink] = useState("");
  const [extraText, setExtraText] = useState("");
  const [freeMessage, setFreeMessage] = useState("");
  const [dispatchMediaDataUrl, setDispatchMediaDataUrl] = useState("");
  const [dispatchMediaMime, setDispatchMediaMime] = useState("");
  const [dispatchMediaName, setDispatchMediaName] = useState("");
  const [draggingMedia, setDraggingMedia] = useState(false);
  const [previewMode, setPreviewMode] = useState<"visual" | "text">("visual");
  const [sending, setSending] = useState(false);

  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const freeMessageRef = useRef<HTMLTextAreaElement | null>(null);

  const currentModeTemplates = useMemo(
    () =>
      templates
        .filter((item) => mode !== "free" && item.kind === mode)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [mode, templates]
  );

  const selectedTemplate = useMemo(
    () => currentModeTemplates.find((item) => item.id === selectedTemplateId) || currentModeTemplates[0] || null,
    [currentModeTemplates, selectedTemplateId]
  );

  useEffect(() => {
    if (!selectedGroupIds.length && groups.length) {
      setSelectedGroupIds(groups.map((item) => item.groupId || item.id));
    }
  }, [groups, selectedGroupIds.length]);

  useEffect(() => {
    if (mode === "free") return;
    if (!selectedTemplate) {
      setSelectedTemplateId(currentModeTemplates[0]?.id || "");
      return;
    }
    if (selectedTemplate.kind !== mode) {
      setSelectedTemplateId(currentModeTemplates[0]?.id || "");
    }
  }, [currentModeTemplates, mode, selectedTemplate]);

  const selectedGroups = useMemo(
    () => groups.filter((item) => selectedGroupIds.includes(item.groupId || item.id)),
    [groups, selectedGroupIds]
  );

  const filteredGroups = useMemo(() => {
    const query = cleanText(groupSearch).toLowerCase();
    return groups.filter((item) => {
      if (!query) return true;
      return (
        cleanText(item.name).toLowerCase().includes(query) ||
        cleanText(item.groupId || item.id).toLowerCase().includes(query)
      );
    });
  }, [groupSearch, groups]);

  const variables = useMemo(
    () => ({
      title,
      subtitle,
      descricao,
      oldPrice,
      newPrice,
      coupon,
      discount,
      coupon_description: couponDescription,
      link,
      announce_footer: announceFooter || DEFAULT_ANNOUNCE_FOOTER,
    }),
    [announceFooter, coupon, couponDescription, descricao, discount, link, newPrice, oldPrice, subtitle, title]
  );

  const previewText = useMemo(() => {
    if (mode === "free") return cleanText(freeMessage);
    const base = renderTemplate(selectedTemplate?.body || "", variables, announceFooter);
    return [base, cleanText(extraText)].filter(Boolean).join("\n\n").trim();
  }, [announceFooter, extraText, freeMessage, mode, selectedTemplate?.body, variables]);

  const effectiveMedia: TemplatePreviewMedia = useMemo(() => {
    if (dispatchMediaDataUrl) {
      return { dataUrl: dispatchMediaDataUrl, mime: dispatchMediaMime, name: dispatchMediaName };
    }
    if (mode === "free") {
      return { dataUrl: "", mime: "", name: "" };
    }
    return {
      dataUrl: selectedTemplate?.mediaDataUrl || "",
      mime: selectedTemplate?.mediaMime || "",
      name: selectedTemplate?.mediaName || "",
    };
  }, [dispatchMediaDataUrl, dispatchMediaMime, dispatchMediaName, mode, selectedTemplate]);

  const readiness = useMemo(
    () =>
      buildReadiness(
        mode,
        mode === "free" ? { title: inferFreeMessageTitle(freeMessage), descricao: freeMessage } : variables,
        selectedGroupIds.length,
        mode === "free" ? true : !!selectedTemplate
      ),
    [freeMessage, mode, selectedGroupIds.length, selectedTemplate, variables]
  );

  const activeTokens = useMemo(
    () => (mode === "free" ? [] : extractTemplateTokens(selectedTemplate?.body || "")),
    [mode, selectedTemplate?.body]
  );

  const hasTemplateEmptyState = mode !== "free" && !currentModeTemplates.length;
  const hasCustomMedia = !!dispatchMediaDataUrl;
  const hasAnyMedia = !!effectiveMedia.dataUrl;
  const freeMessageTitle = inferFreeMessageTitle(freeMessage);
  const previewPanelTitle =
    mode === "free" ? "Mensagem livre" : mode === "coupon" ? "Grupo de cupons" : "Grupo de ofertas";
  const previewPanelMeta =
    mode === "free"
      ? `${selectedGroupIds.length} grupos selecionados | texto autoral`
      : `${selectedGroupIds.length} grupos selecionados`;
  const sendDisabled = sending || groupsLoading || (mode !== "free" && (!selectedTemplate || templatesLoading));

  async function onChooseDispatchMedia(file?: File | null) {
    if (!file) return;
    if (!isSupportedManualMedia(file)) {
      toast({ title: "Midia nao suportada", description: "Use imagem, video ou audio.", variant: "destructive" });
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    setDispatchMediaDataUrl(dataUrl);
    setDispatchMediaMime(file.type);
    setDispatchMediaName(file.name);
  }

  function clearDispatchMedia() {
    setDispatchMediaDataUrl("");
    setDispatchMediaMime("");
    setDispatchMediaName("");
  }

  function openMediaPicker() {
    mediaInputRef.current?.click();
  }

  function handleMediaDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDraggingMedia(false);
    const file = event.dataTransfer.files?.[0];
    void onChooseDispatchMedia(file);
  }

  function insertFreeSnippet(snippet: string) {
    const textarea = freeMessageRef.current;
    const start = textarea?.selectionStart ?? null;
    const end = textarea?.selectionEnd ?? null;
    const next = insertAtCursor(freeMessage, snippet, start, end);
    setFreeMessage(next);

    if (!textarea) return;
    const cursor = (start ?? freeMessage.length) + snippet.length;
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  async function handleSend() {
    if (mode !== "free" && !selectedTemplate) {
      toast({ title: "Selecione um template", variant: "destructive" });
      return;
    }
    if (!selectedGroupIds.length) {
      toast({ title: "Selecione pelo menos um grupo", variant: "destructive" });
      return;
    }
    if (mode === "free" && !cleanText(freeMessage)) {
      toast({ title: "Digite a mensagem livre", variant: "destructive" });
      return;
    }

    try {
      setSending(true);
      const response = await fetch(`${API_BASE}/manual/send`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          mode: mode === "coupon" ? "coupon" : "offer",
          templateId: mode === "free" ? "free_message" : selectedTemplate?.id,
          templateName: mode === "free" ? "Mensagem livre" : selectedTemplate?.name,
          templateBody: mode === "free" ? "" : selectedTemplate?.body,
          previewText,
          groups: selectedGroupIds,
          variables:
            mode === "free"
              ? { title: freeMessageTitle, descricao: freeMessage, link: "", announce_footer: "" }
              : variables,
          extraText: mode === "free" ? "" : extraText,
          mediaName: effectiveMedia.name || null,
          mediaMime: effectiveMedia.mime || null,
          mediaDataUrl: effectiveMedia.dataUrl || null,
        }),
      });

      if (!response.ok) {
        throw new Error((await response.text()) || `Erro ${response.status}`);
      }

      toast({ title: "Disparo enfileirado com sucesso" });
    } catch (error: any) {
      toast({
        title: "Erro ao disparar",
        description: String(error?.message || error),
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="space-y-6 mesh-bg">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[28px] border border-border/70 bg-card/70 p-6 shadow-[0_30px_100px_rgba(0,0,0,.22)]"
        >
          <div
            className="absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(circle at 12% 18%, rgba(168,85,247,.18), transparent 34%), radial-gradient(circle at 78% 22%, rgba(34,197,94,.10), transparent 28%), linear-gradient(135deg, rgba(255,255,255,.02), transparent 42%)",
            }}
          />
          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                operacao manual premium
              </div>
              <h1 className="text-3xl font-semibold tracking-tight">Envio harmonizado para operar rapido e sem ruido</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
                Centralize o disparo, escolha como a mensagem nasce e valide tudo com preview vivo antes de enviar.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="stat-card min-w-[170px]">
                <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">templates ativos</div>
                <div className="mt-3 text-3xl font-semibold">{stats.total}</div>
                <div className="mt-2 text-xs text-muted-foreground">{stats.offers} ofertas | {stats.coupons} cupons</div>
              </div>
              <div className="stat-card min-w-[170px]">
                <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">grupos prontos</div>
                <div className="mt-3 text-3xl font-semibold">{stats.groups}</div>
                <div className="mt-2 text-xs text-muted-foreground">{selectedGroupIds.length} selecionados agora</div>
              </div>
              <div className="stat-card min-w-[170px]">
                <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">prontidao</div>
                <div className="mt-3 text-3xl font-semibold text-primary">{readiness.percent}%</div>
                <div className="mt-2 text-xs text-muted-foreground">Checklist de envio em tempo real</div>
              </div>
            </div>
          </div>
        </motion.section>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_430px]">
          <div className="space-y-6">
            <motion.section
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="neon-card overflow-hidden"
            >
              <div className="grid gap-5 border-b border-border/70 bg-secondary/10 p-5 lg:grid-cols-[1.2fr_.8fr]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-primary">
                      roteiro de disparo
                    </span>
                    <span className="text-xs text-muted-foreground">modo, origem da mensagem e audiencia em um so painel</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(["offer", "coupon", "free"] as DispatchMode[]).map((item) => {
                      const active = item === mode;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setMode(item)}
                          className={`relative overflow-hidden rounded-2xl px-4 py-3 text-sm transition-all ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                        >
                          {active && (
                            <motion.div
                              layoutId="send-mode-pill"
                              className="absolute inset-0 rounded-2xl"
                              transition={{ type: "spring", stiffness: 420, damping: 34 }}
                              style={{
                                background:
                                  item === "offer"
                                    ? "linear-gradient(135deg, rgba(34,197,94,.18), rgba(34,197,94,.08))"
                                    : item === "coupon"
                                      ? "linear-gradient(135deg, rgba(168,85,247,.18), rgba(168,85,247,.08))"
                                      : "linear-gradient(135deg, rgba(59,130,246,.18), rgba(59,130,246,.08))",
                                border:
                                  item === "offer"
                                    ? "1px solid rgba(34,197,94,.28)"
                                    : item === "coupon"
                                      ? "1px solid rgba(168,85,247,.28)"
                                      : "1px solid rgba(59,130,246,.28)",
                              }}
                            />
                          )}
                          <span className="relative z-10 inline-flex items-center gap-2">
                            {item === "offer" ? <Tag className="h-4 w-4" /> : item === "coupon" ? <Ticket className="h-4 w-4" /> : <Wand2 className="h-4 w-4" />}
                            {DISPATCH_MODE_LABEL[item]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[22px] border border-border/70 bg-background/40 p-4">
                  <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                    {mode === "free" ? "origem da mensagem" : "template em foco"}
                  </div>
                  {mode === "free" ? (
                    <>
                      <div className="mt-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">Mensagem livre</div>
                          <div className="mt-1 text-xs text-muted-foreground">Texto autoral, sem depender de template salvo</div>
                        </div>
                        <span className="rounded-full border border-sky-500/20 bg-sky-500/10 px-2 py-1 text-[10px] text-sky-300">
                          livre
                        </span>
                      </div>
                      <div className="mt-4 rounded-2xl border border-border/70 bg-secondary/20 p-3 text-xs text-muted-foreground">
                        Envie exatamente o que escrever, com foto, video ou audio opcionais.
                      </div>
                    </>
                  ) : selectedTemplate ? (
                    <>
                      <div className="mt-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{selectedTemplate.name}</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            atualizado {new Date(selectedTemplate.updatedAt).toLocaleDateString("pt-BR")}
                          </div>
                        </div>
                        <span className="rounded-full border border-primary/20 bg-primary/10 px-2 py-1 text-[10px] text-primary">
                          {activeTokens.length} variaveis
                        </span>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {activeTokens.slice(0, 5).map((token) => (
                          <span key={token} className="rounded-full border border-border bg-secondary/30 px-2 py-1 font-mono text-[10px] text-foreground/80">
                            {token}
                          </span>
                        ))}
                        {activeTokens.length > 5 && (
                          <span className="rounded-full border border-border bg-secondary/20 px-2 py-1 text-[10px] text-muted-foreground">
                            +{activeTokens.length - 5}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="mt-3 text-sm text-muted-foreground">Nenhum template desse modo ainda.</div>
                  )}
                </div>
              </div>

              <div className="grid gap-4 p-5 lg:grid-cols-[1fr_auto] lg:items-end">
                <div className="grid gap-4 md:grid-cols-[1fr_220px]">
                  {mode === "free" ? (
                    <div>
                      <label className="mb-2 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground">fonte da mensagem</label>
                      <div className="input-neon flex items-center justify-between">
                        <span>Texto livre + midia opcional</span>
                        <span className="rounded-full bg-sky-500/10 px-2 py-1 text-[10px] text-sky-300">sem template</span>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-2 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground">template selecionado</label>
                      <select value={selectedTemplate?.id || ""} onChange={(event) => setSelectedTemplateId(event.target.value)} className="input-neon">
                        {!currentModeTemplates.length && <option value="">Sem template</option>}
                        {currentModeTemplates.map((item) => (
                          <option key={item.id} value={item.id}>{item.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-[11px] uppercase tracking-[0.22em] text-muted-foreground">grupos destino</label>
                    <button type="button" onClick={() => setGroupModalOpen(true)} className="btn-neon w-full py-3 text-sm">
                      <Users className="mr-1.5 inline h-4 w-4" />
                      {selectedGroupIds.length} grupos
                    </button>
                  </div>
                </div>

                {mode !== "free" ? (
                  <Link to="/templates" className="inline-flex h-11 items-center justify-center rounded-2xl border border-border/70 bg-secondary/20 px-4 text-sm text-foreground transition hover:border-primary/30 hover:bg-primary/10">
                    <PencilRuler className="mr-2 h-4 w-4" />
                    Abrir studio de templates
                  </Link>
                ) : (
                  <div className="rounded-2xl border border-sky-500/20 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
                    Mensagem livre ativa
                  </div>
                )}
              </div>

              <div className="border-t border-border/70 px-5 py-4">
                <div className="flex flex-wrap gap-2">
                  {selectedGroups.slice(0, 7).map((item) => (
                    <span key={item.groupId || item.id} className="badge-info bg-primary/8 text-[10px]">
                      {item.name || item.groupId || item.id}
                    </span>
                  ))}
                  {selectedGroups.length > 7 && (
                    <span className="rounded-full border border-border bg-secondary/20 px-3 py-1 text-[10px] text-muted-foreground">
                      +{selectedGroups.length - 7} grupos
                    </span>
                  )}
                  {!selectedGroups.length && (
                    <span className="rounded-full border border-dashed border-border px-3 py-1 text-[10px] text-muted-foreground">
                      Nenhum grupo selecionado
                    </span>
                  )}
                </div>
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="neon-card p-5"
            >
              <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="text-lg font-semibold">{mode === "free" ? "Mensagem livre" : "Composicao da mensagem"}</div>
                  <div className="text-sm text-muted-foreground">
                    {mode === "free"
                      ? "Monte o texto exatamente do seu jeito e combine com a midia que quiser."
                      : "Preencha so os dados finais. O template e renderizado automaticamente."}
                  </div>
                </div>
                <div className="rounded-full border border-border/70 bg-secondary/20 px-3 py-1 text-[11px] text-muted-foreground">
                  footer global: {announceFooter || DEFAULT_ANNOUNCE_FOOTER}
                </div>
              </div>

              {hasTemplateEmptyState ? (
                <div className="rounded-[24px] border border-dashed border-primary/25 bg-primary/5 p-6 text-center">
                  <Layers className="mx-auto h-8 w-8 text-primary" />
                  <div className="mt-3 text-lg font-semibold">Crie o primeiro template para este modo</div>
                  <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                    O disparo ficou mais limpo: a configuracao do template saiu daqui e foi para a nova aba dedicada.
                  </p>
                  <Link to="/templates" className="btn-neon mt-4 inline-flex items-center">
                    <Plus className="mr-1.5 h-4 w-4" />
                    Ir para Templates
                  </Link>
                </div>
              ) : (
                <div className="grid gap-5 xl:grid-cols-[minmax(0,1.12fr)_360px]">
                  <div className="space-y-4">
                    {mode === "free" ? (
                      <>
                        <div>
                          <label className="mb-2 block text-xs text-muted-foreground">Texto livre</label>
                          <textarea
                            ref={freeMessageRef}
                            value={freeMessage}
                            onChange={(event) => setFreeMessage(event.target.value)}
                            placeholder={"Escreva exatamente como quer disparar.\n\nPode colar texto promocional, aviso, CTA, links e quebrar linhas livremente."}
                            className="input-neon min-h-[340px] py-4 leading-6"
                          />
                        </div>

                        <div className="rounded-[24px] border border-border/70 bg-secondary/10 p-4">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <div className="text-sm font-semibold">Blocos rapidos</div>
                              <div className="text-xs text-muted-foreground">Atalhos para montar avisos, CTAs e rodapes sem perder ritmo.</div>
                            </div>
                            <div className="text-xs text-muted-foreground">{cleanText(freeMessage).length} caracteres</div>
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button type="button" onClick={() => insertFreeSnippet("\n\n")} className="rounded-full border border-border/70 bg-secondary/20 px-3 py-2 text-xs transition hover:border-primary/25 hover:bg-primary/10">Inserir quebra dupla</button>
                            <button type="button" onClick={() => insertFreeSnippet("\n\nComprar agora:\n")} className="rounded-full border border-border/70 bg-secondary/20 px-3 py-2 text-xs transition hover:border-primary/25 hover:bg-primary/10">Bloco de compra</button>
                            <button type="button" onClick={() => insertFreeSnippet("\nhttps://")} className="rounded-full border border-border/70 bg-secondary/20 px-3 py-2 text-xs transition hover:border-primary/25 hover:bg-primary/10">Inserir link</button>
                            <button type="button" onClick={() => insertFreeSnippet(`\n\n${announceFooter || DEFAULT_ANNOUNCE_FOOTER}`)} className="rounded-full border border-border/70 bg-secondary/20 px-3 py-2 text-xs transition hover:border-primary/25 hover:bg-primary/10">Inserir footer global</button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-xs text-muted-foreground">Titulo principal</label>
                          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={mode === "offer" ? "Nome da oferta" : "Titulo do cupom"} className="input-neon" />
                        </div>
                        <div>
                          <label className="mb-2 block text-xs text-muted-foreground">Cupom</label>
                          <input value={coupon} onChange={(event) => setCoupon(event.target.value)} placeholder="CODIGO" className="input-neon font-mono" />
                        </div>

                        {mode === "offer" ? (
                          <>
                            <div>
                              <label className="mb-2 block text-xs text-muted-foreground">Subtitulo</label>
                              <input value={subtitle} onChange={(event) => setSubtitle(event.target.value)} placeholder="Linha complementar" className="input-neon" />
                            </div>
                            <div>
                              <label className="mb-2 block text-xs text-muted-foreground">Descricao curta</label>
                              <input value={descricao} onChange={(event) => setDescricao(event.target.value)} placeholder="Diferencial rapido do produto" className="input-neon" />
                            </div>
                            <div>
                              <label className="mb-2 block text-xs text-muted-foreground">Preco de</label>
                              <input value={oldPrice} onChange={(event) => setOldPrice(event.target.value)} placeholder="R$ 899,90" className="input-neon" />
                            </div>
                            <div>
                              <label className="mb-2 block text-xs text-muted-foreground">Preco por</label>
                              <input value={newPrice} onChange={(event) => setNewPrice(event.target.value)} placeholder="R$ 494,91" className="input-neon" />
                            </div>
                            <div>
                              <label className="mb-2 block text-xs text-muted-foreground">Desconto</label>
                              <input value={discount} onChange={(event) => setDiscount(event.target.value)} placeholder="45% OFF" className="input-neon" />
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <label className="mb-2 block text-xs text-muted-foreground">Desconto</label>
                              <input value={discount} onChange={(event) => setDiscount(event.target.value)} placeholder="18% OFF" className="input-neon" />
                            </div>
                            <div className="md:col-span-2">
                              <label className="mb-2 block text-xs text-muted-foreground">Descricao do cupom</label>
                              <textarea value={couponDescription} onChange={(event) => setCouponDescription(event.target.value)} placeholder="Ex: Em compras acima de R$ 129 com limite de R$ 60" className="input-neon min-h-[120px] py-3" />
                            </div>
                          </>
                        )}

                        <div className="md:col-span-2">
                          <label className="mb-2 block text-xs text-muted-foreground">Link principal</label>
                          <input value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://meli.la/seu-link" className="input-neon" />
                        </div>

                        <div className="md:col-span-2">
                          <label className="mb-2 block text-xs text-muted-foreground">Texto extra</label>
                          <textarea value={extraText} onChange={(event) => setExtraText(event.target.value)} placeholder="Complemento opcional depois da mensagem final." className="input-neon min-h-[120px] py-3" />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <input ref={mediaInputRef} type="file" accept="image/*,video/*,audio/*" className="hidden" onChange={(event) => void onChooseDispatchMedia(event.target.files?.[0])} />

                    <div className="rounded-[24px] border border-border/70 bg-secondary/10 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-sm font-medium">
                            <FileImage className="h-4 w-4 text-primary" />
                            Midia do disparo
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">Foto, video ou audio. Arraste e solte ou clique para escolher.</div>
                        </div>
                        {hasAnyMedia && (
                          <span className="rounded-full border border-primary/20 bg-primary/10 px-2 py-1 text-[10px] text-primary">
                            {hasCustomMedia ? "override" : "template"}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={openMediaPicker}
                        onDragEnter={(event) => {
                          event.preventDefault();
                          setDraggingMedia(true);
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          setDraggingMedia(true);
                        }}
                        onDragLeave={(event) => {
                          event.preventDefault();
                          setDraggingMedia(false);
                        }}
                        onDrop={handleMediaDrop}
                        className={`mt-4 w-full rounded-[24px] border border-dashed px-4 py-5 text-left transition ${draggingMedia ? "border-primary/50 bg-primary/10 shadow-[0_0_0_1px_rgba(168,85,247,.18)]" : "border-border/70 bg-background/40 hover:border-primary/30 hover:bg-primary/5"}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            {draggingMedia ? <Upload className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold">{draggingMedia ? "Solte a midia aqui" : "Clique ou arraste sua midia"}</div>
                            <div className="mt-1 text-xs text-muted-foreground">Suporte a imagem, video e audio para o disparo manual ou mensagem livre.</div>
                            <div className="mt-3 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                              <span className="rounded-full border border-border/70 bg-secondary/20 px-2 py-1">imagem</span>
                              <span className="rounded-full border border-border/70 bg-secondary/20 px-2 py-1">video</span>
                              <span className="rounded-full border border-border/70 bg-secondary/20 px-2 py-1">audio</span>
                            </div>
                          </div>
                        </div>
                      </button>

                      {hasAnyMedia ? (
                        <div className="mt-4 rounded-[22px] border border-border/70 bg-background/50 p-3">
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium">{effectiveMedia.name || `${describeMedia(effectiveMedia.mime || "")} pronta`}</div>
                              <div className="text-xs text-muted-foreground">
                                {describeMedia(effectiveMedia.mime || "")} {effectiveMedia.mime ? `| ${effectiveMedia.mime}` : ""}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button type="button" onClick={openMediaPicker} className="rounded-xl border border-border/70 bg-secondary/20 px-3 py-2 text-xs transition hover:border-primary/25 hover:bg-primary/10">
                                Trocar
                              </button>
                              {hasCustomMedia && (
                                <button type="button" onClick={clearDispatchMedia} className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300 transition hover:bg-red-500/15">
                                  Remover
                                </button>
                              )}
                            </div>
                          </div>

                          {effectiveMedia.mime?.startsWith("image/") && <img src={effectiveMedia.dataUrl || ""} alt="" className="max-h-[260px] w-full rounded-[18px] object-cover" />}
                          {effectiveMedia.mime?.startsWith("video/") && <video src={effectiveMedia.dataUrl || ""} controls className="max-h-[260px] w-full rounded-[18px]" />}
                          {effectiveMedia.mime?.startsWith("audio/") && (
                            <div className="rounded-[18px] border border-border/70 bg-secondary/20 p-4">
                              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                                <AudioLines className="h-4 w-4 text-primary" />
                                Audio pronto para envio
                              </div>
                              <audio src={effectiveMedia.dataUrl || ""} controls className="w-full" />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mt-4 rounded-[22px] border border-border/70 bg-background/30 p-4 text-xs text-muted-foreground">
                          {mode === "free" ? "Nenhuma midia anexada ainda. Se preferir, a mensagem pode sair so em texto." : "Nenhuma midia em override. O sistema vai usar a midia padrao do template, se existir."}
                        </div>
                      )}
                    </div>

                    <div className="rounded-[24px] border border-border/70 bg-secondary/10 p-4">
                      <div className="text-sm font-semibold">{mode === "free" ? "Ritmo da mensagem" : "Mapa da montagem"}</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {mode === "free" ? "Mensagem livre aceita texto puro, links e midia opcional. O preview mostra exatamente o que vai sair." : "Veja rapidamente o que esta abastecendo o template antes do disparo."}
                      </div>

                      {mode === "free" ? (
                        <div className="mt-4 space-y-2">
                          <div className="rounded-2xl border border-border/70 bg-background/40 px-4 py-3 text-sm">
                            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">titulo inferido</div>
                            <div className="mt-2">{freeMessageTitle}</div>
                          </div>
                          <div className="rounded-2xl border border-border/70 bg-background/40 px-4 py-3 text-sm">
                            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">estrutura</div>
                            <div className="mt-2 text-muted-foreground">{cleanText(freeMessage).split(/\r?\n/).filter(Boolean).length} blocos de texto prontos</div>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {activeTokens.map((token) => (
                            <span key={token} className="rounded-full border border-border/70 bg-background/40 px-3 py-2 font-mono text-[11px] text-foreground/85">
                              {token}
                            </span>
                          ))}
                          {!activeTokens.length && (
                            <span className="rounded-full border border-dashed border-border/70 px-3 py-2 text-[11px] text-muted-foreground">
                              Sem variaveis detectadas
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </motion.section>
          </div>

          <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
            <motion.section
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-semibold">Painel de leitura final</div>
                  <div className="text-sm text-muted-foreground">Visual, texto puro e checklist de prontidao.</div>
                </div>
                <div className="flex items-center gap-1 rounded-full border border-border/70 bg-secondary/20 p-1">
                  <button type="button" onClick={() => setPreviewMode("visual")} className={`rounded-full px-3 py-1.5 text-xs transition ${previewMode === "visual" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                    <Eye className="mr-1 inline h-3.5 w-3.5" />
                    Visual
                  </button>
                  <button type="button" onClick={() => setPreviewMode("text")} className={`rounded-full px-3 py-1.5 text-xs transition ${previewMode === "text" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                    <Wand2 className="mr-1 inline h-3.5 w-3.5" />
                    Texto
                  </button>
                </div>
              </div>

              <WhatsAppPreview
                title={previewPanelTitle}
                meta={previewPanelMeta}
                text={previewText}
                mediaDataUrl={effectiveMedia.dataUrl}
                mediaMime={effectiveMedia.mime}
                mode={previewMode}
                accent={mode === "free" ? "purple" : "green"}
              />

              <div className="neon-card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold">Checklist de envio</div>
                    <div className="text-xs text-muted-foreground">Cada item acende conforme a mensagem fica pronta.</div>
                  </div>
                  <div className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs text-primary">{readiness.percent}% pronto</div>
                </div>

                <div className="mt-4 progress-neon">
                  <motion.div className="progress-neon-bar" initial={{ width: 0 }} animate={{ width: `${readiness.percent}%` }} transition={{ type: "spring", stiffness: 180, damping: 28 }} />
                </div>

                <div className="mt-4 grid gap-2">
                  {readiness.checklist.map((item) => (
                    <div key={item.key} className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm transition ${item.done ? "border-emerald-500/20 bg-emerald-500/8" : "border-border/70 bg-secondary/10"}`}>
                      <div className="flex items-center gap-3">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-full ${item.done ? "bg-emerald-500/20 text-emerald-300" : "bg-secondary/50 text-muted-foreground"}`}>
                          {item.done ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                        </div>
                        <span>{item.label}</span>
                      </div>
                      <span className={`text-[11px] uppercase tracking-[0.2em] ${item.done ? "text-emerald-300" : "text-muted-foreground"}`}>{item.done ? "ok" : "faltando"}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-[28px] border border-emerald-500/20 bg-[linear-gradient(180deg,rgba(16,185,129,.16),rgba(16,185,129,.08))] p-5 shadow-[0_24px_70px_rgba(16,185,129,.08)]">
                <div className="text-[11px] uppercase tracking-[0.24em] text-emerald-200/80">disparo</div>
                <div className="mt-3 text-xl font-semibold text-white">{mode === "free" ? "Enviar mensagem livre" : "Disparar agora"}</div>
                <div className="mt-3 text-sm text-emerald-100/80">
                  {mode === "free" ? "O sistema envia exatamente o texto e a midia que voce definiu." : "Mantem a experiencia rapida e deixa o estagio de template fora da operacao."}
                </div>

                <button type="button" onClick={handleSend} disabled={sendDisabled} className="btn-neon-green mt-5 w-full rounded-[22px] px-6 py-4 text-left disabled:opacity-50">
                  <div className="text-[11px] uppercase tracking-[0.24em] text-emerald-200/80">acao principal</div>
                  <div className="mt-2 text-lg font-semibold">
                    {sending ? (
                      <>
                        <Loader2 className="mr-2 inline h-5 w-5 animate-spin" />
                        Enfileirando envio
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 inline h-5 w-5" />
                        {mode === "free" ? "Enviar agora" : "Disparar agora"}
                      </>
                    )}
                  </div>
                </button>

                <div className="mt-4 grid gap-3">
                  <button type="button" onClick={() => { void navigator.clipboard.writeText(previewText); toast({ title: "Preview copiado" }); }} className="rounded-[22px] border border-border/70 bg-background/20 px-4 py-4 text-sm transition hover:border-primary/25 hover:bg-primary/10">
                    <Copy className="mr-2 inline h-4 w-4" />
                    Copiar texto final
                  </button>

                  {mode === "free" ? (
                    <button type="button" onClick={() => { setFreeMessage(""); setExtraText(""); clearDispatchMedia(); }} className="rounded-[22px] border border-border/70 bg-background/10 px-4 py-4 text-sm transition hover:border-sky-500/25 hover:bg-sky-500/10">
                      <Wand2 className="mr-2 inline h-4 w-4" />
                      Limpar mensagem livre
                    </button>
                  ) : (
                    <Link to="/templates" className="rounded-[22px] border border-border/70 bg-background/10 px-4 py-4 text-sm transition hover:border-primary/25 hover:bg-primary/10">
                      <Link2 className="mr-2 inline h-4 w-4" />
                      Ajustar template no studio
                    </Link>
                  )}
                </div>
              </div>
            </motion.section>
          </div>
        </div>

        __MODAL__
      </div>
    </>
  );
}
