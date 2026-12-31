// What a person typed and did not send yet. While there is some, they are asked before they leave the
// page. Every form signs in here, so that several on one page make one question with one count.
import type { Routes } from "../../ports/routes.ts";

/** One form with values that would be lost. */
export interface Unsaved {
  count: number;
  /** The count in the words of the form: "2 changes are not saved." */
  summary: string;
  /** Whether what is typed is still there at this address. */
  stays: (address: string) => boolean;
  /** Puts back what was typed, as "Discard" does. */
  drop: () => void;
}

type Asker = (to: string, leave: () => void) => void;

/** Reload and close: only the browser's own question, it shows no words of a page. */
const warn = (event: BeforeUnloadEvent) => {
  event.preventDefault();
  event.returnValue = "";
};

export class Forms {
  #forms = new Set<Unsaved>();
  #listeners = new Set<() => void>();
  #ask: Asker | null = null;

  /** Holds a person on the page from now on. Returns how to stop. */
  start(routes: Routes): () => void {
    const stop = routes.hold?.({
      // Nobody is held where nobody can ask.
      holds: (to) => this.#ask !== null && this.lostAt(to).length > 0,
      ask: (to, leave) =>
        this.#ask?.(to, () => {
          this.#dropAt(to);
          leave();
        }),
    });
    return () => {
      stop?.();
      removeEventListener("beforeunload", warn);
    };
  }

  /** What would be lost by going there; with null, by leaving the app. */
  lostAt(to: string | null): Unsaved[] {
    return [...this.#forms].filter((form) => form.count > 0 && (to === null || !form.stays(to)));
  }

  add(form: Unsaved): () => void {
    this.#forms.add(form);
    this.changed();
    return () => {
      this.#forms.delete(form);
      this.changed();
    };
  }

  /** A form came, went or counts differently. */
  changed() {
    if (this.lostAt(null).length) addEventListener("beforeunload", warn);
    else removeEventListener("beforeunload", warn);
    for (const tell of this.#listeners) tell();
  }

  watch = (tell: () => void): (() => void) => {
    this.#listeners.add(tell);
    return () => void this.#listeners.delete(tell);
  };

  /** Who asks the person; there is one in the app. Returns how to stop. */
  asks(asker: Asker): () => void {
    this.#ask = asker;
    return () => {
      if (this.#ask === asker) this.#ask = null;
    };
  }

  /** A person chose to leave: what would be lost there is dropped now, not only once the page hears of
   * the new address. Signed out first, so that nothing holds or warns for it any more; a form signs in
   * again when something new is typed. */
  #dropAt(to: string) {
    const lost = this.lostAt(to);
    for (const form of lost) this.#forms.delete(form);
    this.changed();
    for (const form of lost) form.drop();
  }
}
