import { Profiler } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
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

  it("collects qualified event basics and preserves the service context", () => {
    render(<ContactForm defaultServices={["Lighting Design"]} formContext="Lighting Design" />);

    fireEvent.change(screen.getByLabelText("Name *"), { target: { value: "Laura" } });
    fireEvent.change(screen.getByLabelText("Email *"), { target: { value: "laura@example.ie" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    fireEvent.change(screen.getByLabelText("Event type *"), { target: { value: "Festival / Outdoor" } });
    fireEvent.change(screen.getByLabelText("Venue or town *"), { target: { value: "Mullingar" } });
    fireEvent.click(screen.getByLabelText("Date not confirmed yet"));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByLabelText("Lighting Design")).toBeChecked();
    expect(screen.getByLabelText("Available budget")).toBeInTheDocument();
    expect(screen.getByLabelText("How did you hear about EventSound?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request my quote" })).toBeInTheDocument();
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

    expect(screen.getByLabelText("Name *")).toBeInTheDocument();
    expect(renders).toBeLessThan(10);
  });

  it("keeps a preselected service ticked when the page re-renders, without re-adding one the visitor removed", () => {
    const { rerender } = render(<ContactForm defaultServices={["Lighting Design"]} formContext="Lighting Design" />);
    fireEvent.change(screen.getByLabelText("Name *"), { target: { value: "Laura" } });
    fireEvent.change(screen.getByLabelText("Email *"), { target: { value: "laura@example.ie" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.change(screen.getByLabelText("Event type *"), { target: { value: "Other" } });
    fireEvent.change(screen.getByLabelText("Venue or town *"), { target: { value: "Navan" } });
    fireEvent.click(screen.getByLabelText("Date not confirmed yet"));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    fireEvent.click(screen.getByLabelText("Lighting Design"));
    expect(screen.getByLabelText("Lighting Design")).not.toBeChecked();

    rerender(<ContactForm defaultServices={["Lighting Design"]} formContext="Lighting Design" />);
    expect(screen.getByLabelText("Lighting Design")).not.toBeChecked();
  });
});
