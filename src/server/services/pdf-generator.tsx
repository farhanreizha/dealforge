import React from "react";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import QRCode from "qrcode";
import { formatIDR, terbilangIDR } from "@/lib/format";
import { calculatePayout } from "@/modules/deals/state-machine";
import type { DocumentType } from "@/server/db/schema";

export interface PdfDocumentPayload {
  docType: DocumentType;
  docNumber: string;
  verifyHash: string;
  issuedAt: string;
  verifyUrl: string;
  dealCode: string;
  dealTitle: string;
  dealStatus: string;
  brandName: string;
  campaignTitle: string;
  creatorName: string;
  creatorOrganization: string;
  agreedAmount: number;
  deliverables: Array<{
    title: string;
    type: string;
    dueDate: string;
    status: string;
  }>;
  payoutStatus?: string | null;
  paidAt?: string | null;
  proofUrl?: string | null;
  payoutAmounts?: {
    grossAmount: number;
    taxAmount: number;
    netAmount: number;
  } | null;
}

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#0f172a",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 2,
    borderBottomColor: "#4f46e5",
    paddingBottom: 14,
    marginBottom: 18,
  },
  brandTitle: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#4f46e5",
  },
  brandSubtitle: {
    fontSize: 8,
    color: "#64748b",
    marginTop: 2,
  },
  docBadge: {
    backgroundColor: "#eef2ff",
    color: "#3730a3",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
  },
  docNumber: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    marginTop: 5,
    textAlign: "right",
  },
  docDate: {
    fontSize: 8,
    color: "#64748b",
    marginTop: 2,
    textAlign: "right",
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  card: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 6,
    padding: 12,
    backgroundColor: "#f8fafc",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  label: {
    color: "#64748b",
    fontSize: 9,
  },
  value: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    textAlign: "right",
    maxWidth: "65%",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#1e293b",
    color: "#ffffff",
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontSize: 9,
  },
  terbilangBox: {
    marginTop: 8,
    padding: 8,
    backgroundColor: "#ecfdf5",
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#a7f3d0",
  },
  terbilangLabel: {
    fontSize: 8,
    color: "#065f46",
    fontFamily: "Helvetica-Bold",
  },
  terbilangText: {
    fontSize: 9,
    color: "#047857",
    fontFamily: "Helvetica-Oblique",
    marginTop: 2,
  },
  footer: {
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  qrContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  qrImage: {
    width: 72,
    height: 72,
  },
  verifyTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  verifyMeta: {
    fontSize: 8,
    color: "#475569",
    marginTop: 2,
    maxWidth: 260,
  },
  signatureBox: {
    textAlign: "right",
  },
  signatureLine: {
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: "#94a3b8",
    paddingTop: 4,
    fontSize: 8,
    color: "#475569",
  },
});

