// The page as code sees it: `page.index()`, `page.mark()`, `page.ready()` and the others. It joins
// the register with the nodes of the document; React only enters elements into it.
import type { MarkKind } from "../../contract/theme.ts";
import { inking } from "../../paint/easel.ts";
import { hashRoutes, pathOf, type Routes } from "../../ports/routes.ts";
import { Actions, type Question } from "./actions.ts";
import { rowsOf, told, treeOf } from "./entries.ts";
import { Forms } from "./leave.ts";
import { keep, show, WORDS } from "./marks.ts";
import { Register } from "./register.ts";
import type { Rules } from "./rules.ts";
import { Typed } from "./typed.ts";
import type {
  ActionResult,
  AnySpec,
  Branch,
  IndexEntry,
  MarkOwner,
  ToldSpec,
  TreeEntry,
} from "./types.ts";
import { announce } from "./words.ts";

/** The id of the page itself, the first entry of the index. It takes no mark. */
export const ROOT = "page";
/** Marks what of a page is not drawn yet. */
export const LATER = "data-later";
/** What shows that something still loads. */
export const LOADING = ".gl-loading";
/** How long `ready` waits at most, in milliseconds. */
const PATIENCE = 3000;

export class PageLoading extends Error {
  /** `waited`: what was still to come, so that a failed run says why. */
  constructor(waited = "") {
    super(waited ? `The page is still loading: ${waited}.` : "The page is still loading.");
  }
}

const frame = () =>
  new Promise<unknown>((next) => {
    if (document.hidden) setTimeout(next, 50);
    else requestAnimationFrame(next);
  });

export class PageView {
  /** Translates a text into the reader's language; English until the app says otherwise. */
  say: (text: string) => string = (text) => text;

  speak(say: (text: string) => string) {
    this.say = say;
  }

  readonly #register = new Register<Element>(
    (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
  );
  private holds = 0;
  private address: string;

  /** What a person typed and did not send. */
  readonly forms = new Forms();
  readonly typed: Typed;
  readonly #actions: Actions;

