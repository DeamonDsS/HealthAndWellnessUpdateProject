import React, { useState, useEffect } from "react";
import { googleLogin, SignIn as signIn } from "../../services/auth";
import { updateUserPolicy } from "../../services/auth";
import GG from "../../assets/google-logo.svg";
import Navbar from "../../components/pub/navbar";
import PrivacyPolicyModal from "../../components/policy/policyModal";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

const SignIn: React.FC = () => {
  const DOMAIN = import.meta.env.VITE_FRONTEND_URL;
  const { t } = useTranslation(["signin_page", "policy_modal"]); 
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  useEffect(() => {
    if (localStorage.theme === "dark" || (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const handleLogin = async () => {
    setLoading(true);

    if (!email || !password) {
      toast.error(t("error_email_password_required"));
      setLoading(false);
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      toast.error(t("error_invalid_email"));
      setLoading(false);
      return;
    }

    try {
      const res = await signIn({ email, password });

      if (res.data && res.data.access_token) {
        if (res.data.email_verified === false) {
          toast.error(t("error_verify_email"));
          setLoading(false);
          return;
        }

        localStorage.setItem("token", res.data.access_token);

        if (res.data.accept_policy === false) {
          setShowPolicyModal(true);
        } else {
          window.location.href = `/login-success`;
        }
      } else {
        toast.error(res.data.error || t("error_login_failed"));
        setLoading(false);
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || t("error_login_failed");
      toast.error(errorMessage);
      setLoading(false);
    }
  };

  const handleAcceptPolicy = async () => {
    setLoading(true);
    try {
      const res = await updateUserPolicy();
      if (res.data?.access_token) {
        localStorage.setItem("token", res.data.access_token);
      }
      
      setShowPolicyModal(false);
      toast.success(t("policy_accepted_success"));
      window.location.href = `${DOMAIN}/login-success`;
    } catch (error) {
      toast.error(t("policy_accepted_error"));
      setLoading(false);
    }
  };

  const handleDeclinePolicy = () => {
    localStorage.removeItem("token");
    setShowPolicyModal(false);
    setLoading(false);
    toast.info(t("policy_decline_info"));
  };

  const handleGoogleLogin = () => {
    googleLogin();
  };

  return (
    <>
      <Navbar />
      <PrivacyPolicyModal
        isOpen={showPolicyModal}
        onAccept={handleAcceptPolicy}
        onDecline={handleDeclinePolicy}
      />
      <div className="flex justify-center items-center min-h-screen bg-gray-100 dark:bg-gray-900">
        <div className="bg-white p-8 rounded-lg shadow-lg w-96 mt-[-200px] dark:bg-gray-800 dark:shadow-xl">
          <h2 className="text-2xl font-semibold text-center mb-4 text-gray-800 dark:text-white">
            {t("title")}
          </h2>
          <input
            type="email"
            placeholder={t("email_placeholder")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md mb-2 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"
          />
          <div className="relative mb-2">
            <input
              type={showPassword ? "text" : "password"}
              placeholder={t("password_placeholder")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md pr-10 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500"
            />
            <span onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 cursor-pointer dark:text-gray-400">
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </span>
          </div>
          <div className="text-right text-sm mb-4">
            <a href="/forgot-password" className="text-blue-600 hover:underline dark:text-blue-400">
              {t("forgot_password_link")}
            </a>
          </div>
          <button onClick={handleLogin} disabled={loading} className="w-full bg-blue-600 text-white p-3 rounded-md hover:bg-blue-700 transition disabled:opacity-50 dark:bg-blue-700 dark:hover:bg-blue-800">
            {loading ? t("signing_in_button") : t("signin_button")}
          </button>
          <div className="text-center text-sm text-gray-500 my-4 dark:text-gray-400">
            {t("or_option")}
          </div>
          <div className="flex space-x-4">
            <button onClick={handleGoogleLogin} className="flex-1 p-3 border border-gray-300 rounded-md flex items-center justify-center hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600">
              <img src={GG} alt="Google" className="w-5 h-5 mr-2" />
              {t("google_button")}
            </button>
          </div>
  
        </div>
      </div>
    </>
  );
};

export default SignIn;
