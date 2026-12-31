// One area of the app in its navigation: a sign, its name, and what waits there.
import { useElement } from "../contract/useElement.ts";
import { Frame } from "../Frame.tsx";
import { Icon, type IconName } from "../parts/Icon.tsx";
import { classes, type Data, type Named } from "../parts/named.tsx";
import { useWay } from "./way.ts";

export type NavLinkProps = Named &
  Data & {
    /** The name of the area. */
    name: string;
    /** Stands under the sign where room is short. */
    short?: string;
    /** The path inside the app: "/disks". */
    to: string;
    icon: IconName;
    /** The page that is open belongs to it. */
    current?: boolean;
    /** How much waits there, and the same in words: "3 jobs wait for you". */
    waiting?: { count: number; words: string };
    /** Before it is followed: close what is open. */
    onOpen?: () => void;
  };

export function NavLink(props: NavLinkProps) {
  const { id, name, short, to, icon, current = false, waiting, onOpen, ...data } = props;
  const { open, link } = useWay()(to, onOpen);
  const el = useElement(
    id
      ? {
          id,
          kind: "link",
          name,
          value: waiting?.words,
          share: "value",
          actions: [{ name: "open", effect: "look", run: open }],
        }
      : null,
  );
  return (
    <a
      {...data}
      {...el}
      {...link}
      className={classes("gl-nav", short !== undefined && "gl-nav-short")}
      aria-current={current ? "page" : undefined}
    >
      {current && <Frame shape="marker" />}
      <Icon name={icon} size={short === undefined ? 18 : 22} />
      <span className="gl-nav-name">{short ?? name}</span>
      {waiting && (
        <>
          <span className="gl-count" aria-hidden="true">
            {waiting.count}
          </span>
          <span className="gl-unseen">, {waiting.words}</span>
        </>
      )}
    </a>
  );
}
