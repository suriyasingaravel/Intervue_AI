import React from "react";
import { Route, Router, Routes } from "react-router-dom";
import Home from "../pages/Home";
import Pricing from "../pages/Pricing";
import AIInterview from "../pages/AIInterview";
import Singup from "../pages/Singup";
import Login from "../pages/Login";

const AllRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="ai-interview" element={<AIInterview />} />
      <Route path="/signup" element={<Singup />} />
      <Route path="/login" element={<Login />} />
    </Routes>
  );
};

export default AllRoutes;
