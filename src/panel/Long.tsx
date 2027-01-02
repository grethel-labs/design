// A value as text. One that is far too long is cut, and a press shows all of it.
import { useState } from "react";
import { Button } from "../elements/controls/Button.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { LONGEST } from "./show.ts";

export function Long({ text, most = LONGEST }: { text: string; most?: number }) {
  const say = useSay();
  const [whole, setWhole] = useState(false);
  const cut = text.length > most && !whole;
  return (
    <>
      {/* On a page from right to left "50 MiB" would else be "MiB 50". */}
      <bdi>{cut ? `${text.slice(0, most)}…` : text}</bdi>
      {cut && (
        <>
          {" "}
          <Button small onPress={() => setWhole(true)}>
            {say("Show all characters:")} {text.length}
          </Button>
        </>
      )}
    </>
  );
}
