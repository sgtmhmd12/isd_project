// src/components/EmployeeHeader.jsx
import { Briefcase, LogOut } from "lucide-react";

export default function EmployeeHeader() {
  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  return (
    <header className="bg-white shadow py-4 px-6 flex justify-between items-center">
      <div className="flex items-center gap-2">
        <Briefcase className="text-blue-600" />
        <h1 className="text-2xl font-bold font-sans text-gray-800 tracking-tight">
          Chrono<span className="text-blue-600">Track</span>
        </h1>
      </div>
      <button
        onClick={handleLogout}
        className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:opacity-90 text-sm font-medium transition"
      >
        <LogOut className="inline w-4 h-4 mr-1 -mt-1" /> Logout
      </button>
    </header>
  );
}
