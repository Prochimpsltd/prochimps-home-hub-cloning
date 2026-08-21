import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { searchLocalities, type Locality } from "@/lib/malta-localities";

/**
 * Free-text area field with a helpful Malta locality dropdown.
 * Picking a locality fills the post code; typing anything is always allowed.
 */
export function AreaCombobox({
  value,
  onChange,
  onPick,
  className,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  onPick: (l: Locality) => void;
  className?: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const matches = searchLocalities(value);

  useEffect(() => {
    function onDocDown(e: MouseEvent | TouchEvent) {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("touchstart", onDocDown);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("touchstart", onDocDown);
    };
  }, []);

  return (
    <div ref={wrap} className="relative">
      <input
        id={id}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        autoComplete="address-level2"
        placeholder="Area / town (e.g. Bugibba)"
        className={className}
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-60 w-full animate-fade-in overflow-auto rounded-lg border border-border bg-background py-1 shadow-lg">
          {matches.map((l) => (
            <li key={l.name}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(l);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-surface"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
                <span className="flex-1 truncate">{l.name}</span>
                <span className="text-xs text-muted-foreground">{l.postcode}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
