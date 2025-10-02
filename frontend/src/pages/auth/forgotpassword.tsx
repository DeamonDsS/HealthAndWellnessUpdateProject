import { useState, useEffect } from "react";
import { ForgotPasswordSV } from "../../services/auth";
import Navbar from "../../components/pub/navbar";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
const ForgotPassword = () => {
  const { t } = useTranslation("forgot_password_page");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (
      localStorage.theme === "dark" ||
      (!("theme" in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
    ) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const handleSendResetLink = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      toast.error(t("error_email_required"));
      return;
    }

    if (!emailRegex.test(email)) {
      toast.error(t("error_invalid_email"));
      return;
    }

    try {
      setLoading(true);
      await ForgotPasswordSV(email);
      toast.success(t("success_message"));
      window.location.href = "https://mail.google.com/mail/u/0/?hl=en#inbox";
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
            type="email"
            placeholder={t("email_placeholder")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md mb-3 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"
          />

          <button
            onClick={handleSendResetLink}
            disabled={loading}
            className="w-full bg-secondary text-white p-3 rounded-md hover:bg-gray-900 transition disabled:opacity-50 dark:bg-blue-700 dark:hover:bg-blue-800"
          >
            {loading ? t("sending_button") : t("send_button")}
          </button>
        </div>
      </div>
    </>
  );
};

export default ForgotPassword;
