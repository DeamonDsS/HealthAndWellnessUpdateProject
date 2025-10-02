// file: components/quizData/hook/useQuizLists.ts

import { useState, useEffect, useCallback } from 'react';
import { QuizListItem, QuizListPayload, QuizSession } from '../../../interface/quiz';
import { 
  getAllQuizLists, 
  createQuizList, 
  deleteQuizListById 
} from '../../../services/quiz/quiz-list'; // เราจะใช้ service ของ QuizList
import { GetAllSessionsForAdmin } from '../../../services/quiz/quiz-session';

export const useQuizLists = () => {
  const [quizLists, setQuizLists] = useState<QuizListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allSessions, setAllSessions] = useState<Pick<QuizSession, 'ID' | 'ended_at'>[]>([]); // 2. สร้าง State ใหม่

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // 3. ใช้ Promise.all เพื่อดึงข้อมูล 2 อย่างพร้อมกัน
      const [listsRes, sessionsRes] = await Promise.all([
        getAllQuizLists(),
        GetAllSessionsForAdmin()
      ]);

      if (listsRes.status === 200) {
        setQuizLists(listsRes.data);
      } else {
        throw new Error('Failed to fetch quiz lists');
      }

      if (sessionsRes.status === 200) {
        setAllSessions(sessionsRes.data);
      } else {
        // ไม่ต้อง throw error ก็ได้ ถ้าข้อมูล session ไม่สำคัญเท่า quiz list
        console.error('Failed to fetch sessions');
        setAllSessions([]);
      }

    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- 1. เปลี่ยนจากการ fetchQuestions มาเป็น fetchQuizLists ---
 const fetchQuizLists = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. เรียก API
      const response = await getAllQuizLists();

      // 2. ถ้าโค้ดมาถึงตรงนี้ได้ แสดงว่า API สำเร็จ (status 2xx)
      // ตรวจสอบให้แน่ใจว่าเป็น Array ก่อน set state
      setQuizLists(Array.isArray(response.data) ? response.data : []);

    } catch (err: any) {
      // 3. ถ้า API ล้มเหลว (status 4xx, 5xx) โค้ดจะมาทำงานที่นี่
      console.error("Error fetching quiz lists in hook:", err);

      // ดึงข้อความ Error จาก response ของ axios
      const errorMessage = 
        err.response?.data?.details || // สำหรับ GORM errors
        err.response?.data?.error   || // สำหรับ custom errors
        err.response?.data?.message || // สำหรับ general messages
        err.message;                   // Fallback

      setError(errorMessage);
      setQuizLists([]); // ตั้งค่าเป็น Array ว่างเมื่อเกิด Error
    } finally {
      setLoading(false);
    }
  }, []);

  // fetch all quiz lists on mount
  useEffect(() => {
    fetchQuizLists();
  }, [fetchQuizLists]);


  // --- 2. เปลี่ยนจากการ createQuestion มาเป็น addQuizList ---
  const addQuizList = async (payload: QuizListPayload): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const response = await createQuizList(payload);

      if (response.status === 201) { // 201 Created
        // แทนที่จะ fetch ใหม่ทั้งหมด, เราสามารถเพิ่มข้อมูลใหม่เข้าไปใน state ได้เลย
        // เพื่อ performance ที่ดีกว่า
        const createdQuizList = response.data.data;
        setQuizLists(prev => [createdQuizList, ...prev]);
        return true;
      }
      
      // ถ้า status ไม่ใช่ 201, โยน error
      throw new Error(response.data?.error || 'Failed to create quiz list');

    } catch (err: any) {
      console.error("Error creating quiz list:", err);
      const errorMessage = err.response?.data?.error || err.message || 'Failed to create quiz list';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // --- 3. เปลี่ยนจากการ deleteQuestion มาเป็น removeQuizList ---
  const removeQuizList = async (quizListId: number): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const response = await deleteQuizListById(quizListId);

      if (response.status === 200) {
        // อัปเดต state โดยการกรองอันที่ถูกลบออกไป
        setQuizLists(prev => prev.filter(list => list.ID !== quizListId));
        return true;
      }

      throw new Error(response.data?.error || 'Failed to delete quiz list');

    } catch (err: any) {
      console.error("Error deleting quiz list:", err);
      const errorMessage = err.response?.data?.error || err.message || 'Failed to delete quiz list';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    quizLists,
    loading,
    error,
    addQuizList,
    removeQuizList,
    // refetch: fetchQuizLists, // 4. เพิ่มฟังก์ชัน refetch ไว้เผื่อต้องการโหลดข้อมูลใหม่
    refetch: fetchData,
    allSessions,
  };
};
