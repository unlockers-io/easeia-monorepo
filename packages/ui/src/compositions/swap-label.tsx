import type { ReactNode } from "react";

import { cn } from "../lib/utils";

type SwapLabelProps = {
  alternate: ReactNode;
  children: ReactNode;
  swapped: boolean;
};

const CELL = "col-start-1 row-start-1";

const SwapLabel = ({ alternate, children, swapped }: SwapLabelProps) => (
  <span className="inline-grid justify-items-center" data-slot="swap-label">
    <span aria-hidden={swapped} className={cn(CELL, swapped && "invisible")}>
      {children}
    </span>
    <span aria-hidden={!swapped} className={cn(CELL, !swapped && "invisible")}>
      {alternate}
    </span>
  </span>
);

export { SwapLabel };
