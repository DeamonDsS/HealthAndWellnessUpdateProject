import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
const VerifyEmail: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('กำลังตรวจสอบลิงก์ยืนยันอีเมล...');
   const apiUrl = import.meta.env.VITE_API_URL;
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token');

    if (localStorage.getItem(`verified_${token}`) === 'true') {
      setStatus('success');
      setMessage('ยืนยันอีเมลสำเร็จแล้ว');
      return;
    }

    if (!token) {
      setStatus('error');
      setMessage('ไม่พบโทเคนสำหรับยืนยัน');
      return;
    }

    axios
      .get(apiUrl+`/verify?token=${token}`)
      .then((res) => {
        // ตรวจสอบว่าอีเมลยืนยันแล้วหรือยัง
        if (res.data.isEmailVerified== true) {
          localStorage.setItem(`verified_${token}`, 'true'); 
          setStatus('success');
          setMessage(res.data.message || 'ยืนยันอีเมลสำเร็จแล้ว');
        } else {
          setStatus('error');
          setMessage('ลิงก์ไม่ถูกต้อง หรือหมดอายุแล้ว');
        }
      })
      .catch(() => {
        setStatus('error');
        setMessage('ลิงก์ไม่ถูกต้อง หรือหมดอายุแล้ว');
      });
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 px-4">
      <div className="bg-white shadow-md rounded-2xl p-8 max-w-md w-full text-center">
        {status === 'loading' && (
          <div className="flex flex-col items-center space-y-4">
            <Loader2 className="animate-spin text-blue-500" size={48} />
            <p className="text-gray-600">{message}</p>
            <p className="text-blue-700"> <a href="/signin" className="block hover:underline">เข้าสู่ระบบเลย !!</a></p>
          </div>
        )}

        {status === 'success' && (
          <div className="flex flex-col items-center space-y-4">
            <CheckCircle className="text-green-500" size={48} />
            <h2 className="text-xl font-semibold text-green-600">ยืนยันอีเมลสำเร็จ</h2>
            <p className="text-gray-600">{message}</p>
            <p className="text-blue-700"> <a href="/signin" className="block hover:underline">เข้าสู่ระบบ !!</a></p>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center space-y-4">
            <XCircle className="text-red-500" size={48} />
            <h2 className="text-xl font-semibold text-red-600">ลิงก์ไม่ถูกต้อง</h2>
            <p className="text-gray-600">{message}</p>
            <p className="text-blue-700"> <a href="/signup" className="block hover:underline">สร้างบัญชีผู้ใช้ใหม่ !!</a></p>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
