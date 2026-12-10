"use client";
import { Download, FileText } from "lucide-react";
import * as XLSX from "xlsx";

export type ReportSheet = { name: string; rows: Record<string, string | number>[] };

/** Saves the analytics page as an Excel workbook, one sheet per section (data comes from the server page). */
export default function DownloadReport({ fileName, sheets }: { fileName: string; sheets: ReportSheet[] }) {
  const download = () => {
    const wb = XLSX.utils.book_new();
    for (const s of sheets) {
      const ws = XLSX.utils.json_to_sheet(s.rows.length ? s.rows : [{ Note: "No data in this range" }]);
      ws["!cols"] = Object.keys(s.rows[0] ?? { Note: "" }).map((k) => ({ wch: Math.max(10, k.length + 2, ...s.rows.map((r) => String(r[k] ?? "").length + 1)) }));
      XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    }
    XLSX.writeFile(wb, fileName);
  };
  return (
    <button type="button" onClick={download}
      className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-[#1c1812] bg-[#0f6b63] px-4 text-sm font-bold text-white shadow-[0_3px_0_#1c1812] transition hover:bg-[#0b4f49] active:translate-y-0.5 active:shadow-none">
      <Download className="h-4 w-4" /> Download report
    </button>
  );
}

/** Opens the browser's print window ("Save as PDF"); print styles in globals.css strip menus and buttons. */
export function DownloadPdf({ fileName }: { fileName: string }) {
  const print = () => {
    const title = document.title;
    document.title = fileName; // becomes the suggested PDF file name
    window.print();
    document.title = title;
  };
  return (
    <button type="button" onClick={print}
      className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-[#1c1812] bg-white px-4 text-sm font-bold text-[#1c1812] shadow-[0_3px_0_#1c1812] transition hover:bg-slate-50 active:translate-y-0.5 active:shadow-none">
      <FileText className="h-4 w-4" /> Download PDF
    </button>
  );
}
