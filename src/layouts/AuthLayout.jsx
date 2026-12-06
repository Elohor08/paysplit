import { Outlet } from "react-router-dom";
import Landing from "../pages/Landing";

export default function AuthLayout() {
  return (
    <>
      <Landing />
      <Outlet />
    </>
  );
}