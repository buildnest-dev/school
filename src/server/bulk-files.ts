import { HttpError } from "./auth";

/** Who may upload, see and remove the school's bulk data and documents. */
export const BULK_ROLES = [
  "school_owner",
  "principal",
  "vice_principal",
  "admission_officer",
  "hr",
  "accountant",
] as const;
export const BULK_CATEGORIES = ["students", "staff", "fees", "documents", "other"] as const;
export const MAX_BULK_BYTES = 3 * 1024 * 1024;
export const MAX_BULK_FILES = 300;

export const bulkKey = (tenantId: string, category: string) => `${tenantId}|${category}`;

const ext = (n: string) => n.toLowerCase().split(".").pop() ?? "";

/** A real spreadsheet, document, PDF, picture or CSV (checked by its first bytes, not its name). */
export function readBulkFile(base64: string, name: string): { bytes: Buffer; mime: string } {
  const body = base64.replace(/^data:[^;,]*;base64,/, "");
  if (!/^[A-Za-z0-9+/=\s]+$/.test(body))
    throw new HttpError(422, "bad_file", "The file could not be read.");
  const bytes = Buffer.from(body, "base64");
  if (bytes.length < 4) throw new HttpError(422, "bad_file", "The file is empty.");
  if (bytes.length > MAX_BULK_BYTES)
    throw new HttpError(422, "file_too_big", "Each file can be up to 3 MB. Split it into parts.");
  const e = ext(name);
  const head = bytes.subarray(0, 8).toString("hex");
  if (bytes.subarray(0, 5).toString("latin1") === "%PDF-" && e === "pdf")
    return { bytes, mime: "application/pdf" };
  if (head.startsWith("ffd8ff") && ["jpg", "jpeg"].includes(e))
    return { bytes, mime: "image/jpeg" };
  if (head === "89504e470d0a1a0a" && e === "png") return { bytes, mime: "image/png" };
  if (head.startsWith("504b0304") && ["xlsx", "docx"].includes(e))
    return {
      bytes,
      mime:
        e === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  if (head === "d0cf11e0a1b11ae1" && ["xls", "doc"].includes(e))
    return { bytes, mime: e === "xls" ? "application/vnd.ms-excel" : "application/msword" };
  if (["csv", "txt"].includes(e) && !bytes.subarray(0, 4096).includes(0))
    return { bytes, mime: e === "csv" ? "text/csv" : "text/plain" };
  throw new HttpError(
    422,
    "bad_file",
    "Upload an Excel (.xlsx, .xls), Word (.docx, .doc), PDF, picture (.jpg, .png) or .csv file.",
  );
}
