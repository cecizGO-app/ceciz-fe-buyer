import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { INITIAL_BUYER_PROFILE } from "@/data/demo-data";
import {
  buyerQueryKeys,
  useAuthSessionQuery,
  useBuyerProfileQuery,
  useCompleteOnboardingMutation,
  useSignOutMutation,
  useUpdateBuyerProfileMutation,
} from "@/hooks/use-buyer-queries";
import type {
  BuyerProfile,
  Order,
  TaxBill,
  PaymentRecord,
  ShipmentTracking,
} from "@/types";

const LEGACY_FAKE_STRINGS = new Set([
  "naya.demo@gmail.com",
  "Naya Azzahra",
  "Naya A.",
  "0812-3456-7890",
  "naya_kpop",
]);

const PROFILES_BY_EMAIL_KEY = "ceciz_profiles_by_email";
const SAVED_ONBOARDING_KEY = "ceciz_saved_onboarding";

function lineGroupToSelectedGo(lg?: string | null): "GO 1" | "GO 2" | undefined {
  if (lg === "GO_2" || lg === "GO 2") return "GO 2";
  if (lg === "GO_1" || lg === "GO 1") return "GO 1";
  return undefined;
}

function selectedGoToLineGroup(go?: "GO 1" | "GO 2"): "GO_1" | "GO_2" | undefined {
  if (go === "GO 2") return "GO_2";
  if (go === "GO 1") return "GO_1";
  return undefined;
}

function cleanLegacyValue(val?: string | null): string {
  if (!val) return "";
  return LEGACY_FAKE_STRINGS.has(val.trim()) ? "" : val;
}

function sanitizeStoredProfile(raw: Partial<BuyerProfile>): BuyerProfile {
  return {
    ...INITIAL_BUYER_PROFILE,
    ...raw,
    name: cleanLegacyValue(raw.name),
    email: cleanLegacyValue(raw.email),
    phone: cleanLegacyValue(raw.phone),
    lineDn: cleanLegacyValue(raw.lineDn),
    lineId: cleanLegacyValue(raw.lineId),
    address: raw.address || "",
    image: raw.image || "",
    selectedGo: raw.selectedGo === "GO 2" ? "GO 2" : "GO 1",
    onboardingStatus: raw.onboardingStatus || "not_submitted",
    isDemoAccount: false,
  };
}

