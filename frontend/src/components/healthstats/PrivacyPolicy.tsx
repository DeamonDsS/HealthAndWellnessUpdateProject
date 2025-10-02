// src/components/pages/PrivacyPolicy.tsx
import React from 'react';
import { Shield, Database, User, Heart, Activity, Scale, FileText, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PrivacyPolicy: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-900 text-gray-300 font-sans">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        <div className="max-w-4xl mx-auto bg-slate-800/50 rounded-2xl shadow-lg p-8 md:p-12 border border-slate-700">
          
          <div className="text-center mb-10">
            <Shield className="mx-auto h-16 w-16 text-purple-400 mb-4" />
            <h1 className="text-4xl font-bold text-white">นโยบายความเป็นส่วนตัว</h1>
            <p className="text-gray-400 mt-2">มีผลบังคับใช้ ณ วันที่ 22 กันยายน 2568</p>
          </div>

          <div className="space-y-8">
            <section>
              <h2 className="text-2xl font-semibold text-purple-300 mb-3 flex items-center">
                <FileText className="w-6 h-6 mr-3" /> บทนำ
              </h2>
              <p>
                เราให้ความสำคัญอย่างยิ่งต่อความเป็นส่วนตัวของคุณ นโยบายนี้อธิบายถึงวิธีการที่เรารวบรวม, ใช้, เปิดเผย และปกป้องข้อมูลส่วนบุคคลและข้อมูลสุขภาพของคุณเมื่อคุณใช้งานแอปพลิเคชันของเรา การที่คุณใช้งานแอปพลิเคชันนี้ถือว่าคุณได้ยอมรับข้อกำหนดที่ระบุไว้ในนโยบายฉบับนี้
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-purple-300 mb-3 flex items-center">
                <Database className="w-6 h-6 mr-3" /> ข้อมูลที่เราจัดเก็บ
              </h2>
              <p className="mb-4">
                เราจัดเก็บข้อมูลที่คุณให้โดยตรงเพื่อวัตถุประสงค์ในการให้บริการและปรับปรุงประสบการณ์การใช้งานของคุณ ซึ่งประกอบด้วย:
              </p>
              <ul className="space-y-3 list-inside list-disc pl-4">
                <li>
                  <strong className="text-white flex items-center"><User className="w-4 h-4 mr-2 text-blue-400" />ข้อมูลระบุตัวตนและข้อมูลทั่วไป:</strong>
                  <span className="ml-6">อายุ, เพศ, และ User ID ที่ผูกกับบัญชีของคุณ</span>
                </li>
                <li>
                  <strong className="text-white flex items-center"><Scale className="w-4 h-4 mr-2 text-green-400" />ข้อมูลทางกายภาพ:</strong>
                  <span className="ml-6">น้ำหนัก, ส่วนสูง, เปอร์เซ็นต์ไขมันในร่างกาย (ถ้ามี) และค่าดัชนีมวลกาย (BMI) ที่คำนวณได้</span>
                </li>
                <li>
                  <strong className="text-white flex items-center"><Heart className="w-4 h-4 mr-2 text-red-400" />ข้อมูลสัญญาณชีพ (ไม่บังคับ):</strong>
                  <span className="ml-6">ค่าความดันโลหิตซิสโตลิก (Systolic) และไดแอสโตลิก (Diastolic)</span>
                </li>
                <li>
                  <strong className="text-white flex items-center"><Activity className="w-4 h-4 mr-2 text-yellow-400" />ข้อมูลสุขภาพอื่นๆ (ไม่บังคับ):</strong>
                  <span className="ml-6">ข้อมูลโรคประจำตัวที่คุณเลือกให้</span>
                </li>
                 <li>
                  <strong className="text-white flex items-center"><FileText className="w-4 h-4 mr-2 text-gray-400" />ข้อมูลการให้ความยินยอม:</strong>
                  <span className="ml-6">บันทึกการยอมรับนโยบายความเป็นส่วนตัวและวันที่ให้ความยินยอม</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-purple-300 mb-3">วัตถุประสงค์ในการประมวลผลข้อมูล</h2>
              <p>เราใช้ข้อมูลของคุณเพื่อวัตถุประสงค์ดังต่อไปนี้:</p>
              <ul className="mt-4 space-y-2 list-inside list-disc pl-4">
                <li>เพื่อสร้างและจัดการโปรไฟล์สุขภาพส่วนตัวของคุณ</li>
                <li>เพื่อคำนวณค่าทางสุขภาพ เช่น BMI และให้ข้อมูลเชิงลึกเบื้องต้น</li>
                <li>เพื่อมอบหมายภารกิจ (Quest) และคำแนะนำด้านสุขภาพที่เหมาะสมกับข้อมูลของคุณ</li>
                <li>เพื่อจัดอันดับบน Leaderboard (ใช้เฉพาะ User ID และคะแนน)</li>
                <li>เพื่อวิเคราะห์และปรับปรุงคุณภาพของแอปพลิเคชันและบริการของเรา</li>
                <li>เพื่อปฏิบัติตามข้อผูกพันทางกฎหมายและข้อบังคับที่เกี่ยวข้อง</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-purple-300 mb-3">การเปิดเผยข้อมูล</h2>
              <p>
                เราจะไม่ขาย, แลกเปลี่ยน, หรือถ่ายโอนข้อมูลส่วนบุคคลของคุณไปยังบุคคลภายนอกโดยไม่ได้รับความยินยอมจากคุณ ยกเว้นในกรณีที่จำเป็นต่อการให้บริการหรือตามที่กฎหมายกำหนด ข้อมูลของคุณจะถูกเก็บรักษาเป็นความลับและเข้าถึงได้เฉพาะบุคลากรที่ได้รับอนุญาตเท่านั้น
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-purple-300 mb-3">การรักษาความปลอดภัยของข้อมูล</h2>
              <p>
                เราใช้มาตรการรักษาความปลอดภัยทางเทคนิคและองค์กรที่เหมาะสมเพื่อปกป้องข้อมูลของคุณจากการเข้าถึง, การเปลี่ยนแปลง, หรือการทำลายโดยไม่ได้รับอนุญาต ข้อมูลจะถูกจัดเก็บในสภาพแวดล้อมที่ปลอดภัยและมีการควบคุมการเข้าถึงอย่างเข้มงวด
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-purple-300 mb-3">สิทธิของเจ้าของข้อมูล</h2>
              <p>คุณมีสิทธิตามกฎหมายคุ้มครองข้อมูลส่วนบุคคล ซึ่งรวมถึง:</p>
              <ul className="mt-4 space-y-2 list-inside list-disc pl-4">
                <li>สิทธิในการเข้าถึงและขอรับสำเนาข้อมูลของคุณ</li>
                <li>สิทธิในการแก้ไขข้อมูลของคุณให้ถูกต้อง</li>
                <li>สิทธิในการลบหรือทำลายข้อมูลของคุณ (ภายใต้เงื่อนไขที่กฎหมายกำหนด)</li>
                <li>สิทธิในการเพิกถอนความยินยอมที่เคยให้ไว้</li>
              </ul>
              <p className="mt-4">หากคุณต้องการใช้สิทธิใดๆ ข้างต้น กรุณาติดต่อเราผ่านช่องทางที่ระบุไว้ด้านล่าง</p>
            </section>
            
            <section>
              <h2 className="text-2xl font-semibold text-purple-300 mb-3 flex items-center">
                <Mail className="w-6 h-6 mr-3" /> ติดต่อเรา
              </h2>
              <p>
                หากคุณมีคำถามหรือข้อกังวลเกี่ยวกับนโยบายความเป็นส่วนตัวนี้ หรือต้องการใช้สิทธิของคุณ โปรดติดต่อเราที่: <a href="mailto:privacy@yourappdomain.com" className="text-purple-400 underline hover:text-purple-300">privacy@yourappdomain.com</a>
              </p>
            </section>
          </div>

          <div className="mt-12 text-center">
            <button
              onClick={() => navigate(-1)} // หรือ navigate('/health-submission')
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-lg transition-colors duration-300"
            >
              กลับไปหน้าก่อนหน้า
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
