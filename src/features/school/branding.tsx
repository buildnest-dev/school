"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { env } from "@/config/env";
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

type Focus = "left" | "center" | "right";
const FOCUS_CLASS: Record<Focus, string> = {
  left: "object-left",
  center: "object-center",
  right: "object-right",
};

/** Why a photo can't be the banner, or null when it can. Any landscape photo fits: it is cropped. */
export function bannerProblem(width: number, height: number): string | null {
  if (width < height * 1.3)
    return "Use a landscape photo, wider than it is tall (4:3, 3:2 or 16:9). Tall and square photos lose too much when cropped.";
  if (width < 1200 || height < 400)
    return `This photo is ${width} × ${height} pixels. Use one at least 1200 × 400 so it stays sharp on big screens.`;
  return null;
}

/** Loads a picked file, checks it, and re-encodes it as a JPEG at most 1920 pixels wide. */
async function prepareBanner(file: File): Promise<{ data: string } | { error: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("bad"));
      i.src = url;
    });
    const problem = bannerProblem(img.naturalWidth, img.naturalHeight);
    if (problem) return { error: problem };
    const scale = Math.min(1, 1920 / img.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.85, 0.75, 0.65]) {
      const data = canvas.toDataURL("image/jpeg", q);
      if (data.length * 0.75 < 950_000) return { data };
    }
    return { error: "This photo is too detailed to send. Try a smaller one." };
  } catch {
    return { error: "This file could not be opened as a picture. Use a JPG, PNG or WebP photo." };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** What the banner looks like with the photo, as on a computer or a phone. */
function BannerPreview({ src, focus, phone }: { src: string; focus: Focus; phone?: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-[#0A3323] ${phone ? "aspect-[16/10] w-44" : "aspect-[5/1] w-full"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className={`absolute inset-0 h-full w-full object-cover ${FOCUS_CLASS[focus]}`}
      />
      <div
        aria-hidden="true"
        className={`absolute inset-0 ${phone ? "bg-[#0A3323]/65" : "bg-[linear-gradient(90deg,rgba(10,51,35,0.96)_0%,rgba(10,51,35,0.88)_38%,rgba(10,51,35,0.42)_60%,rgba(10,51,35,0.06)_82%,transparent_100%)]"}`}
      />
      <p className={`relative px-3 py-2 font-bold text-[#f4e09e] ${phone ? "text-xs" : "text-sm"}`}>
        Good morning!
      </p>
    </div>
  );
}

function BannerSlot({
  current,
  onChanged,
}: {
  current: { v: string; focus: Focus } | null | undefined;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [picked, setPicked] = useState<string | null>(null);
  const [focus, setFocus] = useState<Focus>(current?.focus ?? "center");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = picked ?? (current ? `${env.apiBaseUrl}/school/banner?v=${current.v}` : null);
  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const r = await prepareBanner(file);
    if ("error" in r) {
      setProblem(r.error);
      return;
    }
    setProblem(null);
    setPicked(r.data);
  };
  const send = async (data: string, done: string) => {
    setBusy(true);
    try {
      await apiRequest("/school/branding", {
        method: "PUT",
        body: { slot: "banner", data, focus },
      });
      toast({ title: done });
      setPicked(null);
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
  const save = async () => {
    if (picked) return send(picked, "Banner photo saved");
    // Only the focus changed: send the stored photo again with the new focus.
    const blob = await (await fetch(shown!, { credentials: "include" })).blob();
    const data = await new Promise<string>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.readAsDataURL(blob);
    });
    return send(data, "Banner position saved");
  };
  return (
    <Card className="grid gap-4">
      <CardHeader
        title="Dashboard banner photo"
        hint="Shown behind the welcome message on the staff, parent and student home screens. A landscape photo at least 1200 × 400 pixels; big photos are made smaller for you."
      />
      {shown ? (
        <div className="grid gap-3">
          <p className="text-muted text-xs font-semibold">On a computer</p>
          <BannerPreview src={shown} focus={focus} />
          <p className="text-muted text-xs font-semibold">On a phone</p>
          <BannerPreview src={shown} focus={focus} phone />
          <fieldset className="flex flex-wrap items-center gap-3 text-sm">
            <legend className="mb-1 font-semibold">Keep this part of the photo in view</legend>
            {(["left", "center", "right"] as const).map((f) => (
              <label key={f} className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="banner-focus"
                  checked={focus === f}
                  onChange={() => setFocus(f)}
                />
                {f === "center" ? "Centre" : f[0]!.toUpperCase() + f.slice(1)}
              </label>
            ))}
          </fieldset>
        </div>
      ) : (
        <p className="text-muted text-sm">No photo yet: the built-in campus picture is shown.</p>
      )}
      {problem ? (
        <p role="alert" className="text-bad text-sm">
          {problem}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm">
          <span className="sr-only">Choose a banner photo</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(e) => void pick(e.target)}
            className="block w-full max-w-64 text-xs"
          />
        </label>
        {shown && (picked || focus !== (current?.focus ?? "center")) ? (
          <Button size="sm" disabled={busy} onClick={() => void save()}>
            Save banner
          </Button>
        ) : null}
        {current && !picked ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => void send("", "Banner photo removed")}
          >
            Remove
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
      <BannerSlot current={brand.banner} onChanged={changed} />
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
