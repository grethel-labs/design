// What a person typed on this page comes back in its texts: a label "May read apps/<name>/", a summary,
// a list of what was added, an error. It is remembered here until they leave the page, so that it can
// be taken out of what leaves the page.
import { pathOf, type Routes } from "../../ports/routes.ts";

const NOT_TYPED =
  /^(checkbox|radio|number|range|date|time|month|week|datetime-local|color|file|button|submit|reset)$/;
/** The sign may stand around a field or on the field itself. */
const SECRET = [
  "[type=password]",
  "[data-gl-private]",
  "[data-kind=secret]",
  "[data-kind=password]",
]
  .flatMap((sign) => [sign, `${sign} *`])
  .join(", ");
/** An assistant's own window: what is typed there is meant for it. */
const ASSISTANT = "[data-gl-assistant]";
/** Below this a text is everywhere by chance. */
const SHORTEST = 3;
/** A shorter text counts only as a whole word: "app" is not taken out of "application". */
const LONG = 6;

interface Entry {
  text: string;
  secret: boolean;
  search: boolean;
  /** Secrets that stood here before, each as the person left the field. */
  before: Set<string>;
  /** The element it was typed into. */
  id?: string;
}

export class Typed {
  #entries = new Map<Element, Entry>();
  #where = "";

  constructor(private readonly routes: Routes) {}

  /** Starts to listen. Returns how to stop. */
  start(): () => void {
    const heard = ({ target }: Event) => this.#hear(target);
    const left = ({ target }: Event) => {
      const entry = this.#entries.get(target as Element);
      if (entry?.secret) entry.before.add(entry.text);
    };
    document.addEventListener("input", heard, true);
    document.addEventListener("change", left, true);
    return () => {
      document.removeEventListener("input", heard, true);
      document.removeEventListener("change", left, true);
    };
  }

  #hear(field: EventTarget | null) {
    if (!(field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) return;
    const secret = field.matches(SECRET);
    if (NOT_TYPED.test(field.type) && !secret) return;
    if (field.closest(ASSISTANT)) return;
    this.#stay();
    const known = this.#entries.get(field);
    this.#entries.set(field, {
      text: field.value,
      id: field.closest<HTMLElement>("[data-el]")?.dataset.el,
      search: field.type === "search",
      // Once secret it stays so, also while a button shows it as text.
      secret: secret || known?.secret === true,
      before: known?.before ?? new Set(),
    });
  }

  /** What was typed counts until the person opens another page. */
  #stay() {
    const path = pathOf(this.routes.current());
    if (this.#where !== path) this.#entries.clear();
    this.#where = path;
  }

  /** Takes what was typed out of a text of the page. `open`: this element may show its value. What a
   * search found is the inventory and not typed: `found` says a text is part of it. Secrets always go,
   * whatever is shared. */
  without(
    share: boolean,
    open: (id: string) => boolean,
  ): (text: string, found?: boolean) => string {
    this.#stay();
    const patterns = [...this.#entries]
      .map(([field, entry]) => {
        entry.secret ||= field.matches(SECRET);
        return entry;
      })
      .filter(({ secret, id }) => secret || !(share || (id && open(id))))
      .flatMap(({ text, search, secret, before }) =>
        [...(secret ? [text, ...before] : []), ...text.split(/[\n,]/)].map((part) => ({
          part: part.trim(),
          search: search && !secret,
        })),
      )
      .filter(({ part }) => telling(part))
      .sort((a, b) => b.part.length - a.part.length)
      .map(({ part, search }) => ({ search, pattern: patternOf(part) }));
    return (text, found) =>
      patterns.reduce(
        (left, { search, pattern }) => (found && search ? left : left.replace(pattern, "…")),
        text,
      );
  }
}

/** A line of dashes says nothing, nor does what is very short. */
const telling = (part: string) => part.length >= SHORTEST && /[^\s_-]/.test(part);

/** Takes these texts out of another one. */
export const leaveOut = (text: string, parts: string[]) =>
  parts
    .map((part) => part.trim())
    .filter(telling)
    .sort((a, b) => b.length - a.length)
    .reduce((left, part) => left.replace(patternOf(part), "…"), text);

/** Also as it is written in a name or an address: "My app" as "my-app". */
function patternOf(part: string) {
  const words = part
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"));
  const text = words.join("[\\s_-]*");
  return new RegExp(
    part.length < LONG ? `(?<![\\p{L}\\p{N}])${text}(?![\\p{L}\\p{N}])` : text,
    "giu",
  );
}
