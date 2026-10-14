import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { BuyerProvider, useBuyer } from "@/context/buyer-context";
import { LoginPage } from "@/pages/login";
import { OnboardingPage } from "@/pages/onboarding";
import { DashboardPage } from "@/pages/dashboard";
import { OrdersPage } from "@/pages/orders";
import { OrderDetailPage } from "@/pages/order-detail";
import { TaxesPage } from "@/pages/taxes";
import { TrackingPage } from "@/pages/tracking";
import { PaymentsPage } from "@/pages/payments";
import { HistoryPage } from "@/pages/history";
import { NotificationsPage } from "@/pages/notifications";
import { ProfilePage } from "@/pages/profile";

function AppRoutes() {
  const { isLoggedIn, profile } = useBuyer();

  return (
    <Routes>
      {/* Public Login Route */}
      <Route
        path="/login"
        element={
          isLoggedIn ? (
            profile.onboardingStatus === "approved" ? (
              <Navigate to="/" replace />
            ) : (
              <Navigate to="/onboarding" replace />
            )
          ) : (
            <LoginPage />
          )
        }
      />

      {/* Onboarding / Register Route */}
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/register" element={<OnboardingPage />} />

      {/* Buyer Portal Routes */}
      <Route
        path="/"
        element={
          isLoggedIn ? (
            profile.onboardingStatus === "approved" ? (
              <DashboardPage />
            ) : (
              <Navigate to="/onboarding" replace />
            )
          ) : (
            <LoginPage />
          )
        }
      />
      <Route path="/dashboard" element={<Navigate to="/" replace />} />
      <Route path="/orders" element={<OrdersPage />} />
      <Route path="/orders/:orderId" element={<OrderDetailPage />} />
      <Route path="/invoices" element={<TaxesPage />} />
      <Route path="/taxes" element={<Navigate to="/invoices" replace />} />
      <Route path="/payments" element={<PaymentsPage />} />
      <Route path="/tracking" element={<TrackingPage />} />
      <Route path="/history" element={<HistoryPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/profile" element={<ProfilePage />} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BuyerProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </BuyerProvider>
  );
}

export default App;
