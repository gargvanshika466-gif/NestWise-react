import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FormInput from "../components/FormInput";
import ConfirmDeleteModal from "../pages/seller/ConfirmDeleteModal";
import NotFound from "../pages/NotFound";
import ErrorBoundary from "../components/ErrorBoundary";

describe("Reusable UI Components (UI Tests)", () => {
  test("FormInput renders accessible label, error alert, and controlled value", () => {
    const handleChange = jest.fn();
    render(
      <FormInput
        label="Email Address"
        name="email"
        type="email"
        value="bad"
        onChange={handleChange}
        error="Please enter a valid email address."
        required
      />
    );

    const input = screen.getByLabelText(/Email Address/i);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter a valid email address.");

    fireEvent.change(input, { target: { name: "email", value: "a@b.com" } });
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  test("ConfirmDeleteModal renders dialog and calls onCancel / onConfirm", () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();

    render(
      <ConfirmDeleteModal
        isOpen={true}
        title="Delete Property?"
        itemName="The Terraces Luxury Sky Apartment"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/The Terraces Luxury Sky Apartment/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Delete Property/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  test("NotFound page displays 404 heading and navigation links", () => {
    render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>
    );

    expect(screen.getByText(/404 · Page Not Found/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to Home/i })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /Browse Homes/i })).toHaveAttribute("href", "/results");
  });

  test("ErrorBoundary catches child render error cleanly", () => {
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    function BrokenChild() {
      throw new Error("Simulated render crash");
    }

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>
    );

    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated render crash/i)).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
