/** One icon as plain data. Pass it to `iconSvg`, `iconElement` or `SimtIcon`. */
export interface SimtIconData {
  readonly paths: readonly string[];
  readonly dots?: readonly string[];
  /** Flips in a right-to-left layout. */
  readonly mirror?: true;
  /** The status dot, on the drawings of `@simt-dev/web-ui/icons/status`. */
  readonly status?: { readonly cx: number; readonly cy: number; readonly r: number };
  /**
   * What selecting changes; absent when the selected drawing is the rest one.
   * A number in `paths` is an entry of the rest paths, and a number in `fills`
   * an entry of the selected paths.
   */
  readonly selected?: {
    readonly paths?: readonly (string | number)[];
    readonly fills?: readonly (string | number)[];
  };
}

export interface SimtIconOptions {
  /** Width and height in pixels, 24 by default. The line is heavier below 20. */
  size?: number;
  selected?: boolean;
  /** Names the icon for a reader, which is otherwise hidden from it. */
  title?: string | null;
  className?: string;
  /** The colour of the status dot, instead of the stylesheet's. */
  statusColor?: string | null;
}

export declare function iconSvg(icon: SimtIconData, options?: SimtIconOptions): string;
export declare function iconElement(document: Document, icon: SimtIconData, options?: SimtIconOptions): SVGSVGElement;

export * from "./data.mjs";
