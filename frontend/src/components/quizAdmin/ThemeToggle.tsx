// file: components/quizAdmin/QuizThemeToggle.tsx
import { useTheme } from '../../ThemeProvider';
import { Sun, Moon } from 'lucide-react';

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();


  const isDarkMode = theme === 'dark';

  return (
    <button
      onClick={toggleTheme} 
      aria-label="Toggle Dark Mode"
      className="flex items-center justify-center w-10 h-10 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
    >
      {isDarkMode ? (
        <Sun className="w-5 h-5 text-amber-400" />
      ) : (
        <Moon className="w-5 h-5 text-blue-500" />
      )}
    </button>
  );
};
