import { useEffect, useState } from "react";
import {
  MessageCircle,
  BookOpen,
  Target,
  Heart,
  Sparkles,
  ArrowRight,
  Shield,
  Flame,
  Stethoscope,
  Phone,
} from "lucide-react";
import AOS from "aos";
import "aos/dist/aos.css";

import Navbar from "../components/pub/navbar";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "../ThemeProvider";
import Footer from "../components/pub/Footer";
const Home = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();

  const { t } = useTranslation("home");

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
      easing: "ease-in-out",
    });
  }, []);

  // 3. Create features array using t function
  const features = [
    {
      icon: <MessageCircle className="w-8 h-8 text-white" />,
      title: t("feature1_title"),
      gradient: "from-blue-400 to-cyan-500",
      textColor: "text-blue-600 dark:text-cyan-400",
      description: t("feature1_desc"),
      actionText: t("start"),
    },
    {
      icon: <BookOpen className="w-8 h-8 text-white" />,
      title: t("feature2_title"),
      gradient: "from-purple-400 to-pink-500",
      textColor: "text-purple-600 dark:text-pink-400",
      description: t("feature2_desc"),
      onClick: () => navigate("/articles"),
      actionText: t("read_articles"),
    },
    {
      icon: <Target className="w-8 h-8 text-white" />,
      title: t("feature3_title"),
      gradient: "from-emerald-400 to-teal-500",
      textColor: "text-emerald-600 dark:text-teal-400",
      description: t("feature3_desc"),
      onClick: () => navigate("/health"),
      actionText: t("start"),
    },
  ];

  const emergencyNumbers = [
    {
      icon: <Stethoscope className="w-8 h-8 text-white" />,
      label: t("emergency"),
      number: "1669",
      gradient: "from-red-500 to-pink-600",
      bgColor:
        "from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20",
      borderColor: "border-red-200 dark:border-red-800",
    },
    {
      icon: <Heart className="w-8 h-8 text-white" />,
      label:  t("mental_health"),
      number: "1323",
      gradient: "from-purple-500 to-indigo-600",
      bgColor:
        "from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20",
      borderColor: "border-purple-200 dark:border-purple-800",
    },
    {
      icon: <Shield className="w-8 h-8 text-white" />,
      label: t("urgent_incident"), 
      number: "191",
      gradient: "from-blue-500 to-cyan-600",
      bgColor:
        "from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20",
      borderColor: "border-blue-200 dark:border-blue-800",
    },
    {
      icon: <Flame className="w-8 h-8 text-white" />,
      label: t("fire_incident"),
      number: "199",
      gradient: "from-orange-500 to-red-600",
      bgColor:
        "from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20",
      borderColor: "border-orange-200 dark:border-orange-800",
    },
  ];

  return (
    <div className="overflow-y-hidden relative min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
      <Navbar />

      {/* Hero Section */}
      <section className="relative px-6 pt-5 ">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16" data-aos="fade-up">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-100 to-purple-100 dark:from-gray-700 dark:to-gray-800 rounded-full px-4 py-2 mb-6 animate-pulse">
              <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-300 " />
              <span className="text-purple-700 dark:text-purple-200 font-medium text-sm">
                {t("tagline")}
              </span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-bold mb-6">
              <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                {t("title_part1")}
              </span>

              <span className="text-gray-800 dark:text-white">
                {t("title_part2")}
              </span>
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto leading-relaxed">
              {t("description")}
            </p>
          </div>

          {/* Emergency Numbers Section */}
        <div className="mb-16 ">
           <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto items-stretch">
              {emergencyNumbers.map((emergency, index) => (
                <div
                  key={index}
                  className={`relative group cursor-pointer `}
                  data-aos="fade-up"
                  data-aos-delay={index * 100}
                >
                  <div
                    className={`bg-gradient-to-br ${emergency.bgColor} backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border ${emergency.borderColor} hover:scale-105 hover:-translate-y-1 flex flex-col items-center justify-center text-center min-h-[284px] sm:min-h-[256px]`}
                  >
                    {/* Icon */}
                    <div
                      className={`w-14 h-14 bg-gradient-to-br ${emergency.gradient} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg`}
                    >
                      {emergency.icon}
                    </div>

                    {/* Label */}
                    <h3 className="items-center text-gray-800 dark:text-gray-200 font-semibold text-lg mb-2 ">
                      {emergency.label}
                    </h3>

                    {/* Number */}
                    <div
                      className={`items-center text-4xl font-bold bg-gradient-to-r ${emergency.gradient} bg-clip-text text-transparent mb-2`}
                    >
                      {emergency.number}
                    </div>

                    {/* Call Button */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div
                        className={` inline-flex items-center gap-1 text-sm font-medium bg-gradient-to-r ${emergency.gradient} bg-clip-text text-transparent`}
                      >
                        <Phone className="w-3 h-3" />
                      {t("call")}
                      </div>
                    </div>

                    {/* Glow Effect */}
                    <div
                      className={`absolute inset-0 bg-gradient-to-r ${emergency.gradient} rounded-2xl opacity-0 group-hover:opacity-10 transition-opacity duration-300 -z-10 min-h-[256px]`}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {features.map((feature, i) => (
              <div
                className="group"
                data-aos="fade-up"
                data-aos-delay={i * 100}
                key={i}
              >
                <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-3xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 border border-white/50 dark:border-gray-700 hover:scale-105">
                  <div
                    className={`w-16 h-16 bg-gradient-to-br ${feature.gradient} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}
                  >
                    {feature.icon}
                  </div>
                  <h3
                    className={`text-2xl font-bold mb-4 bg-gradient-to-r ${feature.gradient} bg-clip-text text-transparent`}
                  >
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed mb-6">
                    {feature.description}
                  </p>
                  <div
                    className={`flex items-center ${feature.textColor} font-medium group-hover:underline transition-colors cursor-pointer`}
                    onClick={feature.onClick}
                  >
                    {feature.actionText}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* CTA */}
          {/* <div className="text-center" data-aos="fade-up" data-aos-delay="300">
            <div className="inline-flex items-center gap-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-4 rounded-full font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 cursor-pointer">
              <Heart className="w-6 h-6" />
              <span>{t("cta_button")}</span>
            </div>
          </div> */}
        </div>

        {/* Background Decorations */}
        <div className="absolute top-20 left-10 w-20 h-20 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-full blur-xl"></div>
        <div className="absolute bottom-20 right-10 w-32 h-32 bg-gradient-to-r from-pink-400/20 to-orange-400/20 rounded-full blur-xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-300/10 to-blue-300/10 rounded-full blur-3xl -z-10"></div>
      </section>

      {/* Stats Section */}
      <section className=" bg-white/30 dark:bg-gray-800/30 backdrop-blur-sm transition-colors duration-300">
        {/* <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div data-aos="fade-up">
              <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-2">
                10K+
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-sm">
                {t("stat1_label")}
              </p>
            </div>

            <div data-aos="fade-up" data-aos-delay="100">
              <div className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
                500+
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-sm">
                {t("stat2_label")}
              </p>
            </div>

            <div data-aos="fade-up" data-aos-delay="200">
              <div className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mb-2">
                50+
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-sm">
                {t("stat3_label")}
              </p>
            </div>

            <div data-aos="fade-up" data-aos-delay="300">
              <div className="text-4xl font-bold bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent mb-2">
                24/7
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-sm">
                {t("stat4_label")}
              </p>
            </div>
          </div>
        </div> */}
        <div data-aos="fade-up" data-aos-delay="300">
          <div className="mt-20">
            <Footer theme={theme} />
          </div>
        </div>
      </section>

      
    </div>
  );
};

export default Home;
