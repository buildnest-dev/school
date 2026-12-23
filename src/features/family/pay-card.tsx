"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { env } from "@/config/env";
import { apiRequest } from "@/lib/api/client";

interface PaymentInfo {
  set: boolean;
  schoolName: string;
  holderName?: string;
  bankName?: string;
  ifsc?: string;
  accountNumber?: string;
  upiId?: string | null;
}

/** A UPI payment link. Amounts are in rupees with two decimals, as UPI apps expect. */
export function upiLink(info: PaymentInfo, amountRupees: number, note: string) {
  const q = new URLSearchParams({
    pa: info.upiId ?? "",
    pn: info.holderName ?? info.schoolName,
    am: amountRupees.toFixed(2),
    cu: "INR",
    tn: note,
  });
  return `upi://pay?${q.toString()}`;
}

/** The school's bank details and a UPI QR for the balance due. The parent pays the school directly. */
export function PayCard({ amountRupees, note }: { amountRupees: number; note: string }) {
  const [info, setInfo] = useState<PaymentInfo | null>(null);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (env.dataSource !== "api") return;
    let alive = true;
    apiRequest<PaymentInfo>("/me/payment-info")
      .then((d) => alive && setInfo(d))
      .catch(() => alive && setInfo({ set: false, schoolName: "" }));
    return () => {
      alive = false;
    };
  }, []);

  const link = info?.set && info.upiId ? upiLink(info, amountRupees, note) : null;
  useEffect(() => {
    if (!link) return;
    let alive = true;
    QRCode.toDataURL(link, { margin: 1, width: 240 })
      .then((u) => alive && setQr(u))
      .catch(() => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [link]);

  if (env.dataSource !== "api" || !info) return null;
  if (!info.set)
    return (
      <p className="text-muted mb-5 text-sm">
        The school has not added its payment details yet. Please pay at the school office.
      </p>
    );

  return (
    <Card className="h-full rounded-xl border-[#E5E7EB] bg-white shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] hover:translate-y-0">
      <h2 className="text-base font-bold text-[#142019]">
        Pay {info.schoolName || "the school"}
      </h2>
      {link && qr ? (
        <div className="mt-3 grid justify-items-start gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qr}
            alt={`UPI QR code for ${info.upiId}`}
            width={220}
            height={220}
            className="rounded-xl border border-[#E5E7EB] p-1"
          />
          <a
            href={link}
            className="text-sm font-semibold text-[#0F6A4A] underline underline-offset-4 hover:text-[#0A3323]"
          >
            Open in a UPI app on this phone
          </a>
        </div>
      ) : null}
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl bg-[#F6F7F4] p-3.5 text-sm">
        {info.upiId ? (
          <>
            <dt className="text-[#66706a]">UPI ID</dt>
            <dd className="font-mono font-medium break-all text-[#142019]">{info.upiId}</dd>
          </>
        ) : null}
        <dt className="text-[#66706a]">Account name</dt>
        <dd className="font-medium text-[#142019]">{info.holderName}</dd>
        <dt className="text-[#66706a]">Bank</dt>
        <dd className="font-medium text-[#142019]">{info.bankName}</dd>
        <dt className="text-[#66706a]">Account no.</dt>
        <dd className="font-mono font-medium text-[#142019]">{info.accountNumber}</dd>
        <dt className="text-[#66706a]">IFSC</dt>
        <dd className="font-mono font-medium text-[#142019]">{info.ifsc}</dd>
      </dl>
      <p className="mt-3 text-xs text-[#66706a]">
        After paying, the school will confirm your payment. Keep the receipt or screenshot.
      </p>
    </Card>
  );
}
