export type BadgeVariant =
  | "paid"
  | "approved"
  | "pending"
  | "arrived"
  | "otw"
  | "ordered"
  | "unpaid"
  | "rejected"
  | "neutral";

export type RoleType = "OWNER" | "STAFF" | "BUYER";
export type LineGroupType = "GO_1" | "GO_2";
export type ApprovalStatusType = "PENDING" | "APPROVED" | "REJECTED";
export type BackendOrderStatus = "PENDING" | "CONFIRMED" | "CANCELLED";
export type BackendInvoiceStatus =
  | "UNPAID"
  | "AWAITING_VERIFICATION"
  | "PAID"
  | "OVERDUE";
export type BackendTaxStatus = "DRAFT" | "RELEASED" | "PAID" | "OVERDUE";
export type BackendTrackingStatus =
  | "PO"
  | "ON_SELLER_HAND"
  | "ARRIVED_WH_LUAR"
  | "OTW_INA"
  | "ARRIVED_WH_INA"
  | "BISA_DI_CO"
  | "DONE";
export type PaymentMethodType = "BCA" | "QRIS" | "SEABANK" | "SPAY";
export type VerificationStatusType = "PENDING" | "APPROVED" | "REJECTED";

export type OrderStatus =
  | "Open"
  | "Ordered"
  | "On Seller Hand"
  | "Arrived WH Luar"
  | "OTW Indonesia"
  | "Arrived Indonesia"
  | "Bisa di CO"
  | "Completed"
  | "Cancelled";

export type PaymentStatus =
  | "Unpaid"
  | "Pending Verification"
  | "Paid"
  | "Overdue"
  | "Price Pending";

export interface BuyerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  lineId: string;
  lineGroup: LineGroupType | null;
  selectedGo: "GO 1" | "GO 2" | "";
  address: string;
  image: string;
  role: RoleType;
  isOnboarded: boolean;
  approvalStatus: ApprovalStatusType;
  approvalRejectReason: string | null;
  approvalSubmittedAt: string | null;
  approvedAt: string | null;
  createdAt: string | null;
}

export type BillType = "Batch Payment" | "Tax Payment";

export interface BillBreakdownRow {
  label: string;
  value: string;
}

export interface Bill {
  id: string;
  type: BillType;
  batchId?: string;
  batch: string;
  country: string;
  flag: string;
  summary: string;
  available: boolean;
  priceStatus?: "PENDING" | "AVAILABLE";
  rawTotalAmount: number;
  rawPenaltyAmount: number;
  rawAmountDue: number;
  rawTotalPaid: number;
  rawRemainingAmount: number;
  penaltyWaived?: boolean;
  total: string;
  amountDue: string;
  totalPaid: string;
  remainingAmount: string;
  penaltyAmount: string;
  due: string;
  status: PaymentStatus;
  rawStatus: string;
  latestPaymentStatus?: VerificationStatusType | null;
  rejectReason?: string | null;
  showCheckoutReminder?: boolean;
  maxCheckoutDate?: string;
  breakdown: BillBreakdownRow[];
}

export const TRACKING_STAGES: Array<{
  key: BackendTrackingStatus;
  label: string;
  shortLabel: string;
}> = [
  { key: "PO", label: "PO", shortLabel: "PO" },
  { key: "ON_SELLER_HAND", label: "On Seller Hand", shortLabel: "Seller" },
  { key: "ARRIVED_WH_LUAR", label: "Arrived WH Luar", shortLabel: "WH Luar" },
  { key: "OTW_INA", label: "OTW INA", shortLabel: "OTW INA" },
  { key: "ARRIVED_WH_INA", label: "Arrived WH INA", shortLabel: "WH INA" },
  { key: "BISA_DI_CO", label: "Bisa di CO", shortLabel: "Bisa CO" },
  { key: "DONE", label: "Done", shortLabel: "Done" },
];
