// src/guards/AdminGuard.tsx (หรือไฟล์ที่คุณเก็บ Guard)

import { Navigate, Outlet } from "react-router-dom";
import { useRoleID } from "./components/pub/decodetoken";
import { StatusIndicator } from "./components/StatusIndicator";

export default function AdminGuard() {
  const rawRole = useRoleID();
  const roleID = Number(rawRole);

  // ⭐️ 2. แสดงหน้า Loading ขณะรอข้อมูล role
  if (rawRole === undefined || rawRole === null || isNaN(roleID)) {
    return (
      <StatusIndicator
        status="loading"
        message="กรุณารอสักครู่..."
        title="กำลังตรวจสอบสิทธิ์"
      />
    );
  }

  const isAdmin = roleID === 1;

  // ⭐️ 3. ถ้าไม่ใช่ Admin ให้แสดงหน้า Error ก่อน Redirect (เป็นทางเลือก)
  // หรือจะใช้ Navigate เหมือนเดิมก็ได้
  return isAdmin ? <Outlet /> : <Navigate to="/unauthorized" />;
}

export function StaffGuard() {
  const rawRole = useRoleID();
  const roleID = Number(rawRole);

  // ⭐️ 4. ใช้หน้า Loading เดียวกันใน StaffGuard
  if (rawRole === undefined || rawRole === null || isNaN(roleID)) {
    return (
      <StatusIndicator
        status="loading"
        message="กรุณารอสักครู่..."
        title="กำลังตรวจสอบสิทธิ์"
      />
    );
  }

  const isStaffOrAdmin = roleID === 1 || roleID === 2;
  return isStaffOrAdmin ? <Outlet /> : <Navigate to="/unauthorized" />;
}
