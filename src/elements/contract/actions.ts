// Doing what an element offers, for everyone who is not the person at the screen. Every way there leads
// through `invoke`, and every rule holds in it.
import { pathOf } from "../../ports/routes.ts";
import { actionsOf } from "./entries.ts";
import { RuleBook, type Rules } from "./rules.ts";
import { madeUp, misfit } from "./schema.ts";
import { leaveOut } from "./typed.ts";
import type { ActionResult, ActionSpec, AnySpec } from "./types.ts";

export const MISSING = "There is no such element on this page.";
const CHANGED = "The page changed. Nothing was sent.";

/** Something that only asks or tests, waiting for a person to say yes. */
export interface Question {
  /** The element, its name, and which of its actions. */
  id: string;
  name: string;
  action: string;
  /** What is asked and where. */
  sentence: string;
}

interface Open {
  shown: Question;
  input: unknown;
  /** The page it was asked on. */
  path: string;
  settle: (result: ActionResult) => void;
}

/** What actions need of the page. */
interface Host {
  spec: (id: string) => AnySpec | undefined;
  /** Whether the value of this element is secret. */
  secret: (id: string) => boolean;
  address: () => string;
  say: (text: string) => string;
  /** Takes secrets a person typed out of a text. */
  clean: (text: string) => string;
  /** The page has drawn what an action changed. */
  drawn: () => Promise<unknown>;
}

export class Actions {
  readonly rules = new RuleBook();
  #open: Open | null = null;
  #watching = new Set<() => void>();
  #host: Host;

  constructor(host: Host) {
    this.#host = host;
  }

  add(rules: Rules) {
    this.rules.add(rules);
  }

  get question(): Question | null {
    return this.#open?.shown ?? null;
  }

  watch(tell: () => void): () => void {
    this.#watching.add(tell);
    return () => void this.#watching.delete(tell);
  }

  #put(open: Open | null) {
    this.#open = open;
    for (const tell of this.#watching) tell();
  }

  /** What was asked about is gone. */
  drop() {
    const open = this.#open;
    if (!open) return;
    this.#put(null);
    open.settle(this.#refuse(CHANGED));
  }

  #refuse(reason: string): ActionResult {
    return { ok: false, reason: this.#host.say(reason) };
  }

  /** Why this may not be done now, or null. */
  #against(spec: AnySpec, action: ActionSpec, input: unknown): string | null {
    const { say, clean, secret } = this.#host;
    const person = this.rules.personOnly(action);
    if (person) return say(person);
    // Whoever gives a secret its value knows it.
    if (action.input && secret(spec.id)) return say("Only you can see, type or hand out a secret.");
    if ("disabled" in spec && spec.disabled) return clean(spec.disabled);
    const place = action.input ? misfit(action.input, input) : null;
    if (place === null) return null;
    return `${say("This is not what the action takes.")}${place && ` (${place})`}`;
  }

  async invoke(id: string, name: string, given?: unknown): Promise<ActionResult> {
    const spec = this.#host.spec(id);
    if (!spec) return this.#refuse(MISSING);
    const action = actionsOf(spec).find((one) => one.name === name);
    if (!action) return this.#refuse("This element does not offer that.");
    // Nobody looks at an input the action does not know of.
    const input = action.input ? given : undefined;
    const reason = this.#against(spec, action, input);
    if (reason !== null) return { ok: false, reason };
    // While a person reads the question, nothing changes that it could be about.
    if (this.#open && action.effect !== "look")
      return this.#refuse("Another question is open. Answer it first.");
    const sentence = this.rules.asking(action);
    if (sentence !== null) return this.#ask(spec, action, sentence, input);
    const result = await this.#run(id, action, input);
    if (action.effect === "change" && result.ok && !result.job && !result.waits)
      return this.#refuse("This change showed neither a preview nor a confirmation.");
    await this.#host.drawn();
    return result;
  }

  #ask({ id, name }: AnySpec, action: ActionSpec, text: string, input: unknown): ActionResult {
    if (this.#watching.size === 0) return this.#refuse("Nobody can be asked here.");
    const { promise: later, resolve: settle } = deferred<ActionResult>();
    const sentence = this.#host.say(text);
    const shown = Object.freeze({ id, name, action: action.name, sentence });
    this.#put({ shown, input, path: pathOf(this.#host.address()), settle });
    return { ok: true, waits: "confirmation", later };
  }

  /** A person's answer to the open question. */
  async answer(yes: boolean): Promise<ActionResult> {
    const open = this.#open;
    if (!open) return this.#refuse(MISSING);
    this.#put(null);
    const result = yes
      ? await this.#agreed(open)
      : this.#refuse("You did not allow it. Nothing was sent.");
    open.settle(result);
    return yes ? result : { ok: true };
  }

  /** The yes was given to one sentence: where it now asks for something else, nothing goes out. */
  async #agreed({ shown, input, path }: Open): Promise<ActionResult> {
    const spec = this.#host.spec(shown.id);
    const action = spec && actionsOf(spec).find((one) => one.name === shown.action);
    const sentence = action && this.rules.asking(action);
    if (!sentence || pathOf(this.#host.address()) !== path) return this.#refuse(CHANGED);
    if (this.#host.say(sentence) !== shown.sentence) return this.#refuse(CHANGED);
    const reason = this.#against(spec, action, input);
    return reason === null ? this.#run(shown.id, action, input) : { ok: false, reason };
  }

  /** Only what an answer is made of comes back, whatever the app put into it. */
  async #run(id: string, action: ActionSpec, input: unknown): Promise<ActionResult> {
    const told = (result: ActionResult): ActionResult => {
      if (!result.ok) return { ok: false, reason: this.#reason(id, result.reason, action, input) };
      const { job, waits, later } = result;
      const ended = later?.then(told, failed);
      return {
        ok: true,
        ...(job && { job }),
        ...(waits && { waits }),
        ...(ended && { later: ended }),
      };
    };
    const failed = (error: unknown) =>
      told({ ok: false, reason: error instanceof Error ? error.message : String(error) });
    try {
      return told(await action.run(input));
    } catch (error) {
      return failed(error);
    }
  }

  /** Why it failed, without a secret and without what was given: an app likes to repeat it. */
  #reason(id: string, reason: string, { input: schema }: ActionSpec, input: unknown): string {
    const { say, clean, secret } = this.#host;
    if (secret(id)) return say("This did not work.");
    return leaveOut(clean(say(reason)), madeUp(input, schema));
  }
}

/** `Promise.withResolvers`, which Safari has only since 17.4. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}
