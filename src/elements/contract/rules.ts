// What only a person may do: an assistant never does it, not even as a preview. In doubt an action
// goes on this list. An action is recognised by its name or by the changing call behind it. An app
// adds its own rules; nothing takes one away.
import type { ActionSpec } from "./types.ts";

/** Actions only a person may do. */
export interface PersonRule {
  /** The names of the actions: "approve". */
  names?: readonly string[];
  /** Fits the `call` of the actions: "POST /api/jobs/7/approve". */
  calls?: RegExp;
  /** Why not, as a sentence. It is translated like every text. */
  reason: string;
}

export interface Rules {
  person?: readonly PersonRule[];
  /** Calls that only ask or test and change nothing that lasts, each with a sentence that says what
   * is asked and where. A person's press sends them at once, an assistant's opens a question. */
  asks?: Readonly<Record<string, string>>;
}

const ALWAYS: readonly PersonRule[] = [
  {
    names: ["approve", "reject"],
    calls: /\/(approve|reject)$/,
    reason: "Only you can approve or reject this.",
  },
  {
    names: ["reveal", "type-secret"],
    calls: /\/reveal$/,
    reason: "Only you can see, type or hand out a secret.",
  },
  {
    names: ["sign-in", "sign-out", "set-password", "second-factor"],
    reason: "Only you can sign in, sign out or type a password.",
  },
  {
    names: ["give-role", "take-role", "create-user", "remove-user", "create-token", "remove-token"],
    reason: "Only you can change people, their roles and their keys.",
  },
  { names: ["confirm-access"], reason: "Only you can say that you still get in." },
];
const GENERAL = "Only you can do this.";

export class RuleBook {
  #person = new Map<string, PersonRule>();
  #asks = new Map<string, string>();

  constructor() {
    this.add({ person: ALWAYS });
  }

  /** Copies are kept: what an app changes in its own rules later takes nothing away. */
  add({ person = [], asks = {} }: Rules) {
    for (const { names = [], calls, reason } of person) {
      // With "g" or "y" a pattern remembers where it stopped and would miss every other call.
      const flags = calls?.flags.replace(/[gy]/g, "");
      const key = JSON.stringify([names, calls?.source, flags, reason]);
      this.#person.set(key, {
        names: [...names],
        calls: calls && new RegExp(calls.source, flags),
        reason,
      });
    }
    for (const [call, sentence] of Object.entries(asks))
      if (sentence) this.#asks.set(call, sentence);
  }

  /** Why only a person may do it, as a sentence; null when others may too. */
  personOnly({ name, by, call }: Pick<ActionSpec, "name" | "by" | "call">): string | null {
    for (const rule of this.#person.values())
      if (rule.names!.includes(name) || (call !== undefined && rule.calls?.test(call)))
        return rule.reason || GENERAL;
    return by === "person" ? GENERAL : null;
  }

  /** What an action asks, when its call only asks or tests; else null. */
  asking({ asks, call }: Pick<ActionSpec, "asks" | "call">): string | null {
    return asks || (call !== undefined && this.#asks.get(call)) || null;
  }
}