function readProfilesByEmail(): Record<string, BuyerProfile> {
  try {
    const raw = localStorage.getItem(PROFILES_BY_EMAIL_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<BuyerProfile>>;
    const out: Record<string, BuyerProfile> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (k && !LEGACY_FAKE_STRINGS.has(k)) {
        out[k.toLowerCase()] = sanitizeStoredProfile(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveProfileForEmail(profileToSave: BuyerProfile) {
  if (profileToSave.onboardingStatus !== "approved") return;
  try {
    localStorage.setItem(SAVED_ONBOARDING_KEY, JSON.stringify(profileToSave));
    if (profileToSave.email) {
      const map = readProfilesByEmail();
      map[profileToSave.email.toLowerCase()] = profileToSave;
      localStorage.setItem(PROFILES_BY_EMAIL_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function readSavedOnboarding(): BuyerProfile | null {
  try {
    const raw = localStorage.getItem(SAVED_ONBOARDING_KEY);
    if (!raw) return null;
    return sanitizeStoredProfile(JSON.parse(raw) as Partial<BuyerProfile>);
  } catch {
    return null;
  }
}

interface BuyerContextType {
  profile: BuyerProfile;
  hasBackendSession: boolean;
  isLoggedIn: boolean;
  isAuthLoading: boolean;
  orders: Order[];
  taxBills: TaxBill[];
  paymentRecords: PaymentRecord[];
  shipments: ShipmentTracking[];
  selectedOrderId: string | null;
  selectedTaxBillId: string | null;
  isUploadModalOpen: boolean;
  isOrderDetailModalOpen: boolean;
  toastMessage: string | null;
  loginAsDemo: () => void;
  logout: () => void;
  submitOnboarding: (data: {
    lineDn: string;
    lineId: string;
    phone?: string;
    address?: string;
    selectedGo: "GO 1" | "GO 2";
  }) => Promise<void>;
  adminApproveOnboarding: () => void;
  setSelectedOrderId: (id: string | null) => void;
  setSelectedTaxBillId: (id: string | null) => void;
  openUploadModal: (taxBillId?: string) => void;
  closeUploadModal: () => void;
  openOrderDetailModal: (orderId: string) => void;
  closeOrderDetailModal: () => void;
  submitTaxPaymentProof: (
    taxBillId: string,
    method: string,
    proofUrl: string
  ) => { success: boolean; message: string };
  updateProfile: (updated: Partial<BuyerProfile>) => void;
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

  const [isSigningOut, setIsSigningOut] = React.useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (
        params.get("auth_callback") === "google" ||
        localStorage.getItem("ceciz_oauth_pending") === "true"
      ) {
        sessionStorage.removeItem("ceciz_signed_out");
        return false;
      }
      return sessionStorage.getItem("ceciz_signed_out") === "true";
    }
    return false;
  });

  // TanStack Query: Cek session Better Auth & profil asli dari ceciz-backend
  const { data: sessionData, isPending: isSessionPending } = useAuthSessionQuery(!isSigningOut);
  const hasBackendSession = !isSigningOut && Boolean(sessionData?.user);

  const { data: backendProfile, isPending: isProfilePending } = useBuyerProfileQuery(
    hasBackendSession
  );
  const updateProfileMutation = useUpdateBuyerProfileMutation();
  const completeOnboardingMutation = useCompleteOnboardingMutation();
  const signOutMutation = useSignOutMutation();

  const [localProfile, setProfile] = React.useState<BuyerProfile>(() => {
    const saved = localStorage.getItem("ceciz_buyer_profile");
    if (saved) {
      try {
        const parsed = sanitizeStoredProfile(JSON.parse(saved) as Partial<BuyerProfile>);
        if (parsed.onboardingStatus === "approved") {
          saveProfileForEmail(parsed);
        }
        return parsed;
      } catch {
        return readSavedOnboarding() || INITIAL_BUYER_PROFILE;
      }
    }
    return readSavedOnboarding() || INITIAL_BUYER_PROFILE;
  });

  const [isLocalLoggedIn, setIsLocalLoggedIn] = React.useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const isOAuthCallback =
        params.get("auth_callback") === "google" ||
        localStorage.getItem("ceciz_oauth_pending") === "true";

      if (isOAuthCallback) {
        sessionStorage.removeItem("ceciz_signed_out");
        localStorage.removeItem("ceciz_oauth_pending");
        localStorage.setItem("ceciz_logged_in", "true");
        if (params.has("auth_callback")) {
          params.delete("auth_callback");
          const newSearch = params.toString();
          const newUrl = `${window.location.pathname}${newSearch ? `?${newSearch}` : ""}${window.location.hash}`;
          window.history.replaceState({}, "", newUrl);
        }
        return true;
      }
    }
    return localStorage.getItem("ceciz_logged_in") === "true";
  });

  // Sinkronkan data lokal (misal "kiko") ke ceciz-backend jika sebelumnya belum tersimpan di DB
  const syncedOnceRef = React.useRef(false);
  React.useEffect(() => {
    if (!hasBackendSession || !backendProfile || syncedOnceRef.current) return;
    const dbLine = backendProfile.idLine || backendProfile.id_line || backendProfile.lineId;
    if (!dbLine && localProfile.lineId && localProfile.name) {
      syncedOnceRef.current = true;
      updateProfileMutation.mutate({
        name: localProfile.name,
        idLine: localProfile.lineId,
        lineGroup: selectedGoToLineGroup(localProfile.selectedGo),
        contact: localProfile.phone || undefined,
        address: localProfile.address || undefined,
      });
      if (localProfile.onboardingStatus === "approved") {
        completeOnboardingMutation.mutate();
      }
    }
  }, [
    hasBackendSession,
    backendProfile,
    localProfile,
    updateProfileMutation,
    completeOnboardingMutation,
  ]);

  // Gabungkan data profil dari ceciz-backend + cache akun yang pernah onboarding
  const profile = React.useMemo<BuyerProfile>(() => {
    const realEmail =
      backendProfile?.email || sessionData?.user?.email || localProfile.email || "";

    const knownByEmail = realEmail
      ? readProfilesByEmail()[realEmail.toLowerCase()]
      : undefined;
    const savedFallback = readSavedOnboarding();

    const savedGoForEmail = realEmail
      ? (localStorage.getItem(`ceciz_go_${realEmail}`) as "GO 1" | "GO 2" | null)
      : null;

    if (!sessionData?.user && !backendProfile) {
      const base =
        localProfile.onboardingStatus === "approved"
          ? localProfile
          : knownByEmail || savedFallback || localProfile;
      return {
        ...base,
        email: realEmail || base.email,
        selectedGo: savedGoForEmail || base.selectedGo || "GO 1",
      };
    }

    const cachedAccount =
      knownByEmail ||
      (localProfile.email && realEmail && localProfile.email.toLowerCase() === realEmail.toLowerCase()
        ? localProfile
        : !localProfile.email && localProfile.onboardingStatus === "approved"
          ? localProfile
          : savedFallback && (!savedFallback.email || savedFallback.email.toLowerCase() === realEmail.toLowerCase())
            ? savedFallback
            : null);

    const dbLine =
      backendProfile?.idLine || backendProfile?.id_line || backendProfile?.lineId || "";
    const dbPhone = backendProfile?.contact || backendProfile?.phone || "";
    const dbAddress = backendProfile?.address || "";
    const dbSelectedGo = lineGroupToSelectedGo(
      backendProfile?.lineGroup || backendProfile?.line_group || backendProfile?.selectedGo
    );
    const dbApprovalStatus =
      backendProfile?.approvalStatus || backendProfile?.approval_status;
    const dbApprovalRejectReason =
      backendProfile?.approvalRejectReason ?? backendProfile?.approval_reject_reason ?? null;

    const onboardedInDb = Boolean(
      backendProfile?.isOnboarded ||
        backendProfile?.is_onboarded ||
        backendProfile?.hasOnboarded ||
        backendProfile?.has_onboarded ||
        backendProfile?.hasCompletedOnboarding ||
        backendProfile?.has_completed_onboarding ||
        backendProfile?.onboarded ||
        backendProfile?.onboardingCompleted ||
        backendProfile?.onboarding_completed ||
        backendProfile?.onboardedAt ||
        backendProfile?.onboarded_at ||
        backendProfile?.onboardingCompletedAt ||
        backendProfile?.onboarding_completed_at ||
        dbLine ||
        backendProfile?.onboardingStatus?.toLowerCase() === "approved" ||
        backendProfile?.onboarding_status?.toLowerCase() === "approved" ||
        cachedAccount?.onboardingStatus === "approved"
    );

    const resolvedName =
      backendProfile?.name ||
      (cachedAccount?.onboardingStatus === "approved" && cachedAccount.name
        ? cachedAccount.name
        : "") ||
      sessionData?.user?.name ||
      cachedAccount?.name ||
      "";

    return {
      ...INITIAL_BUYER_PROFILE,
      name: resolvedName,
      email: realEmail,
      phone: dbPhone || cachedAccount?.phone || "",
      lineId: dbLine || cachedAccount?.lineId || "",
      lineDn:
        backendProfile?.lineDn ||
        cachedAccount?.lineDn ||
        resolvedName,
      address: dbAddress || cachedAccount?.address || "",
      image:
        backendProfile?.image ||
        sessionData?.user?.image ||
        cachedAccount?.image ||
        "",
      selectedGo:
        dbSelectedGo ||
        savedGoForEmail ||
        cachedAccount?.selectedGo ||
        "GO 1",
      onboardingStatus: onboardedInDb ? "approved" : "not_submitted",
      approvalStatus: dbApprovalStatus || "PENDING",
      approvalRejectReason: dbApprovalRejectReason,
      isDemoAccount: false,
    };
  }, [localProfile, sessionData, backendProfile]);

  const isLoggedIn = !isSigningOut && (hasBackendSession || isLocalLoggedIn);
  const isAuthLoading =
    !isSigningOut && (isSessionPending || (hasBackendSession && isProfilePending));

  const [orders] = React.useState<Order[]>([]);
  const [taxBills] = React.useState<TaxBill[]>([]);
  const [paymentRecords] = React.useState<PaymentRecord[]>([]);
  const [shipments] = React.useState<ShipmentTracking[]>([]);

  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(null);
  const [selectedTaxBillId, setSelectedTaxBillId] = React.useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = React.useState<boolean>(false);
  const [isOrderDetailModalOpen, setIsOrderDetailModalOpen] = React.useState<boolean>(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isLoggedIn) return;
    localStorage.setItem("ceciz_buyer_profile", JSON.stringify(profile));
    if (profile.onboardingStatus === "approved") {
      saveProfileForEmail(profile);
    }
    if (profile.email && profile.selectedGo) {
      localStorage.setItem(`ceciz_go_${profile.email}`, profile.selectedGo);
    }
  }, [profile, isLoggedIn]);

  React.useEffect(() => {
    localStorage.setItem("ceciz_logged_in", String(isLocalLoggedIn));
  }, [isLocalLoggedIn]);

  const showToast = React.useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const loginAsDemo = React.useCallback(() => {
    sessionStorage.removeItem("ceciz_signed_out");
    setIsSigningOut(false);
    setIsLocalLoggedIn(true);
    showToast("Berhasil masuk ke portal buyer.");
  }, [showToast]);

  const logout = React.useCallback(() => {
    // Simpan profil yang sudah approved sebelum menghapus sesi aktif
    if (profile.onboardingStatus === "approved") {
      saveProfileForEmail(profile);
    }

    // Matikan sesi aktif secara sinkron agar router langsung kembali ke Landing Page (/login)
    // tanpa pernah lompat ke /onboarding
    sessionStorage.setItem("ceciz_signed_out", "true");
    setIsSigningOut(true);
    setIsLocalLoggedIn(false);
    localStorage.removeItem("ceciz_logged_in");
    localStorage.removeItem("ceciz_oauth_pending");
    localStorage.removeItem("ceciz_buyer_profile");

    void queryClient.cancelQueries();
    queryClient.setQueryData(buyerQueryKeys.session, null);
    queryClient.setQueryData(buyerQueryKeys.profile, null);

    signOutMutation.mutate(undefined, {
      onSettled: () => {
        queryClient.clear();
      },
    });

    showToast("Anda telah keluar dari akun.");
  }, [profile, queryClient, signOutMutation, showToast]);

  const submitOnboarding = React.useCallback(
    async (data: {
      lineDn: string;
      lineId: string;
      phone?: string;
      address?: string;
      selectedGo: "GO 1" | "GO 2";
    }) => {
      sessionStorage.removeItem("ceciz_signed_out");
      setIsSigningOut(false);

      const currentEmail = backendProfile?.email || sessionData?.user?.email || profile.email || "";
      if (currentEmail) {
        localStorage.setItem(`ceciz_go_${currentEmail}`, data.selectedGo);
      }

      const nextProfile: BuyerProfile = {
        ...profile,
        email: currentEmail,
        name: data.lineDn,
        lineDn: data.lineDn,
        lineId: data.lineId,
        phone: data.phone ?? profile.phone,
        address: data.address ?? profile.address,
        selectedGo: data.selectedGo,
        onboardingStatus: "approved",
        isDemoAccount: false,
      };

      setIsLocalLoggedIn(true);
      setProfile(nextProfile);
      saveProfileForEmail(nextProfile);

      if (hasBackendSession) {
        try {
          await updateProfileMutation.mutateAsync({
            name: data.lineDn,
            idLine: data.lineId,
            lineGroup: selectedGoToLineGroup(data.selectedGo),
            contact: data.phone || null,
            address: data.address || null,
          });
          await completeOnboardingMutation.mutateAsync();
        } catch {
          // Tetap lanjutkan jika field opsional diabaikan server
        }
      }

      showToast("Pendaftaran akun buyer berhasil disimpan!");
    },
    [
      backendProfile,
      sessionData,
      profile,
      hasBackendSession,
      updateProfileMutation,
      completeOnboardingMutation,
      showToast,
    ]
  );

  const adminApproveOnboarding = React.useCallback(() => {
    sessionStorage.removeItem("ceciz_signed_out");
    setIsSigningOut(false);
    setIsLocalLoggedIn(true);
    setProfile((prev) => {
      const updated: BuyerProfile = { ...prev, onboardingStatus: "approved" };
      saveProfileForEmail(updated);
      return updated;
    });
    if (hasBackendSession) {
      completeOnboardingMutation.mutate();
    }
    showToast("Akun berhasil diaktifkan!");
  }, [hasBackendSession, completeOnboardingMutation, showToast]);

  const openUploadModal = React.useCallback((taxBillId?: string) => {
    if (taxBillId) {
      setSelectedTaxBillId(taxBillId);
    }
    setIsUploadModalOpen(true);
  }, []);

  const closeUploadModal = React.useCallback(() => {
    setIsUploadModalOpen(false);
  }, []);

  const openOrderDetailModal = React.useCallback((orderId: string) => {
    setSelectedOrderId(orderId);
    setIsOrderDetailModalOpen(true);
  }, []);

  const closeOrderDetailModal = React.useCallback(() => {
    setIsOrderDetailModalOpen(false);
  }, []);

  const submitTaxPaymentProof = React.useCallback(() => {
    closeUploadModal();
    showToast("Bukti pembayaran berhasil diunggah! Menunggu verifikasi admin.");
    return {
      success: true,
      message: "Bukti pembayaran berhasil diunggah.",
    };
  }, [closeUploadModal, showToast]);

  const updateProfile = React.useCallback(
    (updated: Partial<BuyerProfile>) => {
      setProfile((prev) => {
        const next: BuyerProfile = { ...prev, ...updated };
        if (next.onboardingStatus === "approved") {
          saveProfileForEmail(next);
        }
        return next;
      });

      if (hasBackendSession) {
        updateProfileMutation.mutate(
          {
            name: updated.name,
            contact: updated.phone !== undefined ? updated.phone || null : undefined,
            idLine: updated.lineId !== undefined ? updated.lineId || null : undefined,
            lineGroup: selectedGoToLineGroup(updated.selectedGo),
            address: updated.address !== undefined ? updated.address || null : undefined,
          },
          {
            onSuccess: () => {
              showToast("Profil berhasil diperbarui ke database.");
            },
            onError: (err) => {
              showToast(err.message || "Gagal memperbarui profil ke server.");
            },
          }
        );
      } else {
        showToast("Profil berhasil diperbarui.");
      }
    },
    [hasBackendSession, updateProfileMutation, showToast]
  );

  const value = React.useMemo(
    () => ({
      profile,
      hasBackendSession,
      isLoggedIn,
      isAuthLoading,
      orders,
      taxBills,
      paymentRecords,
      shipments,
      selectedOrderId,
      selectedTaxBillId,
      isUploadModalOpen,
      isOrderDetailModalOpen,
      toastMessage,
      loginAsDemo,
      logout,
      submitOnboarding,
      adminApproveOnboarding,
      setSelectedOrderId,
      setSelectedTaxBillId,
      openUploadModal,
      closeUploadModal,
      openOrderDetailModal,
      closeOrderDetailModal,
      submitTaxPaymentProof,
      updateProfile,
      showToast,
    }),
    [
      profile,
      hasBackendSession,
      isLoggedIn,
      isAuthLoading,
      orders,
      taxBills,
      paymentRecords,
      shipments,
      selectedOrderId,
      selectedTaxBillId,
      isUploadModalOpen,
      isOrderDetailModalOpen,
      toastMessage,
      loginAsDemo,
      logout,
      submitOnboarding,
      adminApproveOnboarding,
      openUploadModal,
      closeUploadModal,
      openOrderDetailModal,
      closeOrderDetailModal,
      submitTaxPaymentProof,
      updateProfile,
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
