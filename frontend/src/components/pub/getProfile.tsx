// hooks/useProfileUrl.ts
import { useEffect, useState } from "react";
import { GetUsersById } from "../../services/auth";
import { useUserID } from "./decodetoken";

export function useProfileUrl(): string {
  const [url, setUrl] = useState<string>("");
  const id = useUserID();

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      try {
        const res = await GetUsersById(id);
        if (res && res.data?.avatar_url) {
          setUrl(res.data.avatar_url);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchData();
  }, [id]);

  return url;
}
