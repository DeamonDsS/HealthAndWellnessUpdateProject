import { useState, useEffect } from "react";
import { Heart } from "lucide-react";
import { like, unLike, GetHasUserLiked } from "../../../services/articles";
import { CreateNotification } from "../../../services/notification";
import { formatNumber } from "../admin/base";
import { useUserID, useUserName } from "../../pub/decodetoken";
import { useTranslation } from "react-i18next";

interface LikeButtonProps {
  articleId?: string;
  like_count?: number;
  ownerId: number;
}

const LikeButton = ({
  articleId,
  like_count = 0,
  ownerId,
}: LikeButtonProps) => {
  const { t } = useTranslation("like_button");
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentLikeCount, setCurrentLikeCount] = useState(like_count);
  const userId = useUserID();
  const currUsername = useUserName();
  const url = window.location.href;

  useEffect(() => {
    const fetchLikedStatus = async () => {
      if (!articleId) return;
      try {
        const res = await GetHasUserLiked(articleId);
        setLiked(res.data.liked === true);
      } catch (error) {
        console.error(t("fetch_status_error"), error);
      }
    };

    fetchLikedStatus();
  }, [articleId, t]);

  useEffect(() => {
    setCurrentLikeCount(like_count);
  }, [like_count]);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (loading || !articleId) return;
    setLoading(true);

    const originalLikedState = liked;
    const originalLikeCount = currentLikeCount;

    // Optimistic UI update
    setLiked(!originalLikedState);
    setCurrentLikeCount(
      originalLikedState ? originalLikeCount - 1 : originalLikeCount + 1
    );

    try {
      if (originalLikedState) {
        await unLike(articleId);
      } else {
        await like(articleId);
        if (Number(userId) !== ownerId) {
          const notificationContent = {
            key: "liked",
            options: {
              username: currUsername,
            },
          };

          await CreateNotification({
            content: JSON.stringify(notificationContent),
            target_id: Number(articleId),
            user_id: Number(userId),
            receiver_id: ownerId,
            target_type_id: 6, 
            link: url,
          });
        }
      }
    } catch (error) {
      console.error(t("like_action_error"), error);
      // Rollback on error
      setLiked(originalLikedState);
      setCurrentLikeCount(originalLikeCount);
    } finally {
      setTimeout(() => setLoading(false), 300);
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 ${
        liked
          ? "bg-red-100 text-red-600 shadow-md"
          : "bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-500"
      }`}
    >
      <p className="font-medium">{formatNumber(currentLikeCount)}</p>
      <Heart className={`w-5 h-5 ${liked ? "fill-current" : ""}`} />
      <span className="font-semibold">{liked}</span>
    </button>
  );
};

export default LikeButton;
