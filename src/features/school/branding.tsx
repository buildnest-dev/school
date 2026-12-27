"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { useData } from "../shared/use-data";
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

interface ClassRow {
  id: string;
  name: string;
  sections: { id: string; name: string }[];
}

const SIGNS: [string, string, string][] = [
  ["vice-principal-sign", "Vice principal’s signature", "A signature on a plain background."],
  ["exam-controller-sign", "Exam controller’s signature", "Printed on results and admit cards."],
  ["accountant-sign", "Accountant’s signature", "Printed on fee receipts and bills."],
  ["librarian-sign", "Librarian’s signature", "Printed on library clearance and no-dues."],
];
const STAMPS: [string, string, string][] = [
  ["school-stamp", "School stamp / seal", "Round or square stamp, on a plain background."],
  ["accountant-stamp", "Accountant’s stamp", "Used on fee receipts."],
  ["librarian-stamp", "Librarian’s stamp", "Used on library papers."],
  ["other-stamp", "Any other stamp", "For example the office or exam-cell stamp."],
];
const DESIGNS: [string, string][] = [
  ["tpl-report-card", "Report card (result) design"],
  ["tpl-marksheet", "Marksheet design"],
  ["tpl-admit-card", "Admit card design"],
  ["tpl-fee-receipt", "Fee receipt design"],
  ["tpl-id-card", "ID card design"],
  ["tpl-merit", "Merit certificate design"],
  ["tpl-appreciation", "Appreciation certificate design"],
  ["tpl-letterhead", "Letterhead design"],
];

/** The logo, signatures, stamps and the school's own designs for every printed paper. */
const ZAQSA_GREEN = "#1d9669";

/** Relative luminance (WCAG) of a #rrggbb colour. */
function luminance(hex: string) {
  const ch = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}
/** Contrast of white text on the colour: menu labels sit on it, so it must stay readable. */
export const whiteContrast = (hex: string) => 1.05 / (luminance(hex) + 0.05);

