"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { useBrand } from "../shared/brand";
import { FamilyBill, type FamilyBillData } from "../shared/print-sheets";
import { useData } from "../shared/use-data";

/** Every child's charges on one bill, with the school's logo, ready to print. */
export function FamilyBillCard() {
  const { brand } = useBrand();
  const d = useData<FamilyBillData>("/me/invoices", { items: [], totalBalance: 0 });
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock rows={2} />;
  if (!d.data.items.length) return null;
  return (
    <Card className="mb-5 rounded-xl border-[#E5E7EB] bg-white shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] hover:translate-y-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[#142019]">Fee bill for the whole family</h2>
        <Button asChild variant="ghost" size="sm" className="rounded-xl border-[#E5E7EB]">
          <Link href="/parent/print/familybill/all">Print bill</Link>
        </Button>
      </div>
      <FamilyBill data={d.data} brand={brand} />
    </Card>
  );
}
