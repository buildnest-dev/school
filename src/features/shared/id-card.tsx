"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { env } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { ChildPage } from "../family/child";
import { type Brand, LogoMark, useBrand } from "./brand";
import { fmtDate } from "./format";
import { useData } from "./use-data";

export interface IdCardData {
  id: string;
  name: string;
  admissionNo: string;
  classSection: string;
  dob: string | null;
  bloodGroup: string | null;
  guardian: string | null;
  guardianPhone: string | null;
  address: string | null;
  usesBus: boolean;
  photoId: string | null;
  validYear: string | null;
  school: { name: string; address: string | null; phone: string | null };
  verifyCode: string;
}

const SAMPLE: IdCardData = {
  id: "sample",
  name: "Aarav Mehta",
  admissionNo: "A-001",
  classSection: "Class 7 B",
  dob: "2014-05-12",
  bloodGroup: "B+",
  guardian: "Rakesh Mehta",
  guardianPhone: "+91 98000 00000",
  address: null,
  usesBus: false,
  photoId: null,
  validYear: "2026-27",
  school: { name: "Sample School", address: null, phone: null },
  verifyCode: "sample:A-001",
};

const photoUrl = (id: string) => `${env.apiBaseUrl.replace(/\/$/, "")}/attachments/${id}`;

/** Credit-card sized front and back of the student's identity card. */
export function IdCard({ d, brand }: { d: IdCardData; brand: Brand }) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(d.verifyCode, { margin: 0, width: 160 })
      .then((u) => alive && setQr(u))
      .catch(() => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [d.verifyCode]);
  const field = (k: string, v: string | null | undefined) => (
    <p className="flex gap-1 text-[11px] leading-5">
      <span className="text-muted w-16 shrink-0">{k}</span>
      <b className="text-ink">{v || "-"}</b>
    </p>
  );
  return (
    <div className="flex flex-wrap items-start justify-center gap-6">
      {/* Front */}
      <div className="border-ink aspect-[54/86] w-[17rem] break-inside-avoid overflow-hidden rounded-2xl border-2 bg-white shadow-md">
        <div className="bg-ink flex items-center gap-2 px-3 py-2 text-white">
          <span className="rounded-full bg-white p-0.5">
            <LogoMark brand={brand} size={34} />
          </span>
          <div className="min-w-0 text-center leading-tight">
            <p className="truncate text-[13px] font-bold tracking-wide uppercase">
              {brand.name || d.school.name}
            </p>
            <p className="text-[9px] tracking-[0.2em] uppercase">Student identity card</p>
          </div>
        </div>
        <div className="grid justify-items-center gap-1 px-3 pt-4">
          {d.photoId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl(d.photoId)}
              alt={`Photo of ${d.name}`}
              className="border-ink h-32 w-28 rounded-md border object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="bg-paper-2 text-muted border-line flex h-32 w-28 items-center justify-center rounded-md border text-4xl"
            >
              {d.name.charAt(0)}
            </span>
          )}
          <p className="text-ink font-display mt-2 text-center text-lg leading-tight font-bold">
            {d.name}
          </p>
          <p className="bg-ink rounded-full px-3 py-0.5 text-xs font-semibold text-white">
            {d.classSection}
          </p>
        </div>
        <div className="mt-3 grid gap-0 px-5">
          {field("Adm. no.", d.admissionNo)}
          {field("DOB", d.dob ? fmtDate(d.dob) : null)}
          {field("Blood", d.bloodGroup)}
          {field("Parent", d.guardian)}
        </div>
        <p className="bg-ink mt-3 py-1 text-center text-[10px] tracking-wider text-white uppercase">
          Valid for {d.validYear ?? "this academic year"}
        </p>
      </div>
      {/* Back */}
      <div className="border-ink aspect-[54/86] w-[17rem] break-inside-avoid overflow-hidden rounded-2xl border-2 bg-white shadow-md">
        <div className="bg-ink px-3 py-2 text-center text-[11px] font-semibold tracking-wider text-white uppercase">
          If found, please return to the school
        </div>
        <div className="grid gap-1 px-5 pt-4">
          {field("Phone", d.guardianPhone)}
          {field("Address", d.address)}
          {field("Bus", d.usesBus ? "Uses school bus" : "No")}
        </div>
        <div className="mt-4 grid justify-items-center gap-1">
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="" className="size-24" />
          ) : null}
          <p className="text-muted text-[9px]">{d.verifyCode}</p>
        </div>
        <div className="mt-4 px-5 text-center">
          <p className="text-ink text-xs font-bold">{brand.name || d.school.name}</p>
          <p className="text-muted text-[10px]">
            {[brand.address ?? d.school.address, brand.phone ?? d.school.phone]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {brand.principalSign ? (
          <div className="mt-3 grid justify-items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.principalSign} alt="" className="h-9 object-contain" />
            <span className="text-muted text-[9px]">Principal</span>
          </div>
        ) : (
          <p className="text-muted mt-6 text-center text-[9px]">Principal</p>
        )}
      </div>
    </div>
  );
}

const pathFor = (role: string | undefined, id: string) =>
  role === "parent" || role === "student"
    ? `/me/children/${id}/id-card`
    : `/students/${id}/id-card`;

/** The card on its own page, ready to print. */
export function IdCardSheet({ id }: { id: string }) {
  const { brand } = useBrand();
  const role = useSession().user?.role;
  const d = useData<IdCardData>(pathFor(role, id), SAMPLE);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <Button onClick={() => window.print()}>Print or save as PDF</Button>
        <Button variant="ghost" onClick={() => window.history.back()}>
          Back
        </Button>
      </div>
      <Card className="print-sheet bg-white">
        <IdCard d={d.data} brand={brand} />
      </Card>
    </>
  );
}

function CardBody({ id }: { id: string }) {
  const { brand } = useBrand();
  const { user } = useSession();
  const d = useData<IdCardData>(pathFor(user?.role, id), SAMPLE);
  const area = user?.role === "student" ? "student" : "parent";
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  return (
    <>
      <div className="mb-5">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${area}/print/idcard/${id}`}>Print ID card</Link>
        </Button>
      </div>
      <IdCard d={d.data} brand={brand} />
    </>
  );
}

/** Parent and student: the digital ID card. */
export function DigitalIdCard() {
  return (
    <ChildPage title="Digital ID card" description="The school identity card of">
      {(id) => <CardBody id={id} />}
    </ChildPage>
  );
}
