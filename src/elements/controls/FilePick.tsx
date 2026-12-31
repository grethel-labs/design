// A file from this device, chosen by a person. The browser's own field cannot be given a look, so a button
// opens it.
import { useRef } from "react";
import type { Data } from "../parts/named.tsx";
import { Button, type ButtonLook } from "./Button.tsx";
import type { IconName } from "../parts/Icon.tsx";

export type FilePickProps = Data & {
  id?: string | null;
  name: string;
  /** What may be chosen: "application/json,.json". */
  accept?: string;
  onFile: (file: File) => void;
  look?: ButtonLook;
  small?: boolean;
  icon?: IconName;
  /** Why no file can be chosen, as a sentence. */
  disabled?: string | false;
};

export function FilePick({ id, name, accept, onFile, ...rest }: FilePickProps) {
  const input = useRef<HTMLInputElement>(null);
  const choose = () => input.current?.click();
  const press = { ...rest, effect: "draft", by: "person", action: "choose-file" } as const;
  return (
    <>
      {id ? (
        <Button {...press} id={id} name={name} onPress={choose} />
      ) : (
        <Button {...press} name={name} onPress={choose} />
      )}
      <input
        ref={input}
        type="file"
        hidden
        aria-label={name}
        accept={accept}
        disabled={Boolean(rest.disabled)}
        onChange={({ target }) => {
          const file = target.files?.[0];
          target.value = ""; // the same file can be chosen again
          if (file) onFile(file);
        }}
      />
    </>
  );
}
