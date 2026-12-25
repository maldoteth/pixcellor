import { ChangeEvent, useEffect, useMemo, useRef } from "react";
import { Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MAX_ENQUIRY_FILES } from "@/lib/enquiries";

const MAX_BYTES = 15 * 1024 * 1024;

interface Props {
  value: File[];
  onChange: (files: File[]) => void;
  max?: number;
  disabled?: boolean;
}

export function ImageAttachmentUploader({ value, onChange, max = MAX_ENQUIRY_FILES, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => value.map((file) => ({ file, url: URL.createObjectURL(file) })), [value]);

  useEffect(() => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)), [previews]);

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (value.length + files.length > max) {
      toast.error(`You can attach up to ${max} images.`);
      return;
    }
    const accepted = files.filter((file) => {
      if (!file.type.startsWith("image/")) toast.error(`${file.name} is not an image.`);
      else if (file.size > MAX_BYTES) toast.error(`${file.name} is over 15MB.`);
      else return true;
      return false;
    });
    if (accepted.length) onChange([...value, ...accepted]);
  };

  return (
    <div className="space-y-3">
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} />
      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || value.length >= max}
        className="gap-2"
      >
        <Paperclip className="h-4 w-4" />
        {`Attach images (${value.length}/${max})`}
      </Button>
      {previews.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {previews.map(({ file, url }) => (
            <div key={url} className="group relative aspect-square overflow-hidden rounded-md border border-border bg-muted">
              <img src={url} alt={file.name} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => onChange(value.filter((f) => f !== file))}
                className="absolute right-1 top-1 rounded-full bg-background/80 p-1 text-foreground opacity-0 transition focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                aria-label={`Remove ${file.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
