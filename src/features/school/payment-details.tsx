"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  Lock,
  Search,
} from "@/components/ui/icons";
import { DevNote } from "@/components/shared/blocks";
import { LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { env } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { ApiError, apiRequest } from "@/lib/api/client";
import { cn } from "@/lib/utils";

interface Details {
  set: boolean;
  holderName?: string;
  bankName?: string;
  ifsc?: string;
  accountNumber?: string;
  upiId?: string | null;
}

const EMPTY = { holderName: "", bankName: "", ifsc: "", accountNumber: "", upiId: "" };

const UPI_RE = /^[a-z0-9._-]{2,256}@[a-z][a-z0-9]{1,63}$/;

const POPULAR_BANKS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Punjab National Bank",
  "Kotak Mahindra Bank",
  "Bank of Baroda",
  "Canara Bank",
  "Union Bank of India",
  "IndusInd Bank",
  "IDFC FIRST Bank",
  "Federal Bank",
];

const inputCls =
  "h-11 w-full rounded-xl border border-black/[0.12] bg-white px-3.5 text-sm text-[#142019] placeholder:text-[#86908a] transition-colors focus:border-[#187952] focus:outline-none focus:ring-2 focus:ring-[#187952]/15";

const labelCls = "text-[0.8rem] font-semibold text-[#1f2c25]";

/**
 * The account the school's fees are paid into. Parents see these details and a live UPI QR on
 * their fees page, pay the school directly, and the accountant confirms.
 */
