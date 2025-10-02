import { useState, useEffect } from 'react';
import { ChronicDisease } from '../../../interface/healthstats';
import { GetAllChronicDiseases as GetRealChronicDieases } from '../../../services/chronicdiseases';

// Mock service function - replace with actual implementation
const GetAllChronicDiseases = async () => {
  // Simulating API call
  return new Promise<{ status: number; data: ChronicDisease[] }>((resolve) => {
    setTimeout(() => {
      resolve({
        status: 200,
        data: [
          { ID: 1, name: 'เบาหวาน' },
          { ID: 2, name: 'ความดันโลหิตสูง' },
          { ID: 3, name: 'โรคหัวใจ' },
          { ID: 4, name: 'โรคไตเรื้อรัง' },
          { ID: 5, name: 'โรคไขมันในเลือดสูง' },
          { ID: 6, name: 'โรคหลอดเลือดสมอง' },
          { ID: 7, name: 'โรคปอดเรื้อรัง' },
          { ID: 8, name: 'โรคข้อเข่าเสื่อม' },
        ]
      });
    }, 1000);
  });
};

export const useChronicDiseases = () => {
  const [diseases, setDiseases] = useState<ChronicDisease[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDiseases = async () => {
      try {
        setLoading(true);
        const response = await GetRealChronicDieases();
       
        if (response.status === 200) {
          setDiseases(response.data);
          
        } else {
          setError('ไม่สามารถโหลดข้อมูลโรคประจำตัวได้');
        }
      } catch (err) {
        setError('เกิดข้อผิดพลาดในการโหลดข้อมูล');
      } finally {
        setLoading(false);
      }
    };

    fetchDiseases();
  }, []);

  return { diseases, loading, error };
};