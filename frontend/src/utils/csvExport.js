export function exportToCSV(filename, rows) {
    if (!rows || !rows.length) return;
  
    const headers = Object.keys(rows[0]);
    const csvContent = [
      headers.join(","), 
      ...rows.map(row => headers.map(h => `"${row[h] ?? ''}"`).join(","))
    ].join("\n");
  
    const blob = new Blob([csvContent], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
  }