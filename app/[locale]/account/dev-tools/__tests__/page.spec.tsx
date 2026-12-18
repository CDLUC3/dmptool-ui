import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { axe, toHaveNoViolations } from "jest-axe";
import DeveloperToolsPage from "../page";
import { refreshAuthTokens } from "@/utils/authHelper";

expect.extend(toHaveNoViolations);

const mockUseQuery = jest.fn();
const mockToastAdd = jest.fn();
const mockRefetch = jest.fn();
const mockGetCsrfToken = jest.fn();
const mockFetch = jest.fn();
const mockLogECS = jest.fn();
const mockRoutePath = jest.fn((route: string) => `/${route}`);

jest.mock("@apollo/client/react", () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}));

jest.mock("@/context/ToastContext", () => ({
  useToast: () => ({ add: mockToastAdd }),
}));

jest.mock("@/context/CsrfContext", () => ({
  useCsrf: () => ({ getCsrfToken: mockGetCsrfToken }),
}));

jest.mock("@/utils/authHelper", () => ({
  refreshAuthTokens: jest.fn(),
}));

jest.mock("@/i18n/routing", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

jest.mock("@/utils/routes", () => ({
  routePath: (route: string) => mockRoutePath(route),
}));

jest.mock("@/utils", () => ({
  SanitizeHTML: ({ html }: { html: string }) => <div>{html}</div>,
}));

jest.mock("@/utils/clientLogger", () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockLogECS(...args),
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

const user = {
  id: 42,
  givenName: "Ada",
  surName: "Lovelace",
  email: "ada@example.edu",
  role: "RESEARCHER",
};

const client = {
  client_id: "client-12345",
  client_secret: "secret-12345",
  client_name: "Example application",
  extraClientMetadata: { contactName: "Grace Hopper", contactEmail: "grace@example.edu" },
};

const authUrl = `${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/oauth-clients`;

function response(status: number, body: unknown = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  };
}

function queryResult(data: unknown = { me: user }, loading = false, error?: Error) {
  return { data, loading, error, refetch: mockRefetch };
}

async function renderNewClient() {
  render(<DeveloperToolsPage />);
  await waitFor(() => expect(mockFetch).toHaveBeenCalledWith(`${authUrl}/42`, expect.any(Object)));
  await screen.findByRole("button", { name: "btnRegister" });
  await waitFor(() => expect(screen.getByLabelText("contactEmail")).toHaveValue(user.email));
}

async function renderExistingClient(existingClient: object = client) {
  mockFetch.mockResolvedValueOnce(response(200, { success: true, client: existingClient }));
  render(<DeveloperToolsPage />);
  await screen.findByRole("button", { name: "btnUpdate" });
}

function changeField(name: string, value: string) {
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
}

describe("DeveloperToolsPage", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseQuery.mockReturnValue(queryResult());
    mockGetCsrfToken.mockReset().mockResolvedValue("csrf-token");
    jest.mocked(refreshAuthTokens).mockReset();
    mockFetch.mockReset().mockResolvedValue(response(404));
    global.fetch = mockFetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("waits for the user query before fetching the OAuth client", async () => {
    mockUseQuery.mockReturnValue(queryResult(null, true));
    const { rerender } = render(<DeveloperToolsPage />);

    expect(screen.getByRole("status")).toHaveTextContent("messaging.loading");
    expect(mockFetch).not.toHaveBeenCalled();

    mockUseQuery.mockReturnValue(queryResult());
    rerender(<DeveloperToolsPage />);

    await waitFor(() =>
      expect(mockFetch).toHaveBeenCalledWith(`${authUrl}/42`, {
        method: "GET",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      }),
    );
    expect(await screen.findByRole("button", { name: "btnRegister" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("contactEmail")).toHaveValue(user.email));
  });

  it("pre-fills a new client's details and displays the researcher instructions", async () => {
    await renderNewClient();

    expect(screen.getByText("helpTextResearcher")).toBeInTheDocument();
    expect(screen.getByLabelText("clientName")).toHaveValue("Ada Lovelace");
    expect(screen.getByLabelText("contactName")).toHaveValue("Ada Lovelace");
    expect(screen.getByLabelText("contactEmail")).toHaveValue("ada@example.edu");
    expect(screen.getByText(/instructionsAuthCode/)).toHaveTextContent("contactUsLink");
    expect(mockRoutePath).toHaveBeenCalledWith("app.contact");
    expect(screen.queryByLabelText("clientId")).not.toBeInTheDocument();
  });

  it.each(["ADMIN", "SUPERADMIN"])("shows administrator help for %s", async (role) => {
    mockUseQuery.mockReturnValue(queryResult({ me: { ...user, role } }));
    await renderNewClient();
    expect(screen.getByText("helpTextAdmin")).toBeInTheDocument();
  });

  it("refetches the user when the query reports an error", async () => {
    mockUseQuery.mockReturnValue(queryResult({ me: user }, false, new Error("Query failed")));
    await renderNewClient();
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it("loads an existing client and makes its credentials read-only", async () => {
    await renderExistingClient();

    expect(screen.getByLabelText("clientName")).toHaveValue("Example application");
    expect(screen.getByLabelText("contactName")).toHaveValue("Grace Hopper");
    expect(screen.getByLabelText("contactEmail")).toHaveValue("grace@example.edu");
    expect(screen.getByLabelText("clientId")).toHaveValue(client.client_id);
    expect(screen.getByLabelText("clientSecret")).toHaveValue(client.client_secret);
    expect(screen.getByLabelText("clientId")).toBeDisabled();
    expect(screen.getByLabelText("clientSecret")).toBeDisabled();
  });

  it("uses empty values for missing client response fields", async () => {
    mockFetch.mockResolvedValueOnce(response(200, { success: true, client: { client_id: client.client_id } }));
    render(<DeveloperToolsPage />);
    await screen.findByRole("button", { name: "btnUpdate" });
    expect(screen.getByLabelText("clientName")).toHaveValue("");
    expect(screen.getByLabelText("contactName")).toHaveValue("");
    expect(screen.getByLabelText("contactEmail")).toHaveValue("");
    expect(screen.getByLabelText("clientSecret")).toHaveValue("");
  });

  it("retains prefilled details when the lookup succeeds without a client", async () => {
    mockFetch.mockResolvedValueOnce(response(200, { success: false }));
    render(<DeveloperToolsPage />);
    expect(await screen.findByRole("button", { name: "btnRegister" })).toBeInTheDocument();
    expect(screen.getByLabelText("contactEmail")).toHaveValue(user.email);
  });

  it("leaves missing user details empty when no client exists", async () => {
    mockUseQuery.mockReturnValue(queryResult({ me: { id: 42, role: null } }));
    await act(async () => {
      render(<DeveloperToolsPage />);
    });
    expect(screen.getByLabelText("clientName")).toHaveValue("");
    expect(screen.getByLabelText("contactName")).toHaveValue("");
    expect(screen.getByLabelText("contactEmail")).toHaveValue("");
  });

  it("reports unsuccessful client lookups", async () => {
    mockFetch.mockResolvedValueOnce(response(500));
    render(<DeveloperToolsPage />);
    await waitFor(() => expect(mockToastAdd).toHaveBeenCalledWith("errorFetchingClient", { type: "error" }));
  });

  it("logs and reports network errors while fetching the client", async () => {
    const error = new Error("Network failure");
    mockFetch.mockRejectedValueOnce(error);
    render(<DeveloperToolsPage />);
    await waitFor(() => expect(mockToastAdd).toHaveBeenCalledWith("errorFetchingClient", { type: "error" }));
    expect(mockLogECS).toHaveBeenCalledWith("error", "fetchOAuthClient", expect.objectContaining({ error }));
  });

  it("validates registration fields and clears a field error when it is edited", async () => {
    await renderNewClient();
    changeField("clientName", "ab");
    changeField("contactName", "ab");
    changeField("contactEmail", "invalid");
    fireEvent.click(screen.getByRole("button", { name: "btnRegister" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("clientNameValidation");
    expect(alert).toHaveTextContent("contactNameValidation");
    expect(alert).toHaveTextContent("contactEmailValidation");
    expect(mockFetch).toHaveBeenCalledTimes(1);

    changeField("contactName", "Grace Hopper");
    expect(screen.getByRole("alert")).not.toHaveTextContent("contactNameValidation");
  });

  it("allows an empty client name but rejects empty contact details", async () => {
    await renderNewClient();
    changeField("clientName", "");
    changeField("contactName", "");
    changeField("contactEmail", "");
    fireEvent.click(screen.getByRole("button", { name: "btnRegister" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("contactNameValidation");
    expect(alert).toHaveTextContent("contactEmailValidation");
    expect(alert).not.toHaveTextContent("clientNameValidation");
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("registers a client and populates the returned credentials", async () => {
    await renderNewClient();
    mockFetch.mockResolvedValueOnce(response(201, { success: true, client }));
    fireEvent.click(screen.getByRole("button", { name: "btnRegister" }));

    await screen.findByRole("button", { name: "btnUpdate" });
    expect(mockFetch).toHaveBeenLastCalledWith(authUrl, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": "csrf-token" },
      body: JSON.stringify({
        clientName: "Ada Lovelace",
        contactName: "Ada Lovelace",
        contactEmail: "ada@example.edu",
      }),
    });
    expect(screen.getByLabelText("clientId")).toHaveValue(client.client_id);
    expect(mockToastAdd).toHaveBeenCalledWith("clientRegistered", { type: "success" });
  });

  it.each([
    ["register", false],
    ["update", true],
  ])("retries a %s request once with a fresh CSRF token", async (_action, existing) => {
    if (existing) await renderExistingClient();
    else await renderNewClient();
    mockGetCsrfToken.mockResolvedValueOnce("used-token").mockResolvedValueOnce("fresh-token");
    mockFetch
      .mockResolvedValueOnce(response(403))
      .mockResolvedValueOnce(response(200, { success: true, client }));

    fireEvent.click(screen.getByRole("button", { name: existing ? "btnUpdate" : "btnRegister" }));

    await waitFor(() =>
      expect(mockToastAdd).toHaveBeenCalledWith(existing ? "clientUpdated" : "clientRegistered", {
        type: "success",
      }),
    );
    expect(mockGetCsrfToken).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[2][1].headers["X-CSRF-TOKEN"]).toBe("fresh-token");
  });

  it("refreshes and retries an unauthorized client lookup", async () => {
    const refreshResponse: Response = Object.assign(Object.create(null), response(200));
    jest.mocked(refreshAuthTokens).mockResolvedValue({ response: refreshResponse, message: {} });
    mockFetch.mockResolvedValueOnce(response(401)).mockResolvedValueOnce(response(200, { success: true, client }));

    render(<DeveloperToolsPage />);

    expect(await screen.findByRole("button", { name: "btnUpdate" })).toBeInTheDocument();
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(refreshAuthTokens).toHaveBeenCalledTimes(1);
  });

  it.each([["register", false], ["update", true]])(
    "refreshes and retries %s with a new CSRF token",
    async (_action, existing) => {
      if (existing) await renderExistingClient();
      else await renderNewClient();
      const refreshResponse: Response = Object.assign(Object.create(null), response(200));
      jest.mocked(refreshAuthTokens).mockResolvedValue({ response: refreshResponse, message: {} });
      mockGetCsrfToken.mockResolvedValueOnce("first-token").mockResolvedValueOnce("retry-token");
      mockFetch.mockResolvedValueOnce(response(401)).mockResolvedValueOnce(response(200, { success: true, client }));

      fireEvent.click(screen.getByRole("button", { name: existing ? "btnUpdate" : "btnRegister" }));

      await waitFor(() => expect(mockToastAdd).toHaveBeenCalledWith(
        existing ? "clientUpdated" : "clientRegistered", { type: "success" },
      ));
      expect(mockFetch.mock.calls[2][1].headers["X-CSRF-TOKEN"]).toBe("retry-token");
      expect(refreshAuthTokens).toHaveBeenCalledTimes(1);
    },
  );

  it("uses an empty CSRF header if no token is returned", async () => {
    await renderNewClient();
    mockGetCsrfToken.mockResolvedValueOnce(null);
    mockFetch.mockResolvedValueOnce(response(201, { success: true, client }));
    fireEvent.click(screen.getByRole("button", { name: "btnRegister" }));
    await screen.findByRole("button", { name: "btnUpdate" });
    expect(mockFetch.mock.calls[1][1].headers["X-CSRF-TOKEN"]).toBe("");
  });

  it.each([
    ["register", false, "errorRegistering"],
    ["update", true, "errorUpdating"],
  ])("reports %s failures from the server and exceptions", async (_action, existing, errorKey) => {
    if (existing) await renderExistingClient();
    else await renderNewClient();
    const buttonName = existing ? "btnUpdate" : "btnRegister";

    mockFetch.mockResolvedValueOnce(response(200, { success: false, error: "Server rejected request" }));
    fireEvent.click(screen.getByRole("button", { name: buttonName }));
    await waitFor(() => expect(mockToastAdd).toHaveBeenLastCalledWith("Server rejected request", { type: "error" }));

    mockFetch.mockResolvedValueOnce(response(200, { success: false }));
    fireEvent.click(screen.getByRole("button", { name: buttonName }));
    await waitFor(() => expect(mockToastAdd).toHaveBeenLastCalledWith([errorKey], { type: "error" }));

    mockFetch.mockResolvedValueOnce(response(500));
    fireEvent.click(screen.getByRole("button", { name: buttonName }));
    await waitFor(() => expect(mockToastAdd).toHaveBeenLastCalledWith(errorKey));

    const error = new Error("Network failure");
    mockFetch.mockRejectedValueOnce(error);
    fireEvent.click(screen.getByRole("button", { name: buttonName }));
    await waitFor(() =>
      expect(mockLogECS).toHaveBeenCalledWith(
        "error",
        existing ? "handleUpdateForm" : "handleRegistration",
        expect.objectContaining({ error }),
      ),
    );
    expect(mockToastAdd).toHaveBeenLastCalledWith(errorKey);
  });

  it("regenerates the secret locally and sends it with updated contact details", async () => {
    await renderExistingClient();
    const randomUUID = jest.spyOn(crypto, "randomUUID").mockReturnValue("00000000-0000-4000-8000-000000000001");
    changeField("contactName", "New Contact");
    fireEvent.click(screen.getByRole("button", { name: "btnRegenerate" }));
    expect(screen.getByLabelText("clientId")).toHaveValue(client.client_id);
    expect(screen.getByLabelText("clientSecret")).toHaveValue("00000000-0000-4000-8000-000000000001");
    expect(randomUUID).toHaveBeenCalledTimes(1);

    mockFetch.mockResolvedValueOnce(response(200, { success: true, client }));
    fireEvent.click(screen.getByRole("button", { name: "btnUpdate" }));
    await waitFor(() => expect(mockToastAdd).toHaveBeenCalledWith("clientUpdated", { type: "success" }));
    expect(mockFetch).toHaveBeenLastCalledWith(`${authUrl}/${client.client_id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": "csrf-token" },
      body: JSON.stringify({
        clientName: client.client_name,
        contactName: "New Contact",
        contactEmail: client.extraClientMetadata.contactEmail,
        clientSecret: "00000000-0000-4000-8000-000000000001",
      }),
    });
  });

  it("validates existing credentials before updating", async () => {
    await renderExistingClient({ ...client, client_id: "short", client_secret: "short" });
    fireEvent.click(screen.getByRole("button", { name: "btnUpdate" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("clientIdValidation");
    expect(alert).toHaveTextContent("clientSecretValidation");
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("shows no accessibility violations for the registration form", async () => {
    const { container } = render(<DeveloperToolsPage />);
    await screen.findByRole("button", { name: "btnRegister" });
    await waitFor(() => expect(screen.getByLabelText("contactEmail")).toHaveValue(user.email));
    expect(await axe(container)).toHaveNoViolations();
  });
});
