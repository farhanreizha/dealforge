import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { calculatePayout } from "@/modules/deals/state-machine";
import { getSessionUser } from "@/server/auth/session";
import {
  getAllCampaigns,
  getAllDealsWithContext,
} from "@/server/services/dashboard-data";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "finance" && user.role !== "brand_admin") {
    return NextResponse.json(
      { error: "Only Finance or Brand Admin can export financial reports" },
      { status: 403 }
    );
  }

  const [deals, campaigns] = await Promise.all([
    getAllDealsWithContext(user),
    getAllCampaigns(),
  ]);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "DealForge";
  workbook.created = new Date();

  // Sheet 1: Deals & Payouts Ledger
  const ledgerSheet = workbook.addWorksheet("Payouts & Deals Ledger");
  ledgerSheet.columns = [
    { header: "Deal Code", key: "code", width: 16 },
    { header: "Deal Title", key: "title", width: 34 },
    { header: "Brand", key: "brand", width: 20 },
    { header: "Creator", key: "creator", width: 22 },
    { header: "Deal Status", key: "dealStatus", width: 18 },
    { header: "Gross (IDR)", key: "gross", width: 18 },
    { header: "PPh 2.5% (IDR)", key: "tax", width: 16 },
    { header: "Net Payout (IDR)", key: "net", width: 18 },
    { header: "Payout Status", key: "payoutStatus", width: 15 },
    { header: "MoU Number", key: "mouNumber", width: 24 },
    { header: "Invoice Number", key: "invNumber", width: 24 },
    { header: "Paid At", key: "paidAt", width: 16 },
  ];

  ledgerSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ledgerSheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF4F46E5" },
  };

  let totalGross = 0;
  let totalTax = 0;
  let totalNet = 0;

  for (const deal of deals) {
    const calc = calculatePayout(deal.agreedAmount);
    totalGross += calc.grossAmount;
    totalTax += calc.taxAmount;
    totalNet += calc.netAmount;

    const mou = deal.documents.find((d) => d.docType === "mou");
    const inv = deal.documents.find((d) => d.docType === "invoice");

    ledgerSheet.addRow({
      code: deal.code,
      title: deal.title,
      brand: deal.campaign?.brandName ?? "-",
      creator: deal.creator?.name ?? "-",
      dealStatus: deal.status,
      gross: calc.grossAmount,
      tax: calc.taxAmount,
      net: calc.netAmount,
      payoutStatus: deal.payout?.status ?? "not_queued",
      mouNumber: mou?.docNumber ?? "-",
      invNumber: inv?.docNumber ?? "-",
      paidAt: deal.payout?.paidAt ? deal.payout.paidAt.slice(0, 10) : "-",
    });
  }

  const totalRow = ledgerSheet.addRow({
    code: "TOTAL",
    title: `${deals.length} Deal(s)`,
    gross: totalGross,
    tax: totalTax,
    net: totalNet,
  });
  totalRow.font = { bold: true };

  // Sheet 2: Campaign Budget Utilization
  const budgetSheet = workbook.addWorksheet("Campaign Budgets");
  budgetSheet.columns = [
    { header: "Brand", key: "brand", width: 22 },
    { header: "Campaign Title", key: "title", width: 36 },
    { header: "Category", key: "category", width: 20 },
    { header: "Status", key: "status", width: 12 },
    { header: "Total Budget (IDR)", key: "total", width: 20 },
    { header: "Spent Budget (IDR)", key: "spent", width: 20 },
    { header: "Remaining (IDR)", key: "remaining", width: 20 },
    { header: "Utilization (%)", key: "pct", width: 16 },
  ];

  budgetSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  budgetSheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF059669" },
  };

  for (const cmp of campaigns) {
    const remaining = Math.max(0, cmp.totalBudget - cmp.spentBudget);
    const pct = Math.min(
      100,
      Math.round((cmp.spentBudget / Math.max(1, cmp.totalBudget)) * 100)
    );
    budgetSheet.addRow({
      brand: cmp.brandName,
      title: cmp.title,
      category: cmp.category,
      status: cmp.status,
      total: cmp.totalBudget,
      spent: cmp.spentBudget,
      remaining,
      pct,
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  const today = new Date().toISOString().slice(0, 10);

  return new NextResponse(new Uint8Array(arrayBuffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="DealForge-Financial-Report-${today}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
