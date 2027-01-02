// What an action gave back, and values that may be seen exactly once.
import { useState } from "react";
import { Button } from "../elements/controls/Button.tsx";
import { Copy } from "../elements/controls/Copy.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Note } from "../elements/parts/Text.tsx";
import { reasonOf, useBroken } from "./desk.ts";

export interface PanelResultProps {
  /** Unique on the page: "panel-result/<job>". */
  id: string;
  /** What everyone may see. */
  data?: unknown;
  /** The names of the values that are shown once. */
  secret?: readonly string[];
  /** Gets these values from the server, which forgets them with that. */
  onShow?: () => Promise<Record<string, unknown>>;
  /** What the app has to say about them: that it keeps no copy. */
  note?: string;
}

/** Another result starts anew: no value of the last one stays. */
export const PanelResult = (props: PanelResultProps) => <Shown key={props.id} {...props} />;

const asText = (value: unknown, space?: number) =>
  typeof value === "string" ? value : JSON.stringify(value, null, space);

function Shown({ id, data, secret = [], onShow, note }: PanelResultProps) {
  const say = useSay();
  const broken = useBroken();
  const [shown, setShown] = useState<Record<string, unknown> | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const show = async () => {
    setProblem(null);
    setBusy(true);
    try {
      setShown(await onShow!());
    } catch (error) {
      setProblem(reasonOf(error) || broken);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="gl-panel-fields">
      {data !== undefined && data !== null && (
        // It scrolls when it is long, and the keyboard has to reach it for that.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <pre className="gl-code gl-code-block" tabIndex={0} aria-label={say("Result")}>
          {asText(data, 2)}
        </pre>
      )}
      {secret.length > 0 && onShow && !shown && (
        <Note tone="info">
          <div className="gl-panel-row">
            <span>
              {say("There are values that are shown only once:")} {secret.join(", ")}. {note}
            </span>
            <Button
              id={`${id}/show`}
              name={say("Show once")}
              small
              look="primary"
              action="reveal"
              by="person"
              effect="look"
              busy={busy}
              onPress={show}
            />
          </div>
        </Note>
      )}
      {problem && (
        <Note id={`${id}/problem`} name={problem} alert>
          {problem}
        </Note>
      )}
      {shown && (
        <>
          <Note>{say("Copy it now: it is not shown again.")}</Note>
          {Object.entries(shown).map(([key, value]) => (
            <div key={key}>
              <b>{key}</b>
              <Copy name={key} value={asText(value)} />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
