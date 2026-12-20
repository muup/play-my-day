let mediaRecorder = null;
let audioChunks = [];
let audioStream = null;
let audioCtx = null;

chrome.runtime.onMessage.addListener(async (message) => {
  if (message.action === "startRecording") {
    const streamId = message.streamId;
    audioChunks = [];

    try {
      // Get the media stream using the ID from the background script
      audioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          mandatory: {
            chromeMediaSource: "tab",
            chromeMediaSourceId: streamId
          }
        },
        video: false
      });

      // Keep audio audible for the user by routing it to the system output
      audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(audioStream);
      source.connect(audioCtx.destination);

      // Start recording
      mediaRecorder = new MediaRecorder(audioStream, { mimeType: "audio/webm" });
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
        
        // Convert to Base64 Data URL to send back
        const reader = new FileReader();
        reader.onloadend = () => {
          chrome.runtime.sendMessage({
            action: "audioBlobReady",
            dataUrl: reader.result
          });
        };
        reader.readAsDataURL(audioBlob);

        // Stop all tracks to release stream lock
        audioStream.getTracks().forEach(track => track.stop());
        
        if (audioCtx) {
          audioCtx.close();
        }
      };

      mediaRecorder.start();
    } catch (err) {
      console.error("Offscreen capture failure:", err);
    }
  }

  if (message.action === "stopRecording") {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
  }
});
