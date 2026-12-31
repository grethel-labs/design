/** How many values are changed and not saved, in the reader's language. */
export const unsaved = (say: (text: string) => string, count: number) =>
  say(count === 1 ? "{count} change, not saved" : "{count} changes, not saved").replace(
    "{count}",
    String(count),
  );
