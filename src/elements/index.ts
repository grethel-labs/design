"use client";
export { Button, type ButtonLook, type ButtonProps } from "./controls/Button.tsx";
export { Design, type DesignProps } from "./Design.tsx";
export { Inside, Page, useHold, usePage, type PageProps } from "./contract/Page.tsx";
export { useElement, type ElementProps } from "./contract/useElement.ts";
export { PageLoading, type PageView } from "./contract/view.ts";
export type * from "./contract/types.ts";
export type { Scheme, Theme } from "../contract/theme.ts";
export { hashRoutes, type Routes, type Texts } from "../ports/index.ts";
