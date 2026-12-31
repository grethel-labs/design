// A small picture beside a word. It says nothing by itself: screen readers skip it.
import { PATHS } from "./icons.ts";

export type IconName = keyof typeof PATHS;

/** `path`: one of your own, drawn in strokes on a grid of 24. */
export type IconProps = { size?: number } & (
  { name: IconName; path?: undefined } | { path: string; name?: undefined }
);

export function Icon({ name, path, size = 18 }: IconProps) {
  return (
    <svg className="gl-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={path ?? PATHS[name!]} />
    </svg>
  );
}
