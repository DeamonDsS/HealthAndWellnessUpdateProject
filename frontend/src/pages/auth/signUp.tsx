import { useState, useEffect } from "react";
import { googleLogin, SignUp as signUpService } from "../../services/auth";
import GG from "../../assets/google-logo.svg";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import Navbar from "../../components/pub/navbar";
import { useTranslation } from "react-i18next";

const SignUp = () => {
  const { t } = useTranslation("signup_page"); 
  const [step, setStep] = useState<"email" | "details">("email");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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

  const validateEmail = (email: string) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const handleContinue = () => {
    setError("");
    if (!email) return setError(t("error_email_required"));
    if (!validateEmail(email)) return setError(t("error_invalid_email"));
    setStep("details");
  };

  const handleSignUp = async () => {
    setError("");
    if (!username || !password || !confirmPassword)
      return setError(t("error_fill_all_fields"));

    if (password !== confirmPassword)
      return setError(t("error_password_mismatch"));

    try {
      setLoading(true);
      await signUpService({
        name: username,
        email,
        password,
      });
      setSuccess(t("success_message"));
      setStep("email");
      setEmail("");
      setUsername("");
      setPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err.response?.data?.error || t("error_signup_failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    googleLogin();
  };

  return (
    <>
      <Navbar />
      <div className="flex justify-center items-center min-h-screen bg-gray-100 dark:bg-gray-900">
        <div className="bg-white p-8 rounded-lg shadow-lg w-96 mt-[-210px] dark:bg-gray-800 dark:shadow-xl">
          <h2 className="text-2xl font-semibold text-center mb-4 text-gray-800 dark:text-white">
            {t("title")}
          </h2>

          {error && (
            <div className="text-red-500 text-sm text-center mb-4 dark:text-red-400">
              {error}
            </div>
          )}
          {success && (
            <div className="text-green-600 text-sm text-center mb-4 dark:text-green-400">
              {success}
            </div>
          )}

          {step === "email" && (
            <>
              <input
                type="email"
                placeholder={t("email_placeholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full p-3 border rounded-md mb-4 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500 ${
                  error
                    ? "border-red-500"
                    : "border-gray-300 dark:border-gray-600"
                }`}
              />
              <button
                onClick={handleContinue}
                className="w-full bg-blue-600 text-white p-3 rounded-md hover:bg-blue-700 transition dark:bg-blue-700 dark:hover:bg-blue-800"
              >
                {t("continue_button")}
              </button>
            </>
          )}

          {step === "details" && (
            <>
              <input
                type="text"
                placeholder={t("username_placeholder")}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md mb-3 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-blue-500 focus:border-blue-500"
              />
              <div className="relative mb-1">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("password_placeholder")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md pr-10 bg-white dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500`}
                />
                <span
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 cursor-pointer dark:text-gray-400"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>
              <div className="relative mb-3">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder={t("confirm_password_placeholder")}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full p-3 pr-10 border rounded-md bg-white dark:bg-gray-700 dark:text-white border-gray-300 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                />
                <span
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 cursor-pointer dark:text-gray-400"
                >
                  {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>

              <button
                onClick={handleSignUp}
                disabled={loading}
                  className="w-full bg-blue-600 text-white p-3 rounded-md hover:bg-blue-700 transition disabled:opacity-50 dark:bg-blue-700 dark:hover:bg-blue-800"
              >
                {loading ? t("signing_up_button") : t("signup_button")}
              </button>
            </>
          )}

          {step === "email" && (
            <>
              <div className="text-center text-sm text-gray-500 my-4 dark:text-gray-400">
                {t("or_option")}
              </div>
              <div className="flex space-x-4">
                <button
                  className="flex-1 p-3 border border-gray-300 rounded-md flex items-center justify-center hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                  onClick={handleGoogleLogin}
                >
                  <img src={GG} alt="Google" className="w-5 h-5 mr-2" />{" "}
                  {t("google_button")}
                </button>
              </div>
            </>
          )}

        </div>
      </div>
    </>
  );
};

export default SignUp;
