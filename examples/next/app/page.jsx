// A server component. The theme and the elements come from client entries.
import { Button, Design } from "@grethel-labs/design/elements";
import { sketch } from "@grethel-labs/design/themes/sketch";
import { knot } from "@grethel-labs/design/themes/knot";
import { Counter } from "./counter.jsx";

export default function Page() {
  return (
    <main>
      <Counter />
      <Design theme={knot} scheme="dark">
        <h1 className="gl-title">Always dark</h1>
        <Button>Open</Button>
      </Design>
      <Design theme={sketch}>
        <Button>Drawn by hand</Button>
      </Design>
    </main>
  );
}
