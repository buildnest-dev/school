"use client";

import { useEffect, useState } from "react";

export interface PublicBoard {
  code: string;
  name: string;
  kind: string;
}

/** The boards on the public forms. Until the list arrives the main ones are offered. */
const FALLBACK: PublicBoard[] = ["CBSE", "ICSE", "ISC", "NIOS", "IB", "CAMBRIDGE"].map((c) => ({
  code: c,
  name: c,
  kind: "national",
}));

export function usePublicBoards() {
  const [boards, setBoards] = useState<PublicBoard[]>(FALLBACK);
  useEffect(() => {
    fetch("/api/public/boards")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { boards?: PublicBoard[] } | null) => {
        if (j?.boards?.length) setBoards(j.boards);
      })
      .catch(() => undefined);
  }, []);
  return boards;
}

/** What is stored on the enquiry: the board code, or "Other: <the name typed>". */
export const boardValue = (board: string, other?: string) =>
  board === "OTHER" ? `Other: ${(other ?? "").trim()}` : board;
