import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Webcam from "react-webcam";

const CameraTest = () => {
  const location = useLocation();
  const navigate = useNavigate();
  console.log(location);

  // Session data (job role, etc.) from previous page
  const sessionData = location.state?.sessionData;

  // Camera & Mic test states
  const [isCameraTesting, setIsCameraTesting] = useState(false);
  const [isMicTesting, setIsMicTesting] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  // TTS / AI voice states
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioError, setAudioError] = useState(null);

  // Refs for microphone / Web Audio API
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const animationFrameRef = useRef(null);

  // Ref for TTS audio element
  const audioRef = useRef(null);

  // ==========================
  // 🔊 TTS / Welcome Message
  // ==========================
  useEffect(() => {
    if (!sessionData) return;

    const playWelcomeMessage = async () => {
      const welcomeMessage = `Welcome to your AI interview for the position of ${sessionData.job_role || "your selected role"
        }. Before we begin, please test your camera and microphone to ensure everything is working properly. Once you're ready, click the I'm Ready to Start button to begin your interview. Good luck!`;

      try {
        setIsPlayingAudio(true);
        setAudioError(null);

        const response = await fetch(`${import.meta.env.VITE_API_URL}/tts`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: welcomeMessage,
            voice: "alloy",
          }),
        });

        if (!response.ok) {
          throw new Error(`Server error! Status: ${response.status}`);
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);

        if (audioRef.current) {
          audioRef.current.src = audioUrl;

          try {
            await audioRef.current.play();
          } catch (playError) {
            console.log("Autoplay was blocked by browser:", playError);
            setIsPlayingAudio(false);
          }

          audioRef.current.onended = () => {
            setIsPlayingAudio(false);
            URL.revokeObjectURL(audioUrl);
          };

          audioRef.current.onerror = () => {
            setIsPlayingAudio(false);
            URL.revokeObjectURL(audioUrl);
          };
        }
      } catch (error) {
        console.error("Failed to load audio:", error);
        setAudioError("Could not load audio. Please check your connection.");
        setIsPlayingAudio(false);
      }
    };

    const timer = setTimeout(() => {
      playWelcomeMessage();
    }, 500);

    return () => {
      clearTimeout(timer);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    };
  }, [sessionData]);

  // ==========================
  // 🎙 Microphone setup / cleanup
  // ==========================
  useEffect(() => {
    if (!isMicTesting) {
      // Cleanup when mic test stops
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }

      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }

      analyserRef.current = null;
      dataArrayRef.current = null;
      setAudioLevel(0);

      return;
    }

    // If starting mic test
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error("Microphone not supported on this browser/device.");
      alert(
        "Microphone is not available on this device or browser. Please try a different browser or device."
      );
      setIsMicTesting(false);
      return;
    }

    let isCancelled = false;

    const startMic = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

        if (isCancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        mediaStreamRef.current = stream;

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const audioContext = new AudioContext();
        audioContextRef.current = audioContext;

        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        analyserRef.current = analyser;

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        dataArrayRef.current = dataArray;

        source.connect(analyser);

        const updateLevel = () => {
          if (!analyserRef.current || !dataArrayRef.current) return;

          analyserRef.current.getByteTimeDomainData(dataArrayRef.current);

          let sum = 0;
          for (let i = 0; i < bufferLength; i++) {
            const v = dataArrayRef.current[i] - 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / bufferLength);

          const level = Math.min(100, Math.max(0, (rms / 128) * 200));
          setAudioLevel(level);

          animationFrameRef.current = requestAnimationFrame(updateLevel);
        };

        updateLevel();
      } catch (error) {
        console.error("Microphone error:", error);

        alert("Microphone access denied. Please allow microphone permission.");

        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((track) => track.stop());
          mediaStreamRef.current = null;
        }

        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }

        analyserRef.current = null;
        dataArrayRef.current = null;
        setAudioLevel(0);
        setIsMicTesting(false);
      }
    };

    startMic();

    // Cleanup on unmount or when isMicTesting changes
    return () => {
      isCancelled = true;

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }

      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }

      analyserRef.current = null;
      dataArrayRef.current = null;
      setAudioLevel(0);
    };
  }, [isMicTesting]);

  // ==========================
  // ▶️ Start Interview
  // ==========================
  const handleStartInterview = () => {
    if (sessionData) {
      // Stop the AI voice if it's still playing
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }

      // Use the path you actually have in your router:
      // if your route is "/questions-page", switch back to that.
      navigate("/question-page", {
        state: {
          sessionData,
        },
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 flex flex-col justify-center items-center py-12 px-4 relative">
      {/* Hidden audio player for TTS */}
      <audio ref={audioRef} preload="auto" />

      {/* Decorative circles */}
      <div className="absolute top-20 left-20 w-24 h-24 bg-yellow-200/30 rounded-full"></div>
      <div className="absolute top-40 right-32 w-32 h-32 bg-blue-200/30 rounded-full"></div>
      <div className="absolute top-20 right-1/4 w-16 h-16 bg-blue-300/40 rounded-full"></div>
      <div className="absolute bottom-20 right-20 w-20 h-20 bg-purple-200/30 rounded-full"></div>
      <div className="absolute bottom-40 left-1/4 w-24 h-24 bg-green-200/30 rounded-full"></div>

      <div className="max-w-5xl w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-200 shadow-sm">
            <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
            <span className="text-sm font-semibold text-gray-700">
              🤖 Job-Based Interview
            </span>
          </div>
        </div>

        {/* Main Title */}
        <div>
          <h1 className="text-4xl md:text-5xl font-bold text-center mb-16">
            <span className="text-gray-800">Ready to </span>
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Begin Your Interview?
            </span>
          </h1>

          <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl border border-white/40 mb-8">
            <h2 className="text-3xl font-bold text-center mb-8">
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Test Your Devices
              </span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Camera Test */}
              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl">📹</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-4">
                    Camera Test
                  </h3>

                  <div className="space-y-4">
                    <div className="w-full h-48 bg-gray-100 rounded-xl flex items-center justify-center border-2 border-dashed border-gray-300">
                      {isCameraTesting ? (
                        <Webcam
                          audio={false}
                          mirrored={true}
                          className="w-full h-full object-cover"
                          onUserMediaError={(error) => {
                            console.error("Camera error:", error);
                            alert(
                              "Camera access denied. Please allow camera permission."
                            );
                            setIsCameraTesting(false);
                          }}
                        />
                      ) : (
                        <div className="text-center">
                          <div className="text-6xl text-gray-400 mb-2">📷</div>
                          <p className="text-gray-500 font-medium">
                            Camera Preview
                          </p>
                        </div>
                      )}
                    </div>

                    {isCameraTesting ? (
                      <button
                        onClick={() => setIsCameraTesting(false)}
                        className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 hover:shadow-lg flex items-center gap-2 mx-auto"
                      >
                        <span className="text-xl">⏹️</span>
                        Stop Camera
                      </button>
                    ) : (
                      <button
                        onClick={() => setIsCameraTesting(true)}
                        className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 hover:shadow-lg flex items-center gap-2 mx-auto"
                      >
                        <span className="text-xl">🎥</span>
                        Test My Camera
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Microphone Test */}
              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-lg">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl">🎤</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 mb-4">
                    Microphone Test
                  </h3>

                  <div className="space-y-4">
                    {/* Dark background visualization area */}
                    <div className="w-full h-48 bg-black rounded-xl flex flex-col items-center justify-center border-2 border-dashed border-gray-700 relative overflow-hidden">
                      <p className="text-gray-200 font-medium mb-4">
                        Audio Level Monitor
                      </p>

                      {/* Volume bar */}
                      <div className="w-3/4 h-4 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className="h-4 bg-green-500 rounded-full transition-all"
                          style={{ width: `${Math.min(audioLevel, 100)}%` }}
                        ></div>
                      </div>

                      <p className="mt-4 text-xs text-gray-400">
                        {isMicTesting
                          ? "Speak into your microphone…"
                          : "Click “Test My Microphone” to begin."}
                      </p>
                    </div>

                    {isMicTesting ? (
                      <button
                        onClick={() => setIsMicTesting(false)}
                        className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 hover:shadow-lg flex items-center gap-2 mx-auto"
                      >
                        <span className="text-xl">⏹️</span>
                        Stop Microphone
                      </button>
                    ) : (
                      <button
                        onClick={() => setIsMicTesting(true)}
                        className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 hover:shadow-lg flex items-center gap-2 mx-auto"
                      >
                        <span className="text-xl">🎤</span>
                        Test My Microphone
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom section: AI audio status + Start button */}
          <div className="text-center">
            {isPlayingAudio && (
              <div className="mb-4 bg-green-50 border border-green-200 rounded-xl px-6 py-3 inline-flex items-center gap-3">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-green-700 font-semibold">
                  🎧 Please listen to the AI instructions...
                </span>
              </div>
            )}

            {audioError && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-6 py-3 inline-flex items-center gap-3">
                <span className="text-red-700 font-semibold">{audioError}</span>
              </div>
            )}

            <button
              onClick={handleStartInterview}
              className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white px-12 py-4 rounded-2xl font-bold text-xl transition-all duration-300 hover:shadow-2xl transform hover:scale-105"
            >
              I'm Ready to Start
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CameraTest;
