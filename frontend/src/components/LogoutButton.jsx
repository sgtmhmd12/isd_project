import { useNavigate } from "react-router-dom";

export default function LogoutButton({ className = "" }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("email");
    navigate("/");
  };

  return (
    <button
      onClick={handleLogout}
      className={`w-full py-2 px-4 rounded-xl bg-gradient-to-r from-red-500 via-pink-500 to-rose-500 text-white hover:from-red-600 hover:to-rose-600 transition-all shadow-md text-sm font-semibold ${className}`}
    >
      Logout
    </button>
  );
}
