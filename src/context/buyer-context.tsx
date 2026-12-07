import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  buyerQueryKeys,
  useAuthSessionQuery,
  useBuyerProfileQuery,
  useCompleteOnboardingMutation,
  useSignOutMutation,
  useUpdateBuyerProfileMutation,
  type UpdateBuyerProfilePayload,
} from "@/hooks/use-buyer-queries";
import { ApiError } from "@/lib/api";
import type { BuyerProfile, LineGroupType } from "@/types";

const EMPTY_PROFILE: BuyerProfile = {
  id: "",
  name: "",
  email: "",
  phone: "",
  lineId: "",
  lineGroup: null,
  selectedGo: "",
  address: "",
  image: "",
  role: "BUYER",
  isOnboarded: false,
  approvalStatus: "PENDING",
  approvalRejectReason: null,
  approvalSubmittedAt: null,
  approvedAt: null,
  createdAt: null,
};

function clearLegacyBuyerStorage() {
  try {
    localStorage.removeItem("ceciz_logged_in");
    localStorage.removeItem("ceciz_oauth_pending");
    localStorage.removeItem("ceciz_buyer_profile");
    localStorage.removeItem("ceciz_saved_onboarding");
    localStorage.removeItem("ceciz_profiles_by_email");
    const keysToDelete: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("ceciz_go_")) keysToDelete.push(k);
    }
    for (const k of keysToDelete) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}

function mapLineGroupToLabel(group?: LineGroupType | null): "GO 1" | "GO 2" | "" {
  if (group === "GO_1") return "GO 1";
  if (group === "GO_2") return "GO 2";
  return "";
}

export function mapSelectedGoToLineGroup(selectedGo: "GO 1" | "GO 2"): LineGroupType {
  return selectedGo === "GO 2" ? "GO_2" : "GO_1";
}

interface BuyerContextType {
  profile: BuyerProfile;
  hasBackendSession: boolean;
  isLoggedIn: boolean;
  isAuthLoading: boolean;
  authAccessError: { status: number; message: string } | null;
  toastMessage: string | null;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  submitOnboarding: (data: {
    name: string;
    lineId: string;
    phone?: string;
    address?: string;
    selectedGo: "GO 1" | "GO 2";
  }) => Promise<void>;
  updateProfile: (payload: UpdateBuyerProfilePayload) => Promise<void>;
  isUpdatingProfile: boolean;
  showToast: (msg: string) => void;
}

const BuyerContext = React.createContext<BuyerContextType | undefined>(undefined);

