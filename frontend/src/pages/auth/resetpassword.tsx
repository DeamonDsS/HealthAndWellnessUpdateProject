import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { ResetPasswordSv } from "../../services/auth";
import Navbar from "../../components/pub/navbar";
import { useTranslation } from "react-i18next"; 
import { toast } from "sonner";

const ResetPassword = () => {
  const { t } = useTranslation("reset_password_page");
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // useEffect to handle dark mode
  useEffect(() => {
    if (
      localStorage.theme === 'dark' ||
      (!('theme' in localStorage) &&
        window.matchMedia('(prefers-color-scheme: dark)').matches)
    ) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const handleResetPassword = async () => {

    if (!token) {
      toast.error(t("error_token_not_found"));
      return;
    }

    if (!password || !confirmPassword) {
      toast.error(t("error_password_required"));
      return;
    }

    if (password.length < 8) {
      toast.error(t("error_password_length"));
      return;
    }

    if (password !== confirmPassword) {
      toast.error(t("error_password_mismatch"));
      return;
    }

    try {
      setLoading(true);
      const res = await ResetPasswordSv(token, password);

      if (res.status === 200) {
        toast.success(t("success_message"));
        setPassword("");
        setConfirmPassword("");
      } else {
        toast.error(res.data?.error || t("error_generic"));
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || t("error_generic"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="flex justify-center items-center min-h-screen bg-gray-100 dark:bg-gray-900">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-lg w-96 mt-[-200px]">
          <h2 className="text-2xl font-semibold text-center mb-4 text-gray-800 dark:text-white">
            {t("title")}
          </h2>

          <input
            type="password"
            placeholder={t("new_password_placeholder")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md mb-3 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"
          />

          <input
            type="password"
            placeholder={t("confirm_password_placeholder")}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md mb-3 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"
          />

          <button
            onClick={handleResetPassword}
            disabled={loading}
            className="w-full bg-secondary text-white p-3 rounded-md hover:bg-gray-900 transition disabled:opacity-50 dark:bg-blue-700 dark:hover:bg-blue-800"
          >
            {loading ? t("resetting_button") : t("reset_button")}
          </button>
        </div>
      </div>
    </>
  );
};

export default ResetPassword;
