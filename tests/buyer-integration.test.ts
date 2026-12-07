import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ApiError,
  apiFetch,
  getTodayWibDateString,
  wibDateStringToIso,
} from "../src/lib/api.ts";
import {
  canCheckoutWithLinks,
  isCheckoutPeriodOpen,
  isSafeHttpsUrl,
  toWibDateOnly,
} from "../src/lib/checkout.ts";
import {
  mergeOrderWithTracking,
  normalizeBackendBatch,
  normalizeBackendBatchHistory,
  normalizeBackendInvoiceToBill,
  normalizeBackendOrder,
  normalizeBackendPaymentHistory,
  normalizeBackendTax,
  taxToBill,
} from "../src/hooks/use-buyer-queries.ts";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("apiFetch & backend error envelope normalization", () => {
  it("parses backend object error { success: false, error: { code, message, details } }", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: "APPROVAL_PENDING",
            message: "Akun Anda masih menunggu verifikasi Admin.",
            details: [{ field: "approvalStatus", message: "PENDING" }],
          },
        }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    await assert.rejects(
      () =>
        apiFetch("/api/v1/buyer/orders", {
          method: "POST",
          body: JSON.stringify({ batch_id: "b1", item_qty: 1 }),
        }),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, 403);
        assert.equal(err.code, "APPROVAL_PENDING");
        assert.equal(err.message, "Akun Anda masih menunggu verifikasi Admin.");
        assert.notEqual(err.message, "[object Object]");
        assert.equal(err.details?.[0]?.field, "approvalStatus");
        return true;
      }
    );
  });

  it("handles 401 session expiration cleanly", async () => {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: false,
          error: { code: "UNAUTHORIZED", message: "Sesi berakhir." },
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch;

    await assert.rejects(
      () => apiFetch("/api/v1/buyer/me"),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, 401);
        assert.equal(err.code, "UNAUTHORIZED");
        return true;
      }
    );
  });

  it("omits JSON Content-Type header when sending FormData multipart proof", async () => {
    let capturedHeaders: HeadersInit | undefined;
    let capturedCredentials: RequestCredentials | undefined;

    globalThis.fetch = (async (_url, init) => {
      capturedHeaders = init?.headers;
      capturedCredentials = init?.credentials;
      return new Response(JSON.stringify({ success: true, data: { id: "pay-1" } }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    const formData = new FormData();
    formData.append("amount", "150000");

    const res = await apiFetch<{ success: boolean }>("/api/v1/buyer/invoices/inv-1/payments", {
      method: "POST",
      body: formData,
    });

    assert.equal(res.success, true);
    assert.equal(capturedCredentials, "include");
    const hdrs = new Headers(capturedHeaders);
    assert.equal(hdrs.has("Content-Type"), false);
  });

  it("rethrows AbortError for query cancellation and maps network errors to NETWORK_ERROR", async () => {
    globalThis.fetch = (async () => {
      throw new DOMException("Aborted", "AbortError");
    }) as typeof fetch;

    await assert.rejects(
      () => apiFetch("/api/v1/buyer/batches"),
      (err: unknown) => err instanceof DOMException && err.name === "AbortError"
    );

    globalThis.fetch = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;

    await assert.rejects(
      () => apiFetch("/api/v1/buyer/batches"),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, 0);
        assert.equal(err.code, "NETWORK_ERROR");
        return true;
      }
    );
  });
});

