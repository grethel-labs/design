// One page of a panel: a service describes it in data, and the elements of this package show it. Nothing
// the service sends becomes markup, a script or an address.
import { useMemo, useRef, useState } from "react";
import type { ActionResult } from "../elements/contract/types.ts";
import { Button } from "../elements/controls/Button.tsx";
import { Dialog } from "../elements/parts/Dialog.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Note } from "../elements/parts/Text.tsx";
import { Desk, reasonOf, useBroken, type DeskProps } from "./desk.ts";
import { Fields } from "./Fields.tsx";
import { useFinish, type Draft, type Values } from "./input.ts";
import { distinct, marksOf, own } from "./names.ts";
import { Part } from "./Parts.tsx";
import type {
  Connection,
  InputSchema,
  Panel,
  PanelAction,
  PanelPage,
  PanelWords,
} from "./types.ts";

export interface PanelViewProps {
  panel: Panel;
  /** The one of its pages that is shown. */
  page: PanelPage;
  connection: Connection;
  /** The language of dates and numbers, "de"; the browser's unless given. */
  lang?: string;
  words?: PanelWords;
}

interface Pressed {
  action: string;
  from: { by: string; part: string };
}
interface Asking extends Pressed {
  /** As it was when the dialog opened: the service may take it away meanwhile. */
  known: PanelAction | undefined;
  draft: Draft;
  problem?: string;
}

const NO_WORDS: PanelWords = {};

/** Another page, or another service, starts anew: with its own data, and nothing typed or asked. */
export function PanelView(props: PanelViewProps) {
  const { connection, page } = props;
  const [now, setNow] = useState({ connection, page: page.id, round: 0 });
  if (now.connection !== connection || now.page !== page.id)
    setNow({ connection, page: page.id, round: now.round + 1 });
  return <Shown key={now.round} {...props} />;
}

function Shown({ panel, page, connection, lang, words = NO_WORDS }: PanelViewProps) {
  const say = useSay();
  const broken = useBroken();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<DeskProps["failed"]>(null);
  const { missing, finish, forget } = useFinish();
  const running = useRef(false);

  const may = (action: string) => {
    const known = own(panel.actions, action);
    return known !== undefined && !known.read && connection.may(action);
  };
  /** Why it cannot be done any more, though it could when its button was shown. */
  const refusal = (action: string) =>
    may(action)
      ? null
      : own(panel.actions, action)
        ? say("You may not do this any more.")
        : say("The service does not offer this any more.");

  /** `failing` is told when nobody has told the person yet. */
  const send = async (
    { action, from }: Pressed,
    values: Values,
    failing: (reason: string) => void,
  ): Promise<ActionResult> => {
    if (running.current) return { ok: false, reason: say("It is still working.") };
    const refused = refusal(action);
    if (refused) {
      failing(refused);
      return { ok: false, reason: refused };
    }
    running.current = true;
    setBusy(from.by);
    setFailed(null);
    try {
      return await connection.run(action, values);
    } catch (error) {
      const reason = reasonOf(error) || broken;
      failing(reason);
      return { ok: false, reason };
    } finally {
      running.current = false;
      setBusy(null);
    }
  };
  const desk: DeskProps = {
    panel,
    connection,
    lang: useLang(lang),
    words,
    busy,
    failed,
    may,
    run: (action, values, from) =>
      send({ action, from }, values, (reason) => setFailed({ part: from.part, reason })),
    press: (action, given, from) => {
      const known = own(panel.actions, action);
      const schema = known?.input;
      const complete = Object.keys(schema?.properties ?? {}).every((key) =>
        Object.hasOwn(given, key),
      );
      return complete
        ? { effect: "change", onPress: () => desk.run(action, given, from) }
        : {
            effect: "look",
            onPress: () => {
              setFailed(null);
              forget();
              const draft = { given: { ...defaults(schema), ...given }, typed: {} };
              setAsking({ action, known, draft, from });
            },
          };
    },
  };
  const action = asking ? (own(panel.actions, asking.action) ?? asking.known) : undefined;
  const go = async (): Promise<ActionResult> => {
    if (!asking) return { ok: false, reason: broken };
    const fail = (problem: string) => setAsking({ ...asking, problem });
    const refused = refusal(asking.action);
    if (refused) {
      fail(refused);
      return { ok: false, reason: refused };
    }
    const done = finish(action?.input ?? {}, asking.draft);
    if (!done.ok) return done;
    // Closed first: the app may open its preview. What was typed comes back when that failed.
    setAsking(null);
    return send(asking, done.input, fail);
  };
  const marks = marksOf(page.sections);
  const ids = distinct(
    page.sections,
    (part) => part.id,
    (place) => String(place + 1),
  );
  const at = page.id.replaceAll("/", "%2F");
  const ask = `panel-ask/${at}`;
  return (
    <Desk.Provider value={desk}>
      <div className="gl-panel" data-gl-panel={page.id}>
        {page.sections.map((part, place) => (
          // By what a part shows, not by its place: one added above takes nothing away that was typed.
          <Part
            key={marks[place]}
            id={`panel/${at}/${ids.get(part)}`}
            page={page.title}
            part={part}
          />
        ))}
        <Dialog
          id={ask}
          name={action?.label ?? ""}
          open={asking !== null}
          onClose={() => setAsking(null)}
          footer={
            <>
              <Button
                id={`${ask}/cancel`}
                name={say("Cancel")}
                effect="look"
                onPress={() => setAsking(null)}
              />
              <Button
                id={`${ask}/run`}
                name={words.run ?? say("Continue")}
                look="primary"
                effect="change"
                onPress={go}
              />
            </>
          }
        >
          {asking && (
            <div className="gl-panel-fields">
              <Fields
                id={`${ask}/fields`}
                schema={action?.input ?? {}}
                draft={asking.draft}
                missing={missing}
                onChange={(draft) => setAsking({ ...asking, draft })}
              />
              {asking.problem && <Note alert>{asking.problem}</Note>}
            </div>
          )}
        </Dialog>
      </div>
    </Desk.Provider>
  );
}

/** A language the browser does not take would stop the page. */
function useLang(lang: string | undefined) {
  return useMemo(() => {
    try {
      return lang && Intl.getCanonicalLocales(lang)[0];
    } catch {
      return undefined;
    }
  }, [lang]);
}

const defaults = (schema: InputSchema | null | undefined): Values =>
  Object.fromEntries(
    Object.entries(schema?.properties ?? {})
      .filter(([, one]) => one.default !== undefined)
      .map(([key, one]) => [key, one.default]),
  );
