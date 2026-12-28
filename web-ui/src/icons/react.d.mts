import type { ReactElement, Ref, SVGProps } from "react";
import type { SimtIconData } from "./index.mjs";

export interface SimtIconProps extends Omit<SVGProps<SVGSVGElement>, "children" | "ref"> {
  icon: SimtIconData;
  /** Width and height in pixels, 24 by default. The line is heavier below 20. */
  size?: number;
  selected?: boolean;
  /** Names the icon for a reader, as `aria-label` also does. */
  title?: string;
  /** The colour of the status dot, instead of the stylesheet's. */
  statusColor?: string;
  ref?: Ref<SVGSVGElement>;
}

export declare function SimtIcon(props: SimtIconProps): ReactElement;