function DealForgePdfDocument({
  data,
  qrDataUrl,
}: {
  data: PdfDocumentPayload;
  qrDataUrl: string;
}) {
  const isMou = data.docType === "mou";
  const calc = data.payoutAmounts ?? calculatePayout(data.agreedAmount);
  const displayAmount = isMou ? calc.grossAmount : calc.netAmount;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>DealForge</Text>
            <Text style={styles.brandSubtitle}>
              Creator &amp; Brand Sponsorship Deal Room
            </Text>
          </View>
          <View>
            <Text style={styles.docBadge}>
              {isMou
                ? "MEMORANDUM OF UNDERSTANDING (MoU)"
                : "OFFICIAL PAYOUT INVOICE"}
            </Text>
            <Text style={styles.docNumber}>{data.docNumber}</Text>
            <Text style={styles.docDate}>
              Issued: {data.issuedAt.slice(0, 10)}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Parties &amp; Deal Reference</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Deal Code</Text>
              <Text style={styles.value}>{data.dealCode}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Deal Title</Text>
              <Text style={styles.value}>{data.dealTitle}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Brand / Campaign</Text>
              <Text style={styles.value}>
                {data.brandName} — {data.campaignTitle}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Creator</Text>
              <Text style={styles.value}>
                {data.creatorName} ({data.creatorOrganization})
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Current Deal Status</Text>
              <Text style={styles.value}>{data.dealStatus.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Financial Summary</Text>
          <View style={styles.tableHeader}>
            <Text style={{ flex: 2 }}>Description</Text>
            <Text style={{ flex: 1, textAlign: "right" }}>Amount (IDR)</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={{ flex: 2 }}>Gross Sponsorship Deal Value</Text>
            <Text style={{ flex: 1, textAlign: "right" }}>
              {formatIDR(calc.grossAmount)}
            </Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={{ flex: 2 }}>Withholding Tax (PPh 2.5%)</Text>
            <Text style={{ flex: 1, textAlign: "right", color: "#be123c" }}>
              -{formatIDR(calc.taxAmount)}
            </Text>
          </View>
          <View style={[styles.tableRow, { backgroundColor: "#f8fafc" }]}>
            <Text style={{ flex: 2, fontFamily: "Helvetica-Bold" }}>
              Net Payout Receivable
            </Text>
            <Text
              style={{
                flex: 1,
                textAlign: "right",
                fontFamily: "Helvetica-Bold",
                color: "#047857",
              }}
            >
              {formatIDR(calc.netAmount)}
            </Text>
          </View>

          <View style={styles.terbilangBox}>
            <Text style={styles.terbilangLabel}>
              {isMou
                ? "Terbilang (Gross Deal Value):"
                : "Terbilang (Net Payout Amount):"}
            </Text>
            <Text style={styles.terbilangText}>
              {terbilangIDR(displayAmount)}
            </Text>
          </View>
        </View>

        {data.deliverables.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Scope of Deliverables</Text>
            <View style={styles.tableHeader}>
              <Text style={{ flex: 2 }}>Deliverable</Text>
              <Text style={{ flex: 1 }}>Type</Text>
              <Text style={{ flex: 1 }}>Due Date</Text>
              <Text style={{ flex: 1, textAlign: "right" }}>Status</Text>
            </View>
            {data.deliverables.map((del, idx) => (
              <View key={`${del.title}-${idx}`} style={styles.tableRow}>
                <Text style={{ flex: 2 }}>{del.title}</Text>
                <Text style={{ flex: 1 }}>{del.type}</Text>
                <Text style={{ flex: 1 }}>{del.dueDate}</Text>
                <Text style={{ flex: 1, textAlign: "right" }}>{del.status}</Text>
              </View>
            ))}
          </View>
        )}

        {!isMou && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Settlement Details</Text>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.label}>Payout Status</Text>
                <Text style={styles.value}>
                  {(data.payoutStatus ?? "invoiced").toUpperCase()}
                </Text>
              </View>
              {data.paidAt && (
                <View style={styles.row}>
                  <Text style={styles.label}>Paid Timestamp</Text>
                  <Text style={styles.value}>{data.paidAt.slice(0, 10)}</Text>
                </View>
              )}
              {data.proofUrl && (
                <View style={styles.row}>
                  <Text style={styles.label}>Transfer Receipt URL</Text>
                  <Text style={styles.value}>{data.proofUrl}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.qrContainer}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={qrDataUrl} style={styles.qrImage} />
            <View>
              <Text style={styles.verifyTitle}>
                Public QR Document Verification
              </Text>
              <Text style={styles.verifyMeta}>
                Scan QR code or visit: {data.verifyUrl}
              </Text>
              <Text style={styles.verifyMeta}>
                Verify Hash: {data.verifyHash}
              </Text>
            </View>
          </View>

          <View style={styles.signatureBox}>
            <Text style={{ fontSize: 8, color: "#64748b" }}>
              Digitally generated by DealForge
            </Text>
            <Text style={styles.signatureLine}>
              Authorized Electronic Record
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function generateVerifiablePdfBuffer(
  payload: PdfDocumentPayload
): Promise<Buffer> {
  const qrDataUrl = await QRCode.toDataURL(payload.verifyUrl, {
    width: 180,
    margin: 1,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });

  return renderToBuffer(
    <DealForgePdfDocument data={payload} qrDataUrl={qrDataUrl} />
  );
}