  constructor(readonly routes: Routes = hashRoutes) {
    this.address = routes.current();
    this.typed = new Typed(routes);
    this.#actions = new Actions({
      spec: (id) => (this.later(id) ? undefined : this.#register.spec(id)),
      secret: (id) => this.#register.secret(id),
      address: routes.current,
      say: (text) => this.say(text),
      clean: (text) => this.clean(text),
      // React draws what an action changed in its own time: two frames later the index says it too.
      drawn: () => frame().then(frame),
    });
  }

  // --- what the hook uses ---------------------------------------------------------------

  /** An element appears. Returns how it leaves. */
  enter(spec: AnySpec, parent: string | null, node: Element): () => void {
    const leave = this.#register.add(spec, parent, node);
    if (this.#register.marksOn(spec.id).length) this.draw(spec.id);
    return () => {
      show(node, spec.id, [], this.say);
      leave();
      // Gone for good, not only drawn anew: nobody is asked about what is not there.
      if (this.question?.id === spec.id)
        void frame().then(() => {
          if (this.question?.id === spec.id && !this.#register.spec(spec.id)) this.#actions.drop();
        });
      if (this.#register.marksOn(spec.id).length) this.draw(spec.id); // a twin takes its place
    };
  }

  update(spec: AnySpec, node: Element) {
    this.#register.update(node, spec);
    keep(node);
  }

  /** Something on the page still waits for its first data. Returns how to say it has come. */
  hold(): () => void {
    this.holds++;
    let held = true;
    return () => {
      if (held) this.holds--;
      held = false;
    };
  }

  /** The address changed: the marks of assistant and guide belong to the page a person left. */
  moved() {
    const now = this.routes.current();
    const left = pathOf(this.address) !== pathOf(now);
    this.address = now;
    if (!left) return;
    this.clear("assistant");
    this.clear("guide");
    this.#actions.drop();
  }

  // --- the index -------------------------------------------------------------------------

  /** Everything on the page, parents before children; or `under` one element. */
  index = (branch?: Branch): IndexEntry[] => {
    const all = this.#register.index(branch);
    if (!somethingLater()) return all;
    const gone = new Set<string>(); // parents come before their children
    return all.filter((entry) => {
      const out = this.later(entry.id) || (entry.parent !== null && gone.has(entry.parent));
      if (out) gone.add(entry.id);
      return !out;
    });
  };

  private later(id: string): boolean {
    return !!this.#register.place(id)?.closest(`[${LATER}]`);
  }

  /** The same as a tree: each entry with its `children`. */
  tree = (branch?: Branch & { depth?: number }): TreeEntry | null => {
    if (!somethingLater()) return this.#register.tree(branch);
    const { depth, ...under } = branch ?? {};
    return treeOf(this.index(under), depth);
  };

  find = (id: string): IndexEntry | undefined =>
    this.later(id) ? undefined : this.#register.find(id);

  /** What an element says about itself, more than the index holds: what its actions take, what
   * of its value may go to a language model. Not what they run: `invoke` is the way to that. */
  spec = (id: string): ToldSpec | undefined => {
    const spec = this.#register.spec(id);
    if (!spec) return undefined;
    const rows = rowsOf(spec);
    if (!rows) return told(spec);
    const at = (place: number) => told(this.#register.safe(rows.at(place)));
    return { ...told(spec), rows: { count: rows.count, at } };
  };

  /** Ids two elements carry at once: a mistake of the page, to be looked for by tests. */
  twice = (): string[] => this.#register.twice;

  /** When the page has drawn its address, its first data is there, one frame has passed without
   * anything entering, leaving or changing, and the theme has drawn what is on screen. Fails with
   * `PageLoading` after 3 seconds if the page is not there; a theme still drawing does not fail
   * it, and a hidden page, which the browser does not draw, is not waited for. */
  ready = async (): Promise<void> => {
    const end = performance.now() + PATIENCE;
    let there = false;
    const first = this.#register.changes;
    let frames = 0;
    for (let before = -1; performance.now() < end; frames++) {
      const now = this.#register.changes;
      there = now === before && this.settled();
      if (there && (document.hidden || !inking())) return;
      before = this.settled() ? now : -1;
      await frame();
    }
    if (!there) throw new PageLoading(this.waitedFor(this.#register.changes - first, frames));
  };

  /** What keeps `ready` from answering, in words for a failed test. */
  private waitedFor(changes: number, frames: number) {
    const loading = document.querySelectorAll(LOADING).length;
    const address = this.routes.current();
    return [
      this.holds && `${this.holds} part(s) still hold the page`,
      loading && `${loading} "Loading" shown`,
      this.address !== address && `the page stands at ${this.address}, the address is ${address}`,
      `${changes} change(s) of elements in ${frames} frame(s) at ${address}`,
    ]
      .filter(Boolean)
      .join("; ");
  }

  /** Whether the page has drawn its address and holds its first data. */
  settled() {
    // Parts that are no elements yet show their waiting with this one form.
    return (
      this.holds === 0 && this.address === this.routes.current() && !document.querySelector(LOADING)
    );
  }

  // --- marks ------------------------------------------------------------------------------

  /** Mark an element. Returns whether there is one with this id. */
  mark = (id: string, kind: MarkKind, why?: string, owner: MarkOwner = "assistant"): boolean => {
    const spec = this.#register.spec(id);
    if (!spec || id === ROOT || this.later(id) || !Object.hasOwn(WORDS, kind)) return false;
    why &&= this.clean(why);
    this.#register.mark(id, { kind, owner, why });
    // What stands in a closed group is opened, or the mark would not be seen.
    let box = this.#register.place(id)?.closest("details");
    for (; box; box = box.parentElement?.closest("details")) box.open = true;
    this.draw(id);
    if (owner === "assistant") announce(`${spec.name}: ${why ?? this.say(WORDS[kind])}`);
    return true;
  };

  /** Take the marks of one owner away: all of them, those on one element, or one kind on it. */
  clear = (owner: MarkOwner, id?: string, kind?: MarkKind): void => {
    for (const from of this.#register.clear(owner, id, kind)) this.draw(from);
  };

  /** Bring an element into view and mark it, for a link that points at it. */
  reveal = (id: string): boolean => {
    const node = this.#register.place(id);
    if (!node || !this.mark(id, "important", undefined, "guide")) return false;
    node.scrollIntoView({ block: "center" });
    return true;
  };

  // --- actions ----------------------------------------------------------------------------

  /** Do what an element offers, as someone who is not the person at the screen: never what is for a
   * person only, and a change only up to its preview or its open confirmation. */
  invoke = (id: string, action: string, input?: unknown): Promise<ActionResult> =>
    this.#actions.invoke(id, action, input);

  /** What waits for a person's yes, if something does. */
  get question(): Question | null {
    return this.#actions.question;
  }
  watch = (tell: () => void): (() => void) => this.#actions.watch(tell);
  /** A person's answer to it. */
  answer = (yes: boolean): Promise<ActionResult> => this.#actions.answer(yes);

  /** Adds rules for what only a person may do and for what is asked first. None is taken away. */
  restrict = (rules: Rules): void => this.#actions.add(rules);
  /** Why only a person may do this action, or null. */
  personOnly = (action: Parameters<Actions["rules"]["personOnly"]>[0]): string | null =>
    this.#actions.rules.personOnly(action);

  /** Takes secrets that were typed on this page out of a text. */
  private clean(text: string) {
    return this.typed.without(true, () => true)(text);
  }

  private draw(id: string) {
    const node = this.#register.place(id);
    if (node) show(node, id, this.#register.marksOn(id), this.say);
  }
}

const somethingLater = () =>
  typeof document !== "undefined" && document.querySelector(`[${LATER}]`) !== null;
