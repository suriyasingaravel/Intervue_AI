import React from "react";
import { Route, Routes } from "react-router-dom";
import Home from "../pages/Home";
import InterviewPage from "../pages/InterviewPage";

const AllRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="interview" element={<InterviewPage />} />
    </Routes>
  );
};

export default AllRoutes;
