import { TFunction } from "i18next";

export const translateNotificationContent = (
  content: string,
  t: TFunction
): string => {
  if (!content) return "";

  try {
    const parsedContent = JSON.parse(content);
    if (
      typeof parsedContent === "object" &&
      parsedContent !== null &&
      parsedContent.key
    ) {
      const translated = t(parsedContent.key, parsedContent.options);
      return String(translated);
    }
  } catch (error) {
    return content;
  }

  return content;
};
