export interface ExportColumn {
  key: string;
  label: string;
  format?: (value: unknown) => string;
}

export interface DateRange {
  startDate: Date | null;
  endDate: Date | null;
  preset?: "7days" | "30days" | "90days" | "all" | "custom";
}

export function formatDateRange(range: DateRange): string {
  if (!range.startDate && !range.endDate) return "All Time";
  const format = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  if (range.startDate && range.endDate) {
    return `${format(range.startDate)} - ${format(range.endDate)}`;
  }
  if (range.startDate) return `From ${format(range.startDate)}`;
  if (range.endDate) return `Until ${format(range.endDate)}`;
  return "All Time";
}

export function getDateRangeFromPreset(preset: string): DateRange {
  const now = new Date();
  const endDate = new Date(now);
  let startDate: Date | null = null;

  switch (preset) {
    case "7days":
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 7);
      break;
    case "30days":
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 30);
      break;
    case "90days":
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 90);
      break;
    case "all":
    default:
      return { startDate: null, endDate: null, preset: "all" };
  }

  return { startDate, endDate, preset: preset as DateRange["preset"] };
}

function escapeCSV(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function generateCSV<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn[]
): string {
  const headers = columns.map((col) => escapeCSV(col.label)).join(",");

  const rows = data.map((row) => {
    return columns
      .map((col) => {
        const value = row[col.key];
        const formatted = col.format ? col.format(value) : String(value ?? "");
        return escapeCSV(formatted);
      })
      .join(",");
  });

  return [headers, ...rows].join("\n");
}

export function downloadCSV(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generatePDFHTML<T extends Record<string, unknown>>(
  title: string,
  data: T[],
  columns: ExportColumn[],
  summary?: { label: string; value: string | number }[]
): string {
  const dateGenerated = new Date().toLocaleString("en-US", {
    dateStyle: "long",
    timeStyle: "short",
  });

  const tableHeaders = columns.map((col) => `<th>${col.label}</th>`).join("");
  const tableRows = data
    .map((row) => {
      const cells = columns
        .map((col) => {
          const value = row[col.key];
          const formatted = col.format ? col.format(value) : String(value ?? "");
          return `<td>${formatted}</td>`;
        })
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  const summarySection = summary
    ? `
    <div class="summary">
      <h3>Summary</h3>
      <div class="summary-grid">
        ${summary.map((s) => `<div class="summary-item"><span class="label">${s.label}</span><span class="value">${s.value}</span></div>`).join("")}
      </div>
    </div>
  `
    : "";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #1a1a1a; }
    .header { margin-bottom: 30px; border-bottom: 2px solid #e5e5e5; padding-bottom: 20px; }
    .header h1 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
    .header .date { color: #666; font-size: 14px; }
    .summary { margin-bottom: 30px; background: #f9fafb; padding: 20px; border-radius: 8px; }
    .summary h3 { font-size: 16px; margin-bottom: 12px; color: #374151; }
    .summary-grid { display: flex; gap: 24px; flex-wrap: wrap; }
    .summary-item { display: flex; flex-direction: column; }
    .summary-item .label { font-size: 12px; color: #6b7280; text-transform: uppercase; }
    .summary-item .value { font-size: 20px; font-weight: 600; color: #111827; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: #f3f4f6; text-align: left; padding: 12px; font-size: 12px; font-weight: 600; text-transform: uppercase; color: #374151; border-bottom: 2px solid #e5e5e5; }
    td { padding: 12px; border-bottom: 1px solid #e5e5e5; font-size: 14px; }
    tr:hover { background: #f9fafb; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #9ca3af; }
    @media print {
      body { padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${title}</h1>
    <p class="date">Generated on ${dateGenerated}</p>
  </div>
  ${summarySection}
  <table>
    <thead>
      <tr>${tableHeaders}</tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>
  <div class="footer">
    <p>LibLearn LMS Report - ${data.length} records</p>
  </div>
</body>
</html>
`;
}

export function downloadPDF(htmlContent: string, filename: string): void {
  const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const printWindow = window.open(url, "_blank");

  if (printWindow) {
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
      }, 250);
    };
  }

  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null) return "-";
  return `${Math.round(value)}%`;
}

export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes == null) return "-";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}
