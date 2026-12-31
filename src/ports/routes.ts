/** How the app knows which page is shown. */
export interface Routes {
  /** The address of the page now, with everything that belongs to it: "#/apps?tab=log". */
  current: () => string;
  /** Tells when the address has changed. Returns how to stop. */
  watch: (tell: () => void) => () => void;
}

/** The page of an address, without the part that chooses something on it. */
export const pathOf = (address: string) => address.replace(/^#/, "").split("?")[0]!;

/** Pages behind the `#` of the address. */
export const hashRoutes: Routes = {
  current: () => (typeof location === "undefined" ? "" : location.hash),
  watch(tell) {
    addEventListener("hashchange", tell);
    return () => removeEventListener("hashchange", tell);
  },
};
