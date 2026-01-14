import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PromptMakeoverLab } from "../prompt-makeover-lab";

describe("PromptMakeoverLab insights", () => {
  it("toggles safety insight when prompt includes privacy hints", () => {
    render(<PromptMakeoverLab />);

    const textarea = screen.getByPlaceholderText(
      "Describe the task, limits, and safety needs.",
    );

    // Start with a prompt that does not include privacy/safety hints
    fireEvent.change(textarea, {
      target: { value: "Help a patron with an essay topic." },
    });

    let safetyItem = screen
      .getByText("Flags privacy/safety boundaries")
      .closest("li");

    expect(safetyItem).toHaveClass("text-muted-foreground");

    // Add explicit privacy language to trigger the safety insight
    fireEvent.change(textarea, {
      target: {
        value:
          "Help a patron with an essay topic, but don't share their name or other privacy details.",
      },
    });

    safetyItem = screen
      .getByText("Flags privacy/safety boundaries")
      .closest("li");

    expect(safetyItem).toHaveClass("text-primary");
  });
});

