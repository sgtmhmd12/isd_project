// src/components/PunchButton.jsx
import { useState } from "react";

export default function PunchButton() {
  const [msg, setMsg] = useState("");

  const handle = async () => {
    const token = localStorage.getItem("token");
    console.log("Punch button clicked ✅");

    try {
      const res = await fetch("http://localhost:5000/employee/punch-in", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Punch-in failed");
      }

      setMsg(data.message);
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div className="flex justify-center items-center mt-4">
      <button
        onClick={handle}
        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium shadow"
      >
        Punch In / Out
      </button>
      {msg && <p className="ml-4 text-sm text-green-600">{msg}</p>}
    </div>
  );
}
