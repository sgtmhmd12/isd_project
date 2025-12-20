import { Navigate } from "react-router-dom";

export default function PrivateHRRoute({ children }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token || role !== "hr") {
    return <Navigate to="/login" replace />;
  }

  return children;
}
