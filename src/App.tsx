import type { ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { BuyerProvider, useBuyer } from "@/context/buyer-context";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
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

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-sm font-semibold text-muted-foreground">
      Memeriksa sesi akun...
    </div>
  );
}

function ForbiddenAccessScreen({
  message,
  onLogout,
}: {
  message: string;
  onLogout: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-5 py-10 antialiased">
      <div className="w-full max-w-md rounded-2xl border border-[#F6B8B8] bg-white p-7 text-center shadow-card">
        <div className="flex justify-center">
          <Brand compact />
        </div>
        <h1 className="mt-5 font-display text-xl font-bold text-[#9B2C2C]">
          Akses Portal Buyer Ditolak
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5B6B85]">{message}</p>
        <Button
          onClick={onLogout}
          variant="outline"
          className="mt-6 w-full font-bold cursor-pointer"
        >
          Keluar & Gunakan Akun Lain
        </Button>
      </div>
    </main>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isLoggedIn, isAuthLoading, authAccessError, profile, logout } = useBuyer();

  if (isAuthLoading) {
    return <AuthLoadingScreen />;
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (authAccessError) {
    return <ForbiddenAccessScreen message={authAccessError.message} onLogout={() => void logout()} />;
  }

  if (!profile.isOnboarded) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { isLoggedIn, isAuthLoading, authAccessError, profile, logout } = useBuyer();

  return (
    <Routes>
      {/* Public Login Route */}
      <Route
        path="/login"
        element={
          isAuthLoading ? (
            <AuthLoadingScreen />
          ) : isLoggedIn ? (
            authAccessError ? (
              <ForbiddenAccessScreen
                message={authAccessError.message}
                onLogout={() => void logout()}
              />
            ) : profile.isOnboarded ? (
              <Navigate to="/" replace />
            ) : (
              <Navigate to="/onboarding" replace />
            )
          ) : (
            <LoginPage />
          )
        }
      />

      {/* Onboarding Route (hanya untuk buyer yang sudah login Google tapi belum onboarding) */}
      <Route
        path="/onboarding"
        element={
          isAuthLoading ? (
            <AuthLoadingScreen />
          ) : !isLoggedIn ? (
            <Navigate to="/login" replace />
          ) : authAccessError ? (
            <ForbiddenAccessScreen
              message={authAccessError.message}
              onLogout={() => void logout()}
            />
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
            <AuthLoadingScreen />
          ) : isLoggedIn ? (
            authAccessError ? (
              <ForbiddenAccessScreen
                message={authAccessError.message}
                onLogout={() => void logout()}
              />
            ) : profile.isOnboarded ? (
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
