import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export default function WorkHoursChart({ data }) {
  return (
    <div className="bg-white p-4 shadow rounded-lg">
      <h2 className="text-lg font-semibold mb-2">Weekly Hours Overview</h2>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data}>
          <XAxis dataKey="date" />
          <YAxis unit="h" />
          <Tooltip />
          <Bar dataKey="worked" fill="#4ade80" />
          <Bar dataKey="required" fill="#60a5fa" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
