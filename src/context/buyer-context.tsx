import * as React from "react";
import {
  INITIAL_BUYER_PROFILE,
  INITIAL_ORDERS,
  INITIAL_TAX_BILLS,
  INITIAL_PAYMENT_RECORDS,
  INITIAL_SHIPMENTS,
} from "@/data/demo-data";
import type {
  BuyerProfile,
  Order,
  TaxBill,
  PaymentRecord,
  ShipmentTracking,
} from "@/types";

interface BuyerContextType {
  profile: BuyerProfile;
  isLoggedIn: boolean;
  theme: "light" | "dark";
  language: "id" | "en";
  orders: Order[];
  taxBills: TaxBill[];
  paymentRecords: PaymentRecord[];
  shipments: ShipmentTracking[];
  selectedOrderId: string | null;
  selectedTaxBillId: string | null;
  isUploadModalOpen: boolean;
  isOrderDetailModalOpen: boolean;
  toastMessage: string | null;
  toggleTheme: () => void;
  setTheme: (theme: "light" | "dark") => void;
  setLanguage: (lang: "id" | "en") => void;
  loginAsDemo: () => void;
  logout: () => void;
  submitOnboarding: (data: { lineDn: string; lineId: string; selectedGo: "GO 1" | "GO 2" }) => void;
  adminApproveOnboarding: () => void;
  setSelectedOrderId: (id: string | null) => void;
  setSelectedTaxBillId: (id: string | null) => void;
  openUploadModal: (taxBillId?: string) => void;
  closeUploadModal: () => void;
  openOrderDetailModal: (orderId: string) => void;
  closeOrderDetailModal: () => void;
  submitTaxPaymentProof: (taxBillId: string, method: string, proofUrl: string) => { success: boolean; message: string };
  updateProfile: (updated: Partial<BuyerProfile>) => void;
  showToast: (msg: string) => void;
}

const BuyerContext = React.createContext<BuyerContextType | undefined>(undefined);

export function BuyerProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = React.useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("ceciz_theme");
    return saved === "dark" || saved === "light" ? saved : "light";
  });

  const [language, setLanguage] = React.useState<"id" | "en">(() => {
    const saved = localStorage.getItem("ceciz_lang");
    return saved === "en" || saved === "id" ? saved : "id";
  });

  React.useEffect(() => {
    localStorage.setItem("ceciz_theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  React.useEffect(() => {
    localStorage.setItem("ceciz_lang", language);
  }, [language]);

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const [profile, setProfile] = React.useState<BuyerProfile>(() => {
    const saved = localStorage.getItem("ceciz_buyer_profile");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_BUYER_PROFILE;
      }
    }
    return INITIAL_BUYER_PROFILE;
  });

  const [isLoggedIn, setIsLoggedIn] = React.useState<boolean>(() => {
    const saved = localStorage.getItem("ceciz_logged_in");
    return saved !== null ? saved === "true" : true; // default true for preview
  });

  const [orders] = React.useState<Order[]>(INITIAL_ORDERS);
  const [taxBills, setTaxBills] = React.useState<TaxBill[]>(INITIAL_TAX_BILLS);
  const [paymentRecords, setPaymentRecords] = React.useState<PaymentRecord[]>(INITIAL_PAYMENT_RECORDS);
  const [shipments] = React.useState<ShipmentTracking[]>(INITIAL_SHIPMENTS);

  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>("CH-025");
  const [selectedTaxBillId, setSelectedTaxBillId] = React.useState<string | null>("TAX-CH-025");
  const [isUploadModalOpen, setIsUploadModalOpen] = React.useState<boolean>(false);
  const [isOrderDetailModalOpen, setIsOrderDetailModalOpen] = React.useState<boolean>(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    localStorage.setItem("ceciz_buyer_profile", JSON.stringify(profile));
  }, [profile]);

  React.useEffect(() => {
    localStorage.setItem("ceciz_logged_in", String(isLoggedIn));
  }, [isLoggedIn]);

  const showToast = React.useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const loginAsDemo = React.useCallback(() => {
    setIsLoggedIn(true);
    setProfile(INITIAL_BUYER_PROFILE);
    showToast("Berhasil masuk menggunakan akun demo Naya Azzahra.");
  }, [showToast]);

  const logout = React.useCallback(() => {
    setIsLoggedIn(false);
    showToast("Anda telah keluar dari akun.");
  }, [showToast]);

  const submitOnboarding = React.useCallback(
    (data: { lineDn: string; lineId: string; selectedGo: "GO 1" | "GO 2" }) => {
      setProfile((prev) => ({
        ...prev,
        lineDn: data.lineDn,
        lineId: data.lineId,
        selectedGo: data.selectedGo,
        onboardingStatus: "pending_approval",
      }));
      showToast("Data pengajuan berhasil dikirim! Menunggu persetujuan admin.");
    },
    [showToast]
  );

  const adminApproveOnboarding = React.useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      onboardingStatus: "approved",
    }));
    showToast("Simulasi Admin: Pengajuan akun telah disetujui!");
  }, [showToast]);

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

  const submitTaxPaymentProof = React.useCallback(
    (taxBillId: string, method: string, proofUrl: string) => {
      const targetBill = taxBills.find((b) => b.id === taxBillId);
      if (!targetBill) {
        return { success: false, message: "Tagihan tidak ditemukan." };
      }

      // Update bill to Pending Verification (buyer CANNOT approve payment themselves!)
      const now = new Date().toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB";

      setTaxBills((prev) =>
        prev.map((b) =>
          b.id === taxBillId
            ? {
                ...b,
                status: "Pending Verification",
                paymentMethod: method,
                proofImage: proofUrl,
                submittedAt: now,
              }
            : b
        )
      );

      // Add to payment records
      const newRecord: PaymentRecord = {
        id: `PAY-${Date.now().toString().slice(-4)}`,
        date: now,
        orderId: targetBill.orderId,
        description: `Pelunasan Tax ${targetBill.orderTitle}`,
        method: method,
        amount: targetBill.amount,
        status: "Pending Verification",
        proofUrl,
      };

      setPaymentRecords((prev) => [newRecord, ...prev]);
      closeUploadModal();
      showToast(
        "Bukti pembayaran berhasil diunggah! Status: Pending Verification (menunggu cek admin)."
      );

      return {
        success: true,
        message: "Bukti pembayaran berhasil diunggah. Menunggu verifikasi admin.",
      };
    },
    [taxBills, closeUploadModal, showToast]
  );

  const updateProfile = React.useCallback(
    (updated: Partial<BuyerProfile>) => {
      setProfile((prev) => ({
        ...prev,
        ...updated,
      }));
      showToast("Profil berhasil diperbarui.");
    },
    [showToast]
  );

  const value = React.useMemo(
    () => ({
      profile,
      isLoggedIn,
      theme,
      language,
      orders,
      taxBills,
      paymentRecords,
      shipments,
      selectedOrderId,
      selectedTaxBillId,
      isUploadModalOpen,
      isOrderDetailModalOpen,
      toastMessage,
      toggleTheme,
      setTheme,
      setLanguage,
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
      isLoggedIn,
      theme,
      language,
      orders,
      taxBills,
      paymentRecords,
      shipments,
      selectedOrderId,
      selectedTaxBillId,
      isUploadModalOpen,
      isOrderDetailModalOpen,
      toastMessage,
      toggleTheme,
      setTheme,
      setLanguage,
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
      {/* Toast Feedback Notification */}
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
  if (!context) {
    throw new Error("useBuyer must be used within a BuyerProvider");
  }
  return context;
}