function SchoolColour({ current, onChanged }: { current: string | null; onChanged: () => void }) {
  const { toast } = useToast();
  const [colour, setColour] = useState(current ?? ZAQSA_GREEN);
  const [busy, setBusy] = useState(false);
  const valid = /^#[0-9a-fA-F]{6}$/.test(colour);
  const readable = valid && whiteContrast(colour) >= 3;
  const save = async (value: string | null) => {
    setBusy(true);
    try {
      await apiRequest("/school/branding", { method: "PATCH", body: { brandColor: value } });
      toast({ title: value ? "School colour saved" : "Back to the ZAQSA green" });
      onChanged();
      // The menu and buttons take the colour from the page frame, which loads it once.
      window.location.reload();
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
  return (
    <Card className="grid gap-4">
      <CardHeader
        title="School colour"
        hint="The menu, the selected item and the main buttons take this colour for everyone at your school."
      />
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1.5 text-sm font-semibold">
          Colour
          <input
            type="color"
            value={valid ? colour : ZAQSA_GREEN}
            onChange={(e) => setColour(e.target.value)}
            className="h-12 w-20 cursor-pointer rounded-md border border-[#8a8d84] bg-white p-1"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          Code
          <input
            value={colour}
            onChange={(e) => setColour(e.target.value.trim())}
            maxLength={7}
            className="h-12 w-32 rounded-md border border-[#8a8d84] bg-white px-3 font-mono text-sm"
          />
        </label>
        <span
          aria-hidden="true"
          className="inline-flex h-12 items-center rounded-xl px-4 text-sm font-semibold text-white"
          style={{ background: valid ? colour : ZAQSA_GREEN }}
        >
          Dashboard
        </span>
      </div>
      {valid && !readable ? (
        <p role="alert" className="text-bad text-sm">
          This colour is too light: white menu text on it would be hard to read. Pick a darker one.
        </p>
      ) : null}
      {!valid ? (
        <p role="alert" className="text-bad text-sm">
          Enter a colour code like #1d9669.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !readable} onClick={() => save(colour.toLowerCase())}>
          Save colour
        </Button>
        {current ? (
          <Button variant="ghost" disabled={busy} onClick={() => save(null)}>
            Use the ZAQSA green
          </Button>
        ) : null}
      </div>
    </Card>
  );
}

export function Branding() {
  const { brand, ready, reload } = useBrand();
  const extras = useData<{ files: Record<string, string> }>("/school/branding?extras=1", {
    files: {},
  });
  const classes = useAsync(() => apiRequest<ClassRow[]>("/classes"), []);
  if (!ready) return <LoadingBlock rows={3} />;
  const files = extras.data?.files ?? {};
  const changed = () => {
    reload();
    extras.reload();
  };
  const grid = "grid gap-6 sm:grid-cols-2";
  return (
    <div className="grid max-w-4xl gap-5">
      <SchoolColour current={brand.brandColor ?? null} onChanged={changed} />
      <Card className="grid gap-5">
        <CardHeader
          title="Logo and principal’s signature"
          hint="Printed on fee bills, receipts, report cards, certificates and ID cards."
        />
        <div className={grid}>
          <Slot
            slot="logo"
            title="School logo"
            hint="A square PNG or JPEG, up to 1 MB."
            image={brand.logo}
            onChanged={changed}
          />
          <Slot
            slot="principal-sign"
            title="Principal’s signature"
            hint="A signature on a plain background."
            image={brand.principalSign}
            onChanged={changed}
          />
        </div>
        <p className="text-muted text-xs">
          The school name, address and phone come from the school’s details. Ask ZAQSA support to
          change them.
        </p>
      </Card>
      <Card className="grid gap-5">
        <CardHeader
          title="Other signatures"
          hint="Vice principal, exam controller, accountant and librarian."
        />
        <div className={grid}>
          {SIGNS.map(([slot, title, hint]) => (
            <Slot
              key={slot}
              slot={slot}
              title={title}
              hint={hint}
              image={files[slot]}
              onChanged={changed}
            />
          ))}
        </div>
      </Card>
      <Card className="grid gap-5">
        <CardHeader
          title="Class teacher signatures"
          hint="One for each section. Printed on that class’s report cards."
        />
        {classes.data?.length ? (
          <div className={grid}>
            {classes.data.flatMap((c) =>
              c.sections.map((s) => (
                <Slot
                  key={s.id}
                  slot={`class-sign-${s.id}`}
                  title={`Class teacher, ${c.name} ${s.name}`}
                  hint="A signature on a plain background."
                  image={files[`class-sign-${s.id}`]}
                  onChanged={changed}
                />
              )),
            )}
          </div>
        ) : (
          <p className="text-muted text-sm">
            Add classes first, then upload each class teacher’s signature here.
          </p>
        )}
      </Card>
      <Card className="grid gap-5">
        <CardHeader
          title="Stamps"
          hint="School stamp, accountant, librarian and any other stamp."
        />
        <div className={grid}>
          {STAMPS.map(([slot, title, hint]) => (
            <Slot
              key={slot}
              slot={slot}
              title={title}
              hint={hint}
              image={files[slot]}
              onChanged={changed}
            />
          ))}
        </div>
      </Card>
      <Card className="grid gap-5">
        <CardHeader
          title="Your certificate designs"
          hint="Upload a scan or picture of your school’s own certificate (without the student’s details). The system writes the student’s details onto it, so every certificate looks exactly like yours."
        />
        <div className={grid}>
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
              onChanged={changed}
            />
          ))}
        </div>
      </Card>
      <Card className="grid gap-5">
        <CardHeader
          title="Your result, receipt and card designs"
          hint="Report card, marksheet, admit card, fee receipt, ID card, merit and appreciation certificates and letterhead."
        />
        <div className={grid}>
          {DESIGNS.map(([slot, title]) => (
            <Slot
              key={slot}
              slot={slot}
              title={title}
              hint="A scan or picture without the student’s details, up to 1 MB."
              image={files[slot]}
              wide
              onChanged={changed}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
