import { MdAccessTime, MdTimer, MdAddAlarm, MdWarning } from "react-icons/md";

export default function StatsCards({ summary }) {
  const cards = [
    {
      label: "Worked",
      value: summary.worked_hours,
      iconColor: "border-blue-500 text-blue-700",
    },
    {
      label: "Remaining",
      value: summary.remaining_hours,
      iconColor: "border-sky-500 text-sky-700",
    },
    {
      label: "Overtime",
      value: summary.overtime_hours,
      iconColor: "border-emerald-500 text-emerald-700",
    },
    {
      label: "Status",
      value: summary.status,
      iconColor:
        summary.status === "On Time"
          ? "border-green-500 text-green-700"
          : summary.status === "Late"
          ? "border-yellow-500 text-yellow-700"
          : "border-red-500 text-red-700",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map(({ label, value, iconColor }) => (
        <div
          key={label}
          className={`bg-white p-5 rounded-xl shadow border-l-4 ${iconColor}`}
        >
          <h3 className="text-gray-500 text-sm">{label}</h3>
          <p className={`text-2xl font-bold ${iconColor.split(" ")[1]}`}>{value}</p>
        </div>
      ))}
    </div>
  );
}
