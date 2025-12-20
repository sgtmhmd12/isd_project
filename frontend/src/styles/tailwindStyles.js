// src/styles/tailwindStyles.js

// 🔵 Layout & Containers
export const pageWrapper = "p-6 space-y-6";
export const card = "bg-white p-6 rounded-xl shadow";
export const section = "bg-white p-4 rounded-lg shadow";

// 🟡 Typography
export const pageTitle = "text-2xl font-bold text-gray-800 capitalize";
export const sectionTitle = "text-lg font-semibold text-gray-700 mb-2";
export const cardTitle = "text-xl font-semibold text-blue-800";
export const label = "text-sm text-gray-600";
export const errorText = "text-sm text-red-600";
export const successText = "text-sm text-green-600";
export const subtleText = "text-sm text-gray-500";

// 🟢 Buttons
export const button = "px-4 py-2 rounded font-medium transition";
export const primaryButton = `${button} bg-blue-600 text-white hover:bg-blue-700`;
export const secondaryButton = `${button} bg-gray-200 text-gray-700 hover:bg-gray-300`;
export const dangerButton = `${button} bg-red-500 text-white hover:bg-red-600`;
export const successButton = `${button} bg-green-500 text-white hover:bg-green-600`;
export const smallButton = "px-3 py-1 rounded text-xs";

// 🔴 Inputs
export const input = "w-full border rounded px-3 py-2 text-sm";
export const inputSmall = "border px-2 py-1 rounded text-xs";

// 🟣 Table
export const table = "w-full text-sm border border-gray-200";
export const tableHead = "bg-gray-100 text-gray-700";
export const tableCell = "px-4 py-2 border";

// ⚪ Status Badges
export const statusBadge = {
  onTime: "bg-green-100 text-green-700",
  late: "bg-yellow-100 text-yellow-700",
  absent: "bg-red-100 text-red-700",
};

// 🧭 Sidebar Nav
export const navButton =
  "w-full text-left px-4 py-2 bg-blue-50 hover:bg-blue-100 rounded";
