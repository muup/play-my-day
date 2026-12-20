// Notify the page that the Aether Extractor is loaded and active
function notifyConnection() {
  window.dispatchEvent(new CustomEvent("AetherExtractorConnected"));
}

// Initial connection dispatch
notifyConnection();
// Also trigger it slightly after load to ensure page listeners are ready
setTimeout(notifyConnection, 1000);

// Listen for checks from the page script
window.addEventListener("AetherExtractorCheck", () => {
  notifyConnection();
});

// Receive messages from extension service worker and forward to page script
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "audioExtracted") {
    window.dispatchEvent(new CustomEvent("AetherAudioExtracted", {
      detail: {
        title: message.title,
        artist: message.artist,
        audioData: message.audioData
      }
    }));
  }
});
