import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Volume2, Mic, MicOff, Video, VideoOff } from "lucide-react";
import Webcam from "react-webcam";
import interviewer from "../assets/interviewer.png"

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

  // Webcam reference and state
  const webcamRef = useRef(null);
  const [isCameraOn, setIsCameraOn] = useState(true);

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
        // STEP 1: Call backend TTS endpoint
        const response = await fetch(`${import.meta.env.VITE_API_URL}/tts`, {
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
      // STEP 3: Send to STT endpoint
      const response = await fetch(`${import.meta.env.VITE_API_URL}/stt`, {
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
          return prevAnswer ? `${prevAnswer} ${result.text}` : result.text;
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
        `${import.meta.env.VITE_API_URL}/sessions/${sessionData.session_id}/answers`,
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-slate-50 to-gray-100 py-8 px-4 relative flex items-center justify-center">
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
        <div className="fixed top-6 right-6 z-50 bg-red-500 text-white px-5 py-2.5 rounded-full shadow-xl flex items-center gap-2.5 animate-pulse">
          <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
          <span className="font-medium text-sm">Recording...</span>
        </div>
      )}

      {isTranscribing && (
        <div className="fixed top-6 right-6 z-50 bg-indigo-500 text-white px-5 py-2.5 rounded-full shadow-xl flex items-center gap-2.5">
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          <span className="font-medium text-sm">Transcribing...</span>
        </div>
      )}

      {sessionData && sessionData.questions && (
        <div className="w-full max-w-7xl relative z-10">
          {/* 
            ========================================
            🎨 MAIN CONTAINER - Video Interview Style
            ========================================
          */}
          <div className="bg-white rounded-2xl  overflow-hidden mt-10">
            {/* Question Header */}
            <div className="px-8 py-6 bg-white border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <span className="text-xs text-indigo-600 font-semibold uppercase tracking-wider">
                    Question {currentQuestionIndex + 1} of{" "}
                    {sessionData.questions.length}
                  </span>
                  <p className="text-xl text-gray-900 mt-2 font-normal leading-relaxed">
                    {sessionData.questions[currentQuestionIndex]}
                  </p>
                  {audioError && (
                    <div className="mt-3 text-red-600 text-sm font-medium bg-red-50 px-3 py-2 rounded-lg inline-block">
                      {audioError}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Video Panels Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-0 bg-gray-50">
              {/* AI Interviewer Video Panel */}
              <div className="relative bg-gradient-to-br from-indigo-50 to-blue-50 aspect-[4/3] flex items-center justify-center border-r border-gray-200">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-80 h-80 rounded-full overflow-hidden shadow-2xl ring-4 ring-indigo-200">
                    <img
                      src={interviewer}
                      alt="AI Interviewer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
                {/* Video Label */}
                <div className="absolute bottom-6 left-6 bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="font-medium text-sm">AI Interviewer</span>
                </div>
                {/* Speaking Indicator */}
                {isPlayingAudio && (
                  <div className="absolute top-6 right-6 bg-emerald-500 text-white px-3 py-2 rounded-lg flex items-center gap-2 animate-pulse shadow-lg">
                    <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
                    <span className="text-xs font-semibold">Speaking</span>
                  </div>
                )}
              </div>

              {/* Interviewee Video Panel */}
              <div className="relative bg-gradient-to-br from-purple-50 to-pink-50 aspect-[4/3] flex flex-col items-center justify-center gap-6">
                {/* Webcam Video in Circle */}
                <div className="w-80 h-80 rounded-full overflow-hidden shadow-2xl ring-4 ring-purple-200 flex items-center justify-center bg-gradient-to-br from-purple-600 to-indigo-700">
                  {isCameraOn ? (
                    <Webcam
                      ref={webcamRef}
                      audio={false}
                      className="w-full h-full object-cover"
                      mirrored={true}
                      screenshotFormat="image/jpeg"
                    />
                  ) : (
                    <VideoOff className="w-24 h-24 text-white" />
                  )}
                </div>

                {/* Camera Toggle Button */}
                <button
                  onClick={() => setIsCameraOn(!isCameraOn)}
                  className={`p-3.5 rounded-full transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-xl z-10 ${isCameraOn
                    ? "bg-white hover:bg-gray-50 text-gray-900 border-2 border-gray-200"
                    : "bg-red-500 hover:bg-red-600 text-white"
                    }`}
                  title={isCameraOn ? "Turn off camera" : "Turn on camera"}
                >
                  {isCameraOn ? (
                    <Video className="w-5 h-5" />
                  ) : (
                    <VideoOff className="w-5 h-5" />
                  )}
                </button>

                {/* Video Label */}
                <div className="absolute bottom-6 left-6 bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg z-10">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="font-medium text-sm">You</span>
                </div>
                {/* Recording Indicator */}
                {isRecording && (
                  <div className="absolute top-6 right-6 bg-red-500 text-white px-3 py-2 rounded-lg flex items-center gap-2 animate-pulse z-10 shadow-lg">
                    <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
                    <span className="text-xs font-semibold">Recording</span>
                  </div>
                )}
                {/* Transcribing Indicator */}
                {isTranscribing && (
                  <div className="absolute top-6 right-6 bg-indigo-500 text-white px-3 py-2 rounded-lg flex items-center gap-2 z-10 shadow-lg">
                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-xs font-semibold">Transcribing</span>
                  </div>
                )}
                {/* Recording Error */}
                {recordingError && (
                  <div className="absolute top-6 left-6 right-6 bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-medium text-center z-10 shadow-lg">
                    {recordingError}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Control Panel */}
            <div className="px-8 py-6 bg-white border-t border-gray-200">
              <div className="flex items-center gap-4">
                {/* Recording Button */}
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isSubmitting || isTranscribing}
                  className={`p-4 rounded-full transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-md ${isRecording
                    ? "bg-red-500 hover:bg-red-600 animate-pulse"
                    : "bg-indigo-600 hover:bg-indigo-700"
                    } disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none`}
                  title={isRecording ? "Stop Recording" : "Start Recording"}
                >
                  {isRecording ? (
                    <MicOff className="w-6 h-6 text-white" />
                  ) : (
                    <Mic className="w-6 h-6 text-white" />
                  )}
                </button>

                {/* Text Input */}
                <div className="flex-1">
                  <input
                    type="text"
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    value={currentAnswer}
                    disabled={isSubmitting || isRecording}
                    className="w-full px-6 py-3.5 bg-gray-50 rounded-full border border-gray-300 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900 placeholder:text-gray-400"
                    placeholder="Type your answer here or use voice recording..."
                  />
                </div>

                {/* Next Button */}
                <button
                  onClick={handleNextQuestion}
                  disabled={isSubmitting || !currentAnswer.trim()}
                  className="px-8 py-3.5 bg-indigo-600 text-white rounded-full font-semibold text-base transition-all duration-300 hover:bg-indigo-700 hover:shadow-md transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center gap-2 shadow-md"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Submitting...</span>
                    </>
                  ) : currentQuestionIndex ===
                    sessionData.questions.length - 1 ? (
                    <>
                      <span>Finish Interview</span>
                    </>
                  ) : (
                    <>
                      <span>Next Question</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InterviewPage;

