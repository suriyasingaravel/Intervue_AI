import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Volume2 } from "lucide-react";

/**
 * ========================================
 * 📝 INTERVIEW PAGE WITH TTS
 * ========================================
 *
 * This page displays interview questions and reads them aloud using OpenAI TTS.
 * Features:
 * - Displays questions one at a time
 * - Reads each question aloud using TTS
 * - Allows candidate to type answers
 * - Submits answers to backend
 * - Navigates to final report after last question
 */

const InterviewPage = () => {
  const location = useLocation();
  console.log(location);

  // State for interview session data
  const [sessionData, setSessionData] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State for TTS audio playback
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioError, setAudioError] = useState(null);
  const audioRef = useRef(null); // Reference to control audio element

  const navigate = useNavigate();

  // ========================================
  // 📦 LOAD SESSION DATA ON PAGE MOUNT
  // ========================================
  useEffect(() => {
    const sessionInfo = location.state?.sessionData;
    console.log("Session Data:", sessionInfo);
    console.log("Full Location State:", location.state);
    setSessionData(sessionInfo);
  }, [location.state]);
  console.log(sessionData, "sessionData");

  // ========================================
  // 🎙️ READ QUESTION ALOUD USING TTS
  // ========================================
  useEffect(() => {
    // Don't do anything if no session data or questions
    if (!sessionData || !sessionData.questions) return;

    // Get the current question text
    const currentQuestion = sessionData.questions[currentQuestionIndex];
    if (!currentQuestion) return;

    // Function to fetch TTS audio and play it
    const speakQuestion = async () => {
      try {
        setIsPlayingAudio(true);
        setAudioError(null);

        // STEP 1: Call backend TTS endpoint
        const response = await fetch("http://localhost:8000/tts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: currentQuestion, // The question text to convert to speech
            voice: "alloy", // Using "onyx" for professional interview tone (deep, clear)
          }),
        });

        // STEP 2: Check if request was successful
        if (!response.ok) {
          throw new Error(`TTS API error! Status: ${response.status}`);
        }

        // STEP 3: Convert response to audio blob
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);

        // STEP 4: Load and play the audio
        if (audioRef.current) {
          audioRef.current.src = audioUrl;

          // Try to play the audio
          try {
            await audioRef.current.play();
            console.log("Question audio playing:", currentQuestionIndex + 1);
          } catch (playError) {
            // Browser blocked autoplay - not a critical error
            console.log("Autoplay blocked by browser:", playError);
            setIsPlayingAudio(false);
          }

          // STEP 5: Cleanup when audio finishes
          audioRef.current.onended = () => {
            setIsPlayingAudio(false);
            URL.revokeObjectURL(audioUrl); // Free memory
          };

          // STEP 6: Handle audio errors
          audioRef.current.onerror = () => {
            setIsPlayingAudio(false);
            URL.revokeObjectURL(audioUrl);
          };
        }
      } catch (error) {
        console.error("Error playing question audio:", error);
        setAudioError("Could not play question audio.");
        setIsPlayingAudio(false);
      }
    };

    // Wait 500ms before playing (ensures smooth UI transition)
    const timer = setTimeout(() => {
      speakQuestion();
    }, 500);

    // Cleanup function - runs when question changes or component unmounts
    return () => {
      clearTimeout(timer);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, [sessionData, currentQuestionIndex]); // Re-run when question changes

  // ========================================
  // 📤 SUBMIT ANSWER TO BACKEND
  // ========================================
  const submitAnswer = async () => {
    setIsSubmitting(true);

    // Stop audio if still playing
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlayingAudio(false);
    }

    try {
      const response = await fetch(
        `http://localhost:8000/sessions/${sessionData.session_id}/answers`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            answer: currentAnswer,
          }),
        }
      );
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();
      if (
        result.next_question_idx !== null &&
        result.next_question_idx !== undefined
      ) {
        return { success: true, nextQuestionIdx: result.next_question_idx };
      } else {
        // No more questions - interview complete
        return { success: true, nextQuestionIdx: null };
      }
    } catch (error) {
      console.error("Error submitting answer:", error);
      alert("Failed to submit answer. Please try again.");
      return { success: false };
    } finally {
      setIsSubmitting(false);
    }
  };

  // ========================================
  // ➡️ HANDLE NEXT QUESTION OR FINISH INTERVIEW
  // ========================================
  const handleNextQuestion = async () => {
    const result = await submitAnswer();

    if (result.success) {
      setCurrentAnswer("");
      if (
        sessionData &&
        currentQuestionIndex < sessionData.questions.length - 1
      ) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
      } else {
        navigate("/final-report", {
          state: {
            sessionId: sessionData.session_id,
          },
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 py-12 px-4 relative">
      {/* 
        ========================================
        🔊 HIDDEN AUDIO PLAYER
        ========================================
        Plays the question text using TTS
      */}
      <audio ref={audioRef} preload="auto" />

      {/* 
        ========================================
        🎙️ AUDIO STATUS INDICATOR
        ========================================
        Shows when AI is reading the question
      */}

      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold text-center text-gray-900 mb-8 mt-10">
          <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Interview Questions
          </span>
        </h1>

        {sessionData && sessionData.questions && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 border border-gray-200 space-y-6">
            {/* 
              ========================================
              ❓ CURRENT QUESTION DISPLAY
              ========================================
            */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border border-blue-100">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-lg">
                    {currentQuestionIndex + 1}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-xl text-gray-800 leading-relaxed">
                    {sessionData.questions[currentQuestionIndex]}
                  </p>

                  {/* Audio Status Message (below question) */}

                  {/* Error Message */}
                  {audioError && (
                    <div className="mt-3 text-red-600 text-sm font-medium">
                      ⚠️ {audioError}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 
              ========================================
              ✍️ ANSWER INPUT
              ========================================
            */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Your Answer:
              </label>
              <textarea
                onChange={(e) => setCurrentAnswer(e.target.value)}
                value={currentAnswer}
                disabled={isSubmitting}
                className="w-full h-40 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Type your answer here... Be specific and provide examples where possible."
              />
            </div>

            {/* 
              ========================================
              🚀 NAVIGATION BUTTON
              ========================================
              Submits answer and moves to next question or finishes interview
            */}
            <div className="flex justify-end pt-4">
              <button
                onClick={handleNextQuestion}
                disabled={isSubmitting || !currentAnswer.trim()}
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold transition-all duration-200 hover:shadow-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Submitting...</span>
                  </>
                ) : currentQuestionIndex ===
                  sessionData.questions.length - 1 ? (
                  "Submit & Finish"
                ) : (
                  "Submit & Next"
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InterviewPage;
