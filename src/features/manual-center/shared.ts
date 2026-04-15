import { useCallback, useEffect, useMemo, useState } from "react";
import { buildAuthHeaders } from "@/features/auth/auth";
import { getControlApiBase } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

export type SenderMode = "offer" | "coupon";

export type TemplateItem = {
  id: string;
  name: string;
  kind: SenderMode;
  body: string;
  mediaDataUrl?: string | null;
  mediaMime?: string | null;
  mediaName?: string | null;
  updatedAt: number;
};

export type DestinationGroup = {
  id: string;
  groupId?: string;
  name?: string;
  description?: string | null;
  destinationEnabled?: boolean;
  sendingEnabled?: boolean;
};

export type TemplateVariables = {
  title: string;
  subtitle: string;
  descricao: string;
  oldPrice: string;
  newPrice: string;
  coupon: string;
  discount: string;
  coupon_description: string;
  link: string;
  announce_footer: string;
};

export type TemplatePreviewMedia = {
  dataUrl?: string | null;
  mime?: string | null;
  name?: string | null;
};

const API_BASE = getControlApiBase();

export const DEFAULT_ANNOUNCE_FOOTER = "Grupos de ofertas -> https://linktr.ee/hypeofertas";

export const MODE_LABEL: Record<SenderMode, string> = {
  offer: "Oferta",
  coupon: "Cupom",
};

export const TOKENS_BY_MODE: Record<SenderMode, string[]> = {
  offer: ["{title}", "{subtitle}", "{descricao}", "{oldPrice}", "{newPrice}", "{coupon}", "{discount}", "{link}", "{announce_footer}"],
  coupon: ["{title}", "{coupon_description}", "{coupon}", "{discount}", "{link}", "{announce_footer}"],
};

export const SAMPLE_VALUES: Record<SenderMode, TemplateVariables> = {
  offer: {
    title: "Cadeira Ergonomica Helix Pro",
    subtitle: "apoio lombar reforcado + ajuste completo",
    descricao: "Design premium para setup, home office e longas horas sem cansaco.",
    oldPrice: "R$ 899,90",
    newPrice: "R$ 494,91",
    coupon: "HELIX45",
    discount: "45% OFF",
    coupon_description: "",
    link: "https://meli.la/seu-link",
    announce_footer: DEFAULT_ANNOUNCE_FOOTER,
  },
  coupon: {
    title: "Cupom relampago Mercado Livre",
    subtitle: "",
    descricao: "",
    oldPrice: "",
    newPrice: "",
    coupon: "MELIMODA",
    discount: "18% OFF",
    coupon_description: "Em compras acima de R$ 129 com limite de R$ 60",
    link: "https://mercadolivre.com/sec/seu-link",
    announce_footer: DEFAULT_ANNOUNCE_FOOTER,
  },
};

const DEFAULT_OFFER_TEMPLATE = [
  "Oferta destaque",
  "",
  "{title}",
  "{subtitle}",
  "{descricao}",
  "",
  "De: {oldPrice}",
  "Por: {newPrice}",
  "Cupom: {coupon}",
  "Desconto: {discount}",
  "",
  "Comprar agora:",
  "{link}",
  "",
  "{announce_footer}",
].join("\n");

const DEFAULT_COUPON_TEMPLATE = [
  "Cupom do dia",
  "",
  "{title}",
  "{coupon_description}",
  "",
  "Cupom: {coupon}",
  "Desconto: {discount}",
  "",
  "{link}",
  "",
  "{announce_footer}",
].join("\n");

export function cleanText(value: unknown) {
  return String(value ?? "").trim();
}

export function authHeaders(extra?: HeadersInit) {
  return buildAuthHeaders(extra);
}

