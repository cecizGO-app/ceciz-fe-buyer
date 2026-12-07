export type OrderStatus =
  | "Open"
  | "Ordered"
  | "On Seller Hand"
  | "Arrived Warehouse"
  | "OTW Indonesia"
  | "Arrived Indonesia"
  | "Ready"
  | "Completed"
  | "Cancelled";

export type PaymentStatus =
  | "Unpaid"
  | "Pending Verification"
  | "Paid"
  | "Overdue"
  | "Menunggu Harga";

export const orders = [
  {
    id: "jp-010",
    batch: "JP-010",
    country: "Japan",
    flag: "🇯🇵",
    item: "SEVENTEEN — Happy Burstday JP MD",
    date: "01 Oct 2026",
    quantity: 1,
    status: "Ordered" as OrderStatus,
    payment: "Overdue" as PaymentStatus,
    total: "Rp 486.000",
    invoice: "INV-JP010-0726",
    penalty: "Rp 6.000",
    whName: "Tokyo Warehouse Hub",
    resi: ["CECIZ-JP010-01", "CECIZ-JP010-02"],
  },
  {
    id: "ch-025",
    batch: "CH-025",
    country: "China",
    flag: "🇨🇳",
    item: "BOYNEXTDOOR — No Genre Album",
    date: "12 Sep 2026",
    quantity: 2,
    status: "Arrived Warehouse" as OrderStatus,
    payment: "Paid" as PaymentStatus,
    total: "Rp 685.000",
    invoice: "INV-CH025-0926",
    whName: "Guangzhou Baiyun Hub",
    resi: ["CECIZ-CH025-ID"],
  },
  {
    id: "kr-052",
    batch: "KR-052",
    country: "Korea",
    flag: "🇰🇷",
    item: "BOYNEXTDOOR — HOW? Weverse Ver.",
    date: "28 Sep 2026",
    quantity: 2,
    status: "Open" as OrderStatus,
    payment: "Unpaid" as PaymentStatus,
    total: "Rp 560.000",
    invoice: "INV-KR052-0926",
    whName: "Seoul Gangnam Hub",
    resi: [],
  },
  {
    id: "kr-041",
    batch: "KR-041",
    country: "Korea",
    flag: "🇰🇷",
    item: "RIIZE — ODYSSEY Photobook",
    date: "08 Sep 2026",
    quantity: 1,
    status: "Ordered" as OrderStatus,
    payment: "Pending Verification" as PaymentStatus,
    total: "Rp 412.000",
    invoice: "INV-KR041-0926",
    whName: "Seoul Gangnam Hub",
    resi: ["CECIZ-KR041-ID"],
  },
  {
    id: "jp-014",
    batch: "JP-014",
    country: "Japan",
    flag: "🇯🇵",
    item: "aespa — Armageddon Japan MD",
    date: "29 Aug 2026",
    quantity: 3,
    status: "OTW Indonesia" as OrderStatus,
    payment: "Paid" as PaymentStatus,
    total: "Rp 930.000",
    invoice: "INV-JP014-0826",
    whName: "Narita International Hub",
    resi: ["CECIZ-JP-014-ID"],
  },
  {
    id: "th-009",
    batch: "TH-009",
    country: "Thailand",
    flag: "🇹🇭",
    item: "TXT — POP-UP Official MD",
    date: "15 Jul 2026",
    quantity: 1,
    status: "Completed" as OrderStatus,
    payment: "Paid" as PaymentStatus,
    total: "Rp 295.000",
    invoice: "INV-TH009-0726",
    whName: "Bangkok Cargo Hub",
    resi: ["CECIZ-TH009-ID"],
  },
  {
    id: "ina-018",
    batch: "INA-018",
    country: "Indonesia",
    flag: "🇮🇩",
    item: "ENHYPEN — Walk The Line MD",
    date: "22 Jun 2026",
    quantity: 2,
    status: "Completed" as OrderStatus,
    payment: "Paid" as PaymentStatus,
    total: "Rp 540.000",
    invoice: "INV-INA018-0626",
    whName: "Jakarta Sortir Hub",
    resi: ["CECIZ-INA018-ID"],
  },
  {
    id: "kr-036",
    batch: "KR-036",
    country: "Korea",
    flag: "🇰🇷",
    item: "BOYNEXTDOOR — 19.99 Clink Ver.",
    date: "10 Sep 2026",
    quantity: 3,
    status: "Completed" as OrderStatus,
    payment: "Paid" as PaymentStatus,
    total: "Rp 645.000",
    invoice: "INV-KR036-0926",
    whName: "Seoul Gangnam Hub",
    resi: ["CECIZ-KR036-ID"],
  },
  {
    id: "jp-008",
    batch: "JP-008",
    country: "Japan",
    flag: "🇯🇵",
    item: "ZEROBASEONE — Cinema JP Photobook",
    date: "24 Aug 2026",
    quantity: 1,
    status: "Completed" as OrderStatus,
    payment: "Paid" as PaymentStatus,
    total: "Rp 380.000",
    invoice: "INV-JP008-0826",
    whName: "Tokyo Warehouse Hub",
    resi: ["CECIZ-JP008-ID"],
  },
  {
    id: "ch-019",
    batch: "CH-019",
    country: "China",
    flag: "🇨🇳",
    item: "NCT DREAM — ISTJ Star River POB",
    date: "05 Jul 2026",
    quantity: 2,
    status: "Completed" as OrderStatus,
    payment: "Paid" as PaymentStatus,
    total: "Rp 520.000",
    invoice: "INV-CH019-0726",
    whName: "Guangzhou Baiyun Hub",
    resi: ["CECIZ-CH019-ID"],
  },
];

