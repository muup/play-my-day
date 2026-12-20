let recordingTabId = null;
let recordingTabTitle = "";
let isRecording = false;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "getStatus") {
    sendResponse({ isRecording: isRecording && recordingTabId === message.tabId });
    return true;
  }
  
  if (message.action === "startCapture") {
    recordingTabId = message.tabId;
    recordingTabTitle = message.title;
    
    // Obtain media stream ID for target tab
    chrome.tabCapture.getMediaStreamId({ targetTabId: recordingTabId }, async (streamId) => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
        return;
      }
      
      try {
        await setupOffscreenDocument();
        // Send stream ID to offscreen document
        chrome.runtime.sendMessage({
          action: "startRecording",
          streamId: streamId,
          title: recordingTabTitle
        });
        isRecording = true;
        sendResponse({ success: true });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    });
    return true;
  }
  
  if (message.action === "stopCapture") {
    chrome.runtime.sendMessage({ action: "stopRecording" });
    isRecording = false;
    sendResponse({ success: true });
    return true;
  }
  
  // Message received from offscreen page containing the compiled audio
  if (message.action === "audioBlobReady") {
    isRecording = false;
    
    // Broadcast the base64 audio to our active webapp page
    chrome.tabs.query({ url: "*://localhost:53196/*" }, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: "audioExtracted",
          title: recordingTabTitle || "Extracted Audio Track",
          artist: "Aether Capture",
          audioData: message.dataUrl
        });
      });
    });
    
    chrome.tabs.query({ url: "*://127.0.0.1:53196/*" }, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: "audioExtracted",
          title: recordingTabTitle || "Extracted Audio Track",
          artist: "Aether Capture",
          audioData: message.dataUrl
        });
      });
    });
    
    // Close offscreen document to release resources
    chrome.offscreen.closeDocument();
  }
});

async function setupOffscreenDocument() {
  try {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["USER_MEDIA"],
      justification: "To record captured audio streams via MediaRecorder."
    });
  } catch (err) {
    if (!err.message.includes("Only one offscreen document")) {
      throw err;
    }
  }
}
