import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { searchDialCodes } from "@/lib/dial-codes";

/**
 * Phone input with a fully editable country code: the customer can type any
 * code (e.g. +91) or pick one from the suggestion list.
 */
export function PhoneField({
  dialCode,
  onDialCode,
  value,
  onChange,
  error,
}: {
  dialCode: string;
  onDialCode: (v: string) => void;
  value: string;
  onChange: (v: string) => void;
  error?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const matches = searchDialCodes(dialCode);

  useEffect(() => {
    function onDown(e: MouseEvent | TouchEvent) {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, []);

  return (
    <div ref={wrap} className="relative">
      <div
        className={`flex overflow-hidden rounded-xl border bg-background transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25 ${
          error ? "border-destructive" : "border-border"
        }`}
      >
        <div className="relative flex shrink-0 items-center bg-surface">
          <input
            aria-label="Country code"
            inputMode="tel"
            value={dialCode}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^\d+]/g, "").slice(0, 5);
              onDialCode(raw.startsWith("+") ? raw : `+${raw.replace(/\+/g, "")}`);
              setOpen(true);
            }}
            className="w-[74px] bg-transparent py-3 pl-3 pr-1 text-[15px] font-bold outline-none"
          />
          <button
            type="button"
            aria-label="Choose country code"
            onClick={() => setOpen((o) => !o)}
            className="grid h-full place-items-center pr-2 text-muted-foreground"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden
            />
          </button>
        </div>
        <input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d\s]/g, ""))}
          placeholder="99 123 456"
          className="w-full bg-transparent px-3 py-3 text-[15px] outline-none placeholder:text-muted-foreground/70"
        />
      </div>

      {open && matches.length > 0 && (
        <ul className="absolute left-0 top-full z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-border bg-background py-1 shadow-lg">
          {matches.map((d) => (
            <li key={`${d.code}-${d.country}`}>
              <button
                type="button"
                onClick={() => {
                  onDialCode(d.code);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-surface"
              >
                <span aria-hidden>{d.flag}</span>
                <span className="font-bold">{d.code}</span>
                <span className="truncate text-muted-foreground">{d.country}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-1 text-xs font-bold text-destructive">{error}</p>}
    </div>
  );
}
