"use client";

import { useCallback } from "react";
import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

export function PrintButton() {
  const handlePrint = useCallback(() => {
    if (typeof window !== "undefined") {
      window.print();
    }
  }, []);

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="gap-1 print:hidden"
      onClick={handlePrint}
    >
      <Printer className="h-3.5 w-3.5" />
      <span>Print / save as PDF</span>
    </Button>
  );
}

