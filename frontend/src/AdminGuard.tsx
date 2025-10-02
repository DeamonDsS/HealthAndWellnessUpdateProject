import { Navigate, Outlet } from "react-router-dom";
import { useRoleID } from "./components/pub/decodetoken";

export default function AdminGuard() {
  const rawRole = useRoleID();
  const roleID = Number(rawRole);
  if (rawRole === undefined || rawRole === null || isNaN(roleID)) {
    // You could show a loading spinner here instead
    return <div>Loading...</div>;
  }
  const isAdmin = roleID === 1;
  return isAdmin ? <Outlet /> : <Navigate to="/unauthorized" />;
}

export  function StaffGuard() {
  const rawRole = useRoleID();
  const roleID = Number(rawRole);
  if (rawRole === undefined || rawRole === null || isNaN(roleID)) {
    // You could show a loading spinner here instead
    return <div>Loading...</div>;
  }
  const isAdmin = roleID === 1 || roleID === 2;
  return isAdmin ? <Outlet /> : <Navigate to="/unauthorized" />;
}