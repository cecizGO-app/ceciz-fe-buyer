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

export type OnboardingStatus =
  | "not_submitted"
  | "pending_approval"
  | "approved"
  | "rejected";
export type ApprovalStatus = "UNSUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";
export type LineGroupEnum = "GO_1" | "GO_2";

export interface BuyerProfile {
  name: string;
  email: string;
  phone: string;
  lineDn: string;
  lineId: string;
  address?: string;
  image?: string;
  selectedGo: "GO 1" | "GO 2";
  onboardingStatus: OnboardingStatus;
  approvalStatus?: ApprovalStatus;
  approvalRejectReason?: string | null;
  isDemoAccount: boolean;
}

export interface OrderItem {
  name: string;
  qty: number;
  variant?: string;
  price: number;
}

export interface TimelineStep {
  title: string;
  date?: string;
  completed: boolean;
  current?: boolean;
}

export interface Order {
  id: string; // e.g., 'CH-025'
  country: "China" | "Korea" | "Japan";
  countryCode: "CH" | "KR" | "JP";
  title: string;
  itemsCount: number;
  totalPrice: number;
  orderDate: string;
  invoiceNo: string;
  status: "Ordered" | "OTW Indo" | "Arrived Warehouse" | "Completed";
  paymentStatus: "Paid" | "Pending" | "Unpaid";
  trackingNo?: string;
  items: OrderItem[];
  timeline: TimelineStep[];
  imagePlaceholder?: string;
}

export interface TaxBill {
  id: string;
  orderId: string;
  orderTitle: string;
  countryCode: "CH" | "KR" | "JP";
  amount: number;
  deadline: string;
  status: "Unpaid" | "Pending Verification" | "Paid" | "Rejected";
  proofImage?: string;
  paymentMethod?: string;
  submittedAt?: string;
}

export interface PaymentRecord {
  id: string;
  date: string;
  orderId: string;
  description: string;
  method: string;
  amount: number;
  status: "Approved" | "Pending Verification" | "Rejected";
  proofUrl?: string;
}

export interface TrackingCheckpoint {
  title: string;
  location: string;
  timestamp: string;
  isCompleted: boolean;
  current?: boolean;
}

export interface ShipmentTracking {
  orderId: string;
  orderTitle: string;
  resiNo: string;
  courier: string;
  origin: string;
  destination: string;
  currentStatus: string;
  lastUpdate: string;
  estimatedArrival?: string;
  checkpoints: TrackingCheckpoint[];
}