export function PaymentDetails() {
  const { toast } = useToast();
  const { user } = useSession();
  const schoolName = (user?.tenantName ?? "Your School").replace(/\s*\(fictional\)\s*/i, "");

  const [form, setForm] = useState(EMPTY);
  const [saved, setSaved] = useState(EMPTY);
  const [loaded, setLoaded] = useState(env.dataSource !== "api");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<{ uri: string; url: string } | null>(null);

  useEffect(() => {
    if (env.dataSource !== "api") return;
    let alive = true;
    apiRequest<Details>("/school/bank")
      .then((d) => {
        if (!alive) return;
        if (d.set) {
          const initial = {
            holderName: d.holderName ?? "",
            bankName: d.bankName ?? "",
            ifsc: d.ifsc ?? "",
            accountNumber: d.accountNumber ?? "",
            upiId: d.upiId ?? "",
          };
          setForm(initial);
          setSaved(initial);
        }
        setLoaded(true);
      })
      .catch(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, []);

  const cleanUpi = form.upiId.trim().toLowerCase();
  const upiValid = cleanUpi.length > 0 && UPI_RE.test(cleanUpi);
  const payeeName = form.holderName.trim() || schoolName;
  const upiUri = upiValid
    ? `upi://pay?${new URLSearchParams({ pa: cleanUpi, pn: payeeName, cu: "INR" }).toString()}`
    : null;

  // Live QR generation whenever UPI ID or payee name changes. The picture is kept together with the
  // address it was made for, so a stale one is never shown for a newer address.
  useEffect(() => {
    if (!upiUri) return;
    let alive = true;
    QRCode.toDataURL(upiUri, { margin: 1, width: 220, color: { dark: "#142019", light: "#ffffff" } })
      .then((url) => alive && setQr({ uri: upiUri, url }))
      .catch(() => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [upiUri]);
  const qrUrl = upiUri && qr?.uri === upiUri ? qr.url : null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    if (cleanUpi && !upiValid) {
      setErrors({ upiId: ["Enter a valid UPI ID, like school@okaxis or school@bank."] });
      toast({
        title: "Invalid UPI ID",
        description: "Check the UPI ID format (for example school@okaxis).",
        tone: "error",
      });
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...form,
        ifsc: form.ifsc.trim().toUpperCase(),
        accountNumber: form.accountNumber.trim(),
        upiId: cleanUpi,
      };
      await apiRequest("/school/bank", { method: "PUT", body: payload });
      setForm(payload);
      setSaved(payload);
      toast({
        title: "Payment details saved",
        description: upiValid
          ? "Parents can now scan your live UPI QR code to pay fees."
          : "Bank details saved. Parents can now see them.",
      });
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setErrors(err.fieldErrors);
      toast({
        title: "Couldn’t save",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const copyUpi = async () => {
    if (!upiValid) return;
    try {
      await navigator.clipboard.writeText(cleanUpi);
      toast({ title: "UPI ID copied", description: cleanUpi });
    } catch {
      toast({ title: "Could not copy", description: cleanUpi, tone: "error" });
    }
  };

  const downloadQr = () => {
    if (!qrUrl) return;
    const a = document.createElement("a");
    a.href = qrUrl;
    a.download = `${schoolName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-upi-qr.png`;
    a.click();
  };

  const dirty = JSON.stringify(form) !== JSON.stringify(saved);

  return (
    <div className="grid w-full gap-5">
      <div>
        <Link
          href="/school/fees"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-3.5 text-xs font-semibold text-[#1b241f] shadow-[0_2px_8px_-4px_rgba(11,45,31,0.1)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Fee collection
        </Link>
      </div>

      <div>
        <h1 className="font-sans text-[1.65rem] leading-tight font-bold tracking-tight text-[#142019]">
          Payment details
        </h1>
        <p className="mt-1 text-sm text-[#66706a]">
          Where parents pay the school. Add your bank account and UPI ID; parents get a live QR code
          to pay and upload the screenshot.
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-[#f8faf9] px-4 py-2.5 text-xs text-[#4b5750]">
        <Lock className="size-4 flex-none text-[#187952]" aria-hidden="true" />
        <span>
          <strong className="font-semibold text-[#1b241f]">Secure Bank &amp; UPI Integration</strong>{" "}
          · Only authorized administrators can view or modify bank details.
        </span>
      </div>

      {env.dataSource !== "api" ? (
        <DevNote>Saving payment details needs the live backend.</DevNote>
      ) : !loaded ? (
        <LoadingBlock />
      ) : (
        <form
          onSubmit={save}
          noValidate
          className="rounded-2xl border border-black/[0.08] bg-white p-5 shadow-[0_6px_24px_-16px_rgba(11,45,31,0.18)] sm:p-7"
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            {/* Left column: Bank Account Details */}
            <section className="grid content-start gap-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-[#e6f4ee] text-[#177a52]">
                  <Building2 className="size-4" aria-hidden="true" />
                </span>
                <h2 className="text-[1rem] font-bold text-[#142019]">Bank Account Details</h2>
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="holder" className={labelCls}>
                  Account holder name <span className="text-red-500">*</span>
                </label>
                <input
                  id="holder"
                  autoComplete="off"
                  placeholder={`e.g., ${schoolName}`}
                  value={form.holderName}
                  onChange={(e) => setForm({ ...form, holderName: e.target.value })}
                  className={cn(inputCls, errors.holderName && "border-red-500")}
                />
                {errors.holderName?.[0] ? (
                  <p className="text-xs font-medium text-red-600">{errors.holderName[0]}</p>
                ) : null}
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="bank" className={labelCls}>
                  Bank name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7b847e]"
                    aria-hidden="true"
                  />
                  <input
                    id="bank"
                    list="zaqsa-banks"
                    autoComplete="off"
                    placeholder="Select or type bank name (e.g., State Bank of India, HDFC, ICICI)"
                    value={form.bankName}
                    onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                    className={cn(inputCls, "pl-10", errors.bankName && "border-red-500")}
                  />
                  <datalist id="zaqsa-banks">
                    {POPULAR_BANKS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                {errors.bankName?.[0] ? (
                  <p className="text-xs font-medium text-red-600">{errors.bankName[0]}</p>
                ) : null}
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="acct" className={labelCls}>
                  Account number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <CreditCard
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7b847e]"
                    aria-hidden="true"
                  />
                  <input
                    id="acct"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Enter bank account number (9–18 digits)"
                    value={form.accountNumber}
                    onChange={(e) =>
                      setForm({ ...form, accountNumber: e.target.value.replace(/\D/g, "") })
                    }
                    className={cn(inputCls, "pl-10 font-mono", errors.accountNumber && "border-red-500")}
                  />
                </div>
                {errors.accountNumber?.[0] ? (
                  <p className="text-xs font-medium text-red-600">{errors.accountNumber[0]}</p>
                ) : null}
              </div>

              <div className="grid gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <label htmlFor="ifsc" className={labelCls}>
                    IFSC code <span className="text-red-500">*</span>
                  </label>
                  <span className="rounded-full bg-[#f0f3f1] px-2.5 py-0.5 text-[0.65rem] font-semibold text-[#5a665f]">
                    4th character is zero
                  </span>
                </div>
                <input
                  id="ifsc"
                  autoComplete="off"
                  maxLength={11}
                  placeholder="e.g., SBIN0001234"
                  value={form.ifsc}
                  onChange={(e) => setForm({ ...form, ifsc: e.target.value.toUpperCase() })}
                  className={cn(inputCls, "font-mono uppercase", errors.ifsc && "border-red-500")}
                />
                {errors.ifsc?.[0] ? (
                  <p className="text-xs font-medium text-red-600">{errors.ifsc[0]}</p>
                ) : null}
              </div>
            </section>

            {/* Right column: UPI & Live QR Code Settings */}
            <section className="grid content-start gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-[#e6f4ee] text-[#177a52]">
                    <CreditCard className="size-4" aria-hidden="true" />
                  </span>
                  <h2 className="text-[1rem] font-bold text-[#142019]">UPI &amp; QR Code Settings</h2>
                </div>
                {upiValid ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e3f4ec] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#177a52]">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    Valid UPI ID
                  </span>
                ) : null}
              </div>

              <div className="grid gap-1.5">
                <label htmlFor="upi" className={labelCls}>
                  UPI ID
                </label>
                <input
                  id="upi"
                  autoComplete="off"
                  placeholder="e.g., school@okaxis or demoschool@sbi"
                  value={form.upiId}
                  onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                  className={cn(
                    inputCls,
                    "font-mono",
                    errors.upiId || (cleanUpi && !upiValid) ? "border-red-500" : upiValid ? "border-[#187952]" : "",
                  )}
                />
                {errors.upiId?.[0] ? (
                  <p className="text-xs font-medium text-red-600">{errors.upiId[0]}</p>
                ) : cleanUpi && !upiValid ? (
                  <p className="text-xs font-medium text-amber-700">
                    Format should look like <code>school@okaxis</code> or <code>name@bank</code>.
                  </p>
                ) : (
                  <p className="text-xs text-[#6f7a73]">
                    This generates the live scannable QR code that parents scan on their phones.
                  </p>
                )}
              </div>

              {/* Live Parent View Preview */}
              <div className="rounded-2xl border border-black/[0.08] bg-[#f8faf9] p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#1b241f]">Parent View Preview</p>
                  {upiValid ? (
                    <span className="rounded-full bg-[#e3f4ec] px-2 py-0.5 text-[0.65rem] font-semibold text-[#177a52]">
                      Live QR Ready
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-4 rounded-xl border border-black/[0.08] bg-white p-4">
                  <div className="grid size-[104px] flex-none place-items-center overflow-hidden rounded-xl border border-black/[0.08] bg-white p-1.5">
                    {qrUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={qrUrl}
                        alt={`UPI QR code for ${cleanUpi}`}
                        width={92}
                        height={92}
                        className="size-full object-contain"
                      />
                    ) : (
                      <span className="px-2 text-center text-[0.65rem] leading-snug text-[#7b847e]">
                        Enter UPI ID to preview QR
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    {/* App badges */}
                    <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[0.65rem] font-bold">
                      <span className="rounded-md bg-[#eef4ff] px-2 py-0.5 text-[#1a73e8]">
                        GPay
                      </span>
                      <span className="rounded-md bg-[#f2ecfa] px-2 py-0.5 text-[#5f259f]">
                        PhonePe
                      </span>
                      <span className="rounded-md bg-[#e6f6fd] px-2 py-0.5 text-[#0094da]">
                        Paytm
                      </span>
                      <span className="rounded-md bg-[#edf5ec] px-2 py-0.5 text-[#1a7f37]">
                        BHIM
                      </span>
                    </div>

                    <p className="truncate text-sm font-bold text-[#142019]">
                      Scan to Pay · {payeeName}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs text-[#66706a]">
                      {upiValid ? cleanUpi : "No UPI ID added yet"}
                    </p>

                    {upiValid && upiUri ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={copyUpi}
                          className="rounded-lg border border-black/[0.12] bg-white px-2.5 py-1 text-[0.7rem] font-semibold text-[#1b241f] hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
                        >
                          Copy UPI ID
                        </button>
                        <button
                          type="button"
                          onClick={downloadQr}
                          className="inline-flex items-center gap-1 rounded-lg border border-black/[0.12] bg-white px-2.5 py-1 text-[0.7rem] font-semibold text-[#1b241f] hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
                        >
                          <Download className="size-3" aria-hidden="true" />
                          Download QR
                        </button>
                        <a
                          href={upiUri}
                          className="rounded-lg bg-[#187952] px-2.5 py-1 text-[0.7rem] font-semibold text-white hover:bg-[#11593c]"
                        >
                          Open UPI App
                        </a>
                      </div>
                    ) : null}
                  </div>
                </div>

                <p className="mt-2.5 text-[0.72rem] text-[#6f7a73]">
                  {upiValid
                    ? "Parents see this exact QR code on their fees page to pay directly to your bank account."
                    : "Instant scannable QR code generation turns on as soon as you enter a valid UPI ID."}
                </p>
              </div>
            </section>
          </div>

          <div className="mt-7 border-t border-black/[0.07] pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#134d34] px-5 text-sm font-semibold text-white shadow-[0_6px_16px_-8px_rgba(19,77,52,0.8)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0e3b27] hover:shadow-[0_12px_22px_-8px_rgba(14,59,39,0.7)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Saving…" : "Save payment details"}
              </button>
              <button
                type="button"
                disabled={!dirty || busy}
                onClick={() => {
                  setForm(saved);
                  setErrors({});
                }}
                className="inline-flex h-10 items-center rounded-xl border border-black/[0.12] bg-white px-4 text-sm font-semibold text-[#1b241f] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f4f6f4] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
            <p className="mt-2.5 text-xs text-[#6f7a73]">
              By saving, you authorize payments to be routed to this account.
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
