import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const InterviewPage = () => {
  const location = useLocation();
  console.log(location);
  const [sessionData, setSessionData] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  useEffect(() => {
    const sessionInfo = location.state?.sessionData;
    console.log("Session Data:", sessionInfo);
    console.log("Full Location State:", location.state);
    setSessionData(sessionInfo);
  }, [location.state]);
  console.log(sessionData, "sessionData");

  const handleNextQuestion = () => {
    if (
      sessionData &&
      currentQuestionIndex < sessionData.questions.length - 1
    ) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold text-center text-gray-900 mb-8 mt-10">
          <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Interview Questions
          </span>
        </h1>

        {sessionData && sessionData.questions && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 border border-gray-200 space-y-6">
            {/* Current Question Display */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border border-blue-100">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-lg">
                    {currentQuestionIndex + 1}
                  </span>
                </div>
                <p className="text-xl text-gray-800 leading-relaxed flex-1">
                  {sessionData.questions[currentQuestionIndex]}
                </p>
              </div>
            </div>

            {/* Answer Input */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Your Answer:
              </label>
              <textarea
                className="w-full h-40 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 resize-none"
                placeholder="Type your answer here... Be specific and provide examples where possible."
              />
            </div>

            {/* Navigation Button */}
            <div className="flex justify-end pt-4">
              <button
                onClick={handleNextQuestion}
                disabled={
                  currentQuestionIndex === sessionData.questions.length - 1
                }
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold transition-all duration-200 hover:shadow-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InterviewPage;
