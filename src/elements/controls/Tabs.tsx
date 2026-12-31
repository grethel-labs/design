// The sides of one thing. With paths they are links, without they switch in place.
import {
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { ControlSpec } from "../contract/types.ts";
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { classes, type Data } from "../parts/named.tsx";
import { useWay } from "./way.ts";

export interface TabItem {
  /** Its short name in the index: "config". */
  key: string;
  name: string;
  count?: number;
  /** Its path in the app; without one `onSelect` is told. */
  path?: string;
}

export type TabsProps = Data & {
  /** The tabs are elements below this id. */
  id?: string | null;
  /** What the tabs are of; read out. */
  name: string;
  items: readonly TabItem[];
  /** The key of the one that is open. */
  current: string;
  /** They switch in place, and this is told which. Nobody is asked about something typed below them:
   * keep such a form drawn, or give the tabs a `path`. */
  onSelect?: (key: string) => void;
  /** They go onto a second line on a narrow screen instead of scrolling out of sight. */
  wrap?: boolean;
  /** `choose`: too many for a narrow screen; there one button says which is open, and pressing it lists
   * them under each other. */
  narrow?: "choose";
};

type Step = (at: number, last: number) => number;
const next: Step = (at, last) => (at === last ? 0 : at + 1);
const back: Step = (at, last) => (at <= 0 ? last : at - 1);
const ENDS: Record<string, Step> = { Home: () => 0, End: (_, last) => last };
const DOWN: Record<string, Step> = { ...ENDS, ArrowDown: next, ArrowUp: back };
const along = (row: Element): Record<string, Step> =>
  getComputedStyle(row).direction === "rtl"
    ? { ...ENDS, ArrowLeft: next, ArrowRight: back }
    : { ...ENDS, ArrowRight: next, ArrowLeft: back };

const PHONE = "(max-width: 759px)";
const usePhone = () =>
  useSyncExternalStore(
    (changed) => {
      const media = matchMedia(PHONE);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    () => matchMedia(PHONE).matches,
    () => false, // a server does not know
  );

export function Tabs(props: TabsProps) {
  const { id, name, items, current, onSelect, wrap, narrow, ...data } = props;
  const phone = usePhone();
  const row = useRef<HTMLElement>(null);
  const at = items.findIndex(({ key }) => key === current);
  const choose = narrow === "choose" && phone;
  // Where the row scrolls, the open one is in sight; only the row moves, never the page.
  useLayoutEffect(() => {
    const open = row.current?.querySelector("[aria-selected=true], [aria-current]");
    if (!row.current || !open) return;
    const [all, one] = [row.current.getBoundingClientRect(), open.getBoundingClientRect()];
    if (one.left < all.left) row.current.scrollLeft += one.left - all.left;
    else if (one.right > all.right) row.current.scrollLeft += one.right - all.right;
  }, [current, choose]);
  const tabs = items.map((item) => (
    <Tab
      key={item.key}
      id={id ? `${id}/${item.key}` : null}
      item={item}
      chosen={item.key === current}
      onSelect={onSelect}
    />
  ));
  if (choose)
    return (
      <Chooser data={data} name={name} chosen={items[at]?.name} links={!onSelect}>
        {tabs}
      </Chooser>
    );
  const look = { ...data, className: classes("gl-tabs", wrap && "gl-tabs-wrap") };
  if (!onSelect)
    return (
      <nav {...look} ref={row} aria-label={name}>
        {tabs}
      </nav>
    );
  const move = (event: KeyboardEvent) => {
    const to = along(event.currentTarget)[event.key]?.(at, items.length - 1);
    if (to === undefined) return;
    event.preventDefault();
    onSelect(items[to]!.key);
    event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus();
  };
  return (
    <div
      {...look}
      ref={row as RefObject<HTMLDivElement>}
      role="tablist"
      aria-label={name}
      // The keys belong to the tabs in it, one of which has the focus.
      tabIndex={-1}
      onKeyDown={move}
    >
      {tabs}
    </div>
  );
}

/** The arrows only move here, Enter chooses: a choice that opened every tab it passes would close under
 * the finger. */
function Chooser(props: {
  data: Data;
  name: string;
  chosen?: string;
  links: boolean;
  children: ReactNode;
}) {
  const { data, name, chosen, links, children } = props;
  const box = useRef<HTMLDetailsElement>(null);
  const close = () => {
    box.current!.open = false;
    box.current!.querySelector("summary")!.focus();
  };
  const move = (event: KeyboardEvent) => {
    if (event.key === "Escape" && box.current!.open) {
      event.stopPropagation(); // for the list, not for a dialog around it
      event.preventDefault();
      close();
      return;
    }
    const tabs = [...box.current!.querySelectorAll<HTMLElement>(".gl-tab")];
    const at = tabs.indexOf(document.activeElement as HTMLElement);
    const to = DOWN[event.key]?.(at, tabs.length - 1);
    if (to === undefined || !box.current!.open) return;
    event.preventDefault();
    tabs[to]?.focus();
  };
  const picked = (event: { target: EventTarget }) => {
    if ((event.target as Element).closest(".gl-tab")) close();
  };
  const list = { className: "gl-tabs-list", "aria-label": name, onClick: picked, children };
  return (
    // The keys come from the button and the tabs in it.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <details {...data} ref={box} className="gl-tabs-choose" onKeyDown={move}>
      <summary>
        <Frame shape="box" />
        <span className="gl-tabs-of">{name}: </span>
        <b>{chosen}</b>
      </summary>
      {links ? <nav {...list} /> : <div {...list} role="tablist" aria-orientation="vertical" />}
    </details>
  );
}

function Tab(props: {
  id: string | null;
  item: TabItem;
  chosen: boolean;
  onSelect?: (key: string) => void;
}) {
  const { id, item, chosen, onSelect } = props;
  const { key, name, count, path = "" } = item;
  const way = useWay()(path);
  const select = async () => (onSelect?.(key), { ok: true as const });
  const spec: ControlSpec | null = id
    ? {
        id,
        kind: "tab",
        name,
        value: chosen ? "chosen" : undefined,
        share: "value",
        actions: [{ name: "open", effect: "look", run: onSelect ? select : way.open }],
      }
    : null;
  const el = useElement(spec);
  const inside = (
    <>
      {chosen && <Frame shape="underline" />}
      {name}
      {count ? <span className="gl-sub"> · {count}</span> : null}
    </>
  );
  return onSelect ? (
    <button
      {...el}
      type="button"
      className="gl-tab"
      role="tab"
      aria-selected={chosen}
      tabIndex={chosen ? 0 : -1}
      onClick={() => onSelect(key)}
    >
      {inside}
    </button>
  ) : (
    <a {...el} {...way.link} className="gl-tab" aria-current={chosen ? "page" : undefined}>
      {inside}
    </a>
  );
}
