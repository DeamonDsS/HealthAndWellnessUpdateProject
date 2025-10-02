import React from "react";
import {
  Phone,
  MapPin,
  Clock,
  Heart,
  Syringe,
  Ban as Bandaid,
  Droplets,
  Brain,
  AlertTriangle,
  Facebook,
  MessageCircle,
} from "lucide-react";
import { useTranslation } from "react-i18next";

type Theme = "light" | "dark";

interface FooterProps {
  theme: Theme;
}

const Footer: React.FC<FooterProps> = ({ theme }) => {
  const { t } = useTranslation("footer");

  const baseClasses =
    theme === "dark"
      ? "bg-gray-900 text-gray-100"
      : "bg-gradient-to-br from-blue-950 via-indigo-900 to-cyan-800 text-white";

  const cardClasses =
    theme === "dark"
      ? "bg-gray-800 border-gray-700"
      : "bg-white/10 backdrop-blur-sm border-white/20";

  return (
    <footer className={`${baseClasses} py-16`}>
      <div className="container mx-auto px-6">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold text-white mb-2">{t("title")}</h3>
          <div className="w-24 h-1 bg-blue-400 mx-auto rounded-full"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          <div className={`${cardClasses} border rounded-2xl p-6 shadow-lg`}>
            <h4 className="text-blue-400 text-xl font-bold flex items-center mb-6">
              <Phone className="w-6 h-6 mr-3" />
              {t("contact_us")}
            </h4>

            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <MapPin className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-300 mb-1">
                    {t("address_label")}
                  </p>
                </div>
              </div>
              <div className="w-full">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d7711.499268559384!2d102.01205681397525!3d14.895271760183006!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x311ead42c776c50d%3A0x5c83be45ba8d71d6!2z4Lir4LiZ4LmI4Lin4Lii4Lia4Lij4Li04LiB4Liy4Lij4Lib4LiQ4Lih4Lig4Li54Lih4Li0IOC4o-C4ni7guKHguJfguKouIChQQ1Up!5e0!3m2!1sth!2sth!4v1758340760020!5m2!1sth!2sth"
                  width="100%"
                  height="200"
                  style={{ border: 0 }}
                  allowFullScreen={false}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Google Maps"
                  className="rounded-xl shadow-md"
                ></iframe>
              </div>

              <div className="space-y-2">
                <p className="text-sm text-gray-300">{t("phone_label")}</p>
                <div className="space-y-1">
                  <p className="text-white font-medium">0 4437 6555</p>
                  <p className="text-white font-medium">0 987 856 825</p>
                  <p className="text-white font-medium">0 4437 6555 ต่อ 6739</p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-white/10 ">
              <p className="text-sm text-gray-300 mb-4">{t("follow_us")}</p>
              <div className="flex space-x-4 ">
                <a
                  href="https://www.facebook.com/PCUSUTH/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                  <span className="text-sm font-medium">Facebook</span>
                </a>
                <a
                  href="https://lin.ee/oWLjK30"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">LINE</span>
                </a>
              </div>
            </div>
          </div>

          <div className={`${cardClasses} border rounded-2xl p-6 shadow-lg`}>
            <h4 className="text-blue-400 text-xl font-bold flex items-center mb-6">
              <Clock className="w-6 h-6 mr-3" />
              {t("service_hours")}
            </h4>

            <div className="space-y-4">
              <div className="bg-white/5 rounded-lg p-4">
                <h5 className="font-semibold text-white mb-2">
                  {t("weekdays")}
                </h5>
                <p className="text-blue-300 text-lg font-bold">
                  08:00 - 20:00 น.
                </p>
              </div>

              <div className="bg-white/5 rounded-lg p-4">
                <h5 className="font-semibold text-white mb-2">
                  {t("weekends")}
                </h5>
                <h5 className="font-semibold text-white mb-2">
                  {t("holidays")}
                </h5>
                <p className="text-blue-300 text-lg font-bold">
                  08:00 - 16:00 น.
                </p>
              </div>
            </div>
          </div>

          <div className={`${cardClasses} border rounded-2xl p-6 shadow-lg`}>
            <h4 className="text-blue-400 text-xl font-bold flex items-center mb-6">
              <Heart className="w-6 h-6 mr-3" />
              {t("our_services")}
            </h4>

            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <Heart className="w-4 h-4 text-red-400 mt-1 flex-shrink-0" />
                <p className="text-sm text-white">{t("service_general")}</p>
              </div>

              <div className="flex items-start space-x-3">
                <Bandaid className="w-4 h-4 text-green-400 mt-1 flex-shrink-0" />
                <p className="text-sm text-white">{t("service_certificate")}</p>
              </div>

              <div className="flex items-start space-x-3">
                <Syringe className="w-4 h-4 text-blue-400 mt-1 flex-shrink-0" />
                <p className="text-sm text-white">{t("service_vaccine")}</p>
              </div>

              <div className="flex items-start space-x-3">
                <Bandaid className="w-4 h-4 text-yellow-400 mt-1 flex-shrink-0" />
                <div className="text-sm text-white">
                  <p>{t("service_wound")}</p>
                  <p className="text-xs text-gray-300 mt-1">
                    {t("service_wound_time")}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Droplets className="w-4 h-4 text-red-500 mt-1 flex-shrink-0" />
                <div className="text-sm text-white">
                  <p>{t("service_blood_donation")}</p>
                  <p className="text-xs text-gray-300 mt-1">
                    {t("service_blood_donation_time")}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Brain className="w-4 h-4 text-purple-400 mt-1 flex-shrink-0" />
                <div className="text-sm text-white">
                  <p>{t("service_mental_health")}</p>
                  <p className="text-xs text-gray-300 mt-1">
                    {t("service_mental_health_time")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          className={`${
            theme === "dark"
              ? "bg-red-900/40 border-red-600/50"
              : "bg-red-500/20 border-red-400/50"
          } border-2 rounded-2xl p-6 text-center mb-8 shadow-lg`}
        >
          <div className="flex items-center justify-center mb-3">
            <AlertTriangle className="w-6 h-6 text-red-400 mr-2" />
            <h5 className="text-lg font-bold text-white">
              {t("emergency_case_title")}
            </h5>
          </div>
          <p className="text-white font-medium">{t("emergency_case_line1")}</p>
          <p className="text-white font-bold text-lg mt-2">
            {t("emergency_case_line2")}
          </p>
        </div>

        <div
          className={`pt-8 border-t ${
            theme === "dark" ? "border-gray-700" : "border-white/20"
          } text-center`}
        >
          <p className="text-gray-300 text-sm mb-2">{t("copyright")}</p>
          <p className="text-white font-medium">{t("more_info")}</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
