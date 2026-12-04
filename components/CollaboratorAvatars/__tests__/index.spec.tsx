import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import CollaboratorAvatars, { getCollaboratorAnchorId, getInitials, toCollaboratorAvatarItems } from "../index";

expect.extend(toHaveNoViolations);

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));

const collaborators = [
  { id: 1, name: "Astrid Regnström" },
  { id: 2, name: "Linnea Snöberg" },
  { id: 3, name: "Erik Stormqvist" },
  { id: 4, name: "Sven Molnfors" },
  { id: 5, name: "freja.dimma@example.com" },
];

const HREF = "/projects/1/collaboration";

describe("getInitials", () => {
  it("uses the first letter of the first and last names", () => {
    expect(getInitials("Ingrid Maja Vindahl")).toBe("IV");
  });

  it("uses a single letter for a single word or an email", () => {
    expect(getInitials("björn")).toBe("B");
    expect(getInitials("freja.dimma@example.com")).toBe("F");
  });

  it("returns an empty string for a blank name", () => {
    expect(getInitials("   ")).toBe("");
  });
});

describe("getCollaboratorAnchorId", () => {
  it("prefixes the collaborator id so it is a valid, unique element id", () => {
    expect(getCollaboratorAnchorId(21)).toBe("collaborator-21");
  });
});

describe("toCollaboratorAvatarItems", () => {
  it("returns an empty list for missing collaborators", () => {
    expect(toCollaboratorAvatarItems(undefined)).toEqual([]);
    expect(toCollaboratorAvatarItems(null)).toEqual([]);
  });

  it("keeps collaborators who accepted, using their name or falling back to email", () => {
    const items = toCollaboratorAvatarItems([
      { id: 10, email: "astrid@example.com", user: { id: 1, givenName: "Astrid", surName: "Regnström" } },
      { id: 11, email: "linnea@example.com", user: { id: 2, givenName: null, surName: null } },
      { id: 12, email: "pending@example.com", user: null },
      null,
      { id: null, email: null, user: { id: 3, givenName: "Erik", surName: null } },
      { id: 14, email: null, user: { id: 4, givenName: null, surName: null } },
    ]);

    expect(items).toEqual([
      { id: 10, name: "Astrid Regnström" },
      { id: 11, name: "linnea@example.com" },
      { id: 3, name: "Erik" },
    ]);
  });
});

describe("CollaboratorAvatars", () => {
  it("renders nothing when there are no collaborators", () => {
    const { container } = render(<CollaboratorAvatars collaborators={[]} href={HREF} summaryId="summary" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("links each circle to that person's row without adding tab stops or duplicate links for screen readers", () => {
    render(<CollaboratorAvatars collaborators={collaborators.slice(0, 3)} href={HREF} />);

    const avatars = screen.getByTestId("collaborator-avatars");
    expect(avatars).toHaveAttribute("aria-hidden", "true");
    const circles = Array.from(avatars.children);
    expect(circles.map((circle) => circle.tagName)).toEqual(["A", "A", "A"]);
    expect(circles.map((circle) => circle.getAttribute("href"))).toEqual([
      `${HREF}#collaborator-1`,
      `${HREF}#collaborator-2`,
      `${HREF}#collaborator-3`,
    ]);
    circles.forEach((circle) => expect(circle).toHaveAttribute("tabindex", "-1"));
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("links the +N circle to the first collaborator it hides", () => {
    render(<CollaboratorAvatars collaborators={collaborators} href={HREF} />);

    const circles = Array.from(screen.getByTestId("collaborator-avatars").children);
    expect(circles[3]).toHaveAttribute("href", `${HREF}#collaborator-4`);
  });

  it("replaces a hash already on href instead of adding a second one", () => {
    render(<CollaboratorAvatars collaborators={collaborators.slice(0, 1)} href="#collaborator-avatars" />);

    const circles = Array.from(screen.getByTestId("collaborator-avatars").children);
    expect(circles[0]).toHaveAttribute("href", "#collaborator-1");
  });

  it("shows initials, with each full name ready for the hover label", () => {
    render(<CollaboratorAvatars collaborators={collaborators.slice(0, 3)} href={HREF} />);

    const circles = Array.from(screen.getByTestId("collaborator-avatars").children);
    expect(circles.map((circle) => circle.textContent)).toEqual(["AR", "LS", "ES"]);
    expect(circles.map((circle) => circle.getAttribute("data-name"))).toEqual([
      "Astrid Regnström",
      "Linnea Snöberg",
      "Erik Stormqvist",
    ]);
  });

  it("collapses collaborators beyond the first 3 into a +N circle whose hover label says how many more", () => {
    render(<CollaboratorAvatars collaborators={collaborators} href={HREF} />);

    const circles = Array.from(screen.getByTestId("collaborator-avatars").children);
    expect(circles).toHaveLength(4);
    expect(circles[3]).toHaveTextContent("+2");
    expect(circles[3]).toHaveAttribute("data-name", "more");
  });

  it("names the hidden person in the +1 hover label", () => {
    render(<CollaboratorAvatars collaborators={collaborators.slice(0, 4)} href={HREF} />);

    const circles = Array.from(screen.getByTestId("collaborator-avatars").children);
    expect(circles[3]).toHaveTextContent("+1");
    expect(circles[3]).toHaveAttribute("data-name", "Sven Molnfors");
  });

  it("respects a custom maxVisible", () => {
    render(<CollaboratorAvatars collaborators={collaborators} href={HREF} maxVisible={1} />);

    const circles = Array.from(screen.getByTestId("collaborator-avatars").children);
    expect(circles).toHaveLength(2);
    expect(circles[1]).toHaveTextContent("+4");
  });

  it("renders a hidden summary of every name when summaryId is given", () => {
    render(
      <>
        <CollaboratorAvatars collaborators={collaborators} href={HREF} summaryId="people-summary" />
        <a href={HREF} aria-describedby="people-summary">Manage access</a>
      </>
    );

    const summary = document.getElementById("people-summary");
    expect(summary).toHaveClass("hidden-accessibly");
    expect(screen.getByRole("link", { name: "Manage access" })).toHaveAccessibleDescription("summary");
  });

  it("hides the hover labels when Escape is pressed, until the pointer leaves", () => {
    render(<CollaboratorAvatars collaborators={collaborators} href={HREF} />);
    const avatars = screen.getByTestId("collaborator-avatars");

    fireEvent.mouseEnter(avatars);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(avatars).toHaveClass("dismissed");

    fireEvent.mouseLeave(avatars);
    expect(avatars).not.toHaveClass("dismissed");
  });

  it("ignores Escape when the pointer is not over the avatars", () => {
    render(<CollaboratorAvatars collaborators={collaborators} href={HREF} />);
    const avatars = screen.getByTestId("collaborator-avatars");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(avatars).not.toHaveClass("dismissed");

    fireEvent.mouseEnter(avatars);
    fireEvent.keyDown(document, { key: "Enter" });
    expect(avatars).not.toHaveClass("dismissed");
  });

  it("does not render a summary without summaryId", () => {
    const { container } = render(<CollaboratorAvatars collaborators={collaborators} href={HREF} />);
    expect(container.querySelector(".hidden-accessibly")).not.toBeInTheDocument();
  });

  it("should pass axe accessibility test", async () => {
    const { container } = render(
      <>
        <CollaboratorAvatars collaborators={collaborators} href={HREF} summaryId="people-summary" />
        <a href={HREF} aria-describedby="people-summary">Manage access</a>
      </>
    );
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
