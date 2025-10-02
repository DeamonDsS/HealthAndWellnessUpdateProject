export interface QuestPayload {
    ID?: number;
    title: string;
    description: string;
    video_url: string;
    duration: number;
    quest_points: number;
    day_of_week: number;
    thumbnail: string;
    is_active: boolean;
    user_id: number;
}