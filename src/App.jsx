import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Provider } from "react-redux";

import ErrorBoundary from "./components/ErrorBoundary";
import BuyerLayout from "./components/BuyerLayout";
import { BuyerProvider } from "./context/BuyerContext";
import { ToastProvider } from "./context/ToastContext";
import { store } from "./store/buyerStore";
import { SellerProvider } from "./Content/SellerContext";

// Route-level code splitting & lazy loading
const Home = lazy(() => import("./pages/home/Home"));
const Login = lazy(() => import("./pages/login"));
const Signup = lazy(() => import("./pages/signup"));
const ListProperty = lazy(() => import("./pages/seller/ListProperty"));
const BuyerPage = lazy(() => import("./pages/buyer/BuyerPage"));
const Results = lazy(() => import("./pages/buyer/Results"));
const NotFound = lazy(() => import("./pages/NotFound"));

const SellerPage = lazy(() => import("./pages/seller/SellerPage"));
const Dashboard = lazy(() => import("./pages/seller/Dashboard"));
const PublishProperty = lazy(() => import("./pages/seller/PublishProperty"));
const MyProperties = lazy(() => import("./pages/seller/MyProperties"));
const PropertyView = lazy(() => import("./pages/seller/PropertyView"));
const BuyerEnquiries = lazy(() => import("./pages/seller/BuyerEnquiries"));
const Status = lazy(() => import("./pages/seller/Status"));
const EditProperty = lazy(() => import("./pages/seller/EditProperty"));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "50vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--nw-bg-ivory)",
        color: "var(--nw-text-muted)",
        fontFamily: "var(--nw-font-body)",
        fontSize: "14px",
        fontWeight: 600,
      }}
    >
      Loading NestWise...
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <ToastProvider>
          <BuyerProvider>
            <SellerProvider>
              <BrowserRouter>
                <Suspense fallback={<RouteLoadingFallback />}>
                  <Routes>
                    {/* Home */}
                    <Route path="/" element={<Home />} />

                    {/* Auth */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />

                    {/* Buyer */}
                    <Route element={<BuyerLayout />}>
                      <Route path="/buyer" element={<BuyerPage />} />
                      <Route path="/results/:propertyId?" element={<Results />} />
                    </Route>

                    {/* Quick List Property */}
                    <Route path="/list-property" element={<ListProperty />} />

                    {/* Seller (Protected Route Layout + Nested Routes) */}
                    <Route path="/seller" element={<SellerPage />}>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<Dashboard />} />
                      <Route path="publish" element={<PublishProperty />} />
                      <Route path="properties" element={<MyProperties />} />
                      <Route path="properties/:id" element={<PropertyView />} />
                      <Route path="properties/:id/edit" element={<EditProperty />} />
                      <Route path="enquiries" element={<BuyerEnquiries />} />
                      <Route path="status" element={<Status />} />
                      <Route path="*" element={<Navigate to="dashboard" replace />} />
                    </Route>

                    {/* Top-level 404 Not Found Route */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </SellerProvider>
          </BuyerProvider>
        </ToastProvider>
      </Provider>
    </ErrorBoundary>
  );
}

export default App;