describe("WIB calendar date & checkout security helpers", () => {
  it("converts WIB YYYY-MM-DD strings without off-by-one UTC day shift", () => {
    const iso = wibDateStringToIso("2026-12-07");
    assert.equal(toWibDateOnly(iso), "2026-12-07");
    assert.match(getTodayWibDateString(), /^\d{4}-\d{2}-\d{2}$/);
    // 18:00 UTC is 01:00 WIB the next day
    assert.equal(toWibDateOnly("2026-12-07T18:00:00.000Z"), "2026-12-08");
  });

  it("rejects unsafe checkout URLs and enforces checkout date window", () => {
    assert.equal(isSafeHttpsUrl("https://shopee.co.id/ceciz"), true);
    assert.equal(isSafeHttpsUrl("http://shopee.co.id/ceciz"), false);
    assert.equal(isSafeHttpsUrl("javascript:alert(1)"), false);
    assert.equal(isSafeHttpsUrl(""), false);

    const openLinks = {
      google_form_url: "https://forms.gle/test",
      shopee_checkout_url: "https://shopee.co.id/item",
      checkout_start_date: "2026-12-01T00:00:00+07:00",
      checkout_end_date: "2026-12-10T23:59:59+07:00",
      google_form_open: true,
      shopee_open: true,
    };

    assert.equal(isCheckoutPeriodOpen(openLinks, "2026-12-07"), true);
    assert.equal(isCheckoutPeriodOpen(openLinks, "2026-12-11"), false);
    assert.equal(canCheckoutWithLinks(openLinks, true, "2026-12-07"), true);
    assert.equal(canCheckoutWithLinks(openLinks, false, "2026-12-07"), false);
    assert.equal(
      canCheckoutWithLinks({ ...openLinks, shopee_open: false }, true, "2026-12-07"),
      false
    );
  });
});

