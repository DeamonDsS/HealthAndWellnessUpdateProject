import EditArticle from "./edit";
import Navbar from "../../../components/pub/navbar";
export const AdminEdit = () => {
  return <EditArticle role="admin" />;
};

export const OtherEdit = () => {
  return <><Navbar/><EditArticle role="other" /></>;
};