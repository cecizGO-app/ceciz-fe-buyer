import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { INITIAL_BUYER_PROFILE } from "@/data/demo-data";
import {
  buyerQueryKeys,
  flattenBuyerProfile,
  useAuthSessionQuery,
  useBuyerProfileQuery,
  useCompleteOnboardingMutation,
  useSignOutMutation,
  useUpdateBuyerProfileMutation,
} from "@/hooks/use-buyer-queries";
import type {
  ApprovalStatus,
  BuyerProfile,
  OnboardingStatus,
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
  if (!lg) return undefined;
  const norm = lg.trim().toUpperCase().replace(/\s+/g, "_");
  if (norm === "GO_2" || norm === "GO2") return "GO 2";
  if (norm === "GO_1" || norm === "GO1") return "GO 1";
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
    approvalStatus: raw.approvalStatus,
    approvalRejectReason: raw.approvalRejectReason ?? null,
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
  if (!profileToSave.email) return;
  try {
    const map = readProfilesByEmail();
    map[profileToSave.email.toLowerCase()] = profileToSave;
    localStorage.setItem(PROFILES_BY_EMAIL_KEY, JSON.stringify(map));
    if (profileToSave.onboardingStatus === "approved") {
      localStorage.setItem(SAVED_ONBOARDING_KEY, JSON.stringify(profileToSave));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function welcomeStorageKey(email?: string): string {
  return email ? `ceciz_awaiting_welcome_${email.toLowerCase()}` : "";
}

interface BuyerContextType {
  profile: BuyerProfile;
  hasBackendSession: boolean;
  isLoggedIn: boolean;
  isAuthLoading: boolean;
  needsWelcome: boolean;
  dismissWelcome: () => void;
  refetchProfile: () => Promise<void>;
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
  }) => Promise<ApprovalStatus>;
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
  updateProfile: (updated: Partial<BuyerProfile>) => Promise<void>;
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

  const {
    data: backendProfile,
    isPending: isProfilePending,
    refetch: refetchBackendProfile,
  } = useBuyerProfileQuery(hasBackendSession);

  const updateProfileMutation = useUpdateBuyerProfileMutation();
  const completeOnboardingMutation = useCompleteOnboardingMutation();
  const signOutMutation = useSignOutMutation();

  const [localProfile, setProfile] = React.useState<BuyerProfile>(() => {
    const saved = localStorage.getItem("ceciz_buyer_profile");
    if (saved) {
      try {
        return sanitizeStoredProfile(JSON.parse(saved) as Partial<BuyerProfile>);
      } catch {
        return INITIAL_BUYER_PROFILE;
      }
    }
    return INITIAL_BUYER_PROFILE;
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

  const [welcomeDismissedFor, setWelcomeDismissedFor] = React.useState<string>("");

  // Gabungkan data profil dari ceciz-backend (prioritas utama) + fallback cache milik email yang sama
  const profile = React.useMemo<BuyerProfile>(() => {
    const realEmail =
      backendProfile?.email || sessionData?.user?.email || localProfile.email || "";

    const knownByEmail = realEmail
      ? readProfilesByEmail()[realEmail.toLowerCase()]
      : undefined;

    const savedGoForEmail = realEmail
      ? (localStorage.getItem(`ceciz_go_${realEmail}`) as "GO 1" | "GO 2" | null)
      : null;

    if (!sessionData?.user && !backendProfile) {
      return {
        ...(knownByEmail || localProfile),
        email: realEmail || localProfile.email,
        selectedGo: savedGoForEmail || localProfile.selectedGo || "GO 1",
      };
    }

    // Hanya gunakan cache lokal jika email-nya persis sama dengan sesi aktif
    const matchingLocal =
      localProfile.email &&
        realEmail &&
        localProfile.email.toLowerCase() === realEmail.toLowerCase()
        ? localProfile
        : null;

    const cachedAccount = matchingLocal || knownByEmail || null;

    const dbLine =
      backendProfile?.idLine || backendProfile?.id_line || backendProfile?.lineId || "";
    const dbPhone = backendProfile?.contact || backendProfile?.phone || "";
    const dbAddress = backendProfile?.address || "";
    const dbSelectedGo = lineGroupToSelectedGo(
      backendProfile?.lineGroup || backendProfile?.line_group || backendProfile?.selectedGo
    );

    const rawApproval = (
      backendProfile?.approvalStatus ||
      backendProfile?.approval_status ||
      ""
    ).toUpperCase();

    const dbApprovalRejectReason =
      backendProfile?.approvalRejectReason ?? backendProfile?.approval_reject_reason ?? null;

    const hasSubmittedDataInDb = Boolean(
      dbLine ||
      backendProfile?.approvalSubmittedAt ||
      backendProfile?.approval_submitted_at ||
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
      backendProfile?.onboarding_completed_at
    );

    let resolvedApprovalStatus: ApprovalStatus;
    let resolvedOnboardingStatus: OnboardingStatus;

    if (rawApproval === "APPROVED") {
      resolvedApprovalStatus = "APPROVED";
      resolvedOnboardingStatus = "approved";
    } else if (rawApproval === "REJECTED") {
      resolvedApprovalStatus = "REJECTED";
      resolvedOnboardingStatus = "rejected";
    } else if (rawApproval === "UNSUBMITTED") {
      resolvedApprovalStatus = "UNSUBMITTED";
      resolvedOnboardingStatus = "not_submitted";
    } else if (rawApproval === "PENDING") {
      // Jika akun baru default DB = PENDING namun belum isi ID LINE / belum submit onboarding,
      // arahkan ke form registrasi dulu agar tidak terjebak di layar tunggu dengan data kosong.
      if (hasSubmittedDataInDb || cachedAccount?.onboardingStatus === "pending_approval") {
        resolvedApprovalStatus = "PENDING";
        resolvedOnboardingStatus = "pending_approval";
      } else {
        resolvedApprovalStatus = "UNSUBMITTED";
        resolvedOnboardingStatus = "not_submitted";
      }
    } else {
      // Fallback jika backend tidak mengirim approvalStatus sama sekali
      if (hasSubmittedDataInDb) {
        resolvedApprovalStatus = "APPROVED";
        resolvedOnboardingStatus = "approved";
      } else {
        resolvedApprovalStatus = "UNSUBMITTED";
        resolvedOnboardingStatus = "not_submitted";
      }
    }

    // Prioritaskan data database (backendProfile.name) di atas cache lokal
    const resolvedName =
      backendProfile?.name ||
      cachedAccount?.name ||
      sessionData?.user?.name ||
      "";

    return {
      ...INITIAL_BUYER_PROFILE,
      name: resolvedName,
      email: realEmail,
      phone: dbPhone || cachedAccount?.phone || "",
      lineId: dbLine || cachedAccount?.lineId || "",
      lineDn: backendProfile?.lineDn || backendProfile?.name || cachedAccount?.lineDn || resolvedName,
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
      onboardingStatus: resolvedOnboardingStatus,
      approvalStatus: resolvedApprovalStatus,
      approvalRejectReason: dbApprovalRejectReason,
      isDemoAccount: false,
    };
  }, [localProfile, sessionData, backendProfile]);

  // Tandai bahwa buyer pernah berada di status PENDING agar layar sambutan tampil sekali saat APPROVED
  React.useEffect(() => {
    if (hasBackendSession && profile.onboardingStatus === "pending_approval" && profile.email) {
      const key = welcomeStorageKey(profile.email);
      if (key) {
        localStorage.setItem(key, "true");
      }
    }
  }, [hasBackendSession, profile.onboardingStatus, profile.email]);

  const needsWelcome = React.useMemo(() => {
    if (profile.onboardingStatus !== "approved" || !profile.email) return false;
    if (welcomeDismissedFor === profile.email.toLowerCase()) return false;
    const key = welcomeStorageKey(profile.email);
    return key ? localStorage.getItem(key) === "true" : false;
  }, [profile.onboardingStatus, profile.email, welcomeDismissedFor]);

  const dismissWelcome = React.useCallback(() => {
    if (profile.email) {
      const key = welcomeStorageKey(profile.email);
      if (key) localStorage.removeItem(key);
      setWelcomeDismissedFor(profile.email.toLowerCase());
    }
  }, [profile.email]);

  const refetchProfile = React.useCallback(async () => {
    await refetchBackendProfile();
  }, [refetchBackendProfile]);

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
    if (!isLoggedIn || !profile.email) return;
    localStorage.setItem("ceciz_buyer_profile", JSON.stringify(profile));
    if (profile.onboardingStatus === "approved") {
      saveProfileForEmail(profile);
    }
    if (profile.selectedGo) {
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
    }, 4500);
  }, []);

  const loginAsDemo = React.useCallback(() => {
    sessionStorage.removeItem("ceciz_signed_out");
    setIsSigningOut(false);
    setIsLocalLoggedIn(true);
    showToast("Berhasil masuk ke portal buyer.");
  }, [showToast]);

  const logout = React.useCallback(() => {
    // Hapus SEMUA cache profil agar data buyer sebelumnya tidak bocor ke akun buyer baru
    setWelcomeDismissedFor("");
    sessionStorage.setItem("ceciz_signed_out", "true");
    setIsSigningOut(true);
    setIsLocalLoggedIn(false);
    setProfile(INITIAL_BUYER_PROFILE);

    localStorage.removeItem("ceciz_logged_in");
    localStorage.removeItem("ceciz_oauth_pending");
    localStorage.removeItem("ceciz_buyer_profile");
    localStorage.removeItem(SAVED_ONBOARDING_KEY);
    localStorage.removeItem(PROFILES_BY_EMAIL_KEY);

    void queryClient.cancelQueries();
    queryClient.setQueryData(buyerQueryKeys.session, null);
    queryClient.setQueryData(buyerQueryKeys.profile, null);

    signOutMutation.mutate(undefined, {
      onSettled: () => {
        queryClient.clear();
      },
    });

    showToast("Anda telah keluar dari akun.");
  }, [queryClient, signOutMutation, showToast]);

  const submitOnboarding = React.useCallback(
    async (data: {
      lineDn: string;
      lineId: string;
      phone?: string;
      address?: string;
      selectedGo: "GO 1" | "GO 2";
    }): Promise<ApprovalStatus> => {
      sessionStorage.removeItem("ceciz_signed_out");
      setIsSigningOut(false);

      const currentEmail = backendProfile?.email || sessionData?.user?.email || profile.email || "";
      const lineGroup = selectedGoToLineGroup(data.selectedGo) || "GO_1";

      if (currentEmail) {
        localStorage.setItem(`ceciz_go_${currentEmail}`, data.selectedGo);
      }

      let serverApprovalStatus: ApprovalStatus = "PENDING";
      let serverRejectReason: string | null = null;

      if (hasBackendSession) {
        // WAJIB kirim lineGroup ("GO_1" | "GO_2") dan JANGAN diam-diam menelan error
        const patchRes = await updateProfileMutation.mutateAsync({
          name: data.lineDn,
          idLine: data.lineId,
          lineGroup,
          contact: data.phone || null,
          address: data.address || null,
        });

        try {
          await completeOnboardingMutation.mutateAsync();
        } catch (err) {
          const afterPatch = flattenBuyerProfile(patchRes);
          const patchStatus = (
            afterPatch.approvalStatus ||
            afterPatch.approval_status ||
            ""
          ).toUpperCase();
          if (patchStatus !== "PENDING" && patchStatus !== "APPROVED") {
            throw err;
          }
        }

        const refreshed = await refetchBackendProfile();
        const latest = refreshed.data || flattenBuyerProfile(patchRes);
        const latestApproval = (
          latest?.approvalStatus ||
          latest?.approval_status ||
          "PENDING"
        ).toUpperCase();

        if (latestApproval === "APPROVED") {
          serverApprovalStatus = "APPROVED";
        } else if (latestApproval === "REJECTED") {
          serverApprovalStatus = "REJECTED";
        } else {
          serverApprovalStatus = "PENDING";
        }
        serverRejectReason =
          latest?.approvalRejectReason ?? latest?.approval_reject_reason ?? null;
      }

      if (currentEmail) {
        const key = welcomeStorageKey(currentEmail);
        if (key) {
          localStorage.setItem(key, "true");
        }
      }

      const finalOnboardingStatus: OnboardingStatus =
        serverApprovalStatus === "APPROVED"
          ? "approved"
          : serverApprovalStatus === "REJECTED"
            ? "rejected"
            : "pending_approval";

      const nextProfile: BuyerProfile = {
        ...profile,
        email: currentEmail,
        name: data.lineDn,
        lineDn: data.lineDn,
        lineId: data.lineId,
        phone: data.phone ?? profile.phone,
        address: data.address ?? profile.address,
        selectedGo: data.selectedGo,
        onboardingStatus: finalOnboardingStatus,
        approvalStatus: serverApprovalStatus,
        approvalRejectReason: serverRejectReason,
        isDemoAccount: false,
      };

      setIsLocalLoggedIn(true);
      setProfile(nextProfile);
      localStorage.setItem("ceciz_buyer_profile", JSON.stringify(nextProfile));
      saveProfileForEmail(nextProfile);

      if (serverApprovalStatus === "APPROVED") {
        showToast("Pendaftaran akun buyer berhasil dan telah disetujui!");
      } else {
        showToast("Pengajuan akun berhasil dikirim! Menunggu persetujuan Admin.");
      }

      return serverApprovalStatus;
    },
    [
      backendProfile,
      sessionData,
      profile,
      hasBackendSession,
      updateProfileMutation,
      completeOnboardingMutation,
      refetchBackendProfile,
      showToast,
    ]
  );

  const adminApproveOnboarding = React.useCallback(() => {
    sessionStorage.removeItem("ceciz_signed_out");
    setIsSigningOut(false);
    setIsLocalLoggedIn(true);
    const updated: BuyerProfile = {
      ...profile,
      onboardingStatus: "approved",
      approvalStatus: "APPROVED",
    };
    setProfile(updated);
    saveProfileForEmail(updated);
    if (hasBackendSession) {
      completeOnboardingMutation.mutate();
    }
    showToast("Akun berhasil diaktifkan!");
  }, [profile, hasBackendSession, completeOnboardingMutation, showToast]);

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
    async (updated: Partial<BuyerProfile>) => {
      const currentEmail =
        updated.email ||
        backendProfile?.email ||
        sessionData?.user?.email ||
        profile.email ||
        "";

      const next: BuyerProfile = {
        ...profile,
        ...updated,
        email: currentEmail,
        isDemoAccount: false,
      };

      if (hasBackendSession) {
        try {
          await updateProfileMutation.mutateAsync({
            name: updated.name,
            contact: updated.phone !== undefined ? updated.phone || null : undefined,
            idLine: updated.lineId !== undefined ? updated.lineId || null : undefined,
            lineGroup: selectedGoToLineGroup(updated.selectedGo),
            address: updated.address !== undefined ? updated.address || null : undefined,
          });
          setProfile(next);
          localStorage.setItem("ceciz_buyer_profile", JSON.stringify(next));
          saveProfileForEmail(next);
          if (currentEmail && next.selectedGo) {
            localStorage.setItem(`ceciz_go_${currentEmail}`, next.selectedGo);
          }
          showToast("Profil berhasil diperbarui ke database.");
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Gagal memperbarui profil ke server.";
          showToast(msg);
          throw err;
        }
      } else {
        setProfile(next);
        localStorage.setItem("ceciz_buyer_profile", JSON.stringify(next));
        saveProfileForEmail(next);
        showToast("Profil berhasil diperbarui.");
      }
    },
    [backendProfile, sessionData, profile, hasBackendSession, updateProfileMutation, showToast]
  );

  const value = React.useMemo(
    () => ({
      profile,
      hasBackendSession,
      isLoggedIn,
      isAuthLoading,
      needsWelcome,
      dismissWelcome,
      refetchProfile,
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
      needsWelcome,
      dismissWelcome,
      refetchProfile,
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
            <span className="flex size-2 shrink-0 rounded-full bg-[#1E6B4A]" />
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
