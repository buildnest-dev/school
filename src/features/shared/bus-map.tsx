"use client";

/** The bus on an OpenStreetMap map, with how long ago it last said where it was. */
export function BusMap({ lat, lng, at }: { lat: number; lng: number; at: string | null }) {
  const d = 0.006;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d * 1.6},${lat - d},${lng + d * 1.6},${lat + d}&layer=mapnik&marker=${lat},${lng}`;
  const mins = at ? Math.max(0, Math.round((Date.now() - new Date(at).getTime()) / 60_000)) : null;
  return (
    <div className="grid gap-1">
      <iframe
        title="Where the bus is"
        src={src}
        className="h-56 w-full rounded-lg border"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
      <p className="text-muted text-xs">
        {mins === null ? "" : mins < 1 ? "Updated just now. " : `Updated ${mins} min ago. `}
        <a
          className="underline"
          target="_blank"
          rel="noreferrer noopener"
          href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`}
        >
          Open a bigger map
        </a>
      </p>
    </div>
  );
}
