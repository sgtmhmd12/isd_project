import React from "react";

export default function AttendanceTable({ records = [], period, onPeriodChange, onExport }) {
  return (
    <div className="bg-white p-4 rounded-xl shadow-md">
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        
        <div className="flex items-center gap-3">
          <select
            value={period}
            onChange={(e) => onPeriodChange(e.target.value)}
            className="border px-3 py-1 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          {onExport && (
            <button
              onClick={onExport}
              className="px-3 py-1 bg-sky-600 text-white rounded text-sm hover:bg-sky-700"
            >
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm table-auto min-w-[600px]">
          <thead className="bg-gray-100 text-gray-700 text-left text-xs uppercase tracking-wide">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Worked</th>
              <th className="px-4 py-2">Remaining</th>
              <th className="px-4 py-2">Overtime</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="text-gray-700">
            {records.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center py-6 text-gray-400">
                  No attendance records found.
                </td>
              </tr>
            ) : (
              records.map((rec) => {
                const hours = parseFloat(rec.worked_hours.split(":")[0]) || 0;
                const workedPercent = Math.min((hours / 8) * 100, 100);

                return (
                  <tr
                    key={rec.date}
                    className="border-t even:bg-gray-50 hover:bg-sky-50 transition"
                  >
                    <td className="px-4 py-2 font-medium">{rec.date}</td>
                    <td className="px-4 py-2">
                      <div className="flex flex-col gap-1">
                        <span>{rec.worked_hours}</span>
                        <div className="w-full bg-gray-200 h-2 rounded">
                          <div
                            className="bg-sky-500 h-2 rounded"
                            style={{ width: `${workedPercent}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2">{rec.remaining_hours || "--"}</td>
                    <td className="px-4 py-2">{rec.overtime_hours || "--"}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          rec.status === "On Time"
                            ? "bg-green-100 text-green-700"
                            : rec.status === "Late"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {rec.status || "Absent"}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