export const invoices = [
  {
    id: "INV-KR041-0926",
    batch: "KR-041",
    country: "Korea",
    total: "Rp 412.000",
    due: "20 Sep 2026",
    status: "Pending Verification" as PaymentStatus,
    item: "RIIZE — ODYSSEY Photobook",
    quantity: 1,
    price: "Rp 375.000",
    fees: "Rp 37.000",
  },
  {
    id: "INV-CH025-0926",
    batch: "CH-025",
    country: "China",
    total: "Rp 685.000",
    due: "18 Sep 2026",
    status: "Paid" as PaymentStatus,
    item: "BOYNEXTDOOR — No Genre Album",
    quantity: 2,
    price: "Rp 620.000",
    fees: "Rp 65.000",
  },
  {
    id: "INV-JP014-0826",
    batch: "JP-014",
    country: "Japan",
    total: "Rp 930.000",
    due: "03 Sep 2026",
    status: "Paid" as PaymentStatus,
    item: "aespa — Armageddon Japan MD",
    quantity: 3,
    price: "Rp 840.000",
    fees: "Rp 90.000",
  },
];

export const taxes = [
  {
    id: "TAX-CH025-0926",
    batch: "CH-025",
    releaseName: "TAGIHAN TAX 22",
    releasePeriod: "September 2026",
    totalPc: 2,
    tax: "Rp 86.000",
    nonPc: "Rp 0",
    total: "Rp 86.000",
    due: "24 Sep 2026",
    status: "Unpaid" as PaymentStatus,
    maxCheckoutDate: "23 Nov 2026",
    breakdownList: [
      {
        item: "BOYNEXTDOOR — No Genre Album",
        country: "China (CH-025)",
        qty: 2,
        rate: "Rp 43.000 / pc",
        subtotal: "Rp 86.000",
      },
    ],
  },
  {
    id: "TAX-JP014-0826",
    batch: "JP-014",
    releaseName: "TAGIHAN TAX 21",
    releasePeriod: "Agustus 2026",
    totalPc: 3,
    tax: "Rp 115.000",
    nonPc: "Rp 20.000",
    total: "Rp 135.000",
    due: "10 Sep 2026",
    status: "Paid" as PaymentStatus,
    maxCheckoutDate: "09 Nov 2026",
    breakdownList: [
      {
        item: "aespa — Armageddon Japan MD",
        country: "Japan (JP-014)",
        qty: 3,
        rate: "Rp 38.333 / pc (PC) + Rp 20.000 (Non-PC)",
        subtotal: "Rp 135.000",
      },
    ],
  },
];

export type BillType = "Batch Payment" | "Tax Payment";
export type Bill = {
  id: string;
  type: BillType;
  batch: string;
  country: string;
  flag: string;
  summary: string;
  total: string;
  amountDueNumber?: number;
  remainingAmount?: string;
  remainingAmountNumber?: number;
  penaltyAmount?: string;
  penaltyAmountNumber?: number;
  penaltyWaived?: boolean;
  available?: boolean;
  priceStatus?: "PENDING" | "AVAILABLE";
  due: string;
  status: PaymentStatus;
  breakdown: { label: string; value: string }[];
};

