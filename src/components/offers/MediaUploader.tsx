import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, X, Loader2 } from "lucide-react";
import { useState, useCallback } from "react";
import { toast } from "@/components/ui/use-toast";
import type { MediaAsset } from "@/features/offers/useOfferEditor";

interface MediaUploaderProps {
  media: MediaAsset[];
  onAdd: (media: MediaAsset) => void;
  onRemove: (mediaId: string) => void;
}

export function MediaUploader({ media, onAdd, onRemove }: MediaUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleFileUpload = useCallback(
    async (files: FileList | null) => {
      if (!files) return;

      setUploading(true);
      try {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const type = file.type.startsWith("video/")
            ? "video"
            : file.type.startsWith("audio/")
              ? "audio"
              : "image";

          // Simulado: em produção iria para API
          const mediaAsset: MediaAsset = {
            id: `media_${Date.now()}_${i}`,
            type: type as any,
            url: URL.createObjectURL(file),
            name: file.name,
            size: file.size,
          };

          onAdd(mediaAsset);
        }

        toast({ title: `✅ ${files.length} arquivo(s) adicionado(s)!` });
      } finally {
        setUploading(false);
      }
    },
    [onAdd]
  );

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFileUpload(e.dataTransfer.files);
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-6 text-center transition ${
          dragActive
            ? "border-primary bg-primary/10"
            : "border-border/50 hover:border-primary/30"
        }`}
      >
        <input
          type="file"
          multiple
          accept="image/*,video/*,audio/*"
          onChange={(e) => handleFileUpload(e.target.files)}
          className="hidden"
          id="media-input"
          disabled={uploading}
        />

        <label htmlFor="media-input">
          <div className="cursor-pointer space-y-2">
            {uploading ? (
              <Loader2 className="h-8 w-8 mx-auto animate-spin text-primary" />
            ) : (
              <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
            )}
            <div className="text-sm font-medium">
              {uploading ? "Enviando..." : "Arraste arquivos aqui ou clique"}
            </div>
            <div className="text-xs text-muted-foreground">
              Imagens, vídeos ou áudio
            </div>
          </div>
        </label>
      </div>

      {/* Media List */}
      {media.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-muted-foreground">
            Mídia adicionada ({media.length})
          </div>
          {media.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-2 rounded-lg border border-border/50 bg-secondary/20"
            >
              <div className="flex items-center gap-2 flex-1">
                <div className="text-xl">
                  {item.type === "image" && "🖼️"}
                  {item.type === "video" && "🎥"}
                  {item.type === "audio" && "🔊"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{item.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {(item.size / 1024 / 1024).toFixed(2)}MB
                  </div>
                </div>
                <Badge variant="secondary" className="text-xs capitalize">
                  {item.type}
                </Badge>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onRemove(item.id)}
                className="h-7 w-7 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