export function uid() {
  return `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function defaultTemplateFor(kind: SenderMode) {
  return kind === "coupon" ? DEFAULT_COUPON_TEMPLATE : DEFAULT_OFFER_TEMPLATE;
}

export function createDefaultTemplates(): TemplateItem[] {
  return [
    {
      id: uid(),
      name: "Oferta principal",
      kind: "offer",
      body: DEFAULT_OFFER_TEMPLATE,
      updatedAt: Date.now(),
    },
    {
      id: uid(),
      name: "Cupom principal",
      kind: "coupon",
      body: DEFAULT_COUPON_TEMPLATE,
      updatedAt: Date.now(),
    },
  ];
}

export function extractTemplateTokens(body: string) {
  const matches = String(body || "").match(/\{[a-zA-Z0-9_]+\}/g) || [];
  return Array.from(new Set(matches));
}

export function templateMetrics(body: string) {
  const text = String(body || "");
  const lines = text.split(/\r?\n/);
  return {
    chars: text.length,
    lines: lines.length,
    tokens: extractTemplateTokens(text),
  };
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function renderTemplate(template: string, variables: Partial<TemplateVariables>, announceFooter = "") {
  const merged: TemplateVariables = {
    ...SAMPLE_VALUES.offer,
    ...variables,
    announce_footer: cleanText(announceFooter || variables.announce_footer || ""),
  };

  let result = String(template || "");

  Object.entries(merged).forEach(([key, value]) => {
    result = result.replace(new RegExp(escapeRegExp(`{${key}}`), "g"), cleanText(value));
  });

  const lines = result.split(/\r?\n/);
  const collapsed: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (collapsed[collapsed.length - 1] !== "") {
        collapsed.push("");
      }
      continue;
    }

    if (/\{[a-zA-Z0-9_]+\}/.test(trimmed)) {
      continue;
    }

    const normalized = trimmed.toLowerCase();
    if (/^(de|por|cupom|desconto|descricao|comprar agora):?$/.test(normalized)) {
      continue;
    }

    collapsed.push(line);
  }

  return collapsed.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function insertAtCursor(value: string, insert: string, start: number | null, end: number | null) {
  if (start === null || end === null) return `${value}${insert}`;
  return `${value.slice(0, start)}${insert}${value.slice(end)}`;
}

async function safeJson(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { raw: text };
  }
}

export function useManualCenterData() {
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [announceFooter, setAnnounceFooter] = useState(DEFAULT_ANNOUNCE_FOOTER);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templatesSaving, setTemplatesSaving] = useState(false);
  const [groups, setGroups] = useState<DestinationGroup[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(false);

  const loadTemplates = useCallback(async () => {
    try {
      setTemplatesLoading(true);
      const res = await fetch(`${API_BASE}/manual/templates`, {
        headers: authHeaders({ "Content-Type": "application/json" }),
      });
      if (!res.ok) {
        throw new Error(`Falha ao carregar templates (${res.status})`);
      }
      const data = await safeJson(res);
      const next = Array.isArray(data?.templates) && data.templates.length ? data.templates : createDefaultTemplates();
      setTemplates(next);
      setAnnounceFooter(cleanText(data?.announceFooter) || DEFAULT_ANNOUNCE_FOOTER);
    } catch {
      const fallback = createDefaultTemplates();
      setTemplates(fallback);
      setAnnounceFooter(DEFAULT_ANNOUNCE_FOOTER);
    } finally {
      setTemplatesLoading(false);
    }
  }, []);

  const persistTemplates = useCallback(async (next: TemplateItem[], nextFooter = announceFooter) => {
    setTemplatesSaving(true);
    try {
      const res = await fetch(`${API_BASE}/manual/templates`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          templates: next,
          announceFooter: nextFooter,
        }),
      });
      if (!res.ok) {
        throw new Error(`Falha ao salvar (${res.status})`);
      }
      setTemplates(next);
      setAnnounceFooter(nextFooter);
      return true;
    } catch (error: any) {
      toast({
        title: "Erro ao salvar",
        description: String(error?.message || error),
        variant: "destructive",
      });
      return false;
    } finally {
      setTemplatesSaving(false);
    }
  }, [announceFooter]);

  const loadGroups = useCallback(async () => {
    try {
      setGroupsLoading(true);
      const res = await fetch(`${API_BASE}/groups?limit=500`, {
        headers: authHeaders({ "Content-Type": "application/json" }),
      });
      if (!res.ok) throw new Error(`Falha ao carregar grupos (${res.status})`);
      const data = await safeJson(res);
      const list = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
      setGroups(list.filter((item: DestinationGroup) => item.destinationEnabled || item.sendingEnabled));
    } catch {
      setGroups([]);
    } finally {
      setGroupsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
    void loadGroups();
  }, [loadGroups, loadTemplates]);

  const duplicateTemplate = useCallback(async (templateId: string) => {
    const source = templates.find((item) => item.id === templateId);
    if (!source) return null;
    const nextItem: TemplateItem = {
      ...source,
      id: uid(),
      name: `${source.name} copy`,
      updatedAt: Date.now(),
    };
    const next = [nextItem, ...templates];
    const ok = await persistTemplates(next);
    if (!ok) return null;
    return nextItem;
  }, [persistTemplates, templates]);

  const removeTemplate = useCallback(async (templateId: string) => {
    const next = templates.filter((item) => item.id !== templateId);
    const ok = await persistTemplates(next);
    return ok;
  }, [persistTemplates, templates]);

  const stats = useMemo(() => ({
    total: templates.length,
    offers: templates.filter((item) => item.kind === "offer").length,
    coupons: templates.filter((item) => item.kind === "coupon").length,
    withMedia: templates.filter((item) => cleanText(item.mediaDataUrl)).length,
    groups: groups.length,
  }), [groups.length, templates]);

  return {
    templates,
    announceFooter,
    setAnnounceFooter,
    templatesLoading,
    templatesSaving,
    groups,
    groupsLoading,
    stats,
    loadTemplates,
    loadGroups,
    persistTemplates,
    duplicateTemplate,
    removeTemplate,
  };
}

export function buildReadiness(mode: SenderMode | "free", values: Partial<TemplateVariables>, groupCount: number, hasTemplate: boolean) {
  if (mode === "free") {
    const checklist = [
      { key: "groups", label: "Grupos destino", done: groupCount > 0 },
      { key: "message", label: "Mensagem livre", done: !!cleanText(values.descricao || values.title) },
      { key: "link", label: "Link detectado ou opcional", done: true },
    ];
    const complete = checklist.filter((item) => item.done).length;
    return {
      checklist,
      percent: Math.round((complete / checklist.length) * 100),
    };
  }

  const checklist = [
    { key: "template", label: "Template selecionado", done: hasTemplate },
    { key: "groups", label: "Grupos destino", done: groupCount > 0 },
    { key: "title", label: mode === "coupon" ? "Titulo do cupom" : "Titulo da oferta", done: !!cleanText(values.title) },
    { key: "link", label: "Link principal", done: !!cleanText(values.link) },
  ];

  if (mode === "offer") {
    checklist.push(
      { key: "price", label: "Preco atual", done: !!cleanText(values.newPrice) },
      { key: "description", label: "Descricao ou subtitulo", done: !!cleanText(values.descricao) || !!cleanText(values.subtitle) },
    );
  } else {
    checklist.push(
      { key: "coupon", label: "Codigo do cupom", done: !!cleanText(values.coupon) },
      { key: "discount", label: "Desconto", done: !!cleanText(values.discount) || !!cleanText(values.coupon_description) },
    );
  }

  const complete = checklist.filter((item) => item.done).length;
  return {
    checklist,
    percent: Math.round((complete / checklist.length) * 100),
  };
}