const billDetails: Bill[] = [
  {
    id: "INV-JP010-0726",
    type: "Batch Payment",
    batch: "JP-010",
    country: "Japan",
    flag: "🇯🇵",
    summary: "SEVENTEEN — Happy Burstday JP MD",
    total: "Rp 486.000",
    due: "09 Oct 2026",
    status: "Overdue",
    breakdown: [
      { label: "Item", value: "SEVENTEEN — Happy Burstday JP MD" },
      { label: "Quantity", value: "1" },
      { label: "Item price", value: "Rp 440.000" },
      { label: "Fees", value: "Rp 40.000" },
      { label: "Denda keterlambatan (3 hari × Rp 2.000)", value: "Rp 6.000" },
    ],
  },
  {
    id: "INV-KR052-0926",
    type: "Batch Payment",
    batch: "KR-052",
    country: "Korea",
    flag: "🇰🇷",
    summary: "BOYNEXTDOOR — HOW? Weverse Ver.",
    total: "Rp 560.000",
    due: "05 Oct 2026",
    status: "Unpaid",
    breakdown: [
      { label: "Item", value: "BOYNEXTDOOR — HOW? Weverse Ver." },
      { label: "Quantity", value: "2" },
      { label: "Item price", value: "Rp 510.000" },
      { label: "Fees", value: "Rp 50.000" },
    ],
  },
  {
    id: "TAX-CH025-0926",
    type: "Tax Payment",
    batch: "CH-025",
    country: "China",
    flag: "🇨🇳",
    summary: "Tax bill for batch CH-025",
    total: "Rp 86.000",
    due: "24 Sep 2026",
    status: "Unpaid",
    breakdown: [
      { label: "Photocard quantity", value: "2 PC" },
      { label: "Tax amount", value: "Rp 86.000" },
      { label: "Non-PC amount", value: "Rp 0" },
    ],
  },
  {
    id: "INV-KR041-0926",
    type: "Batch Payment",
    batch: "KR-041",
    country: "Korea",
    flag: "🇰🇷",
    summary: "RIIZE — ODYSSEY Photobook",
    total: "Rp 412.000",
    due: "20 Sep 2026",
    status: "Pending Verification",
    breakdown: [
      { label: "Item", value: "RIIZE — ODYSSEY Photobook" },
      { label: "Quantity", value: "1" },
      { label: "Item price", value: "Rp 375.000" },
      { label: "Fees", value: "Rp 37.000" },
    ],
  },
  {
    id: "TAX-JP014-0826",
    type: "Tax Payment",
    batch: "JP-014",
    country: "Japan",
    flag: "🇯🇵",
    summary: "Tax bill for batch JP-014",
    total: "Rp 135.000",
    due: "10 Sep 2026",
    status: "Paid",
    breakdown: [
      { label: "Photocard quantity", value: "3 PC" },
      { label: "Tax amount", value: "Rp 115.000" },
      { label: "Non-PC amount", value: "Rp 20.000" },
    ],
  },
  {
    id: "INV-CH025-0926",
    type: "Batch Payment",
    batch: "CH-025",
    country: "China",
    flag: "🇨🇳",
    summary: "BOYNEXTDOOR — No Genre Album",
    total: "Rp 685.000",
    due: "18 Sep 2026",
    status: "Paid",
    breakdown: [
      { label: "Item", value: "BOYNEXTDOOR — No Genre Album" },
      { label: "Quantity", value: "2" },
      { label: "Item price", value: "Rp 620.000" },
      { label: "Fees", value: "Rp 65.000" },
    ],
  },
  {
    id: "INV-JP014-0826",
    type: "Batch Payment",
    batch: "JP-014",
    country: "Japan",
    flag: "🇯🇵",
    summary: "aespa — Armageddon Japan MD",
    total: "Rp 930.000",
    due: "03 Sep 2026",
    status: "Paid",
    breakdown: [
      { label: "Item", value: "aespa — Armageddon Japan MD" },
      { label: "Quantity", value: "3" },
      { label: "Item price", value: "Rp 840.000" },
      { label: "Fees", value: "Rp 90.000" },
    ],
  },
  {
    id: "INV-TH009-0726",
    type: "Batch Payment",
    batch: "TH-009",
    country: "Thailand",
    flag: "🇹🇭",
    summary: "TXT — POP-UP Official MD",
    total: "Rp 295.000",
    due: "25 Jul 2026",
    status: "Paid",
    breakdown: [
      { label: "Item", value: "TXT — POP-UP Official MD" },
      { label: "Quantity", value: "1" },
      { label: "Item price", value: "Rp 270.000" },
      { label: "Fees", value: "Rp 25.000" },
    ],
  },
];

