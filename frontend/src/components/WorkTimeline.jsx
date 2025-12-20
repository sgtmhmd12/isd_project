import { useEffect, useState } from "react";

export default function WorkTimeline() {
  const [blocks, setBlocks] = useState([]);
  const [error, setError] = useState("");

  const fetchTimelineBlocks = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:5000/employee/today-timeline-blocks", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Failed to fetch timeline blocks");
      const data = await res.json();
      setBlocks(data.blocks || []);
    } catch (err) {
      console.error(err);
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchTimelineBlocks();
  }, []);

  const START_HOUR = 8;
  const END_HOUR = 18;
  const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60;

  const getMinutes = (t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };

  const getOffsetPercent = (start) => {
    const mins = getMinutes(start) - START_HOUR * 60;
    return `${(mins / TOTAL_MINUTES) * 100}%`;
  };

  const getWidthPercent = (start, end) => {
    const duration = getMinutes(end) - getMinutes(start);
    return `${(duration / TOTAL_MINUTES) * 100}%`;
  };

  const colorMap = {
    productive: "bg-green-500",
    break: "bg-yellow-400",
    overtime: "bg-blue-500",
  };

  const readableDuration = (start, end) => {
    const mins = getMinutes(end) - getMinutes(start);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h > 0 ? `${h}h` : ""}${m > 0 ? `${m}m` : ""}`;
  };

  const timeLabels = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => {
    const hour = START_HOUR + i;
    return `${hour.toString().padStart(2, "0")}:00`;
  });

  return (
    <div className="space-y-4 mt-6">
      <h3 className="text-sm font-semibold text-gray-700">Workday Timeline</h3>

      {/* Top Labels Above Timeline */}
      <div className="flex justify-center gap-8 text-sm font-medium text-gray-800 mt-2">
  {["productive", "break", "overtime"].map((type) => {
    const all = blocks.filter((b) => b.type === type);
    const totalMinutes = all.reduce((sum, b) => {
      const mins = getMinutes(b.end) - getMinutes(b.start);
      return sum + mins;
    }, 0);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    const label = `${type.charAt(0).toUpperCase() + type.slice(1)}: ${
      h > 0 ? `${h}h` : ""
    }${m > 0 ? `${m}m` : "0m"}`;

    return <div key={type}>{label}</div>;
  })}
</div>
      {/* Timeline Bar */}
      <div className="w-full h-8 rounded overflow-hidden bg-gray-200 relative">
        {blocks.map((block, i) => (
          <div
            key={i}
            className={`h-full absolute ${colorMap[block.type] || "bg-gray-400"} rounded`}
            style={{
              left: getOffsetPercent(block.start),
              width: getWidthPercent(block.start, block.end),
            }}
            title={`${block.type} (${block.start}–${block.end})`}
          />
        ))}
      </div>

      {/* Time Axis Below */}
      <div className="w-full flex justify-between text-[10px] text-gray-500 font-medium pt-1">
        {timeLabels.map((label, i) => (
          <span key={i} className="w-0 flex-1 text-center">
            {label}
          </span>
        ))}
      </div>

      {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
    </div>
  );
}
