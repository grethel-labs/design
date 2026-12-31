// A server component. The theme and the elements come from client entries.
import { Button, Design } from "@grethel-labs/design/elements";
import { plain } from "@grethel-labs/design/themes/plain";
import { Counter } from "./counter.jsx";

export default function Page() {
  return (
    <main>
      <Counter />
      <Design theme={plain} scheme="dark">
        <Button>Always dark</Button>
      </Design>
    </main>
  );
}