export const bills: Bill[] = [
  ...orders.map((order) => {
    const details = billDetails.find((b) => b.id === order.invoice);
    return {
      id: order.invoice,
      type: "Batch Payment" as const,
      batch: order.batch,
      country: order.country,
      flag: order.flag,
      summary: order.item,
      total: order.total,
      due: details?.due ?? "28 Jun 2026",
      status: order.payment,
      breakdown: details?.breakdown ?? [
        { label: "Item", value: order.item },
        { label: "Quantity", value: String(order.quantity) },
        { label: "Batch total", value: order.total },
      ],
    };
  }),
  ...taxes.map((tax) => {
    const order = orders.find((o) => o.batch === tax.batch);
    return {
      id: tax.id,
      type: "Tax Payment" as const,
      batch: tax.batch,
      country: order?.country ?? "",
      flag: order?.flag ?? "",
      summary: `Tax bill for batch ${tax.batch}`,
      total: tax.total,
      due: tax.due,
      status: tax.status,
      breakdown: [
        { label: "Photocard quantity", value: `${tax.totalPc} PC` },
        { label: "Tax amount", value: tax.tax },
        { label: "Non-PC amount", value: tax.nonPc },
      ],
    };
  }),
];

export const paymentHistory = [
  {
    date: "18 Sep 2026",
    type: "Batch Payment",
    batch: "CH-025",
    amount: "Rp 685.000",
    method: "BCA",
    status: "Approved",
  },
  {
    date: "15 Sep 2026",
    type: "Batch Payment",
    batch: "KR-041",
    amount: "Rp 412.000",
    method: "QRIS",
    status: "Pending",
  },
  {
    date: "30 Aug 2026",
    type: "Batch Payment",
    batch: "JP-014",
    amount: "Rp 930.000",
    method: "BCA",
    status: "Approved",
  },
  {
    date: "27 Aug 2026",
    type: "Tax Payment",
    batch: "JP-014",
    amount: "Rp 135.000",
    method: "SeaBank",
    status: "Approved",
  },
  {
    date: "18 Jul 2026",
    type: "Batch Payment",
    batch: "TH-009",
    amount: "Rp 295.000",
    method: "ShopeePay",
    status: "Approved",
  },
];

export const notifications = [
  {
    id: "notif-1",
    title: "Tagihan terlambat 3 hari",
    detail: "INV-JP010-0726 belum dibayar. Denda Rp 2.000/hari berlaku — total denda saat ini Rp 6.000.",
    time: "1 hour ago",
    type: "late",
    unread: true,
  },
  {
    id: "notif-2",
    title: "Invoice CH-025 is ready",
    detail: "Your invoice is available to review.",
    time: "10 min ago",
    type: "invoice",
    unread: true,
  },
  {
    id: "notif-3",
    title: "Package arrived in Indonesia",
    detail: "Batch JP-014 has reached Indonesia.",
    time: "2 hours ago",
    type: "tracking",
    unread: true,
  },
  {
    id: "notif-4",
    title: "Payment approved",
    detail: "Your payment for JP-014 has been approved.",
    time: "Yesterday",
    type: "payment",
    unread: false,
  },
  {
    id: "notif-5",
    title: "Tax invoice available",
    detail: "Tax invoice for batch CH-025 is ready.",
    time: "16 Sep 2026",
    type: "tax",
    unread: false,
  },
];

// 7 Tahap Tracking sesuai enum TrackingStatus pada ceciz-backend:
// PO -> ON_SELLER_HAND -> ARRIVED_WH_LUAR -> OTW_INA -> ARRIVED_WH_INA -> BISA_DI_CO -> DONE
export const trackingStages = [
  "PO",
  "On Seller Hand",
  "WH Luar",
  "OTW INA",
  "WH INA",
  "Bisa di-CO",
  "Done",
];

