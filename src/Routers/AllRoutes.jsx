import React from "react";
import { Route, Router, Routes } from "react-router-dom";
import Home from "../pages/Home";
import Pricing from "../pages/Pricing";
import AIInterview from "../pages/AIInterview";
import Singup from "../pages/Singup";
import Login from "../pages/Login";
import JobSelection from "../pages/JobSelection";
import SkillSelection from "../pages/SkillSelection";

const AllRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="ai-interview" element={<AIInterview />} />
      <Route path="/signup" element={<Singup />} />
      <Route path="/login" element={<Login />} />
      <Route path="/job-selection" element={<JobSelection />} />
      <Route path="/skill-selection" element={<SkillSelection />} />
    </Routes>
  );
};

export default AllRoutes;
