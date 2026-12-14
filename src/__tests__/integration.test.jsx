import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { Provider } from "react-redux";

import { BuyerProvider } from "../context/BuyerContext";
import { SellerProvider } from "../Content/SellerContext";
import { ToastProvider } from "../context/ToastContext";
import { clearFavorites, store, syncSharedProperties } from "../store/buyerStore";
import { initializeSharedProperties, SELLER_PROPERTIES_KEY } from "../store/sharedProperties";

import Home from "../pages/home/Home";
import Results from "../pages/buyer/Results";
import BuyerLayout from "../components/BuyerLayout";
import BuyerPage from "../pages/buyer/BuyerPage";
import SellerPage from "../pages/seller/SellerPage";
import Dashboard from "../pages/seller/Dashboard";
import Login from "../pages/login";

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname + location.search}</div>;
}

function renderWithProviders(initialEntry = "/") {
  return render(
    <Provider store={store}>
      <ToastProvider>
        <BuyerProvider>
          <SellerProvider>
            <MemoryRouter initialEntries={[initialEntry]}>
              <LocationProbe />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route element={<BuyerLayout />}>
                  <Route path="/buyer" element={<BuyerPage />} />
                  <Route path="/results/:propertyId?" element={<Results />} />
                </Route>
                <Route path="/seller" element={<SellerPage />}>
                  <Route path="dashboard" element={<Dashboard />} />
                </Route>
              </Routes>
            </MemoryRouter>
          </SellerProvider>
        </BuyerProvider>
      </ToastProvider>
    </Provider>
  );
}

describe("NestWise Integration Workflows (Integration Tests)", () => {
  beforeEach(() => {
    localStorage.clear();
    store.dispatch(clearFavorites());
    const seeded = initializeSharedProperties();
    store.dispatch(syncSharedProperties(seeded));
  });

  test("Home renders initial properties and saves wishlist property on heart click", () => {
    renderWithProviders("/");

    expect(screen.getByText(/Featured Properties/i)).toBeInTheDocument();
    expect(screen.getAllByText(/The Terraces Luxury Sky Apartment/i).length).toBeGreaterThan(0);

    const saveButtons = screen.getAllByRole("button", { name: /Save property/i });
    fireEvent.click(saveButtons[0]);

    expect(screen.getAllByText(/♥ Saved \(1\)/i).length).toBeGreaterThan(0);
    expect(JSON.parse(localStorage.getItem("buyerFavorites"))).toHaveLength(1);
  });

  test("Saved Properties page displays empty state when no properties are saved", () => {
    renderWithProviders("/results?saved=1");
    expect(screen.getByText(/No saved properties yet/i)).toBeInTheDocument();
  });

  test("Seller published property syncs to Buyer Browse Homes", () => {
    const customListing = {
      id: 88001,
      title: "Synchronized Oakwood Villa",
      type: "Villa",
      listingType: "sale",
      salePrice: 17500000,
      city: "Mohali",
      location: "Sector 70",
      bedrooms: 4,
      bathrooms: 4,
      area: 2900,
      status: "Published",
      createdAt: "2026-12-14T10:00:00.000Z",
      updatedAt: "2026-12-14T10:00:00.000Z",
    };
    localStorage.setItem(SELLER_PROPERTIES_KEY, JSON.stringify([customListing]));
    store.dispatch(syncSharedProperties([customListing]));

    renderWithProviders("/results");
    expect(screen.getByText(/Synchronized Oakwood Villa/i)).toBeInTheDocument();
  });

  test("Seller Logout clears session and redirects to / without bouncing to /login", () => {
    localStorage.setItem("sellerLoggedIn", "true");
    localStorage.setItem("nestwiseActiveRole", "seller");
    localStorage.setItem(
      "sellerProfile",
      JSON.stringify({ name: "Simran", email: "simran@example.com" })
    );

    renderWithProviders("/seller/dashboard");
    expect(screen.getByText(/Property Performance Overview/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Logout/i }));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/");
    expect(screen.getByText(/Find a home that/i)).toBeInTheDocument();
    expect(localStorage.getItem("sellerLoggedIn")).toBeNull();
    expect(localStorage.getItem("nestwiseActiveRole")).toBeNull();
  });

  test("Buyer Logout clears session and redirects directly to /", () => {
    localStorage.setItem("buyerLoggedIn", "true");
    localStorage.setItem("nestwiseActiveRole", "buyer");
    localStorage.setItem(
      "buyerData",
      JSON.stringify({ name: "Aarav Mehta", email: "aarav@example.com", phone: "9876543210" })
    );

    renderWithProviders("/buyer");
    expect(screen.getByText(/Welcome Aarav/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Logout/i }));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/");
    expect(screen.getByText(/Find a home that/i)).toBeInTheDocument();
    expect(localStorage.getItem("buyerLoggedIn")).toBeNull();
    expect(localStorage.getItem("buyerData")).toBeNull();
  });
});
