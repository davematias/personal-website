import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  Badge,
  Button,
  ButtonLink,
  Card,
  Container,
  Heading,
  Prose,
  Section,
  buttonStyles,
} from "./index";

describe("Button", () => {
  it("defaults to type button and applies primary styles", () => {
    render(<Button>Save</Button>);

    const button = screen.getByRole("button", { name: "Save" });
    expect(button.getAttribute("type")).toBe("button");
    expect(button.className).toContain("bg-accent");
  });

  it("supports variants, sizes, and click handlers", () => {
    const onClick = vi.fn();
    render(
      <Button variant="secondary" size="sm" onClick={onClick}>
        Cancel
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Cancel" });
    expect(button.className).toContain("bg-surface");
    expect(button.className).toContain("text-small");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not fire clicks when disabled", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Submit
      </Button>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("builds link actions with shared button styles", () => {
    render(<ButtonLink href="/projects">Projects</ButtonLink>);

    const link = screen.getByRole("link", { name: "Projects" });
    expect(link.getAttribute("href")).toBe("/projects");
    expect(link.className).toContain("bg-accent");
  });

  it("merges custom classes through buttonStyles", () => {
    expect(buttonStyles({ variant: "ghost", className: "custom" })).toContain("custom");
  });
});

describe("UI primitives", () => {
  it("renders headings at the requested level", () => {
    render(
      <>
        <Heading as="h1">Title</Heading>
        <Heading as="h2">Section</Heading>
        <Heading as="h3">Subsection</Heading>
      </>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Title" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Section" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Subsection" })).toBeTruthy();
  });

  it("wires Section headings to aria-labelledby and wraps content in Container", () => {
    render(
      <Section id="work" title="Selected work" description="A few projects.">
        <p>Project content</p>
      </Section>,
    );

    const section = screen.getByRole("region", { name: "Selected work" });
    expect(section.getAttribute("id")).toBe("work");
    expect(screen.getByText("A few projects.")).toBeTruthy();
    expect(section.querySelector(".max-w-content")).toBeTruthy();
  });

  it("renders Container, Badge, Card, and Prose with design-system classes", () => {
    render(
      <Container data-testid="container">
        <Badge>Tag</Badge>
        <Card interactive data-testid="card">
          <Prose data-testid="prose">
            <p>Body text</p>
          </Prose>
        </Card>
      </Container>,
    );

    expect(screen.getByTestId("container").className).toContain("max-w-content");
    expect(screen.getByText("Tag").className).toContain("rounded-pill");
    expect(screen.getByTestId("card").className).toContain("hover:shadow-card-hover");
    expect(screen.getByTestId("prose").className).toContain("[&_p]:text-muted");
  });
});
