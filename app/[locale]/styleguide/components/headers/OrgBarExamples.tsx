"use client";

import { SubHeaderBar, SubHeaderOrganization } from "@/components/SubHeader";

const sampleLogo = (width: number, height: number, label: string): string => {
  const fontSize = Math.max(8, Math.min(height / 3, 28));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#1d4f91"/><text x="50%" y="50%" fill="#fff" font-family="sans-serif" font-size="${fontSize}" text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const MAX_LENGTH_TEXT =
  "Research data management services, consultations, workshops, storage, sharing and preservation for every department and school across all of our campuses, including the medical centre, the field stations, the observatories and the marine laboratory network";

const fiveLinks = [
  { id: 1, text: "Library", url: "https://library.example.edu" },
  { id: 2, text: "Research data services", url: "https://data.example.edu" },
  { id: 3, text: "Grants office", url: "https://grants.example.edu" },
  { id: 4, text: "Institutional repository", url: "https://repository.example.edu" },
  { id: 5, text: "Data management planning guide", url: "https://guides.example.edu/dmp" },
];

const base: SubHeaderOrganization = {
  id: 1,
  displayName: "University of California, Davis",
  displayAbbreviation: "UCD",
  homepage: "https://www.ucdavis.edu",
  contactName: "Data help desk",
  contactEmail: "datahelp@example.edu",
  logoName: "logo.svg",
  logoURI: sampleLogo(320, 80, "Wide logo 320×80"),
  subHeaderLinks: fiveLinks.slice(0, 3),
};

const scenarios: { title: string; description: string; organization: SubHeaderOrganization }[] = [
  {
    title: "Typical",
    description:
      "Wide logo, three links and a contact email. All four show on wider screens, because hiding one link behind a toggle saves no room. On mobile they sit behind a \"Links (4)\" toggle.",
    organization: base,
  },
  {
    title: "The most it can show",
    description:
      "Five links (the Organization Details limit) plus the contact email. Wider screens show two links and the email, with the rest behind a \"| More\" toggle. Expanding wraps them onto a second row.",
    organization: { ...base, subHeaderLinks: fiveLinks },
  },
  {
    title: "Five links and no contact email",
    description: "Wider screens show three links, with the other two behind \"| More\".",
    organization: { ...base, contactEmail: null, subHeaderLinks: fiveLinks },
  },
  {
    title: "Link text at the 255 character limit",
    description: "Each link is cut off with an ellipsis. Hover to see the full text in the tooltip.",
    organization: {
      ...base,
      contactName: MAX_LENGTH_TEXT,
      subHeaderLinks: fiveLinks.map((link) => ({ ...link, text: MAX_LENGTH_TEXT })),
    },
  },
  {
    title: "Very wide banner logo",
    description: "A 1200×60 logo is shrunk to the maximum width, so it ends up short.",
    organization: { ...base, logoURI: sampleLogo(1200, 60, "Banner logo 1200×60") },
  },
  {
    title: "Tall logo",
    description: "A 200×600 logo is shrunk to the maximum height, so it ends up narrow.",
    organization: { ...base, logoURI: sampleLogo(200, 600, "Tall") },
  },
  {
    title: "Square logo",
    description: "A 500×500 logo.",
    organization: { ...base, logoURI: sampleLogo(500, 500, "Square") },
  },
  {
    title: "Tiny logo",
    description: "A 24×24 logo isn't scaled up, so it shows at its real size.",
    organization: { ...base, logoURI: sampleLogo(24, 24, "A") },
  },
  {
    title: "No logo",
    description: "The organization abbreviation shows instead of the logo. Hover to see the full name.",
    organization: { ...base, logoName: null },
  },
  {
    title: "No logo or abbreviation, and a very long name",
    description:
      "Without an abbreviation the full name shows instead. Long names wrap to two lines and are then cut off. Hover to see the full name.",
    organization: {
      ...base,
      logoName: null,
      displayAbbreviation: null,
      displayName:
        "The Board of Trustees of the Leland Stanford Junior University Department of Earth, Energy and Environmental Sciences",
    },
  },
  {
    title: "No logo or links, only a contact email",
    description: "The bar still shows, because the email is a link. With only one item there is no toggle on mobile either.",
    organization: { ...base, logoName: null, subHeaderLinks: [] },
  },
  {
    title: "Logo only",
    description: "No links and no contact email.",
    organization: { ...base, contactEmail: null, subHeaderLinks: [] },
  },
  {
    title: "No homepage",
    description: "The logo isn't a link when the organization has no homepage.",
    organization: { ...base, homepage: null },
  },
];

export default function OrgBarExamples() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      {scenarios.map(({ title, description, organization }) => (
        <div key={title}>
          <h4>{title}</h4>
          <p>{description}</p>
          <div style={{ background: "var(--gray-75)", paddingBottom: "1px" }}>
            <SubHeaderBar organization={organization} />
          </div>
        </div>
      ))}
      <div>
        <h4>No logo, links or contact email</h4>
        <p>Nothing renders, so the bar is left out of the page entirely.</p>
      </div>
    </div>
  );
}
