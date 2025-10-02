import Navbar from "../../../components/pub/navbar";
import Write from "./write";
export const AdminWrite = () => {
  return <Write role="admin" />;
};

export const OtherWrite = () => {
  return <><Navbar/><Write role="other" /></>;
};