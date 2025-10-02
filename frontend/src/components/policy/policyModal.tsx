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
 */
const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  onAccept,
  onDecline,
}) => {
  // State management
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>('privacy');
  const [isDark, setIsDark] = useState(false);
  const [hasScrolled, setHasScrolled] = useState({ privacy: false, terms: false });
  const [acceptance, setAcceptance] = useState({ privacy: false, terms: false });
  const contentRef = useRef<HTMLDivElement>(null);

  // Effect to check if content is shorter than the container, allowing immediate acceptance
  useEffect(() => {
    if (isOpen && contentRef.current) {
      const element = contentRef.current;
      const isContentShort = element.scrollHeight <= element.clientHeight;
      if (isContentShort) {
        setHasScrolled(prev => ({ ...prev, [activeTab]: true }));
      }
    }
  }, [isOpen, activeTab]);

  // Scroll handler to detect when user reaches the bottom of the content
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget;
    // Check if scrolled to the bottom (with a 1px tolerance)
    const isScrolledToBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 1;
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

  // Tailwind CSS classes for theming (light/dark mode)
  const themeClasses = {
    overlay: isDark ? 'bg-gray-900 bg-opacity-80' : 'bg-black bg-opacity-60',
    modal: isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white',
    headerBorder: isDark ? 'border-gray-700' : 'border-gray-200',
    iconBg: isDark ? 'bg-blue-900' : 'bg-blue-100',
    iconColor: isDark ? 'text-blue-400' : 'text-blue-600',
    title: isDark ? 'text-gray-100' : 'text-gray-900',
    subtitle: isDark ? 'text-gray-300' : 'text-gray-600',
    tabBorder: isDark ? 'border-gray-700' : 'border-gray-200',
    activeTab: isDark ? 'border-blue-400 text-blue-400 bg-gray-900' : 'border-blue-500 text-blue-600 bg-blue-50',
    inactiveTab: isDark ? 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-gray-700' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50',
    contentHeading: isDark ? 'text-gray-100' : 'text-gray-900',
    contentText: isDark ? 'text-gray-300' : 'text-gray-600',
    footerBg: isDark ? 'bg-gray-900 border-gray-700' : 'bg-gray-50 border-gray-200',
    checkboxLabel: isDark ? 'text-gray-300' : 'text-gray-700',
    checkboxDisabled: isDark ? 'text-gray-500' : 'text-gray-400',
    linkButton: isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800',
    linkDisabled: isDark ? 'text-gray-500 cursor-default' : 'text-gray-400 cursor-default',
    declineButton: isDark ? 'border border-gray-600 text-gray-300 bg-gray-800 hover:bg-gray-700' : 'border border-gray-300 text-gray-700 bg-white hover:bg-gray-50',
    acceptButton: isDark ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-600 hover:bg-blue-700',
    disabledButton: isDark ? 'bg-gray-700 text-gray-500' : 'bg-gray-300 text-gray-500',
    error: isDark ? 'text-red-400' : 'text-red-600',
  };

  return (
    <div className={`fixed inset-0 ${themeClasses.overlay} flex items-center justify-center z-50 p-4`}>
      <div className={`${themeClasses.modal} rounded-2xl shadow-2xl w-full max-w-md sm:max-w-2xl lg:max-w-4xl max-h-[90vh] flex flex-col`}>
        
        {/* Header */}
        <div className={`flex items-center justify-between p-4 sm:p-6 border-b ${themeClasses.headerBorder}`}>
          <div className="flex items-center space-x-3">
            <div className={`p-2 ${themeClasses.iconBg} rounded-lg`}>
              <Shield className={`w-5 h-5 sm:w-6 sm:h-6 ${themeClasses.iconColor}`} />
            </div>
            <div>
              <h2 className={`text-base sm:text-xl font-bold ${themeClasses.title}`}>
                นโยบายความเป็นส่วนตัวและข้อกำหนด
              </h2>
              <p className={`${themeClasses.subtitle} text-xs sm:text-sm`}>
                กรุณาอ่านและยอมรับก่อนเริ่มต้นใช้งาน
              </p>
            </div>
          </div>
          
          <button
            onClick={() => setIsDark(!isDark)}
            className={`p-2 rounded-full transition-colors ${isDark ? 'text-yellow-400 hover:bg-gray-700' : 'text-gray-500 hover:bg-gray-100'}`}
            aria-label="Toggle dark mode"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>

        {/* Tabs */}
        <div className={`flex border-b ${themeClasses.tabBorder}`}>
          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 px-4 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors ${activeTab === 'privacy' ? themeClasses.activeTab : themeClasses.inactiveTab}`}
          >
            <div className="flex items-center justify-center space-x-2">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">นโยบายความเป็นส่วนตัว</span>
              <span className="sm:hidden">นโยบาย</span>
              {hasScrolled.privacy && <Check className="w-4 h-4 text-green-500" />}
            </div>
          </button>
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex-1 px-4 py-3 text-xs sm:text-sm font-medium border-b-2 transition-colors ${activeTab === 'terms' ? themeClasses.activeTab : themeClasses.inactiveTab}`}
          >
            <div className="flex items-center justify-center space-x-2">
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">ข้อกำหนดการใช้งาน</span>
              <span className="sm:hidden">ข้อกำหนด</span>
              {hasScrolled.terms && <Check className="w-4 h-4 text-green-500" />}
            </div>
          </button>
        </div>

        {/* Content - SCROLLABLE AREA */}
        <div
          ref={contentRef}
          className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6"
          onScroll={handleScroll}
        >
          {activeTab === 'privacy' ? (
            <div className="space-y-4 sm:space-y-6">
              <h3 className={`text-base sm:text-lg font-semibold ${themeClasses.contentHeading}`}>นโยบายความเป็นส่วนตัว (Privacy Policy)</h3>
              <div className={`${themeClasses.contentText} text-sm space-y-3`}>
                <p><strong>1. ข้อมูลที่เราจัดเก็บ:</strong> เราระบุข้อมูลที่เก็บเช่น ชื่อ, อีเมล, ข้อมูลสุขภาพ, ข้อมูลการใช้งาน, และข้อมูลทางเทคนิค</p>
                <p><strong>2. วัตถุประสงค์การใช้ข้อมูล:</strong> เพื่อให้บริการแชทบอท, พัฒนาเกม, สื่อสารกับผู้ใช้, และวิเคราะห์ข้อมูลเพื่อปรับปรุงบริการ</p>
                <p><strong>3. การรักษาความปลอดภัย:</strong> เราใช้มาตรการเช่น การเข้ารหัส SSL/TLS และจำกัดการเข้าถึงข้อมูลเพื่อปกป้องข้อมูลของคุณ</p>
                <p><strong>4. การแบ่งปันข้อมูล:</strong> เราไม่ขายข้อมูลส่วนบุคคล และอาจแบ่งปันกับผู้ให้บริการที่เชื่อถือได้หรือตามที่กฎหมายกำหนดเท่านั้น</p>
                <p><strong>5. สิทธิของผู้ใช้:</strong> คุณมีสิทธิในการเข้าถึง, แก้ไข, ลบ, หรือจำกัดการประมวลผลข้อมูลส่วนบุคคลของคุณได้</p>
                <p><strong>6. การติดต่อ:</strong> หากมีคำถามเกี่ยวกับนโยบายนี้ โปรดติดต่อเราที่ privacy@healthapp.com</p>
                <p>...</p>
                <p>โปรดเลื่อนลงเพื่ออ่านเนื้อหาทั้งหมด</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 sm:space-y-6">
              <h3 className={`text-base sm:text-lg font-semibold ${themeClasses.contentHeading}`}>ข้อกำหนดและเงื่อนไขการใช้งาน (Terms of Service)</h3>
              <div className={`${themeClasses.contentText} text-sm space-y-3`}>
                <p><strong>1. การยอมรับเงื่อนไข:</strong> การเข้าใช้งานแอปพลิเคชันนี้ถือว่าคุณยอมรับข้อกำหนดทั้งหมด</p>
                <p><strong>2. การใช้งานที่อนุญาต:</strong> คุณต้องใช้แอปเพื่อวัตถุประสงค์ส่วนตัว, ให้ข้อมูลที่เป็นจริง, และรักษาความลับของบัญชี</p>
                <p><strong>3. พฤติกรรมที่ห้าม:</strong> ห้ามกระทำการใดๆ ที่ผิดกฎหมาย, เป็นอันตรายต่อระบบ, หรือละเมิดสิทธิของผู้อื่น</p>
                <p><strong>4. คำแนะนำด้านสุขภาพ:</strong> ข้อมูลจากแชทบอทเป็นเพียงคำแนะนำเบื้องต้น ไม่ใช่การวินิจฉัยทางการแพทย์ ควรปรึกษาผู้เชี่ยวชาญเสมอ</p>
                <p><strong>5. ทรัพย์สินทางปัญญา:</strong> เนื้อหาและส่วนประกอบทั้งหมดในแอปเป็นลิขสิทธิ์ของเรา</p>
                <p><strong>6. ข้อจำกัดความรับผิดชอบ:</strong> เราไม่รับประกันความถูกต้องของข้อมูล 100% และคุณต้องรับความเสี่ยงในการใช้งานด้วยตนเอง</p>
                <p><strong>7. การเปลี่ยนแปลงข้อกำหนด:</strong> เราขอสงวนสิทธิ์ในการแก้ไขข้อกำหนด และการใช้งานต่อจะถือว่าคุณยอมรับการเปลี่ยนแปลงนั้น</p>
                <p><strong>8. การใช้งานโมเดลปัญญาประดิษฐ์:</strong> บริการแชทบอทของเราขับเคลื่อนด้วยโมเดลภาษา Gemma ที่พัฒนาโดย Google การใช้งานของคุณต้องเป็นไปตาม <a href="[ลิงก์ไปยัง Gemma Terms of Use]" target="_blank" rel="noopener noreferrer" className={themeClasses.linkButton}>ข้อกำหนดการใช้งานของ Gemma</a> และ <a href="[ลิงก์ไปยัง Gemma Prohibited Use Policy]" target="_blank" rel="noopener noreferrer" className={themeClasses.linkButton}>นโยบายการใช้งานต้องห้าม</a> ซึ่งรวมถึงการไม่ใช้บริการในทางที่ผิดกฎหมายหรือเพื่อสร้างข้อมูลเท็จ</p>
                <p>โปรดเลื่อนลงเพื่ออ่านเนื้อหาทั้งหมด</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`border-t ${themeClasses.footerBg} p-4 sm:p-6`}>
          <div className="space-y-3">
            {/* Checkboxes */}
            <div className="space-y-2">
              <label className="flex items-start space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptance.privacy}
                  onChange={() => handleCheckboxChange('privacy')}
                  className="mt-0.5 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:bg-gray-200"
                  disabled={!hasScrolled.privacy}
                />
                <span className={`text-xs sm:text-sm ${!hasScrolled.privacy ? themeClasses.checkboxDisabled : themeClasses.checkboxLabel}`}>
                  ฉันได้อ่านและยอมรับ
                  <button
                    onClick={() => setActiveTab('privacy')}
                    className={`underline mx-1 font-medium ${!hasScrolled.privacy ? themeClasses.linkDisabled : themeClasses.linkButton}`}
                    disabled={activeTab === 'privacy' || !hasScrolled.privacy}
                  >
                    นโยบายความเป็นส่วนตัว
                  </button>
                  {!hasScrolled.privacy && <span className={`text-xs ${themeClasses.error}`}>(กรุณาอ่านให้ครบ)</span>}
                </span>
              </label>

              <label className="flex items-start space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptance.terms}
                  onChange={() => handleCheckboxChange('terms')}
                  className="mt-0.5 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:bg-gray-200"
                  disabled={!hasScrolled.terms}
                />
                <span className={`text-xs sm:text-sm ${!hasScrolled.terms ? themeClasses.checkboxDisabled : themeClasses.checkboxLabel}`}>
                  ฉันได้อ่านและยอมรับ
                  <button
                    onClick={() => setActiveTab('terms')}
                    className={`underline mx-1 font-medium ${!hasScrolled.terms ? themeClasses.linkDisabled : themeClasses.linkButton}`}
                    disabled={activeTab === 'terms' || !hasScrolled.terms}
                  >
                    ข้อกำหนดการใช้งาน
                  </button>
                  {!hasScrolled.terms && <span className={`text-xs ${themeClasses.error}`}>(กรุณาอ่านให้ครบ)</span>}
                </span>
              </label>
            </div>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row-reverse gap-2 pt-2">
              <button
                onClick={onAccept}
                disabled={!canAccept}
                className={`w-full px-4 py-2.5 rounded-lg font-semibold transition-colors text-sm sm:text-base ${
                  canAccept
                    ? `${themeClasses.acceptButton} text-white`
                    : `${themeClasses.disabledButton} cursor-not-allowed`
                }`}
              >
                ยอมรับและดำเนินการต่อ
              </button>
              <button
                onClick={onDecline}
                className={`w-full sm:w-auto sm:px-6 py-2.5 border rounded-lg hover:opacity-90 transition-colors font-medium text-sm sm:text-base ${themeClasses.declineButton}`}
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
