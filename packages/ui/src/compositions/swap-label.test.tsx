import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SwapLabel } from "./swap-label";

afterEach(cleanup);

describe("SwapLabel", () => {
  it("keeps both labels in the layout and shows the active one", () => {
    const { rerender } = render(
      <SwapLabel alternate="Saving…" swapped={false}>
        Save
      </SwapLabel>,
    );

    expect(screen.getByText("Save").getAttribute("aria-hidden")).toBe("false");
    expect(screen.getByText("Saving…").getAttribute("aria-hidden")).toBe("true");

    rerender(
      <SwapLabel alternate="Saving…" swapped>
        Save
      </SwapLabel>,
    );

    expect(screen.getByText("Save").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("Saving…").getAttribute("aria-hidden")).toBe("false");
  });
});
