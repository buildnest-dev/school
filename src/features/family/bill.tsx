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
    <Card className="mb-6 max-w-4xl bg-white">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl">Fee bill for the whole family</h2>
        <Button asChild variant="ghost" size="sm">
          <Link href="/parent/print/familybill/all">Print bill</Link>
        </Button>
      </div>
      <FamilyBill data={d.data} brand={brand} />
    </Card>
  );
}
