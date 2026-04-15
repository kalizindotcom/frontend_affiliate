import { DashboardLayout } from "@/components/DashboardLayout";
import { toast } from "@/components/ui/use-toast";
import { WhatsAppPreview } from "@/features/manual-center/WhatsAppPreview";
import {
  DEFAULT_ANNOUNCE_FOOTER,
  MODE_LABEL,
  SAMPLE_VALUES,
  SenderMode,
  TOKENS_BY_MODE,
  cleanText,
  defaultTemplateFor,
  extractTemplateTokens,
  fileToDataUrl,
  insertAtCursor,
  renderTemplate,
  templateMetrics,
  useManualCenterData,
  uid,
} from "@/features/manual-center/shared";
import { motion } from "framer-motion";
import {
  Bold,
  Braces,
  Code,
  Copy,
  Eye,
  FileImage,
  Italic,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Strikethrough,
  Tag,
  Ticket,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type EditorMode = "existing" | "new";

export default function Templates() {
  const {
    announceFooter,
    persistTemplates,
    removeTemplate,
    duplicateTemplate,
    stats,
    templates,
    templatesLoading,
  } = useManualCenterData();

  const [activeMode, setActiveMode] = useState<SenderMode>("offer");
  const [editorMode, setEditorMode] = useState<EditorMode>("existing");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [search, setSearch] = useState("");
  const [draftName, setDraftName] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftMediaDataUrl, setDraftMediaDataUrl] = useState("");
  const [draftMediaMime, setDraftMediaMime] = useState("");
  const [draftMediaName, setDraftMediaName] = useState("");
  const [footerDraft, setFooterDraft] = useState(DEFAULT_ANNOUNCE_FOOTER);
  const [previewMode, setPreviewMode] = useState<"visual" | "text">("visual");
  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  const modeTemplates = useMemo(
    () => templates.filter((item) => item.kind === activeMode).sort((a, b) => b.updatedAt - a.updatedAt),
    [activeMode, templates]
  );

  const visibleTemplates = useMemo(() => {
    const query = cleanText(search).toLowerCase();
    return modeTemplates.filter((item) => !query || item.name.toLowerCase().includes(query) || item.body.toLowerCase().includes(query));
  }, [modeTemplates, search]);

  const selectedTemplate = useMemo(
    () => modeTemplates.find((item) => item.id === selectedTemplateId) || null,
    [modeTemplates, selectedTemplateId]
  );

  function resetDraftForMode(mode: SenderMode) {
    setEditorMode("new");
    setSelectedTemplateId("");
    setDraftName(mode === "offer" ? "Nova oferta" : "Novo cupom");
    setDraftBody(defaultTemplateFor(mode));
    setDraftMediaDataUrl("");
    setDraftMediaMime("");
    setDraftMediaName("");
  }

  function loadTemplate(templateId: string) {
    const template = templates.find((item) => item.id === templateId);
    if (!template) return;
    setEditorMode("existing");
    setSelectedTemplateId(template.id);
    setActiveMode(template.kind);
    setDraftName(template.name);
    setDraftBody(template.body);
    setDraftMediaDataUrl(template.mediaDataUrl || "");
    setDraftMediaMime(template.mediaMime || "");
    setDraftMediaName(template.mediaName || "");
  }

  useEffect(() => {
    setFooterDraft(announceFooter || DEFAULT_ANNOUNCE_FOOTER);
  }, [announceFooter]);

  useEffect(() => {
    if (editorMode === "new") return;
    if (selectedTemplate) {
      setDraftName(selectedTemplate.name);
      setDraftBody(selectedTemplate.body);
      setDraftMediaDataUrl(selectedTemplate.mediaDataUrl || "");
      setDraftMediaMime(selectedTemplate.mediaMime || "");
      setDraftMediaName(selectedTemplate.mediaName || "");
      return;
    }
    if (modeTemplates[0]) {
      loadTemplate(modeTemplates[0].id);
      return;
    }
    resetDraftForMode(activeMode);
  }, [activeMode, editorMode, modeTemplates, selectedTemplate]);

  const metrics = useMemo(() => templateMetrics(draftBody), [draftBody]);
  const previewText = useMemo(
    () => renderTemplate(draftBody, SAMPLE_VALUES[activeMode], footerDraft),
    [activeMode, draftBody, footerDraft]
  );

  const requiredTokens = activeMode === "offer" ? ["{title}", "{newPrice}", "{link}"] : ["{title}", "{coupon}", "{link}"];
  const missingEssentials = requiredTokens.filter((token) => !metrics.tokens.includes(token));

  const hasUnsavedChanges = useMemo(() => {
    if (editorMode === "new") {
      return !!cleanText(draftName) || !!cleanText(draftBody) || !!cleanText(draftMediaName);
    }
    if (!selectedTemplate) return false;
    return (
      selectedTemplate.name !== draftName ||
      selectedTemplate.body !== draftBody ||
      cleanText(selectedTemplate.mediaDataUrl) !== cleanText(draftMediaDataUrl) ||
      cleanText(selectedTemplate.mediaMime) !== cleanText(draftMediaMime) ||
      cleanText(selectedTemplate.mediaName) !== cleanText(draftMediaName) ||
      cleanText(announceFooter) !== cleanText(footerDraft)
    );
  }, [announceFooter, draftBody, draftMediaDataUrl, draftMediaMime, draftMediaName, draftName, editorMode, footerDraft, selectedTemplate]);

  function insertToken(token: string) {
    const element = editorRef.current;
    setDraftBody((current) => insertAtCursor(current, token, element?.selectionStart ?? null, element?.selectionEnd ?? null));
  }

  function wrapSelection(marker: string) {
    const element = editorRef.current;
    if (!element) return;
    const start = element.selectionStart ?? 0;
    const end = element.selectionEnd ?? 0;
    const content = draftBody.slice(start, end) || "texto";
    setDraftBody(`${draftBody.slice(0, start)}${marker}${content}${marker}${draftBody.slice(end)}`);
  }

  async function handleMediaUpload(file?: File | null) {
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    setDraftMediaDataUrl(dataUrl);
    setDraftMediaMime(file.type);
    setDraftMediaName(file.name);
  }

  async function handleSave() {
    const nextName = cleanText(draftName) || (activeMode === "offer" ? "Nova oferta" : "Novo cupom");
    const nextTemplate = {
      id: editorMode === "existing" && selectedTemplate ? selectedTemplate.id : uid(),
      name: nextName,
      kind: activeMode,
      body: cleanText(draftBody) || defaultTemplateFor(activeMode),
      mediaDataUrl: draftMediaDataUrl || null,
      mediaMime: draftMediaMime || null,
      mediaName: draftMediaName || null,
      updatedAt: Date.now(),
    };

    const nextTemplates = editorMode === "existing" && selectedTemplate
      ? templates.map((item) => item.id === selectedTemplate.id ? nextTemplate : item)
      : [nextTemplate, ...templates];

    const ok = await persistTemplates(nextTemplates, footerDraft);
    if (!ok) return;
    setEditorMode("existing");
    setSelectedTemplateId(nextTemplate.id);
    toast({ title: "Template salvo" });
  }

  async function handleDuplicate() {
    if (!selectedTemplate) return;
    const duplicated = await duplicateTemplate(selectedTemplate.id);
    if (!duplicated) return;
    setEditorMode("existing");
    setSelectedTemplateId(duplicated.id);
    setActiveMode(duplicated.kind);
    setDraftName(duplicated.name);
    setDraftBody(duplicated.body);
    setDraftMediaDataUrl(duplicated.mediaDataUrl || "");
    setDraftMediaMime(duplicated.mediaMime || "");
    setDraftMediaName(duplicated.mediaName || "");
    toast({ title: "Template duplicado" });
  }

  async function handleDelete() {
    if (!selectedTemplate) return;
    if (!window.confirm(`Excluir "${selectedTemplate.name}"?`)) return;
    const ok = await removeTemplate(selectedTemplate.id);
    if (!ok) return;
    setEditorMode("existing");
    setSelectedTemplateId("");
    toast({ title: "Template removido" });
  }

  return (
    <DashboardLayout title="Templates">
      <div className="space-y-6 mesh-bg">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[30px] border border-border/70 bg-card/75 p-6 shadow-[0_35px_120px_rgba(0,0,0,.24)]"
        >
          <div className="absolute inset-0 opacity-75" style={{
            background: "radial-gradient(circle at 16% 20%, rgba(168,85,247,.18), transparent 32%), radial-gradient(circle at 84% 18%, rgba(34,197,94,.10), transparent 28%), radial-gradient(circle at 55% 80%, rgba(59,130,246,.08), transparent 28%)",
          }} />
          <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] uppercase tracking-[0.3em] text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                studio de mensagens
              </div>
              <h1 className="text-3xl font-semibold tracking-tight">Templates com preview vivo, galeria e controle total</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Toda a logica de template sai da operacao e passa a morar aqui: criacao, duplicacao, midia padrao, footer global e validacao visual.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="stat-card min-w-[150px]"><div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">total</div><div className="mt-3 text-3xl font-semibold">{stats.total}</div></div>
              <div className="stat-card min-w-[150px]"><div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">ofertas</div><div className="mt-3 text-3xl font-semibold">{stats.offers}</div></div>
              <div className="stat-card min-w-[150px]"><div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">cupons</div><div className="mt-3 text-3xl font-semibold">{stats.coupons}</div></div>
              <div className="stat-card min-w-[150px]"><div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">com midia</div><div className="mt-3 text-3xl font-semibold">{stats.withMedia}</div></div>
            </div>
          </div>
        </motion.section>

        <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)_380px]">
          <motion.aside initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="neon-card overflow-hidden">
            <div className="border-b border-border/70 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-semibold">Biblioteca</div>
                  <div className="text-sm text-muted-foreground">Galeria por tipo com busca rapida.</div>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                {(["offer", "coupon"] as SenderMode[]).map((modeOption) => (
                  <button
                    key={modeOption}
                    type="button"
                    onClick={() => setActiveMode(modeOption)}
                    className={`relative flex-1 overflow-hidden rounded-2xl px-3 py-2.5 text-sm transition ${activeMode === modeOption ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {activeMode === modeOption && (
                      <motion.div
                        layoutId="templates-mode"
                        className="absolute inset-0 rounded-2xl"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        style={{
                          background: modeOption === "offer"
                            ? "linear-gradient(135deg, rgba(34,197,94,.18), rgba(34,197,94,.08))"
                            : "linear-gradient(135deg, rgba(168,85,247,.18), rgba(168,85,247,.08))",
                          border: modeOption === "offer" ? "1px solid rgba(34,197,94,.28)" : "1px solid rgba(168,85,247,.28)",
                        }}
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-2">
                      {modeOption === "offer" ? <Tag className="h-4 w-4" /> : <Ticket className="h-4 w-4" />}
                      {MODE_LABEL[modeOption]}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative mt-4">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar template" className="input-neon pl-11" />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => resetDraftForMode("offer")} className="btn-neon-green w-full py-2.5 text-xs">
                  <Plus className="mr-1 inline h-3.5 w-3.5" /> Nova oferta
                </button>
                <button type="button" onClick={() => resetDraftForMode("coupon")} className="btn-neon w-full py-2.5 text-xs">
                  <Plus className="mr-1 inline h-3.5 w-3.5" /> Novo cupom
                </button>
              </div>
            </div>

            <div className="max-h-[64vh] space-y-2 overflow-auto p-4">
              {templatesLoading && <div className="rounded-2xl border border-border/70 bg-secondary/10 p-4 text-sm text-muted-foreground">Carregando templates...</div>}
              {!templatesLoading && !visibleTemplates.length && (
                <div className="rounded-2xl border border-dashed border-border/70 p-5 text-sm text-muted-foreground">
                  Nenhum template encontrado para esse filtro.
                </div>
              )}
              {visibleTemplates.map((item) => {
                const active = item.id === selectedTemplateId && editorMode === "existing";
                const itemTokens = extractTemplateTokens(item.body);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => loadTemplate(item.id)}
                    className={`w-full rounded-[24px] border p-4 text-left transition ${active ? "border-primary/30 bg-primary/10" : "border-border/70 bg-secondary/10 hover:border-primary/20"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{item.name}</div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span>{item.kind === "offer" ? "Oferta" : "Cupom"}</span>
                          <span>·</span>
                          <span>{itemTokens.length} tokens</span>
                          {!!cleanText(item.mediaDataUrl) && (
                            <>
                              <span>·</span>
                              <span>midia</span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className={`rounded-full px-2 py-1 text-[10px] ${item.kind === "offer" ? "bg-emerald-500/10 text-emerald-300" : "bg-primary/10 text-primary"}`}>
                        {item.kind === "offer" ? "Oferta" : "Cupom"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.aside>

          <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="neon-card p-5">
            <div className="flex flex-col gap-4 border-b border-border/70 pb-5 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="text-lg font-semibold">{editorMode === "existing" ? "Editor do template" : "Criando novo template"}</div>
                <div className="text-sm text-muted-foreground">Escreva a mensagem, aplique midia padrao e valide os blocos antes de salvar.</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setDraftBody(defaultTemplateFor(activeMode))} className="rounded-2xl border border-border/70 bg-secondary/20 px-4 py-2 text-xs transition hover:border-primary/25 hover:bg-primary/10">
                  <RotateCcw className="mr-1.5 inline h-3.5 w-3.5" />
                  Restaurar base
                </button>
                {editorMode === "existing" && (
                  <>
                    <button type="button" onClick={handleDuplicate} className="rounded-2xl border border-border/70 bg-secondary/20 px-4 py-2 text-xs transition hover:border-primary/25 hover:bg-primary/10">
                      <Copy className="mr-1.5 inline h-3.5 w-3.5" />
                      Duplicar
                    </button>
                    <button type="button" onClick={handleDelete} className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-xs text-red-300 transition hover:bg-red-500/15">
                      <Trash2 className="mr-1.5 inline h-3.5 w-3.5" />
                      Excluir
                    </button>
                  </>
                )}
                <button type="button" onClick={handleSave} className="btn-neon px-5 py-2.5 text-xs">
                  <Save className="mr-1.5 inline h-3.5 w-3.5" />
                  Salvar template
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-4">
              <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
                <div>
                  <label className="mb-2 block text-xs text-muted-foreground">Nome do template</label>
                  <input value={draftName} onChange={(event) => setDraftName(event.target.value)} placeholder="Ex: Oferta premium Mercado Livre" className="input-neon" />
                </div>
                <div>
                  <label className="mb-2 block text-xs text-muted-foreground">Tipo</label>
                  <div className="input-neon flex items-center justify-between">
                    <span>{MODE_LABEL[activeMode]}</span>
                    {activeMode === "offer" ? <Tag className="h-4 w-4 text-emerald-300" /> : <Ticket className="h-4 w-4 text-primary" />}
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-border/70 bg-secondary/10 p-4">
                <div className="flex flex-wrap gap-2">
                  {([["*", Bold], ["_", Italic], ["~", Strikethrough], ["`", Code]] as [string, any][]).map(([marker, Icon]) => (
                    <button key={marker} type="button" onClick={() => wrapSelection(marker)} className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border/70 bg-background/40 transition hover:border-primary/20 hover:bg-primary/10">
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                  <div className="mx-2 hidden h-10 w-px bg-border md:block" />
                  <div className="flex flex-wrap gap-2">
                    {TOKENS_BY_MODE[activeMode].map((token) => (
                      <button key={token} type="button" onClick={() => insertToken(token)} className="rounded-full border border-primary/20 bg-primary/10 px-3 py-2 font-mono text-[11px] text-primary transition hover:bg-primary/15">
                        {token}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <textarea
                ref={editorRef}
                value={draftBody}
                onChange={(event) => setDraftBody(event.target.value)}
                className="input-neon min-h-[360px] py-4 font-mono text-[13px] leading-7"
              />

              <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
                <div>
                  <label className="mb-2 block text-xs text-muted-foreground">Footer global</label>
                  <input value={footerDraft} onChange={(event) => setFooterDraft(event.target.value)} placeholder={DEFAULT_ANNOUNCE_FOOTER} className="input-neon" />
                </div>
                <div className="rounded-[24px] border border-border/70 bg-secondary/10 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium"><FileImage className="h-4 w-4 text-primary" /> Midia padrao</div>
                  <div className="mt-2 text-xs text-muted-foreground">{draftMediaName || "Sem midia vinculada"}</div>
                  <div className="mt-4 flex gap-2">
                    <label className="btn-neon cursor-pointer px-4 py-2 text-xs">
                      <Upload className="mr-1.5 inline h-3.5 w-3.5" />
                      Escolher
                      <input type="file" accept="image/*,video/*" className="hidden" onChange={(event) => void handleMediaUpload(event.target.files?.[0])} />
                    </label>
                    {!!draftMediaDataUrl && (
                      <button type="button" onClick={() => { setDraftMediaDataUrl(""); setDraftMediaMime(""); setDraftMediaName(""); }} className="rounded-2xl border border-border/70 bg-background/40 px-4 py-2 text-xs transition hover:border-primary/20 hover:bg-primary/10">
                        Limpar
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.section>

          <motion.aside initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5 xl:sticky xl:top-6 xl:self-start">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-semibold">Preview do template</div>
                <div className="text-sm text-muted-foreground">Visualize a mensagem como produto final.</div>
              </div>
              <div className="flex items-center gap-1 rounded-full border border-border/70 bg-secondary/20 p-1">
                <button type="button" onClick={() => setPreviewMode("visual")} className={`rounded-full px-3 py-1.5 text-xs transition ${previewMode === "visual" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}><Eye className="mr-1 inline h-3.5 w-3.5" />Visual</button>
                <button type="button" onClick={() => setPreviewMode("text")} className={`rounded-full px-3 py-1.5 text-xs transition ${previewMode === "text" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}><Code className="mr-1 inline h-3.5 w-3.5" />Texto</button>
              </div>
            </div>

            <WhatsAppPreview
              title={activeMode === "offer" ? "Template de oferta" : "Template de cupom"}
              meta={editorMode === "existing" ? "Atualizacao em tempo real" : "Rascunho ainda nao salvo"}
              text={previewText}
              mediaDataUrl={draftMediaDataUrl}
              mediaMime={draftMediaMime}
              mode={previewMode}
              accent={activeMode === "offer" ? "green" : "purple"}
            />
            <div className="neon-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Radar do template</div>
                  <div className="text-xs text-muted-foreground">Metrica, blocos essenciais e estado do rascunho.</div>
                </div>
                <span className={`rounded-full px-3 py-1 text-[11px] ${hasUnsavedChanges ? "bg-amber-500/12 text-amber-300" : "bg-emerald-500/12 text-emerald-300"}`}>
                  {hasUnsavedChanges ? "alteracoes pendentes" : "sincronizado"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-border/70 bg-secondary/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">linhas</div>
                  <div className="mt-2 text-2xl font-semibold">{metrics.lines}</div>
                </div>
                <div className="rounded-2xl border border-border/70 bg-secondary/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">chars</div>
                  <div className="mt-2 text-2xl font-semibold">{metrics.chars}</div>
                </div>
                <div className="rounded-2xl border border-border/70 bg-secondary/10 p-4">
                  <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">tokens</div>
                  <div className="mt-2 text-2xl font-semibold">{metrics.tokens.length}</div>
                </div>
              </div>

              <div className="mt-4 rounded-[24px] border border-border/70 bg-secondary/10 p-4">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Braces className="h-4 w-4 text-primary" />
                  Variaveis utilizadas
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {metrics.tokens.map((token) => (
                    <span key={token} className="rounded-full border border-border/70 bg-background/50 px-3 py-1 font-mono text-[11px] text-foreground/85">
                      {token}
                    </span>
                  ))}
                  {!metrics.tokens.length && <span className="text-xs text-muted-foreground">Nenhum token identificado ainda.</span>}
                </div>
              </div>

              <div className="mt-4 rounded-[24px] border border-border/70 bg-secondary/10 p-4">
                <div className="text-sm font-medium">Blocos essenciais</div>
                <div className="mt-3 space-y-2">
                  {requiredTokens.map((token) => {
                    const ok = !missingEssentials.includes(token);
                    return (
                      <div key={token} className={`flex items-center justify-between rounded-2xl border px-3 py-2 text-sm ${ok ? "border-emerald-500/20 bg-emerald-500/8" : "border-amber-500/20 bg-amber-500/8"}`}>
                        <span className="font-mono text-[11px]">{token}</span>
                        <span className={`text-[11px] uppercase tracking-[0.22em] ${ok ? "text-emerald-300" : "text-amber-300"}`}>
                          {ok ? "ok" : "faltando"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
