import { render, screen } from "@testing-library/react";
import { useAuthContext } from "@/context/AuthContext";
import SubHeader from "../index";

jest.mock("@/context/AuthContext", () => ({
  useAuthContext: jest.fn(),
}));

// SubHeader component is not final so put in minimal testing
describe("SubHeader Component", () => {
  beforeEach(() => {
    (useAuthContext as jest.Mock).mockReturnValue({ isAuthenticated: true });
  });

  it("should render nothing for a signed-out visitor", () => {
    (useAuthContext as jest.Mock).mockReturnValue({ isAuthenticated: false });

    const { container } = render(<SubHeader />);

    expect(container).toBeEmptyDOMElement();
  });

  it("should render the UCOP logo with correct alt text", () => {
    render(<SubHeader />);
    const logo = screen.getByAltText("University of California, Office of the President (UCOP) logo");
    expect(logo).toBeInTheDocument();
  });

  it("should render the UCOP homepage link with correct href", () => {
    render(<SubHeader />);
    const ucopLink = screen.getByText("UCOP Homepage");
    expect(ucopLink).toBeInTheDocument();
    expect(ucopLink).toHaveAttribute("href", "http://www.ucop.edu/");
  });

  it("should render the UC3 Helpdesk link with correct href", () => {
    render(<SubHeader />);
    const helpdeskLink = screen.getByText("Helpdesk");
    expect(helpdeskLink).toBeInTheDocument();
    expect(helpdeskLink).toHaveAttribute("href", "mailto:dmptool@ucop.edu");
  });

  it('should render the "Opens in a new window" text', () => {
    render(<SubHeader />);
    const newWindowText = screen.getByText("Opens in a new window");
    expect(newWindowText).toBeInTheDocument();
  });
});
