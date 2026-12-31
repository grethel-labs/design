// "Changed, not saved": the same band for every form, at the lower edge of the screen.
import { useState, type ReactNode } from "react";
import { useUnsaved } from "../contract/questions.ts";
import type { ActionResult } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Button } from "../controls/Button.tsx";
import { useSay, Within, type Data } from "./named.tsx";
import { unsaved } from "./unsaved.ts";

/** Says that something else holds what is typed now, such as a job that was made of it. Fails the
 * promise, it took nothing: the values are only here again. */
export type Held = (outcome: Promise<unknown>) => void;

export type SaveBandProps = Data & {
  id: string;
  /** Tells several bands of one page apart; "Unsaved changes" unless given. */
  name?: string;
  /** How many values are changed; without any, and without `status`, there is no band. */
  changes: number;
  /** What saving is called here: "Save", "Put forward as a job". */
  save: string;
  /** Opens the preview or the confirmation, or saves. Without it there is nothing to save right now.
   * Once it answers `ok` the values are held; `held` says so earlier, and until when. */
  onSave?: (held: Held) => Promise<ActionResult>;
  onDiscard: () => void;
  busy?: boolean;
  /** The words for the count, when the page has its own. */
  summary?: string;
  /** Where the last save stands. The band stays while this is given. */
  status?: ReactNode;
  /** What is changed, listed below the count. */
  details?: ReactNode;
  /** Takes away a `status` that is over. */
  onClose?: () => void;
  /** What else a person should know before saving. */
  children?: ReactNode;
  /** What is typed, in any shape that JSON can write. Leaving asks nothing while a save holds just this.
   * Kept in memory only. */
  values: unknown;
  /** For a page that knows itself how many values nothing holds; it replaces that rule. */
  unsent?: number;
  /** Where the typed values are still there; without it, the same page and `tab` in the address. */
  stays?: (address: string) => boolean;
};

export function SaveBand({ values, unsent, stays, onSave, ...props }: SaveBandProps) {
  const say = useSay();
  // What was typed when a save took it.
  const [carried, setCarried] = useState<string | null>(null);
  const typed = JSON.stringify(values ?? null);
  const count = unsent ?? (carried === typed ? 0 : props.changes);
  const summary = props.summary ?? unsaved(say, count);
  useUnsaved({ count, summary, stays, drop: props.onDiscard, values: typed });

  const save = async (): Promise<ActionResult> => {
    const held: Held = (outcome) => {
      setCarried(typed);
      outcome.catch(() => setCarried((now) => (now === typed ? null : now)));
    };
    const result = await onSave!(held);
    if (result.ok) setCarried(typed);
    return result;
  };
  if (props.changes === 0 && !props.status) return null;
  return <Band {...props} onSave={onSave && save} />;
}

type BandProps = Omit<SaveBandProps, "values" | "unsent" | "stays" | "onSave"> & {
  onSave?: () => Promise<ActionResult>;
};

function Band(props: BandProps) {
  const { id, changes, save, onSave, onDiscard, busy, summary, ...rest } = props;
  const { name: _, status, details, onClose, children, ...data } = rest;
  const say = useSay();
  const some = changes > 0;
  const count = summary ?? unsaved(say, changes);
  const name = props.name ?? say("Unsaved changes");
  const el = useElement({ id, kind: "section", name, value: some ? count : undefined });
  return (
    <div className="gl-band-place" role="region" aria-label={name}>
      <div {...data} {...el} className="gl-band">
        <Within of={id}>
          <div className="gl-band-words" role="status">
            {status}
            {some && (
              <span>
                {count}
                {children && <> · {children}</>}
              </span>
            )}
            {some && details}
          </div>
          {/* What a person typed cannot be brought back, so only a person drops it. */}
          {some && (
            <Button
              id={`${id}/discard`}
              name={say("Discard")}
              effect="draft"
              by="person"
              onPress={onDiscard}
            />
          )}
          {some && onSave && (
            <Button
              id={`${id}/save`}
              name={save}
              look="primary"
              effect="change"
              busy={busy}
              onPress={onSave}
            />
          )}
          {onClose && (
            <Button
              id={`${id}/close`}
              name={say("Close")}
              look="quiet"
              effect="look"
              onPress={onClose}
            />
          )}
        </Within>
      </div>
    </div>
  );
}
