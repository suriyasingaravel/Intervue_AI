import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle,
  TrendingUp,
  Award,
  ArrowRight,
  Home,
  RefreshCw,
  Brain,
  User,
  Briefcase,
  Clock,
  Target,
  Shield,
  AlertCircle,
  Sparkles,
  Zap
} from "lucide-react";

const FinalReport = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [reportData, setReportData] = useState(null);
  const [candidateName, setCandidateName] = useState("");
  const [parsedReport, setParsedReport] = useState({
    strengths: [],
    improvements: [],
    summary: ""
  });

  const sessionId = location.state?.sessionId;

  useEffect(() => {
    const storedName = localStorage.getItem("candidateName") || "Candidate";
    setCandidateName(storedName);

    const fetchFinalReport = async () => {
      if (!sessionId) {
        console.error("No session ID provided");
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/sessions/${sessionId}/report`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log("Final Report Data:", data);
        setReportData(data);
        parseReportContent(data.final_report);
      } catch (error) {
        console.error("Error fetching final report:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFinalReport();
  }, [sessionId]);

  const parseReportContent = (text) => {
    if (!text) return;

    // Simple heuristic parsing
    const lines = text.split('\n');
    let currentSection = 'summary';
    const strengths = [];
    const improvements = [];
    let summary = [];

    lines.forEach(line => {
      const lowerLine = line.toLowerCase().trim();

      // Detect section headers
      if (lowerLine.includes('strength') || lowerLine.includes('pros') || (lowerLine.includes('good') && lowerLine.includes(':'))) {
        currentSection = 'strengths';
        return;
      } else if (lowerLine.includes('weakness') || lowerLine.includes('cons') || lowerLine.includes('improvement') || (lowerLine.includes('bad') && lowerLine.includes(':'))) {
        currentSection = 'improvements';
        return;
      } else if (lowerLine.includes('summary') || lowerLine.includes('conclusion')) {
        currentSection = 'summary';
        return;
      }

      if (line.trim().length > 0) {
        // Remove bullet points if present
        const cleanLine = line.replace(/^[-*•]\s*/, '').trim();

        if (cleanLine) {
          if (currentSection === 'strengths') strengths.push(cleanLine);
          else if (currentSection === 'improvements') improvements.push(cleanLine);
          else summary.push(cleanLine);
        }
      }
    });

    // Fallback: if parsing failed to find sections, put everything in summary
    if (strengths.length === 0 && improvements.length === 0) {
      setParsedReport({ strengths: [], improvements: [], summary: text });
    } else {
      setParsedReport({
        strengths,
        improvements,
        summary: summary.join('\n')
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center py-12 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
        <div className="text-center relative z-10">
          <div className="relative inline-block mb-8">
            <div className="w-24 h-24 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Brain className="w-10 h-10 text-blue-400 animate-pulse" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">
            Analyzing Performance
          </h2>
          <p className="text-blue-200/80 text-lg">
            Generating your personalized interview insights...
          </p>
        </div>
      </div>
    );
  }

  if (!reportData) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center py-12 px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
        <div className="max-w-md w-full bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-slate-700 p-8 text-center shadow-2xl relative z-10">
          <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6 ring-1 ring-red-500/20">
            <AlertCircle className="w-10 h-10 text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">
            Report Not Found
          </h2>
          <p className="text-slate-400 mb-8">
            We couldn't retrieve your interview report. This might be due to a missing session ID.
          </p>
          <button
            onClick={() => navigate("/ai-interview")}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-4 rounded-xl font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-200 flex items-center justify-center gap-2 group"
          >
            Start New Interview
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 font-sans selection:bg-blue-500/30 relative overflow-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-[120px] mix-blend-screen animate-pulse"></div>
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-500/20 rounded-full blur-[120px] mix-blend-screen animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">

        {/* Header Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 font-medium text-sm mb-6">
            <CheckCircle className="w-4 h-4" />
            Interview Completed Successfully
          </div>
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tight">
            Your Performance <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
              Report & Insights
            </span>
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Great job, {candidateName}! We've analyzed your responses to provide actionable feedback and help you ace your next interview.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Column: Profile & Stats (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Profile Card */}
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-slate-700 p-6 shadow-xl">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                  <User className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{candidateName}</h3>
                  <p className="text-slate-400 text-sm">Candidate Profile</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/50 border border-slate-700/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <span className="text-slate-300">Role</span>
                  </div>
                  <span className="font-semibold text-white">{reportData.job_role}</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/50 border border-slate-700/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                      <Clock className="w-5 h-5" />
                    </div>
                    <span className="text-slate-300">Experience</span>
                  </div>
                  <span className="font-semibold text-white">{reportData.experience} Years</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/50 border border-slate-700/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-green-500/10 text-green-400">
                      <Target className="w-5 h-5" />
                    </div>
                    <span className="text-slate-300">Status</span>
                  </div>
                  <span className="font-semibold text-green-400">Completed</span>
                </div>
              </div>
            </div>

            {/* Actions Card */}
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-slate-700 p-6 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-4">What's Next?</h3>
              <div className="space-y-3">
                <button
                  onClick={() => navigate("/ai-interview")}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white px-4 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  New Interview
                </button>
                <button
                  onClick={() => navigate("/")}
                  className="w-full bg-slate-700 hover:bg-slate-600 text-white px-4 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <Home className="w-4 h-4" />
                  Back Home
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Analysis & Insights (8 cols) */}
          <div className="lg:col-span-8 space-y-6">

            {/* Executive Summary */}
            <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-slate-700 p-8 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <Sparkles className="w-6 h-6 text-yellow-400" />
                <h3 className="text-2xl font-bold text-white">Executive Summary</h3>
              </div>
              <div className="prose prose-invert max-w-none">
                <p className="text-slate-300 leading-relaxed text-lg whitespace-pre-wrap">
                  {parsedReport.summary || reportData.final_report}
                </p>
              </div>
            </div>

            {/* Pros & Cons Grid */}
            {(parsedReport.strengths.length > 0 || parsedReport.improvements.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Strengths */}
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-slate-700 p-6 shadow-xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                  <div className="flex items-center gap-3 mb-6 relative z-10">
                    <div className="p-2 bg-green-500/20 rounded-lg text-green-400">
                      <Shield className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-white">Key Strengths</h3>
                  </div>
                  <ul className="space-y-4 relative z-10">
                    {parsedReport.strengths.map((item, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                        <span className="text-slate-300">{item}</span>
                      </li>
                    ))}
                    {parsedReport.strengths.length === 0 && (
                      <li className="text-slate-500 italic">No specific strengths highlighted in the summary.</li>
                    )}
                  </ul>
                </div>

                {/* Improvements */}
                <div className="bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-slate-700 p-6 shadow-xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
                  <div className="flex items-center gap-3 mb-6 relative z-10">
                    <div className="p-2 bg-orange-500/20 rounded-lg text-orange-400">
                      <TrendingUp className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-white">Areas for Growth</h3>
                  </div>
                  <ul className="space-y-4 relative z-10">
                    {parsedReport.improvements.map((item, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <ArrowRight className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
                        <span className="text-slate-300">{item}</span>
                      </li>
                    ))}
                    {parsedReport.improvements.length === 0 && (
                      <li className="text-slate-500 italic">No specific improvements highlighted in the summary.</li>
                    )}
                  </ul>
                </div>
              </div>
            )}

            {/* Recommendations / Next Steps */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl shadow-xl p-8 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

              <h3 className="text-2xl font-bold mb-6 flex items-center gap-3 relative z-10">
                <Award className="w-7 h-7 text-yellow-300" />
                Recommended Action Plan
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10 hover:bg-white/20 transition-colors">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Brain className="w-4 h-4" />
                    Technical Deep Dive
                  </h4>
                  <p className="text-blue-100 text-sm">Review the specific technical concepts where you hesitated. Focus on depth over breadth.</p>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10 hover:bg-white/20 transition-colors">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    Mock Practice
                  </h4>
                  <p className="text-blue-100 text-sm">Take another mock interview focusing specifically on your identified weak areas.</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default FinalReport;
