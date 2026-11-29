import { Music, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";

import { cn } from "@shared/lib/cn";
import { Button } from "@shared/ui";

const ACCEPT = {
  "audio/mpeg": [".mp3"],
  "audio/mp4": [".m4a"],
  "audio/ogg": [".ogg"],
  "audio/wav": [".wav"],
};
const MAX_SIZE = 20 * 1024 * 1024;

export function AudioDropzone({
  previewUrl,
  busy = false,
  onFile,
  onClear,
}: {
  previewUrl: string | null;
  busy?: boolean;
  onFile: (file: File) => void;
  onClear?: () => void;
}) {
  const [error, setError] = useState("");

  const onDrop = useCallback(
    (accepted: File[]) => {
      const file = accepted[0];
      if (!file) return;
      setError("");
      onFile(file);
    },
    [onFile],
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: ACCEPT,
    maxSize: MAX_SIZE,
    multiple: false,
    noClick: Boolean(previewUrl),
    noKeyboard: Boolean(previewUrl),
    disabled: busy,
    onDrop,
    onDropRejected: (rejections) => {
      const code = rejections[0]?.errors[0]?.code;
      if (code === "file-too-large") setError("Файл больше 20 МБ");
      else if (code === "file-invalid-type") setError("Только MP3, M4A, OGG или WAV");
      else setError("Не удалось прочитать файл");
    },
  });

  return (
    <div className="flex flex-col gap-2">
      <div
        {...getRootProps({
          className: cn(
            "rounded-xl border border-dashed border-stone-300 bg-white transition",
            busy ? "opacity-60" : "hover:border-orange-400 hover:bg-orange-50/40",
            isDragActive && "border-orange-500 bg-orange-50",
            previewUrl ? "p-3" : "cursor-pointer px-4 py-6",
          ),
        })}
      >
        <input {...getInputProps()} />
        {previewUrl ? (
          <div className="flex flex-col gap-3">
            <audio controls preload="metadata" src={previewUrl} className="w-full" />
            <div className="flex flex-wrap gap-2">
              <Button tone="ghost" disabled={busy} onClick={open}>
                <RefreshCw size={15} />
                Заменить
              </Button>
              {onClear ? (
                <Button tone="ghost" disabled={busy} onClick={onClear}>
                  <Trash2 size={15} />
                  Убрать
                </Button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm text-stone-500">
            <Music size={20} className="shrink-0 text-orange-600" />
            <span>
              {isDragActive
                ? "Отпустите файл…"
                : "Перетащите трек сюда или нажмите, чтобы выбрать. MP3, M4A, OGG или WAV до 20 МБ."}
            </span>
          </div>
        )}
      </div>
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
