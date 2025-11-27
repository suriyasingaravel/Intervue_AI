import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Volume2, Mic, MicOff } from "lucide-react";

/**
 * ========================================
 * 📝 INTERVIEW PAGE WITH TTS & STT
 * ========================================
 *
 * This page displays interview questions with full voice interaction.
 * Features:
 * - Displays questions one at a time
 * - Reads each question aloud using TTS (Text-to-Speech)
 * - Allows candidate to TYPE answers OR SPEAK answers
 * - Records voice using browser's MediaRecorder API
 * - Transcribes voice to text using OpenAI Whisper (STT)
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

  // State for STT voice recording
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingError, setRecordingError] = useState(null);
  const mediaRecorderRef = useRef(null); // Reference to MediaRecorder
  const audioChunksRef = useRef([]); // Store recorded audio chunks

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
  // 🎤 VOICE RECORDING FUNCTIONS (STT)
  // ========================================

  /**
   * START RECORDING
   * Requests microphone access and starts recording audio
   */
  const startRecording = async () => {
    try {
      setRecordingError(null);

      // STEP 1: Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // STEP 2: Create MediaRecorder instance
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm", // WebM format (supported by Chrome/Firefox)
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = []; // Clear previous chunks

      // STEP 3: Collect audio data as it's recorded
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      // STEP 4: When recording stops, transcribe the audio
      mediaRecorder.onstop = async () => {
        // Stop all audio tracks (release microphone)
        stream.getTracks().forEach((track) => track.stop());

        // Transcribe the recorded audio
        await transcribeAudio();
      };

      // STEP 5: Start recording
      mediaRecorder.start();
      setIsRecording(true);
      console.log("Recording started...");
    } catch (error) {
      console.error("Error starting recording:", error);
      setRecordingError(
        "Could not access microphone. Please check permissions."
      );
    }
  };

  /**
   * STOP RECORDING
   * Stops the recording and triggers transcription
   */
  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop(); // This triggers 'onstop' event
      setIsRecording(false);
      console.log("Recording stopped.");
    }
  };

  /**
   * TRANSCRIBE AUDIO
   * Sends recorded audio to backend STT endpoint
   */
  const transcribeAudio = async () => {
    try {
      setIsTranscribing(true);
      setRecordingError(null);

      // STEP 1: Create audio blob from recorded chunks
      const audioBlob = new Blob(audioChunksRef.current, {
        type: "audio/webm",
      });

      // Check if audio was actually recorded
      if (audioBlob.size === 0) {
        throw new Error("No audio data recorded");
      }

      console.log(`Audio blob size: ${audioBlob.size} bytes`);

      // STEP 2: Create FormData to send file
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");

      // STEP 3: Send to STT endpoint
      const response = await fetch("http://localhost:8000/stt", {
        method: "POST",
        body: formData, // Don't set Content-Type, browser will set it with boundary
      });

      if (!response.ok) {
        throw new Error(`STT API error! Status: ${response.status}`);
      }

      // STEP 4: Get transcribed text
      const result = await response.json();
      console.log("Transcription result:", result);

      // STEP 5: Add transcribed text to answer (append if there's existing text)
      if (result.text) {
        setCurrentAnswer((prevAnswer) => {
          // If there's existing text, add a space before appending
          return prevAnswer
            ? `${prevAnswer} ${result.text}`
            : result.text;
        });
      }
    } catch (error) {
      console.error("Error transcribing audio:", error);
      setRecordingError("Could not transcribe audio. Please try again.");
    } finally {
      setIsTranscribing(false);
      audioChunksRef.current = []; // Clear chunks after processing
    }
  };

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
        🎙️ RECORDING STATUS INDICATOR
        ========================================
        Shows when user is recording or transcribing
      */}
      {isRecording && (
        <div className="fixed top-4 right-4 z-50 bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-pulse">
          <div className="w-3 h-3 bg-white rounded-full animate-ping"></div>
          <Mic className="w-5 h-5" />
          <span className="font-semibold">Recording in progress...</span>
        </div>
      )}

      {isTranscribing && (
        <div className="fixed top-4 right-4 z-50 bg-blue-500 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-3">
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          <span className="font-semibold">Transcribing audio...</span>
        </div>
      )}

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
              ✍️ ANSWER INPUT WITH VOICE RECORDING
              ========================================
            */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-semibold text-gray-700">
                  Your Answer:
                </label>

                {/* Voice Recording Button */}
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isSubmitting || isTranscribing}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${isRecording
                      ? "bg-red-500 text-white hover:bg-red-600 animate-pulse"
                      : "bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:shadow-lg"
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  title={isRecording ? "Click to stop recording" : "Click to start recording"}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="w-5 h-5" />
                      <span>Stop Recording</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-5 h-5" />
                      <span>Record Answer</span>
                    </>
                  )}
                </button>
              </div>

              {/* Transcribing Indicator */}
              {isTranscribing && (
                <div className="mb-3 flex items-center gap-2 text-blue-600 text-sm font-medium bg-blue-50 px-4 py-2 rounded-lg">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <span>Transcribing your voice...</span>
                </div>
              )}

              {/* Recording Error */}
              {recordingError && (
                <div className="mb-3 text-red-600 text-sm font-medium bg-red-50 px-4 py-2 rounded-lg">
                  ⚠️ {recordingError}
                </div>
              )}

              {/* Textarea */}
              <textarea
                onChange={(e) => setCurrentAnswer(e.target.value)}
                value={currentAnswer}
                disabled={isSubmitting || isRecording}
                className="w-full h-40 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Type your answer here... OR click 'Record Answer' to speak your response!"
              />

              {/* Helper Text */}
              <p className="mt-2 text-xs text-gray-500">
                💡 Tip: You can type, record voice, or combine both! Voice will be added to your text.
              </p>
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