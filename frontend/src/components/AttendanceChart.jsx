import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export default function AttendanceChart({ data }) {
  const formattedData = data.map((item) => {
    const [wh, wm] = item.worked_hours.split(":").map(Number);
    const [oh, om] = item.overtime_hours.split(":").map(Number);
    const [rh, rm] = item.remaining_hours?.split(":").map(Number) || [0, 0];

    return {
      date: item.date,
      Worked: wh + wm / 60,
      Overtime: oh + om / 60,
      Remaining: rh + rm / 60,
      Status: item.status,
    };
  });

  const averageWorked =
    formattedData.reduce((sum, item) => sum + item.Worked, 0) /
    formattedData.length;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      const status = payload[0]?.payload?.Status || "";
      const statusColor =
        status === "On Time"
          ? "#10b981"
          : status === "Late"
          ? "#facc15"
          : "#ef4444";

      return (
        <div className="bg-white p-3 border border-gray-200 rounded shadow text-sm space-y-1">
          <div className="font-semibold text-gray-800">{label}</div>
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-3 h-3 rounded-full"
              style={{ backgroundColor: statusColor }}
            />
            <span className="text-gray-600 text-xs italic">{status}</span>
          </div>
          {payload.map((entry, index) => (
            <div key={index} className="text-gray-700">
              <span
                className="inline-block w-3 h-3 rounded-full mr-2"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}: {entry.value.toFixed(2)} hrs
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
      <h2 className="text-xl font-bold text-blue-700 mb-4">
        Attendance Overview
      </h2>

      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={formattedData} barCategoryGap="20%">
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            stroke="#94a3b8"
            padding={{ left: 10, right: 10 }}
          />
          <YAxis
            label={{
              value: "Hours",
              angle: -90,
              position: "insideLeft",
              fill: "#334155",
              fontSize: 13,
              offset: 10,
            }}
            tick={{ fontSize: 12 }}
            stroke="#94a3b8"
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            align="center"
            iconType="circle"
            wrapperStyle={{ paddingTop: "12px" }}
          />
          <Bar
            dataKey="Worked"
            fill="#3b82f6"
            radius={[8, 8, 0, 0]}
            name="Worked Hours"
          />
          <Bar
            dataKey="Remaining"
            fill="#facc15"
            radius={[8, 8, 0, 0]}
            name="Remaining"
          />
          <Bar
            dataKey="Overtime"
            fill="#10b981"
            radius={[8, 8, 0, 0]}
            name="Overtime"
          />
          <Line
            type="monotone"
            dataKey={() => averageWorked}
            stroke="#6366f1"
            strokeDasharray="4 2"
            name="Avg Worked"
            dot={false}
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
