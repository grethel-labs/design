/** The language of the reader. */
export interface Texts {
  /** Translates an English text of this package; `{name}` in it stays as it is. */
  say: (text: string) => string;
}

export const english: Texts = { say: (text) => text };
