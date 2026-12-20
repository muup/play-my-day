const startBtn = document.getElementById("start-btn");
const stopBtn = document.getElementById("stop-btn");
const indicator = document.getElementById("indicator");
const statusLabel = document.getElementById("status-label");
const targetTabTitle = document.getElementById("target-tab-title");

let activeTabId = null;

// Query current tab info
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs[0]) {
    activeTabId = tabs[0].id;
    targetTabTitle.textContent = tabs[0].title;
    
    // Check if background worker is currently recording
    chrome.runtime.sendMessage({ action: "getStatus", tabId: activeTabId }, (response) => {
      if (response && response.isRecording) {
        showRecordingUI();
      }
    });
  }
});

startBtn.addEventListener("click", () => {
  if (!activeTabId) return;
  
  chrome.runtime.sendMessage({ 
    action: "startCapture", 
    tabId: activeTabId, 
    title: targetTabTitle.textContent 
  }, (response) => {
    if (response && response.success) {
      showRecordingUI();
    } else {
      statusLabel.textContent = "CAPTURE BLOCKED";
      console.error(response ? response.error : "Failed starting capture");
    }
  });
});

stopBtn.addEventListener("click", () => {
  if (!activeTabId) return;
  chrome.runtime.sendMessage({ action: "stopCapture", tabId: activeTabId }, (response) => {
    if (response && response.success) {
      showReadyUI();
      window.close(); // Close popup
    }
  });
});

function showRecordingUI() {
  startBtn.style.display = "none";
  stopBtn.style.display = "block";
  indicator.classList.add("active");
  statusLabel.textContent = "HARVESTING AETHER...";
  statusLabel.style.color = "#00f0ff";
}

function showReadyUI() {
  startBtn.style.display = "block";
  stopBtn.style.display = "none";
  indicator.classList.remove("active");
  statusLabel.textContent = "READY TO CAPTURE";
  statusLabel.style.color = "";
}
