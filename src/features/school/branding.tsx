"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { apiRequest } from "@/lib/api/client";
import { useBrand } from "../shared/brand";

const MAX = 1024 * 1024;

const asBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("The file could not be read."));
    r.readAsDataURL(file);
  });

function Slot({
  slot,
  title,
  hint,
  image,
  wide = false,
  onChanged,
}: {
  slot: string;
  title: string;
  hint: string;
  image: string | null | undefined;
  wide?: boolean;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const save = async (data: string, done: string) => {
    setBusy(true);
    try {
      await apiRequest("/school/branding", { method: "PUT", body: { slot, data } });
      toast({ title: done });
      onChanged();
    } catch (e) {
      toast({
        title: "Couldn’t save",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };
  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (file.size > MAX) {
      toast({ title: "The picture is larger than 1 MB", tone: "error" });
      return;
    }
    await save(await asBase64(file), "Saved");
  };
  return (
    <div className="grid gap-2">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-muted text-xs">{hint}</p>
      <div
        className={`border-line bg-paper grid place-items-center rounded-lg border border-dashed p-2 ${wide ? "h-40" : "h-28"}`}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={title} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-muted text-xs">Nothing uploaded</span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm">
          <span className="sr-only">Choose a picture for {title}</span>
          <input
            type="file"
            accept="image/png,image/jpeg"
            disabled={busy}
            onChange={(e) => void pick(e.target)}
            className="block w-full max-w-56 text-xs"
          />
        </label>
        {image ? (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => save("", "Removed")}>
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** The logo, principal's signature and the school's own certificate designs. */
export function Branding() {
  const { brand, ready, reload } = useBrand();
  if (!ready) return <LoadingBlock rows={3} />;
  return (
    <div className="grid max-w-4xl gap-5">
      <Card className="grid gap-5">
        <CardHeader
          title="Logo and signature"
          hint="Printed on fee bills, receipts, report cards, certificates and ID cards."
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <Slot
            slot="logo"
            title="School logo"
            hint="A square PNG or JPEG, up to 1 MB."
            image={brand.logo}
            onChanged={reload}
          />
          <Slot
            slot="principal-sign"
            title="Principal’s signature"
            hint="A signature on a plain background."
            image={brand.principalSign}
            onChanged={reload}
          />
        </div>
        <p className="text-muted text-xs">
          The school name, address and phone come from the school’s details. Ask ZAQSA support to
          change them.
        </p>
      </Card>
      <Card className="grid gap-5">
        <CardHeader
          title="Your certificate designs"
          hint="Upload a scan or picture of your school’s own certificate (without the student’s details). The system writes the student’s details onto it, so every certificate looks exactly like yours."
        />
        <div className="grid gap-6 sm:grid-cols-2">
          {(
            [
              ["bonafide", "Bonafide certificate"],
              ["character", "Character certificate"],
              ["transfer", "Transfer certificate"],
              ["study", "Study certificate"],
            ] as const
          ).map(([t, label]) => (
            <Slot
              key={t}
              slot={`cert-${t}`}
              title={label}
              hint="Landscape picture, up to 1 MB. Leave empty to use the standard design."
              image={brand.templates[t]}
              wide
              onChanged={reload}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