export function BuyerProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  React.useEffect(() => {
    document.documentElement.classList.remove("dark");
    localStorage.removeItem("ceciz_theme");
    localStorage.removeItem("ceciz_lang");
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("auth_callback")) {
      params.delete("auth_callback");
      localStorage.removeItem("ceciz_oauth_pending");
      const newSearch = params.toString();
      const newUrl = `${window.location.pathname}${newSearch ? `?${newSearch}` : ""}${window.location.hash}`;
      window.history.replaceState({}, "", newUrl);
    }
  }, []);

  const {
    data: sessionData,
    isPending: isSessionPending,
    refetch: refetchSession,
  } = useAuthSessionQuery(true);
  const hasBackendSession = Boolean(sessionData?.user);
  const sessionRole = sessionData?.user?.role;
  const isWrongRole = Boolean(sessionData?.user && sessionRole && sessionRole !== "BUYER");

  const {
    data: backendProfile,
    isPending: isProfilePending,
    error: profileError,
    refetch: refetchBackendProfile,
  } = useBuyerProfileQuery(hasBackendSession && !isWrongRole);

  const updateProfileMutation = useUpdateBuyerProfileMutation();
  const completeOnboardingMutation = useCompleteOnboardingMutation();
  const signOutMutation = useSignOutMutation();

  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  const showToast = React.useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  // Handle session expiration (401 from /api/v1/buyer/me)
  React.useEffect(() => {
    if (profileError instanceof ApiError && profileError.status === 401) {
      queryClient.setQueryData(buyerQueryKeys.session, null);
      queryClient.setQueryData(buyerQueryKeys.profile, null);
    }
  }, [profileError, queryClient]);

  const authAccessError = React.useMemo(() => {
    if (isWrongRole) {
      return {
        status: 403,
        message:
          "Akun ini bukan akun Buyer. Portal ini khusus untuk role BUYER.",
      };
    }
    if (profileError instanceof ApiError && profileError.status === 403) {
      return {
        status: 403,
        message: profileError.message || "Akses akun Buyer ditolak atau dinonaktifkan.",
      };
    }
    return null;
  }, [isWrongRole, profileError]);

  const profile = React.useMemo<BuyerProfile>(() => {
    if (!backendProfile) {
      if (!sessionData?.user) return EMPTY_PROFILE;
      return {
        ...EMPTY_PROFILE,
        id: sessionData.user.id,
        name: sessionData.user.name || "",
        email: sessionData.user.email || "",
        image: sessionData.user.image || "",
        role: sessionData.user.role || "BUYER",
        isOnboarded: Boolean(sessionData.user.isOnboarded),
        approvalStatus: sessionData.user.approvalStatus || "PENDING",
      };
    }

    return {
      id: backendProfile.id,
      name: backendProfile.name || "",
      email: backendProfile.email || "",
      phone: backendProfile.contact || "",
      lineId: backendProfile.idLine || "",
      lineGroup: backendProfile.lineGroup ?? null,
      selectedGo: mapLineGroupToLabel(backendProfile.lineGroup),
      address: backendProfile.address || "",
      image: backendProfile.image || "",
      role: backendProfile.role || "BUYER",
      isOnboarded: Boolean(backendProfile.isOnboarded),
      approvalStatus: backendProfile.approvalStatus || "PENDING",
      approvalRejectReason: backendProfile.approvalRejectReason ?? null,
      approvalSubmittedAt: backendProfile.approvalSubmittedAt ?? null,
      approvedAt: backendProfile.approvedAt ?? null,
      createdAt: backendProfile.createdAt ?? null,
    };
  }, [backendProfile, sessionData]);

  const isExpired = profileError instanceof ApiError && profileError.status === 401;
  const isLoggedIn = hasBackendSession && !isExpired;
  const isAuthLoading =
    isSessionPending || (hasBackendSession && !isWrongRole && isProfilePending && !profileError);

  const logout = React.useCallback(async () => {
    clearLegacyBuyerStorage();
    try {
      await signOutMutation.mutateAsync();
    } catch {
      // Even if remote signout fails, clear client state cleanly
    }
    await queryClient.cancelQueries();
    queryClient.clear();
    showToast("Anda telah keluar dari akun.");
  }, [queryClient, signOutMutation, showToast]);

  const refreshProfile = React.useCallback(async () => {
    await refetchSession();
    if (hasBackendSession && !isWrongRole) {
      await refetchBackendProfile();
    }
  }, [hasBackendSession, isWrongRole, refetchBackendProfile, refetchSession]);

  const submitOnboarding = React.useCallback(
    async (data: {
      name: string;
      lineId: string;
      phone?: string;
      address?: string;
      selectedGo: "GO 1" | "GO 2";
    }) => {
      await updateProfileMutation.mutateAsync({
        name: data.name.trim(),
        idLine: data.lineId.trim(),
        lineGroup: mapSelectedGoToLineGroup(data.selectedGo),
        contact: data.phone?.trim() || null,
        address: data.address?.trim() || null,
      });
      await completeOnboardingMutation.mutateAsync();
      await refetchBackendProfile();
      showToast("Data pendaftaran buyer berhasil disimpan! Menunggu verifikasi Admin.");
    },
    [completeOnboardingMutation, refetchBackendProfile, showToast, updateProfileMutation]
  );

  const updateProfile = React.useCallback(
    async (payload: UpdateBuyerProfilePayload) => {
      try {
        await updateProfileMutation.mutateAsync(payload);
        showToast("Profil berhasil diperbarui ke database.");
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Gagal memperbarui profil ke server.";
        showToast(msg);
        throw err;
      }
    },
    [showToast, updateProfileMutation]
  );

  const value = React.useMemo<BuyerContextType>(
    () => ({
      profile,
      hasBackendSession: isLoggedIn && !authAccessError,
      isLoggedIn,
      isAuthLoading,
      authAccessError,
      toastMessage,
      logout,
      refreshProfile,
      submitOnboarding,
      updateProfile,
      isUpdatingProfile: updateProfileMutation.isPending,
      showToast,
    }),
    [
      profile,
      isLoggedIn,
      authAccessError,
      isAuthLoading,
      toastMessage,
      logout,
      refreshProfile,
      submitOnboarding,
      updateProfile,
      updateProfileMutation.isPending,
      showToast,
    ]
  );

  return (
    <BuyerContext.Provider value={value}>
      {children}
      {toastMessage && (
        <div className="fixed bottom-24 right-5 z-50 max-w-sm animate-in fade-in slide-in-from-bottom-4 sm:bottom-6 sm:right-6">
          <div className="flex items-center gap-2.5 rounded-xl border border-[#ADC9EE] bg-[#FFFFFF] px-4 py-3 text-sm font-medium text-[#1E3A66] shadow-[0_8px_24px_rgba(41,69,106,0.14)]">
            <span className="flex size-2 rounded-full bg-[#1E6B4A]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </BuyerContext.Provider>
  );
}

export function useBuyer() {
  const context = React.useContext(BuyerContext);
  if (context === undefined) {
    throw new Error("useBuyer must be used within a BuyerProvider");
  }
  return context;
}
