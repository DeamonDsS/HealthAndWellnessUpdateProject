import {
  FacebookShareButton,
  LineShareButton,
  TwitterShareButton,
  FacebookMessengerShareButton,
  FacebookMessengerIcon,
  XIcon,
  FacebookIcon,
  LineIcon,
} from "react-share";
import { Share2 } from "lucide-react";
import { useState } from "react";
import { countShear } from "../../../services/articles";
import { formatNumber } from "../admin/base";
import { useTranslation } from "react-i18next";
interface ShareBTProps {
  articleId: string;
  shareCount?: string;
}

export const ShareModal = ({ articleId ,shareCount }: ShareBTProps) => {
  const [open, setOpen] = useState(false);
  const {t} = useTranslation(["common"])
  const url = window.location.href;
  const title = "ลองดูบทความนี้สิ!";

  const handleShare = async () => {
    try {
      await countShear(articleId);
    } catch (error) {
      console.error("Error sharing article:", error);
    }
  };

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-500 transition-all duration-300"
      >
        {formatNumber(Number(shareCount))} <Share2 className="w-5 h-5" />
        <span className="hidden sm:inline">{t("share")}</span>
      </button>


      {/* กล่องแชร์ที่เด้งขึ้นด้านบน */}
      {open && (
        <div className="absolute bottom-full mb-2 p-4 bg-white border rounded shadow-lg flex gap-3 sm:right-auto right-2 ">
          <FacebookShareButton url={url} title={title} onClick={handleShare}>
            <FacebookIcon size={32} round />
          </FacebookShareButton>

          <FacebookMessengerShareButton
            url={url}
            appId="521270401588372"
            title={title}
            onClick={handleShare}
          >
            <FacebookMessengerIcon size={32} round />
          </FacebookMessengerShareButton>

          <TwitterShareButton url={url} title={title} onClick={handleShare}>
            <XIcon size={32} round />
          </TwitterShareButton>

          <LineShareButton url={url} title={title} onClick={handleShare}>
            <LineIcon size={32} round />
          </LineShareButton>
        </div>
      )}
    </div>
  );
};
