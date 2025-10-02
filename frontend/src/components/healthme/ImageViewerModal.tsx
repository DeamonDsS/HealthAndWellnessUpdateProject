// ImageViewerModal.tsx

import React, { useState, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ImageViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
}

const ImageViewerModal: React.FC<ImageViewerModalProps> = ({ isOpen, onClose, imageUrl }) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (isOpen) {
      setScale(1);
      setPosition({ x: 0, y: 0 });
    }
  }, [isOpen, imageUrl]);

  const handleZoom = (direction: 'in' | 'out') => {
    const zoomFactor = 0.2;
    const newScale = direction === 'in' ? scale + zoomFactor : Math.max(scale - zoomFactor, 0.5);
    setScale(newScale);
  };

  const resetZoomAndPosition = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-[60] cursor-grab active:cursor-grabbing"
          onClick={onClose} // คลิกพื้นหลังเพื่อปิด
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          
          <div 
            className="absolute top-4 right-4 flex items-center gap-2 z-[70]"
            onClick={(e) => e.stopPropagation()} 
          >
            <button onClick={() => handleZoom('in')} className="p-2 rounded-full bg-black bg-opacity-50 text-white hover:bg-opacity-75 transition-colors" aria-label="Zoom In"><ZoomIn className="w-5 h-5" /></button>
            <button onClick={() => handleZoom('out')} className="p-2 rounded-full bg-black bg-opacity-50 text-white hover:bg-opacity-75 transition-colors" aria-label="Zoom Out"><ZoomOut className="w-5 h-5" /></button>
            <button onClick={resetZoomAndPosition} className="p-2 rounded-full bg-black bg-opacity-50 text-white hover:bg-opacity-75 transition-colors" aria-label="Reset View"><RefreshCw className="w-5 h-5" /></button>
            <button onClick={onClose} className="p-2 rounded-full bg-black bg-opacity-50 text-white hover:bg-opacity-75 transition-colors" aria-label="Close"><X className="w-6 h-6" /></button>
          </div>

          {/* --- Draggable and Zoomable Image Container --- */}
          <motion.div
            className="relative w-full h-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()} // ป้องกันการปิดเมื่อคลิกที่พื้นที่รูป
            drag
            dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
            dragElastic={0.1}
            animate={{ scale, x: position.x, y: position.y }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <img
              src={imageUrl}
              alt="Full screen submission"
              className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl pointer-events-none"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ImageViewerModal;
