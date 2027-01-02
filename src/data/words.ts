// Numbers and sentences, in the language of the reader.
import { useMemo } from "react";
import { useSay } from "../elements/parts/named.tsx";

/** How numbers read. */
export interface Numbers {
  /** Behind every value: "°C". */
  unit?: string;
  /** The language of numbers, "de"; the browser's unless given. */
  lang?: string;
  /** Writes a value yourself, with its unit: bytes as "1.5 GiB". */
  show?: (value: number) => string;
}

export const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** A language the browser does not take would stop the page. */
function known(lang: string | undefined) {
  try {
    return lang && Intl.getCanonicalLocales(lang)[0];
  } catch {
    return undefined;
  }
}

export function useNumbers({ unit, lang, show }: Numbers) {
  return useMemo(() => {
    const format = new Intl.NumberFormat(known(lang), { maximumFractionDigits: 2 });
    const short = new Intl.NumberFormat(known(lang), {
      notation: "compact",
      maximumFractionDigits: 2,
    });
    /** On an axis, where the unit stands above. */
    const bare =
      show ?? ((value: number) => (Math.abs(value) >= 1e6 ? short : format).format(value));
    return {
      bare,
      full: (value: number) => (show || !unit ? bare(value) : `${bare(value)} ${unit}`),
    };
  }, [unit, lang, show]);
}

/** A sentence of this package with its gaps filled: "{count} lines left out". */
export function useTell() {
  const say = useSay();
  return (text: string, gaps: Record<string, string | number> = {}) =>
    say(text).replace(/\{(\w+)\}/g, (gap, name: string) => String(gaps[name] ?? gap));
}
