import type {
  BuyerProfile,
  Order,
  TaxBill,
  PaymentRecord,
  ShipmentTracking,
} from "@/types";

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export const INITIAL_BUYER_PROFILE: BuyerProfile = {
  name: "Naya Azzahra",
  email: "naya.demo@gmail.com",
  phone: "0812-3456-7890",
  lineDn: "Naya A.",
  lineId: "naya_kpop",
  selectedGo: "GO 1",
  onboardingStatus: "approved", // default demo buyer has approved account
  isDemoAccount: true,
};

export const INITIAL_ORDERS: Order[] = [
  {
    id: "CH-025",
    country: "China",
    countryCode: "CH",
    title: "BOYNEXTDOOR — No Genre Album",
    itemsCount: 2,
    totalPrice: 685000,
    orderDate: "14 Sep 2026",
    invoiceNo: "INV/20260914/CH-025",
    status: "OTW Indo",
    paymentStatus: "Paid",
    trackingNo: "CECIZ-CH-025-ID",
    items: [
      {
        name: "BOYNEXTDOOR 3rd EP [No Genre] Standard Ver.",
        qty: 1,
        variant: "Woonhak Ver. (Incl. POB Photocard)",
        price: 345000,
      },
      {
        name: "BOYNEXTDOOR 3rd EP [No Genre] Weverse Albums Ver.",
        qty: 1,
        variant: "Full Set (POB Holo PC)",
        price: 340000,
      },
    ],
    timeline: [
      { title: "Pesanan Dikonfirmasi", date: "14 Sep 2026", completed: true },
      { title: "Pembelian Wholesaler Berhasil", date: "16 Sep 2026", completed: true },
      { title: "Tiba di Warehouse Guangzhou", date: "20 Sep 2026", completed: true },
      { title: "OTW Flight ke Indonesia", date: "23 Sep 2026", completed: true, current: true },
      { title: "Tiba di Warehouse Jakarta & Bea Cukai", completed: false },
      { title: "Pengiriman Lokal ke Rumah Buyer", completed: false },
    ],
  },
  {
    id: "KR-041",
    country: "Korea",
    countryCode: "KR",
    title: "RIIZE — ODYSSEY Photobook",
    itemsCount: 1,
    totalPrice: 412000,
    orderDate: "19 Sep 2026",
    invoiceNo: "INV/20260919/KR-041",
    status: "Ordered",
    paymentStatus: "Paid",
    trackingNo: "CECIZ-KR-041-ID",
    items: [
      {
        name: "RIIZE 1st Photobook [ODYSSEY: RISE]",
        qty: 1,
        variant: "First Press Limited (with Special Poster & PC Set)",
        price: 412000,
      },
    ],
    timeline: [
      { title: "Pesanan Dikonfirmasi", date: "19 Sep 2026", completed: true },
      { title: "Pembelian Wholesaler Berhasil", date: "21 Sep 2026", completed: true, current: true },
      { title: "Tiba di Warehouse Seoul", completed: false },
      { title: "OTW Pengiriman ke Indonesia", completed: false },
      { title: "Tiba di Warehouse Jakarta", completed: false },
      { title: "Pengiriman Lokal ke Rumah Buyer", completed: false },
    ],
  },
  {
    id: "JP-014",
    country: "Japan",
    countryCode: "JP",
    title: "aespa — Armageddon Japan MD",
    itemsCount: 1,
    totalPrice: 930000,
    orderDate: "02 Sep 2026",
    invoiceNo: "INV/20260902/JP-014",
    status: "Arrived Warehouse",
    paymentStatus: "Paid",
    trackingNo: "CECIZ-JP-014-ID",
    items: [
      {
        name: "aespa LIVE TOUR 2024 - SYNK: PARALLEL LINE Japan Official MD",
        qty: 1,
        variant: "Winter Uniform Acrylic Stand + Random Photocard Pack",
        price: 930000,
      },
    ],
    timeline: [
      { title: "Pesanan Dikonfirmasi", date: "02 Sep 2026", completed: true },
      { title: "Pembelian Tower Records Japan", date: "04 Sep 2026", completed: true },
      { title: "Tiba di Warehouse Tokyo", date: "08 Sep 2026", completed: true },
      { title: "OTW Air Cargo Tokyo - Jakarta", date: "15 Sep 2026", completed: true },
      { title: "Tiba di Warehouse Jakarta & Sortir", date: "22 Sep 2026", completed: true, current: true },
      { title: "Siap Dikirim ke Buyer (Menunggu Resi Lokal)", completed: false },
    ],
  },
];

