import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { DealStatusBadge } from "@/components/status-badge";
import { formatIDR, terbilangIDR } from "@/lib/format";
import { getDocumentByVerifyHash } from "@/server/services/dashboard-data";

export default async function PublicDocumentVerifyPage({
  params,
}: {
  params: Promise<{ hash: string }>;
}) {
  const { hash } = await params;
  const doc = await getDocumentByVerifyHash(hash);

  if (!doc || !doc.deal) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke DealForge
        </Link>

        <div className="mt-4 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
          <div className="bg-emerald-600 px-6 py-5 text-white">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6" />
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-100">
                  DealForge Public Verification Registry
                </p>
                <h1 className="text-lg font-bold">Dokumen Terverifikasi Asli</h1>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-6">
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              Dokumen ini tercatat resmi di sistem DealForge dan cocok dengan hash verifikasi{" "}
              <code className="font-mono font-bold">{doc.verifyHash}</code>.
            </div>

            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Nomor Dokumen</dt>
                <dd className="font-mono font-semibold">{doc.docNumber}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Jenis Dokumen</dt>
                <dd className="font-semibold uppercase">{doc.docType}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Kode Deal</dt>
                <dd className="font-mono">{doc.deal.code}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Brand / Campaign</dt>
                <dd className="text-right font-medium">
                  {doc.deal.campaign?.brandName} — {doc.deal.campaign?.title}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Creator</dt>
                <dd className="font-medium">
                  {doc.deal.creator?.name} ({doc.deal.creator?.organization})
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Nilai Kesepakatan</dt>
                <dd className="text-right">
                  <p className="font-bold text-slate-900">
                    {formatIDR(doc.deal.agreedAmount)}
                  </p>
                  <p className="text-xs italic text-slate-500">
                    {terbilangIDR(doc.deal.agreedAmount)}
                  </p>
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Status Deal Saat Ini</dt>
                <dd>
                  <DealStatusBadge status={doc.deal.status} />
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
