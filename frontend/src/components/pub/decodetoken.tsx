import { useEffect, useState } from 'react';
import { jwtDecode } from 'jwt-decode';

interface JwtPayload {
  user_id?: string;
  username?:string;
  email?: string;
  role_id?: string;
  AcceptPolicy:boolean;
  exp: number;
  iss: string;
}

export function useUserID(): string | undefined {
  const [userId, setUserId] = useState<string | undefined>();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode<JwtPayload>(token);
        if (decoded?.user_id) {
          setUserId(decoded.user_id);
        }
      } catch (error) {
        console.error('Error decoding token:', error);
      }
    }
  }, []);

  return userId;
}

export function useRoleID(): string | undefined {
  const [roleId, setRoleId] = useState<string | undefined>();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode<JwtPayload>(token);
        if (decoded?.role_id) {
          setRoleId(decoded.role_id);
        }
      } catch (error) {
        console.error('Error decoding token:', error);
      }
    }
  }, []);

  return roleId;
}

export function useUserName(): string | undefined {
  const [userName, setuserName] = useState<string | undefined>();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode<JwtPayload>(token);
        if (decoded?.user_id) {
          setuserName(decoded.username);
        }
      } catch (error) {
        console.error('Error decoding token:', error);
      }
    }
  }, []);

  return userName;
}