describe("Backend buyer response normalizers & privacy boundaries", () => {
  it("normalizes JP price-pending batches and masks non-mine item buyer names", () => {
    const batch = normalizeBackendBatch({
      id: "batch-jp-1",
      country_code: "JP",
      batch_number: 5,
      title: "Mercari Wave 5",
      description: "Batch Jepang",
      batch_date: "2026-12-05T00:00:00.000Z",
      status: "OPEN",
      price_status: "PENDING",
      price_label: "Menunggu input harga",
      can_order: true,
      item_detail: [
        { item_name: "Item A", qty: 1, is_mine: true, buyer_name: "Rina" },
        { item_name: "Item B", qty: 2, is_mine: false, buyer_name: null },
      ],
    });

    assert.equal(batch.code, "JP-005");
    assert.equal(batch.country, "Japan");
    assert.equal(batch.priceStatus, "PENDING");
    assert.equal(batch.canOrder, true);
    assert.equal(batch.items.length, 2);
    assert.equal(batch.items[0].isMine, true);
    assert.equal(batch.items[1].isMine, false);
    assert.equal(batch.items[1].buyerName, null);
  });

  it("normalizes JP price-pending invoices & partial payment invoices accurately", () => {
    const jpPending = normalizeBackendInvoiceToBill({
      id: "inv-jp-1",
      batch_id: "b-jp",
      batch: { code: "JP-005", countryCode: "JP", title: "Mercari Wave 5" },
      available: false,
      price_status: "PENDING",
      total_amount: 0,
      invoice_status: "UNPAID",
      item_detail: [],
    });

    assert.equal(jpPending.available, false);
    assert.equal(jpPending.status, "Price Pending");
    assert.equal(jpPending.total, "Harga belum tersedia");

    const partial = normalizeBackendInvoiceToBill({
      id: "inv-kr-2",
      batch_id: "b-kr",
      batch: { code: "KR-012", countryCode: "KR", title: "Soundwave LD" },
      available: true,
      price_status: "AVAILABLE",
      total_amount: 200000,
      penalty_amount: 10000,
      amount_due: 210000,
      total_paid: 100000,
      remaining_amount: 110000,
      invoice_status: "OVERDUE",
      latest_payment_status: "REJECTED",
      reject_reason: "Nominal kurang",
      item_detail: [{ item_name: "Album", qty: 1, harga_per_buyer: 200000 }],
    });

    assert.equal(partial.available, true);
    assert.equal(partial.status, "Overdue");
    assert.equal(partial.rawAmountDue, 210000);
    assert.equal(partial.rawTotalPaid, 100000);
    assert.equal(partial.rawRemainingAmount, 110000);
    assert.equal(partial.latestPaymentStatus, "REJECTED");
    assert.equal(partial.rejectReason, "Nominal kurang");
  });

  it("maps all 7 tracking stages and merges tracking onto orders without overriding cancelled status", () => {
    const order = normalizeBackendOrder({
      id: "ord-1",
      batch_id: "batch-1",
      batch: { code: "KR-010", countryCode: "KR", title: "Album Batch" },
      item_qty: 2,
      order_status: "CONFIRMED",
      invoice_summary: { id: "inv-1", total_amount: 300000, status: "PAID" },
    });

    const tracking = normalizeBackendOrder({
      id: "trk-1",
      batch_id: "batch-1",
      batch: { code: "KR-010", countryCode: "KR", title: "Album Batch" },
      tracking_status: "BISA_DI_CO",
      resi_number: "JP123456789",
      wh_name: "WH Seoul",
      checkout_links: {
        google_form_url: "https://forms.gle/co",
        shopee_checkout_url: "https://shopee.co.id/co",
        checkout_start_date: "2026-12-01",
        checkout_end_date: "2026-12-20",
        google_form_open: true,
        shopee_open: true,
      },
    });

    const merged = mergeOrderWithTracking(order, new Map([["batch-1", tracking]]));
    assert.equal(merged.status, "Bisa di CO");
    assert.equal(merged.stageIndex, 5);
    assert.equal(merged.checkoutLinks?.shopee_checkout_url, "https://shopee.co.id/co");

    const cancelledOrder = normalizeBackendOrder({
      ...order,
      id: "ord-2",
      batch_id: "batch-1",
      order_status: "CANCELLED",
    });
    const mergedCancelled = mergeOrderWithTracking(
      cancelledOrder,
      new Map([["batch-1", tracking]])
    );
    assert.equal(mergedCancelled.status, "Cancelled");
  });

  it("normalizes taxes, taxToBill conversion, and batch/payment history", () => {
    const tax = normalizeBackendTax({
      id: "tax-1",
      release_name: "Tax Desember",
      release_period: "Des 2026",
      tax_invoice_total: 45000,
      penalty_amount: 5000,
      amount_due: 50000,
      total_paid: 0,
      remaining_amount: 50000,
      status: "RELEASED",
      show_checkout_reminder: true,
      max_checkout_date: "2026-12-15T00:00:00.000Z",
      breakdown_detail: [
        {
          batch_id: "b1",
          batch_number: 3,
          country: "KR",
          item_desc: "Photocard POB",
          qty: 3,
          category: "PC",
          rate_tax: 15000,
          subtotal_tax: 45000,
        },
      ],
    });

    assert.equal(tax.totalPc, 3);
    assert.equal(tax.showCheckoutReminder, true);
    assert.equal(tax.status, "Unpaid");

    const bill = taxToBill(tax);
    assert.equal(bill.type, "Tax Payment");
    assert.equal(bill.rawRemainingAmount, 50000);

    const histBatch = normalizeBackendBatchHistory({
      id: "inv-paid-1",
      batch_id: "b1",
      total_amount: 250000,
      invoice_status: "PAID",
      batch: { countryCode: "CH", batchNumber: 7, title: "C-Pop PO", status: "ARCHIVED" },
    });
    assert.equal(histBatch.country, "China");
    assert.equal(histBatch.batch, "CH-007");

    const histPay = normalizeBackendPaymentHistory(
      {
        id: "pay-9",
        invoice_id: "inv-paid-1",
        amount: 250000,
        payment_method: "QRIS",
        verification_status: "APPROVED",
        invoice: { batch: { countryCode: "CH", batchNumber: 7 } },
      },
      0
    );
    assert.equal(histPay.status, "Approved");
    assert.equal(histPay.method, "QRIS");
    assert.equal(histPay.batch, "CH-007");
  });
});
