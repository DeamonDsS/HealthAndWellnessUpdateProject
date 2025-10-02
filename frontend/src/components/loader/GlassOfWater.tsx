import React from 'react';

interface LoaderProps {
  type?: 'spinner' | 'dots' | 'pulse' | 'bar';
  size?: 'sm' | 'md' | 'lg';
  color?: 'blue' | 'gray' | 'white';
  text?: string;
}

const Loader: React.FC<LoaderProps> = ({ 
  type = 'spinner', 
  size = 'md', 
  color = 'blue',
  text 
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  };

  const colorClasses = {
    blue: 'text-blue-500 border-blue-500',
    gray: 'text-gray-500 border-gray-500',
    white: 'text-white border-white'
  };

  const dotSizes = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
    lg: 'w-2.5 h-2.5'
  };

  const barWidths = {
    sm: 'w-16',
    md: 'w-24',
    lg: 'w-32'
  };

  const renderSpinner = () => (
    <div 
      className={`${sizeClasses[size]} ${colorClasses[color]} border-2 border-t-transparent rounded-full animate-spin`}
    />
  );

  const renderDots = () => (
    <div className="flex space-x-1">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`${dotSizes[size]} ${colorClasses[color]} bg-current rounded-full animate-pulse`}
          style={{
            animationDelay: `${i * 0.15}s`,
            animationDuration: '0.8s'
          }}
        />
      ))}
    </div>
  );

  const renderPulse = () => (
    <div className={`${sizeClasses[size]} ${colorClasses[color]} bg-current rounded-full animate-ping`} />
  );

  const renderBar = () => (
    <div className={`${barWidths[size]} h-1 bg-gray-200 rounded-full overflow-hidden`}>
      <div 
        className={`h-full ${colorClasses[color]} bg-current rounded-full animate-pulse`}
        style={{
          background: `linear-gradient(90deg, transparent, currentColor, transparent)`,
          animation: 'loading-bar 1.5s ease-in-out infinite'
        }}
      />
    </div>
  );

  const renderLoader = () => {
    switch (type) {
      case 'dots':
        return renderDots();
      case 'pulse':
        return renderPulse();
      case 'bar':
        return renderBar();
      default:
        return renderSpinner();
    }
  };

  return (
    <div className="flex flex-col items-center space-y-3">
      {renderLoader()}
      {text && (
        <p className={`text-sm ${colorClasses[color]} animate-pulse`}>
          {text}
        </p>
      )}
    </div>
  );
};

export default Loader;