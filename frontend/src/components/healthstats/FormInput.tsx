import React from 'react';
import { DivideIcon } from 'lucide-react';

interface FormInputProps {
  type: string;
  name: string;
  value: number | string | undefined;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  required?: boolean;
  step?: string;
  min?: string;
  max?: string;
  error?: string;
  focusColor?: string;
}

export const FormInput: React.FC<FormInputProps> = ({
  type,
  name,
  value,
  onChange,
  placeholder,
  icon: Icon,
  required = false,
  step,
  min,
  max,
  error,
  focusColor = 'blue'
}) => {
  const focusClasses = {
    blue: 'focus:ring-blue-500 focus:border-transparent',
    green: 'focus:ring-green-500 focus:border-transparent',
    red: 'focus:ring-red-500 focus:border-transparent',
    orange: 'focus:ring-orange-500 focus:border-transparent'
  };

  return (
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
      <input
        type={type}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        step={step}
        min={min}
        max={max}
        className={`w-full pl-12 pr-4 py-3 border rounded-xl transition-all duration-200 bg-white ${
          error 
            ? 'border-red-300 focus:ring-red-500 focus:border-red-500' 
            : `border-gray-300 focus:ring-2 ${focusClasses[focusColor as keyof typeof focusClasses]}`
        }`}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600 flex items-center">
          <span className="w-4 h-4 mr-1">⚠️</span>
          {error}
        </p>
      )}
    </div>
  );
};