import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import DeveloperToolsPage from "../page";

expect.extend(toHaveNoViolations);

const mockUseQuery = jest.fn();
const mockToastAdd = jest.fn();
const mockRefetch = jest.fn();
const mockRoutePath = jest.fn((..._args: unknown[]) => "/contact");

jest.mock("@apollo/client/react", () => ({
  useQuery: () => mockUseQuery(),
}));

jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({ add: mockToastAdd }),
}));

jest.mock("@/context/CsrfContext", () => ({
  useCsrf: () => ({ getCsrfToken: jest.fn() }),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

jest.mock("@/utils/routes", () => ({
  routePath: (...args: unknown[]) => mockRoutePath(...args),
}));

jest.mock("@/utils", () => ({
  SanitizeHTML: ({ html }: { html: string }) => <div>{html}</div>,
}));

jest.mock("@/components/PageHeader", () => ({
  __esModule: true,
  default: ({
    title,
    description,
    breadcrumbs,
  }: {
    title: string;
    description: string;
    breadcrumbs: React.ReactNode;
  }) => (
    <header>
      <h1>{title}</h1>
      <p>{description}</p>
      {breadcrumbs}
    </header>
  ),
}));

jest.mock("@/components/Loading", () => ({
  __esModule: true,
  default: ({ message }: { message: string }) => <div role="status">{message}</div>,
}));

jest.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, string>) => {
    if (key === "instructions" || key === "instructionsAuthCode") {
      return `${key} ${values?.link ?? ""}`;
    }
    return key;
  },
}));

const researcher = {
  me: {
    givenName: "Ada",
    surName: "Lovelace",
    email: "ada@example.edu",
    role: "RESEARCHER",
  },
};

function renderPage() {
  return render(<DeveloperToolsPage />);
}

describe("DeveloperToolsPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseQuery.mockReturnValue({
      data: researcher,
      loading: false,
      error: undefined,
      refetch: mockRefetch,
    });
  });

  it("shows a loading status while the user query is loading", () => {
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: true,
      error: undefined,
      refetch: mockRefetch,
    });

    renderPage();

    expect(screen.getByRole("status")).toHaveTextContent("messaging.loading");
    expect(screen.queryByRole("heading", { name: "title" })).not.toBeInTheDocument();
  });

  it("renders the researcher tools and pre-fills contact details", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { name: "title" })).toBeInTheDocument();
    expect(screen.getByText("description helpTextResearcher")).toBeInTheDocument();
    expect(screen.getByLabelText("contactName")).toHaveValue("Ada Lovelace");
    expect(screen.getByLabelText("contactEmail")).toHaveValue("ada@example.edu");
    expect(screen.getByRole("button", { name: "btnUpdate" })).toBeEnabled();
    expect(screen.queryByText(/instructionsAuthCode/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("clientId")).toBeDisabled();
    expect(screen.getByLabelText("clientSecret")).toBeDisabled();
  });

  it.each(["ADMIN", "SUPERADMIN"])("shows integration instructions for %s users", async (role) => {
    mockUseQuery.mockReturnValue({
      data: { me: { ...researcher.me, role } },
      loading: false,
      error: undefined,
      refetch: mockRefetch,
    });

    renderPage();

    expect(await screen.findByText("description helpTextAdmin")).toBeInTheDocument();
    expect(screen.getByText(/instructionsAuthCode/)).toHaveTextContent("contactUsLink");
    expect(mockRoutePath).toHaveBeenCalledWith("app.contact");
  });

  it("refetches user data when the query reports an error", async () => {
    mockUseQuery.mockReturnValue({
      data: researcher,
      loading: false,
      error: new Error("User query failed"),
      refetch: mockRefetch,
    });

    renderPage();

    await waitFor(() => expect(mockRefetch).toHaveBeenCalledTimes(1));
  });

  it("generates credentials and displays a success notification", async () => {
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "btnGenerate" }));

    await waitFor(() => {
      expect((screen.getByLabelText("clientId") as HTMLInputElement).value).toMatch(/^client-[a-z0-9]+$/);
      expect((screen.getByLabelText("clientSecret") as HTMLInputElement).value).toMatch(/^secret-[a-z0-9]+$/);
    });
    expect(mockToastAdd).toHaveBeenCalledWith("credentialsGenerated", { type: "success" });
    expect(screen.getByRole("button", { name: "btnRegenerate" })).toBeInTheDocument();
  });

  it("keeps the client ID and regenerates only the secret", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "btnGenerate" }));

    const clientId = await screen.findByLabelText("clientId");
    await waitFor(() => expect(clientId).not.toHaveValue(""));
    const originalClientId = (clientId as HTMLInputElement).value;
    const originalSecret = (screen.getByLabelText("clientSecret") as HTMLInputElement).value;
    mockToastAdd.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "btnRegenerate" }));

    await waitFor(() => {
      expect(screen.getByLabelText("clientId")).toHaveValue(originalClientId);
      expect(screen.getByLabelText("clientSecret")).not.toHaveValue(originalSecret);
    });
    expect(mockToastAdd).toHaveBeenCalledWith("credentialsRegenerated", { type: "success" });
  });

  it("displays validation errors when required credential fields are missing", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "btnUpdate" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("clientIdValidation");
    expect(screen.getByRole("alert")).toHaveTextContent("clientSecretValidation");
  });

  it("shows no accessibility violations", async () => {
    const { container } = renderPage();

    await screen.findByRole("heading", { name: "title" });
    expect(await axe(container)).toHaveNoViolations();
  });
});
