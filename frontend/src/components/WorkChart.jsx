import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer,
  LabelList,
} from "recharts";

export default function WorkChart() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeekly = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:5000/employee/attendance/history?period=week", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const raw = await res.json();
        const parsed = raw.map((entry) => {
          const [h, m] = entry.worked_hours.split(":").map(Number);
          const worked = +(h + m / 60).toFixed(1);
          const required = 8;
          const overtime = +(Math.max(worked - required, 0)).toFixed(1);
          return {
            date: entry.date,
            Required: required,
            Worked: worked,
            Overtime: overtime,
          };
        });

        setData(parsed.reverse());
      } catch (err) {
        console.error("Failed to fetch chart data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchWeekly();
  }, []);

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-2xl shadow-md text-center text-sm text-gray-600">
        Loading weekly chart...
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-white via-blue-50 to-blue-100 p-6 rounded-2xl shadow-md w-full h-96">
      <p className="text-sm text-gray-500 mb-4">Required vs Worked vs Overtime</p>

      {data.length === 0 ? (
        <div className="text-center text-sm text-gray-500 mt-16">No data available this week.</div>
      ) : (
        <ResponsiveContainer width="100%" height="80%">
          <BarChart data={data} barGap={8}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              fontSize={12}
              tickFormatter={(value) => {
                const date = new Date(value);
                return date.toLocaleDateString("en-US", { weekday: "short" });
              }}
            />
            <YAxis fontSize={12} />
            <Tooltip
              formatter={(value, name) => [`${value.toFixed(1)} hrs`, name]}
              labelFormatter={(label) => `Date: ${label}`}
            />
            <Legend
              verticalAlign="top"
              height={36}
              iconType="circle"
              wrapperStyle={{ fontSize: "13px", paddingBottom: "8px" }}
            />
            <Bar dataKey="Required" fill="#60a5fa" radius={[4, 4, 0, 0]}>
              <LabelList dataKey="Required" position="top" fontSize={10} />
            </Bar>
            <Bar dataKey="Worked" fill="#34d399" radius={[4, 4, 0, 0]}>
              <LabelList dataKey="Worked" position="top" fontSize={10} />
            </Bar>
            <Bar dataKey="Overtime" fill="#fbbf24" radius={[4, 4, 0, 0]}>
              <LabelList dataKey="Overtime" position="top" fontSize={10} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
