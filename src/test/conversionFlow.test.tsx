import { Profiler } from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { ContactForm } from "@/components/site/ContactForm";
import { ServicesGrid } from "@/components/site/ServicesGrid";

describe("Phase 2 conversion flow", () => {
  it("links homepage services directly to their dedicated pages", () => {
    render(<MemoryRouter><ServicesGrid /></MemoryRouter>);

    expect(screen.getByRole("link", { name: /Sound & PA Systems/i })).toHaveAttribute("href", "/services/sound-hire/");
    expect(screen.getByRole("link", { name: /AV Hire/i })).toHaveAttribute("href", "/services/av-production/");
    expect(screen.getByRole("link", { name: /LED Video Walls/i })).toHaveAttribute("href", "/services/led-video-walls/");
    expect(screen.getByRole("link", { name: /Conference AV/i })).toHaveAttribute("href", "/services/conference-av-hire/");
    expect(screen.getByRole("link", { name: /Lighting Design/i })).toHaveAttribute("href", "/services/lighting-design/");
  });

  // The musical theatre and LED screen hire pages use the form with no
  // preselected service. Until Dec 2026 that made it redraw without end.
  it("settles after a few renders when no service is preselected", () => {
    let renders = 0;
    const countRender = () => {
      renders += 1;
      if (renders > 25) throw new Error("ContactForm is redrawing in a loop");
    };

    render(<Profiler id="quote-form" onRender={countRender}><ContactForm /></Profiler>);

    expect(screen.getByLabelText("Details *")).toBeInTheDocument();
    expect(renders).toBeLessThan(10);
  });
});