export const INITIAL_TAX_BILLS: TaxBill[] = [
  {
    id: "TAX-CH-025",
    orderId: "CH-025",
    orderTitle: "BOYNEXTDOOR — No Genre Album (2 items)",
    countryCode: "CH",
    amount: 86000,
    deadline: "24 Sep 2026",
    status: "Unpaid",
  },
  {
    id: "TAX-JP-014",
    orderId: "JP-014",
    orderTitle: "aespa — Armageddon Japan MD (1 item)",
    countryCode: "JP",
    amount: 115000,
    deadline: "28 Sep 2026",
    status: "Pending Verification",
    paymentMethod: "BCA Transfer (1234567890)",
    submittedAt: "23 Sep 2026, 14:20 WIB",
  },
  {
    id: "TAX-KR-033",
    orderId: "KR-033",
    orderTitle: "BOYNEXTDOOR — 19.99 Weverse POB Batch #41",
    countryCode: "KR",
    amount: 54000,
    deadline: "10 Agu 2026",
    status: "Paid",
    paymentMethod: "Mandiri Transfer",
    submittedAt: "08 Agu 2026, 10:15 WIB",
  },
];

export const INITIAL_PAYMENT_RECORDS: PaymentRecord[] = [
  {
    id: "PAY-2026-004",
    date: "23 Sep 2026, 14:20",
    orderId: "JP-014",
    description: "Pelunasan Tax & Bea Cukai aespa Japan MD",
    method: "Bank Transfer BCA",
    amount: 115000,
    status: "Pending Verification",
  },
  {
    id: "PAY-2026-003",
    date: "19 Sep 2026, 11:05",
    orderId: "KR-041",
    description: "Pembayaran Barang RIIZE ODYSSEY Photobook",
    method: "Bank Transfer BCA",
    amount: 412000,
    status: "Approved",
  },
  {
    id: "PAY-2026-002",
    date: "14 Sep 2026, 18:40",
    orderId: "CH-025",
    description: "Pembayaran Barang BOYNEXTDOOR No Genre Album (2 items)",
    method: "QRIS CECIZ GO",
    amount: 685000,
    status: "Approved",
  },
  {
    id: "PAY-2026-001",
    date: "02 Sep 2026, 09:12",
    orderId: "JP-014",
    description: "Pembayaran Barang aespa Armageddon MD",
    method: "Bank Transfer Mandiri",
    amount: 930000,
    status: "Approved",
  },
];

export const INITIAL_SHIPMENTS: ShipmentTracking[] = [
  {
    orderId: "JP-014",
    orderTitle: "aespa — Armageddon Japan MD",
    resiNo: "CECIZ-JP-014-ID",
    courier: "CECIZ Express (Narita Air Cargo)",
    origin: "Tokyo, Japan",
    destination: "Jakarta Selatan, Indonesia",
    currentStatus: "Tiba di Indo Warehouse / Sortir Batch",
    lastUpdate: "Hari ini, 09:30 WIB",
    estimatedArrival: "26 Sep 2026",
    checkpoints: [
      {
        title: "Tiba di Warehouse Sortir CECIZ Jakarta Barat",
        location: "Jakarta Barat, Indonesia",
        timestamp: "23 Sep 2026 · 09:30 WIB",
        isCompleted: true,
        current: true,
      },
      {
        title: "Pemeriksaan & Clearance Bea Cukai Soekarno-Hatta Selesai",
        location: "Tangerang, Banten",
        timestamp: "21 Sep 2026 · 14:15 WIB",
        isCompleted: true,
      },
      {
        title: "Flight Kargo Narita NRT menuju Jakarta CGK",
        location: "Air Cargo Transit",
        timestamp: "18 Sep 2026 · 22:00 JST",
        isCompleted: true,
      },
      {
        title: "Paket Diterima di Warehouse CECIZ Tokyo",
        location: "Shibuya-ku, Tokyo",
        timestamp: "08 Sep 2026 · 11:20 JST",
        isCompleted: true,
      },
      {
        title: "Order Selesai Dibelikan di Toko Resmi",
        location: "Tower Records Shibuya",
        timestamp: "04 Sep 2026 · 16:00 JST",
        isCompleted: true,
      },
    ],
  },
  {
    orderId: "CH-025",
    orderTitle: "BOYNEXTDOOR — No Genre Album (2 items)",
    resiNo: "CECIZ-CH-025-ID",
    courier: "Guangzhou Air Cargo Priority",
    origin: "Guangzhou, China",
    destination: "Jakarta Selatan, Indonesia",
    currentStatus: "OTW Penerbangan Kargo Guangzhou - Jakarta",
    lastUpdate: "Kemarin, 21:00 WIB",
    estimatedArrival: "27 Sep 2026",
    checkpoints: [
      {
        title: "Diberangkatkan dari Guangzhou Baiyun International Airport",
        location: "Guangzhou, China",
        timestamp: "23 Sep 2026 · 21:00 CST",
        isCompleted: true,
        current: true,
      },
      {
        title: "Packing Bubble Wrap Tebal & Diserahkan ke Ekspedisi Kargo",
        location: "CECIZ Guangzhou Hub",
        timestamp: "22 Sep 2026 · 15:40 CST",
        isCompleted: true,
      },
      {
        title: "Paket Diterima dari Official Seller",
        location: "CECIZ Guangzhou Hub",
        timestamp: "20 Sep 2026 · 10:15 CST",
        isCompleted: true,
      },
    ],
  },
];
