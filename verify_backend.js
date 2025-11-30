
async function testBackend() {
  try {
    // 1. Create Session
    console.log("Creating session...");
    const createRes = await fetch("http://localhost:8000/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        job_role: "Software Engineer",
        experience: 5
      })
    });

    if (!createRes.ok) {
      throw new Error(`Create Session failed: ${createRes.status} ${createRes.statusText}`);
    }

    const sessionData = await createRes.json();
    console.log("Session created:", sessionData);
    const sessionId = sessionData.session_id;

    if (!sessionId) {
      throw new Error("No session_id returned");
    }

    // 2. Submit Answer
    console.log(`Submitting answer for session ${sessionId}...`);
    const answerRes = await fetch(`http://localhost:8000/sessions/${sessionId}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        answer: "I have experience with React and Node.js."
      })
    });

    if (!answerRes.ok) {
      const errorText = await answerRes.text();
      throw new Error(`Submit Answer failed: ${answerRes.status} ${answerRes.statusText} - ${errorText}`);
    }

    const answerData = await answerRes.json();
    console.log("Answer submitted successfully:", answerData);

  } catch (error) {
    console.error("Test failed:", error);
  }
}

testBackend();
