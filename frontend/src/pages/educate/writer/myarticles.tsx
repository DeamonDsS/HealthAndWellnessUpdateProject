import { useState } from "react";
import Navbar from "../../../components/pub/navbar";
import CardWriter from "../../../components/educate/writer/cardWriter";
import Minieader from "../../../components/educate/writer/minihead";
import MinimalDashboard from "../../../components/educate/admin/MinimalDashboard";
import { useTranslation } from "react-i18next"; // 1. Import useTranslation

interface DataSummary {
  total_articles: number;
  total_likes: number;
  total_views: number;
  total_comments: number;
  status_distribution: { [key: string]: number };
  top_articles: {
    ID: number;
    title: string;
    views_count: number;
    status_id: number;
  }[];
  monthly_views: { month: string; views: number }[];
}

const Myarticles = () => {
  const { t } = useTranslation("my_articles"); // 2. Initialize t function
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [summary, setSummary] = useState<DataSummary>();

  const handleSearchTextChange = (text: string) => {
    setSearchText(text);
  };

  const handleStatusFilterChange = (status: string) => {
    setStatusFilter(status);
  };

  return (
    <>
      <Navbar />

      {/* 3. Use t function for the title */}
      <h2 className="mx-8 my-4 text-2xl font-bold text-gray-800 dark:text-white">
        {t("title")}
      </h2>
      
      {/* Summary Cards */}
      <div className="sm:px-14 px-2">
        <MinimalDashboard data={summary} />
      </div>
      
      <Minieader
        searchText={searchText}
        setSearchText={handleSearchTextChange}
        statusFilter={statusFilter}
        setStatusFilter={handleStatusFilterChange}
      />

      <CardWriter
        searchText={searchText}
        statusFilter={statusFilter}
        onSummaryChange={setSummary}
      />
    </>
  );
};

export default Myarticles;
