import { useEffect } from "react";
import AOS from "aos";
import "aos/dist/aos.css";

import Navbar from "../../../components/pub/navbar";
import CategoryArtic from "../../../components/educate/categoryArtic";
import Introduce from "../../../components/educate/introduce";
import SearchArticles from "../../../components/pub/searchArticles";


import { useTranslation } from "react-i18next"; 
const Articles = () => {
  const { t } = useTranslation("articles_page"); 

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: false,
    });
  }, []);

  return (
    <>
      <div className="bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
        <Navbar />

        <div className="container mx-auto px-4 py-16 relative">
          {/* Background Decorations */}
          <div className="absolute top-20 left-10 w-20 h-20 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-full blur-xl -z-0"></div>
          <div className="absolute bottom-20 right-10 w-32 h-32 bg-gradient-to-r from-pink-400/20 to-orange-400/20 rounded-full blur-xl -z-0"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-300/10 to-blue-300/10 rounded-full blur-3xl -z-10"></div>

          <div className="text-center space-y-6 md:space-y-10">
            {/* Main Heading */}
            <h1
              className="text-4xl md:text-6xl lg:text-7xl font-bold leading-tight"
              data-aos="fade-up"
            >
              <span className="block bg-gradient-to-r from-rose-600 via-pink-600 to-orange-600 bg-clip-text text-transparent">
                {t("main_heading")}
              </span>
            </h1>

            {/* Subheading */}
            <h2
              className="text-3xl md:text-5xl lg:text-6xl font-bold leading-tight space-y-2"
              data-aos="fade-up"
              data-aos-delay="200"
            >
              <span className="block bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                {t("subheading_1")}
              </span>
              <span className="block bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                {t("subheading_2")}
              </span>
            </h2>
          </div>
        </div>

        <div data-aos="fade-up" data-aos-delay="400" className="relative z-10">
          <SearchArticles />
        </div>

        <div data-aos="fade-up" data-aos-delay="600">
          <CategoryArtic />
        </div>

        <div data-aos="fade-up" data-aos-delay="800">
          <Introduce />
        </div>
      </div>


    </>
  );
};

export default Articles;
