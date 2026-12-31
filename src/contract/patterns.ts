// What names and values may look like. The check and the schema both read these.

export const NAME = "^[a-z][a-z0-9-]{0,39}$";
export const HEX = "^#[0-9a-fA-F]{6}$";
/** `shade` lies over the page and may be see-through. */
export const HEX_ALPHA = "^#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?$";
/** Text for people: not empty. */
export const TEXT = "\\S";
/** A value ends up in a style sheet: nothing that could end the declaration or load a file. */
export const VALUE =
  "^(?=[\\s\\S]*\\S)(?![\\s\\S]*(?:[;{}<>\\\\@!]|/\\*|[uU][rR][lL]\\s*\\(|[iI][mM][aA][gG][eE](?:-[sS][eE][tT])?\\s*\\())";
export const LONGEST = 300;
