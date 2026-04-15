import { useState, useEffect, useCallback } from "react";

export interface OfferVariable {
  name: string;
  value: string;
  type: "text" | "number" | "image" | "link";
}

export interface MediaAsset {
  id: string;
  type: "image" | "video" | "audio";
  url: string;
  name: string;
  size: number;
}

export interface AdvancedCoupon {
  id: string;
  code: string;
  type: "percentage" | "fixed" | "conditional";
  value: number;
  minPurchase?: number;
}

export interface OfferEditorState {
  title: string;
  subtitle: string;
  body: string;
  coupon: AdvancedCoupon | null;
  media: MediaAsset[];
  variables: OfferVariable[];
  template: any | null;
  segments: any[];
  channels: string[];
}

export interface PreviewState {
  html: string;
  plaintext: string;
  errors: string[];
  renderTime: number;
}

export function useOfferEditor(initialOffer?: any) {
  const [state, setState] = useState<OfferEditorState>({
    title: initialOffer?.title || "",
    subtitle: initialOffer?.subtitle || "",
    body: initialOffer?.body || "",
    coupon: initialOffer?.coupon || null,
    media: initialOffer?.media || [],
    variables: initialOffer?.variables || [],
    template: initialOffer?.template || null,
    segments: initialOffer?.segments || [],
    channels: initialOffer?.channels || ["whatsapp"],
  });

  const [preview, setPreview] = useState<PreviewState>({
    html: "",
    plaintext: "",
    errors: [],
    renderTime: 0,
  });

  const [saving, setSaving] = useState(false);

  // Real-time preview rendering com debounce
  useEffect(() => {
    const timer = setTimeout(async () => {
      const start = performance.now();
      try {
        const html = renderOfferHtml(state);
        const plaintext = state.title + "\n\n" + state.body;

        setPreview({
          html,
          plaintext,
          errors: validateOffer(state),
          renderTime: performance.now() - start,
        });
      } catch (error) {
        setPreview((prev) => ({
          ...prev,
          errors: [...prev.errors, String(error)],
        }));
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [state]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const offer = {
        id: initialOffer?.id || `offer_${Date.now()}`,
        ...state,
        status: "draft",
        metadata: {
          createdAt: initialOffer?.metadata?.createdAt || Date.now(),
          sentAt: 0,
          deliveredCount: 0,
          clickCount: 0,
          conversionCount: 0,
        },
      };
      return offer;
    } finally {
      setSaving(false);
    }
  }, [state, initialOffer]);

  const insertVariable = useCallback((variable: string) => {
    setState((prev) => ({
      ...prev,
      body: prev.body + ` {${variable}}`,
    }));
  }, []);

  const addMedia = useCallback((media: MediaAsset) => {
    setState((prev) => ({
      ...prev,
      media: [...prev.media, media],
    }));
  }, []);

  const removeMedia = useCallback((mediaId: string) => {
    setState((prev) => ({
      ...prev,
      media: prev.media.filter((m) => m.id !== mediaId),
    }));
  }, []);

  return {
    state,
    setState,
    preview,
    saving,
    handleSave,
    insertVariable,
    addMedia,
    removeMedia,
  };
}

function renderOfferHtml(state: OfferEditorState): string {
  let html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 20px;">
      <h2 style="margin: 0 0 10px 0; font-size: 24px; font-weight: bold;">${state.title}</h2>
  `;

  if (state.subtitle) {
    html += `<p style="margin: 0 0 15px 0; color: #666; font-size: 14px;">${state.subtitle}</p>`;
  }

  if (state.media.length > 0) {
    html += `<div style="margin: 15px 0; display: flex; gap: 10px;">`;
    state.media.forEach((media) => {
      if (media.type === "image") {
        html += `<img src="${media.url}" style="max-width: 200px; border-radius: 8px;" />`;
      } else if (media.type === "video") {
        html += `<video src="${media.url}" style="max-width: 200px; border-radius: 8px;" controls />`;
      }
    });
    html += `</div>`;
  }

  html += `<div style="margin: 15px 0; line-height: 1.6;">${state.body.replace(/\n/g, "<br />")}</div>`;

  if (state.coupon) {
    html += `
      <div style="margin: 15px 0; padding: 12px; background: #f0f0f0; border-radius: 8px; text-align: center;">
        <strong>Cupom: ${state.coupon.code}</strong>
        <div style="font-size: 12px; color: #666;">
          ${state.coupon.type === "percentage" ? `${state.coupon.value}% OFF` : `R$ ${state.coupon.value}`}
        </div>
      </div>
    `;
  }

  html += `</div>`;
  return html;
}

function validateOffer(state: OfferEditorState): string[] {
  const errors: string[] = [];

  if (!state.title.trim()) errors.push("Título é obrigatório");
  if (!state.body.trim()) errors.push("Conteúdo é obrigatório");
  if (state.channels.length === 0) errors.push("Selecione pelo menos um canal");

  return errors;
}
