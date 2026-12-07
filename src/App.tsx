import type { ReactNode } from "react";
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
import { PoAlbumPage } from "@/pages/po-album";
import { ProfilePage } from "@/pages/profile";

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isLoggedIn, isAuthLoading, profile, needsWelcome } = useBuyer();

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm font-semibold text-muted-foreground">
        Memeriksa sesi akun...
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (profile.onboardingStatus !== "approved" || needsWelcome) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { isLoggedIn, isAuthLoading, profile, needsWelcome } = useBuyer();

  return (
    <Routes>
      {/* Public Login Route */}
      <Route
        path="/login"
        element={
          isAuthLoading ? (
            <div className="flex min-h-screen items-center justify-center bg-background text-sm font-semibold text-muted-foreground">
              Memeriksa sesi akun...
            </div>
          ) : isLoggedIn ? (
            profile.onboardingStatus === "approved" && !needsWelcome ? (
              <Navigate to="/" replace />
            ) : (
              <Navigate to="/onboarding" replace />
            )
          ) : (
            <LoginPage />
          )
        }
      />

      {/* Onboarding / Gatekeeping Approval Route */}
      <Route
        path="/onboarding"
        element={
          isAuthLoading ? (
            <div className="flex min-h-screen items-center justify-center bg-background text-sm font-semibold text-muted-foreground">
              Memeriksa sesi akun...
            </div>
          ) : !isLoggedIn ? (
            <Navigate to="/login" replace />
          ) : (
            <OnboardingPage />
          )
        }
      />
      <Route path="/register" element={<Navigate to="/onboarding" replace />} />

      {/* Buyer Portal Routes */}
      <Route
        path="/"
        element={
          isAuthLoading ? (
            <div className="flex min-h-screen items-center justify-center bg-background text-sm font-semibold text-muted-foreground">
              Memeriksa sesi akun...
            </div>
          ) : isLoggedIn ? (
            profile.onboardingStatus === "approved" && !needsWelcome ? (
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
      <Route
        path="/orders"
        element={
          <ProtectedRoute>
            <OrdersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders/:orderId"
        element={
          <ProtectedRoute>
            <OrderDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/invoices"
        element={
          <ProtectedRoute>
            <TaxesPage />
          </ProtectedRoute>
        }
      />
      <Route path="/taxes" element={<Navigate to="/invoices" replace />} />
      <Route
        path="/payments"
        element={
          <ProtectedRoute>
            <PaymentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/po-album"
        element={
          <ProtectedRoute>
            <PoAlbumPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tracking"
        element={
          <ProtectedRoute>
            <TrackingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <HistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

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
