import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Shield, FileText, Check, Sun, Moon } from 'lucide-react';

// Interface for component props
interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

/**
 * A responsive, dark-mode ready modal for displaying and accepting Privacy Policy and Terms of Service.
 * It ensures users scroll through the content before they can accept.
 * Enhanced for better responsiveness and accessibility.
 */
const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  onAccept,
  onDecline,
}) => {
  // State management
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>('privacy');
  const [isDark, setIsDark] = useState(false); // Default to light mode
  const [hasScrolled, setHasScrolled] = useState({ privacy: false, terms: false });
  const [acceptance, setAcceptance] = useState({ privacy: false, terms: false });
  const contentRef = useRef<HTMLDivElement>(null);

  // Effect to check if content is shorter than the container, allowing immediate acceptance
  useEffect(() => {
    const checkContentHeight = () => {
      if (contentRef.current) {
        const element = contentRef.current;
        const isContentShort = element.scrollHeight <= element.clientHeight;
        if (isContentShort) {
          setHasScrolled(prev => ({ ...prev, [activeTab]: true }));
        }
      }
    };

    if (isOpen) {
      // Check on open and also when tab changes
      checkContentHeight();
    }
  }, [isOpen, activeTab]);

  // Scroll handler to detect when user reaches the bottom of the content
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget;
    // Check if scrolled to the bottom (with a 5px tolerance for different browsers/devices)
    const isScrolledToBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 5;
    if (isScrolledToBottom && !hasScrolled[activeTab]) {
      setHasScrolled(prev => ({ ...prev, [activeTab]: true }));
    }
  }, [activeTab, hasScrolled]);

  // Handler for checkbox changes
  const handleCheckboxChange = (type: 'privacy' | 'terms') => {
    setAcceptance(prev => ({ ...prev, [type]: !prev[type] }));
  };

  // Determine if the main action button should be enabled
  const canAccept = hasScrolled.privacy && hasScrolled.terms && acceptance.privacy && acceptance.terms;

  // Don't render the component if it's not open
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 dark:bg-gray-900/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="flex h-full max-h-[90vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-2xl dark:border dark:border-gray-700 dark:bg-gray-800 sm:max-w-2xl lg:max-w-4xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700 sm:p-6">
          <div className="flex items-center space-x-3">
            <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900">
              <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h2 id="privacy-modal-title" className="text-base font-bold text-gray-900 dark:text-gray-100 sm:text-xl">
                นโยบายความเป็นส่วนตัวและข้อกำหนด
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-300 sm:text-sm">
                กรุณาอ่านและยอมรับก่อนเริ่มต้นใช้งาน
              </p>
            </div>
          </div>
          
          <button
            onClick={() => setIsDark(!isDark)}
            className="rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100 dark:text-yellow-400 dark:hover:bg-gray-700"
            aria-label="สลับโหมดกลางวัน/กลางคืน"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 border-b-2 px-4 py-3 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === 'privacy'
                ? 'border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-gray-900 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">นโยบายความเป็นส่วนตัว</span>
              <span className="sm:hidden">นโยบาย</span>
              {hasScrolled.privacy && <Check className="h-4 w-4 text-green-500" />}
            </div>
          </button>
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex-1 border-b-2 px-4 py-3 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === 'terms'
                ? 'border-blue-500 bg-blue-50 text-blue-600 dark:border-blue-400 dark:bg-gray-900 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">ข้อกำหนดการใช้งาน</span>
              <span className="sm:hidden">ข้อกำหนด</span>
              {hasScrolled.terms && <Check className="h-4 w-4 text-green-500" />}
            </div>
          </button>
        </div>

        {/* Content - SCROLLABLE AREA */}
        <div
          ref={contentRef}
          className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6"
          onScroll={handleScroll}
        >
          {/* Content is rendered here based on activeTab */}
          {activeTab === 'privacy' ? (
            <div className="space-y-4 sm:space-y-6">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-lg">นโยบายความเป็นส่วนตัว (Privacy Policy)</h3>
              <div className="space-y-3 text-sm text-gray-600 dark:text-gray-300">
                <p><strong>1. ข้อมูลที่เราจัดเก็บ:</strong> เราระบุข้อมูลที่เก็บเช่น ชื่อ, อีเมล, ข้อมูลสุขภาพ, ข้อมูลการใช้งาน, และข้อมูลทางเทคนิค</p>
                <p><strong>2. วัตถุประสงค์การใช้ข้อมูล:</strong> เพื่อให้บริการแชทบอท, พัฒนาเกม, สื่อสารกับผู้ใช้, และวิเคราะห์ข้อมูลเพื่อปรับปรุงบริการ</p>
                <p><strong>3. การรักษาความปลอดภัย:</strong> เราใช้มาตรการเช่น การเข้ารหัส SSL/TLS และจำกัดการเข้าถึงข้อมูลเพื่อปกป้องข้อมูลของคุณ</p>
                <p><strong>4. การแบ่งปันข้อมูล:</strong> เราไม่ขายข้อมูลส่วนบุคคล และอาจแบ่งปันกับผู้ให้บริการที่เชื่อถือได้หรือตามที่กฎหมายกำหนดเท่านั้น</p>
                <p><strong>5. สิทธิของผู้ใช้:</strong> คุณมีสิทธิในการเข้าถึง, แก้ไข, ลบ, หรือจำกัดการประมวลผลข้อมูลส่วนบุคคลของคุณได้</p>
                <p><strong>6. การติดต่อ:</strong> หากมีคำถามเกี่ยวกับนโยบายนี้ โปรดติดต่อเราที่ privacy@healthapp.com</p>
                <p>...</p>
                <p className="font-semibold">โปรดเลื่อนลงเพื่ออ่านเนื้อหาทั้งหมด</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 sm:space-y-6">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-lg">ข้อกำหนดและเงื่อนไขการใช้งาน (Terms of Service)</h3>
              <div className="space-y-3 text-sm text-gray-600 dark:text-gray-300">
                <p><strong>1. การยอมรับเงื่อนไข:</strong> การเข้าใช้งานแอปพลิเคชันนี้ถือว่าคุณยอมรับข้อกำหนดทั้งหมด</p>
                <p><strong>2. การใช้งานที่อนุญาต:</strong> คุณต้องใช้แอปเพื่อวัตถุประสงค์ส่วนตัว, ให้ข้อมูลที่เป็นจริง, และรักษาความลับของบัญชี</p>
                <p><strong>3. พฤติกรรมที่ห้าม:</strong> ห้ามกระทำการใดๆ ที่ผิดกฎหมาย, เป็นอันตรายต่อระบบ, หรือละเมิดสิทธิของผู้อื่น</p>
                <p><strong>4. คำแนะนำด้านสุขภาพ:</strong> ข้อมูลจากแชทบอทเป็นเพียงคำแนะนำเบื้องต้น ไม่ใช่การวินิจฉัยทางการแพทย์ ควรปรึกษาผู้เชี่ยวชาญเสมอ</p>
                <p><strong>5. ทรัพย์สินทางปัญญา:</strong> เนื้อหาและส่วนประกอบทั้งหมดในแอปเป็นลิขสิทธิ์ของเรา</p>
                <p><strong>6. ข้อจำกัดความรับผิดชอบ:</strong> เราไม่รับประกันความถูกต้องของข้อมูล 100% และคุณต้องรับความเสี่ยงในการใช้งานด้วยตนเอง</p>
                <p><strong>7. การเปลี่ยนแปลงข้อกำหนด:</strong> เราขอสงวนสิทธิ์ในการแก้ไขข้อกำหนด และการใช้งานต่อจะถือว่าคุณยอมรับการเปลี่ยนแปลงนั้น</p>
                <p><strong>8. การใช้งานโมเดลปัญญาประดิษฐ์:</strong> บริการแชทบอทของเราขับเคลื่อนด้วยโมเดลภาษา Gemma ที่พัฒนาโดย Google การใช้งานของคุณต้องเป็นไปตาม <a href="#" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">ข้อกำหนดการใช้งานของ Gemma</a> และ <a href="#" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">นโยบายการใช้งานต้องห้าม</a> ซึ่งรวมถึงการไม่ใช้บริการในทางที่ผิดกฎหมายหรือเพื่อสร้างข้อมูลเท็จ</p>
                <p className="font-semibold">โปรดเลื่อนลงเพื่ออ่านเนื้อหาทั้งหมด</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50 sm:p-6">
          <div className="space-y-3">
            {/* Checkboxes */}
            <div className="space-y-2">
              <label className="flex cursor-pointer items-start space-x-2.5">
                <input
                  type="checkbox"
                  checked={acceptance.privacy}
                  onChange={() => handleCheckboxChange('privacy')}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-600"
                  disabled={!hasScrolled.privacy}
                  aria-labelledby="privacy-checkbox-label"
                />
                <span id="privacy-checkbox-label" className={`text-xs sm:text-sm ${!hasScrolled.privacy ? 'text-gray-400 dark:text-gray-500' : 'text-gray-700 dark:text-gray-300'}`}>
                  ฉันได้อ่านและยอมรับ
                  <button
                    onClick={() => setActiveTab('privacy')}
                    className={`mx-1 font-medium underline ${!hasScrolled.privacy ? 'cursor-default text-gray-400 dark:text-gray-500' : 'text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300'}`}
                    disabled={activeTab === 'privacy'}
                  >
                    นโยบายความเป็นส่วนตัว
                  </button>
                  {!hasScrolled.privacy && <span className="text-xs text-red-600 dark:text-red-400">(กรุณาอ่านให้ครบ)</span>}
                </span>
              </label>

              <label className="flex cursor-pointer items-start space-x-2.5">
                <input
                  type="checkbox"
                  checked={acceptance.terms}
                  onChange={() => handleCheckboxChange('terms')}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-600"
                  disabled={!hasScrolled.terms}
                  aria-labelledby="terms-checkbox-label"
                />
                <span id="terms-checkbox-label" className={`text-xs sm:text-sm ${!hasScrolled.terms ? 'text-gray-400 dark:text-gray-500' : 'text-gray-700 dark:text-gray-300'}`}>
                  ฉันได้อ่านและยอมรับ
                  <button
                    onClick={() => setActiveTab('terms')}
                    className={`mx-1 font-medium underline ${!hasScrolled.terms ? 'cursor-default text-gray-400 dark:text-gray-500' : 'text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300'}`}
                    disabled={activeTab === 'terms'}
                  >
                    ข้อกำหนดการใช้งาน
                  </button>
                  {!hasScrolled.terms && <span className="text-xs text-red-600 dark:text-red-400">(กรุณาอ่านให้ครบ)</span>}
                </span>
              </label>
            </div>

            {/* Buttons */}
            <div className="flex flex-col gap-2 pt-2 sm:flex-row-reverse">
              <button
                onClick={onAccept}
                disabled={!canAccept}
                className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors sm:text-base ${
                  canAccept
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'cursor-not-allowed bg-gray-300 text-gray-500 dark:bg-gray-700 dark:text-gray-500'
                }`}
              >
                ยอมรับและดำเนินการต่อ
              </button>
              <button
                onClick={onDecline}
                className="w-full rounded-lg border border-gray-300 bg-white py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 sm:w-auto sm:px-6 sm:text-base"
              >
                ไม่ยอมรับ
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyModal;
