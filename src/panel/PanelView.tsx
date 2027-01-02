// One page of a panel: a service describes it in data, and the elements of this package show it. Nothing
// the service sends becomes markup, a script or an address.
import { Fragment, useMemo, useRef, useState } from "react";
import type { ActionResult } from "../elements/contract/types.ts";
import { Button } from "../elements/controls/Button.tsx";
import { Dialog } from "../elements/parts/Dialog.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Note, Text } from "../elements/parts/Text.tsx";
import { checkPage, type CheckedPage, type PanelProblem } from "./check.ts";
import { Count } from "./Count.tsx";
import { Desk, reasonOf, useBroken, type DeskProps } from "./desk.ts";
import { Fields } from "./Fields.tsx";
import { draftOf, useFinish, type Draft, type Values } from "./input.ts";
import { distinct, marksOf, own } from "./names.ts";
import { Part } from "./Parts.tsx";
import { Problem } from "./Problem.tsx";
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
  const { panel, connection, page } = props;
  const checked = useMemo(() => checkPage(panel, page), [panel, page]);
  const id = "problem" in checked ? null : checked.id;
  const [now, setNow] = useState({ connection, id, round: 0 });
  if (now.connection !== connection || now.id !== id)
    setNow({ connection, id, round: now.round + 1 });
  if ("problem" in checked)
    return (
      <div className="gl-panel">
        <Misread id="panel/wrong" problem={checked.problem} all />
      </div>
    );
  return <Shown key={now.round} {...props} page={checked} />;
}

/** Said to the person in a sentence; the rest is for whoever wrote the panel. */
function Misread({ id, problem, all }: { id: string; problem: PanelProblem; all?: boolean }) {
  const say = useSay();
  const what = all
    ? say("This page cannot be shown: the service describes it wrongly.")
    : say("A part cannot be shown as it should: the service describes it wrongly.");
  return <Problem id={id}>{`${what} ${say(problem.message)} (${problem.at})`}</Problem>;
}

type ShownProps = Omit<PanelViewProps, "panel" | "page"> & { page: CheckedPage };

function Shown({ page, connection, lang, words = NO_WORDS }: ShownProps) {
  const say = useSay();
  const broken = useBroken();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<DeskProps["failed"]>(null);
  const { missing, finish, forget } = useFinish();
  const running = useRef(false);

  const may = (action: string) => {
    const known = own(page.actions, action);
    return known !== undefined && !known.read && connection.may(action);
  };
  /** Why it cannot be done any more, though it could when its button was shown. */
  const refusal = (action: string) =>
    may(action)
      ? null
      : own(page.actions, action)
        ? say("You may not do this any more.")
        : say("The service does not offer this any more.");

  /** `failing` is told when nobody has told the person yet. */
  const send = async (
    { action, from }: Pressed,
    { input, remove }: { input: Values; remove: readonly string[] },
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
      return await connection.run(action, input, remove);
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
    actions: page.actions,
    connection,
    lang: useLang(lang),
    words,
    busy,
    failed,
    may,
    run: (action, input, from, remove = []) =>
      send({ action, from }, { input, remove }, (reason) => setFailed({ part: from.part, reason })),
    press: (action, given, from) => {
      const known = own(page.actions, action);
      const schema = known?.input;
      const draft = draftOf(schema, { ...defaults(schema), ...given });
      // Of a row, without what is a secret: that is asked for.
      const input = draftOf(schema, given).given;
      const complete = Object.keys(schema?.properties ?? {}).every((key) =>
        Object.hasOwn(input, key),
      );
      return complete
        ? { effect: "change", onPress: () => desk.run(action, input, from) }
        : {
            effect: "look",
            onPress: () => {
              setFailed(null);
              forget();
              setAsking({ action, known, draft, from });
            },
          };
    },
  };
  const action = asking ? (own(page.actions, asking.action) ?? asking.known) : undefined;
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
    return send(asking, done, fail);
  };
  const marks = marksOf(page.parts);
  const ids = distinct(
    page.parts,
    (part) => part.id,
    (place) => String(place + 1),
  );
  const nothing = page.parts.every(({ part, problems }) => !part && problems.length === 0);
  const at = page.id.replaceAll("/", "%2F");
  const ask = `panel-ask/${at}`;
  return (
    <Desk.Provider value={desk}>
      <div className="gl-panel" data-gl-panel={page.id}>
        {nothing && (
          <Text id={`panel-empty/${at}`} name={say("There is nothing here to show.")} quiet>
            {say("There is nothing here to show.")}
          </Text>
        )}
        {page.parts.map((one, place) => {
          const of = `${at}/${ids.get(one)}`;
          return (
            // By what a part shows, not by its place: one added above takes nothing away that was typed.
            <Fragment key={marks[place]}>
              {one.part && <Part id={`panel/${of}`} page={page.title} part={one.part} />}
              {one.problems.map((problem, i) => (
                <Misread key={problem.at} id={`panel/${of}/wrong/${i + 1}`} problem={problem} />
              ))}
              {one.cuts.map((cut, i) => (
                <Count key={i} id={`panel-left/${of}/${i + 1}`} {...cut} />
              ))}
            </Fragment>
          );
        })}
        {page.cuts.map((cut) => (
          <Count key={cut.what} id={`panel-left/${at}`} {...cut} />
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
