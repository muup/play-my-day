/* ==========================================================================
   RETROWAVE 700 - AUDIO HUB LOGIC (app.js)
   Unified Playlist, Media Player APIs, Equalizers, Stereo Panner, VU Meters
   ========================================================================== */

// --- Default Playlist Database ---
const defaultQueue = [
  {
    id: "track_1",
    title: "Enemy (Arcane Theme)",
    artist: "Imagine Dragons x J.I.D",
    url: "https://www.youtube.com/watch?v=D9G1VOjua_8",
    source: "youtube",
    artworkUrl: "https://img.youtube.com/vi/D9G1VOjua_8/hqdefault.jpg",
    lyrics: [
      { time: 0, text: "🔮 [Arcane Title Sequence] 🔮" },
      { time: 3, text: "I wake up to the sounds of the silence that allows" },
      { time: 8, text: "For my mind to run around, with my ear up to the ground" },
      { time: 13, text: "I'm searching to behold the stories that are told" },
      { time: 18, text: "When my back is to the world, that was smiling when I turned" },
      { time: 23, text: "Look out for yourself!" },
      { time: 25, text: "I know you're waiting for the fall" },
      { time: 28, text: "To call me heretic, to call me heretic" },
      { time: 32, text: "Oh, the misery..." },
      { time: 35, text: "Everybody wants to be my enemy!" },
      { time: 39, text: "Spare the sympathy" },
      { time: 41, text: "Everybody wants to be my enemy-y-y-y" },
      { time: 46, text: "(Look out for yourself)" },
      { time: 49, text: "But I'm ready..." }
    ]
  },
  {
    id: "track_2",
    title: "Playground (Arcane OST)",
    artist: "Bea Miller",
    url: "https://open.spotify.com/track/25S6Z981jJ1vW99gV44n3v",
    source: "spotify",
    artworkUrl: null,
    lyrics: [
      { time: 0, text: "⚙️ [Hextech Playground Intro] ⚙️" },
      { time: 5, text: "Welcome to the playground, follow me" },
      { time: 10, text: "Tell me your secrets, I'll keep them deep" },
      { time: 15, text: "Run through the alleys, under the dome" },
      { time: 20, text: "This is the place that we call home" },
      { time: 25, text: "Welcome to the show, watch it ignite!" },
      { time: 30, text: "We are the monsters in the night." }
    ]
  },
  {
    id: "track_3",
    title: "Synthesized Aether (Visualizer Demo)",
    artist: "Aether Stream Engine",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    source: "local",
    artworkUrl: null,
    lyrics: [
      { time: 0, text: "⚡ [Runic Resonance Calibration Active] ⚡" },
      { time: 10, text: "Brass gears are turning, custom visualizer flows..." },
      { time: 22, text: "Equalizer filters are active, runic bass grows..." },
      { time: 35, text: "Aether streams are bound in a singular core..." },
      { time: 47, text: "Watch the crystal orb pulsate, energy in store..." },
      { time: 60, text: "Cyan and violet flames ignite the dark sky..." },
      { time: 72, text: "High fidelity waves will elevate you high." }
    ]
  }
];

// --- Application State ---
let playlist = [...defaultQueue];
let currentTrackIndex = 0;
let isPlaying = false;
let updateSliderInterval = null;
let activeSearchSource = "youtube";

let powered = true;
let shuffle = false;
let repeat = false;

// Third-party API states
let ytPlayer = null;
let ytPlayerReady = false;
let spotifyPlayer = null;
let spotifyDeviceId = null;
let spotifySDKReady = false;

// Audio Node objects (Web Audio API Pipeline)
let audioCore = null;
let audioCtx = null;
let analyser = null;
let sourceNode = null;
let pannerNode = null;

// Graphic Equalizer Bands & Audio Filters
const eqBands = [
  { f: "60", freq: 60, filter: null, value: 50 },
  { f: "250", freq: 250, filter: null, value: 50 },
  { f: "1k", freq: 1000, filter: null, value: 50 },
  { f: "4k", freq: 4000, filter: null, value: 50 },
  { f: "12k", freq: 12000, filter: null, value: 50 }
];

// Rotary knobs config mapping
const knobSettings = {
  vol: { val: 70, min: 0, max: 100 },
  bass: { val: 50, min: 0, max: 100 },
  treble: { val: 50, min: 0, max: 100 },
  balance: { val: 50, min: 0, max: 100 }
};

// DOM Elements
let elements = {};

// --- Initialization ---
document.addEventListener("DOMContentLoaded", () => {
  audioCore = document.getElementById("audio-core");
  
  // Bind DOM elements
  elements = {
    ambientCanvas: document.getElementById("ambient-canvas"),
    viewModeToggle: document.getElementById("view-mode-toggle"),
    audioViewport: document.getElementById("audio-viewport"),
    videoViewport: document.getElementById("video-viewport"),
    queueBody: document.getElementById("queue-body"),
    queueCounter: document.getElementById("queue-counter"),
    btnPlay: document.getElementById("btn-play"),
    btnPrev: document.getElementById("btn-prev"),
    btnNext: document.getElementById("btn-next"),
    btnShuffle: document.getElementById("btn-shuffle"),
    btnRepeat: document.getElementById("btn-repeat"),
    progressSlider: document.getElementById("progress-track"),
    progressFill: document.getElementById("progress-fill"),
    progressHandle: document.getElementById("progress-handle"),
    nowPlayingTitle: document.getElementById("track-title"),
    deckLabelTitle: document.getElementById("track-title"), // backward compat
    deckLabelArtist: document.getElementById("track-artist"),
    timeCurrent: document.getElementById("track-time"),
    timeTotal: document.getElementById("track-time"), // updated dynamically
    lyricsLines: document.getElementById("lyrics-lines"),
    manaLevel: document.getElementById("mana-level"),
    spotifyIframe: document.getElementById("spotify-iframe"),
    spotifyPlayerContainer: document.getElementById("spotify-player-container"),
    youtubePlayerContainer: document.getElementById("youtube-player"),
    directAudioScreen: document.getElementById("direct-audio-screen"),
    screenTitle: document.getElementById("screen-title"),
    screenArtist: document.getElementById("screen-artist"),
    // Spindles (for Extension helper)
    spindleLeft: document.getElementById("spindle-left"),
    spindleRight: document.getElementById("spindle-right"),
    tapeRollLeft: document.getElementById("tape-roll-left"),
    tapeRollRight: document.getElementById("tape-roll-right"),
    // Settings elements
    btnSettings: document.getElementById("btn-settings"),
    settingsDrawer: document.getElementById("settings-drawer"),
    spotifyClientId: document.getElementById("spotify-client-id"),
    ytApiKey: document.getElementById("yt-api-key"),
    btnCopyUri: document.getElementById("btn-copy-uri"),
    btnSaveSettings: document.getElementById("btn-save-settings"),
    btnSpotifyConnect: document.getElementById("btn-spotify-connect"),
    btnCloseSettings: document.getElementById("btn-close-settings"),
    // Search elements
    searchInput: document.getElementById("search-input"),
    btnSearch: document.getElementById("btn-search"),
    searchResults: document.getElementById("search-results"),
    searchTabs: document.querySelectorAll(".search-tab"),
    // Local drag drop elements
    localDropzone: document.getElementById("local-dropzone"),
    localFileInput: document.getElementById("local-file-input"),
    // Power element
    btnPower: document.getElementById("power")
  };

  initAmbientBackground();
  renderVU();
  stillVU();
  buildEQLayout();
  initDials();
  loadSettings();
  renderQueue();
  loadTrack(currentTrackIndex, false);
  
  // Power Toggle handler
  elements.btnPower.addEventListener("click", togglePower);
  
  // Set up settings triggers
  elements.btnSettings.addEventListener("click", () => elements.settingsDrawer.classList.add("open"));
  elements.btnCloseSettings.addEventListener("click", () => elements.settingsDrawer.classList.remove("open"));
  elements.btnSaveSettings.addEventListener("click", saveSettings);
  elements.btnCopyUri.addEventListener("click", () => {
    navigator.clipboard.writeText(elements.btnCopyUri.previousElementSibling.value);
    alert("URI Copied to clipboard!");
  });
  elements.btnSpotifyConnect.addEventListener("click", redirectToSpotifyAuth);
  
  // Set up search events
  elements.btnSearch.addEventListener("click", performSearch);
  elements.searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") performSearch();
  });
  elements.searchTabs.forEach(tab => {
    tab.addEventListener("click", (e) => {
      elements.searchTabs.forEach(t => t.classList.remove("active"));
      e.target.classList.add("active");
      activeSearchSource = e.target.dataset.source;
      performSearch();
    });
  });

  // Local Drag Drop listeners
  elements.localDropzone.addEventListener("click", () => elements.localFileInput.click());
  elements.localFileInput.addEventListener("change", (e) => handleLocalFiles(e.target.files));
  
  elements.localDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    elements.localDropzone.classList.add("dragover");
  });
  elements.localDropzone.addEventListener("dragleave", () => {
    elements.localDropzone.classList.remove("dragover");
  });
  elements.localDropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    elements.localDropzone.classList.remove("dragover");
    handleLocalFiles(e.dataTransfer.files);
  });

  // Playbar triggers
  elements.btnPlay.addEventListener("click", togglePlay);
  elements.btnPrev.addEventListener("click", playPrevious);
  elements.btnNext.addEventListener("click", playNext);
  
  elements.btnShuffle.addEventListener("click", (e) => {
    shuffle = !shuffle;
    e.currentTarget.style.color = shuffle ? "#e0a940" : "#8a7256";
  });
  
  elements.btnRepeat.addEventListener("click", (e) => {
    repeat = !repeat;
    e.currentTarget.style.color = repeat ? "#e0a940" : "#8a7256";
  });

  elements.progressSlider.addEventListener("click", handleScrubClick);
  elements.viewModeToggle.addEventListener("change", handleViewModeToggle);

  // Check URL parameters for Spotify PKCE auth code callbacks
  checkSpotifyOAuthCallback();

  // Handshake with Aether Extractor extension
  window.dispatchEvent(new CustomEvent("AetherExtractorCheck"));

  updateSliderInterval = setInterval(updatePlaybackProgress, 250);
});

// --- Power Controller ---
function togglePower() {
  powered = !powered;
  const face = document.querySelector(".device-face");
  
  if (!powered) {
    pause();
    face.classList.add("power-off");
    elements.btnPower.classList.remove("active");
    stillVU();
    elements.nowPlayingTitle.textContent = "SYSTEM SHUTDOWN";
    elements.deckLabelArtist.textContent = "AETHER CORE COLD";
  } else {
    face.classList.remove("power-off");
    elements.btnPower.classList.add("active");
    loadTrack(currentTrackIndex, false);
  }
}

// --- VU Meters Construction & Levels Animation ---
function renderVU() {
  const vuWrap = document.getElementById('vu');
  vuWrap.innerHTML = '';
  // Construct dual-channel VU meters
  for (let ch = 0; ch < 2; ch++) {
    const col = document.createElement('div');
    col.className = 'vu-col';
    for (let s = 0; s < 7; s++) {
      const seg = document.createElement('div');
      seg.className = 'vu-seg';
      col.appendChild(seg);
    }
    vuWrap.appendChild(col);
  }
}

function segColor(level, i) {
  if (i >= level) return '#3a2a1a';
  if (i < 3) return '#3f8f3f'; // Green
  if (i < 5) return '#c99a1e'; // Yellow/Amber
  return '#b03a2e'; // Red
}

function animateVU() {
  if (!playing || !powered) {
    stillVU();
    return;
  }
  
  const vuWrap = document.getElementById('vu');
  const cols = vuWrap.children;
  if (!cols || cols.length < 2) return;

  const track = playlist[currentTrackIndex];
  if (track && track.source === "local" && analyser) {
    // Read actual frequency levels from the Web Audio analyser node
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(dataArray);
    
    // Low frequency bounds (bass) drives left channel, mid/high drives right channel
    let leftSum = 0;
    let rightSum = 0;
    for (let i = 0; i < bufferLength / 2; i++) {
      leftSum += dataArray[i];
    }
    for (let i = Math.floor(bufferLength / 2); i < bufferLength; i++) {
      rightSum += dataArray[i];
    }
    
    const leftLevel = Math.min(7, Math.floor((leftSum / (bufferLength * 64)) * 7) + 1);
    const rightLevel = Math.min(7, Math.floor((rightSum / (bufferLength * 64)) * 7) + 1);
    
    const leftSegs = cols[0].children;
    const rightSegs = cols[1].children;
    
    for (let i = 0; i < 7; i++) {
      leftSegs[i].style.background = segColor(leftLevel, i);
      rightSegs[i].style.background = segColor(rightLevel, i);
    }
  } else {
    // Fallback: Random levels bounce for third-party embeds (Spotify/YouTube)
    for (let c = 0; c < cols.length; c++) {
      const level = Math.floor(Math.random() * 6) + 1;
      const segs = cols[c].children;
      for (let i = 0; i < segs.length; i++) {
        segs[i].style.background = segColor(level, i);
      }
    }
  }
}

function stillVU() {
  const vuWrap = document.getElementById('vu');
  const cols = vuWrap.children;
  for (let c = 0; c < cols.length; c++) {
    const segs = cols[c].children;
    for (let i = 0; i < segs.length; i++) {
      segs[i].style.background = '#3a2a1a';
    }
  }
}

// --- Settings Operations ---
function loadSettings() {
  const cId = localStorage.getItem("spotify_client_id") || "";
  const ytKey = localStorage.getItem("spotify_yt_api_key") || "";
  elements.spotifyClientId.value = cId;
  elements.ytApiKey.value = ytKey;

  const accessToken = localStorage.getItem("spotify_access_token");
  updateSpotifyConnectUI(!!accessToken);
  if (powered) elements.btnPower.classList.add("active");
}

function saveSettings() {
  localStorage.setItem("spotify_client_id", elements.spotifyClientId.value.trim());
  localStorage.setItem("spotify_yt_api_key", elements.ytApiKey.value.trim());
  alert("Settings saved!");
  elements.settingsDrawer.classList.remove("open");
}

function updateSpotifyConnectUI(connected) {
  if (connected) {
    elements.btnSpotifyConnect.textContent = "DISCONNECT SPOTIFY";
    elements.btnSpotifyConnect.style.background = "linear-gradient(180deg, #d62828 0%, #ac1d1d 100%)";
  } else {
    elements.btnSpotifyConnect.textContent = "CONNECT SPOTIFY";
    elements.btnSpotifyConnect.style.background = "";
  }
}

// --- Spotify OAuth 2.0 PKCE Flow ---
function generateRandomString(length) {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}

async function generateCodeChallenge(codeVerifier) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function redirectToSpotifyAuth() {
  const accessToken = localStorage.getItem("spotify_access_token");
  if (accessToken) {
    localStorage.removeItem("spotify_access_token");
    localStorage.removeItem("spotify_refresh_token");
    localStorage.removeItem("spotify_token_expires");
    updateSpotifyConnectUI(false);
    if (spotifyPlayer) spotifyPlayer.disconnect();
    alert("Spotify disconnected!");
    return;
  }

  const clientId = localStorage.getItem("spotify_client_id") || elements.spotifyClientId.value.trim();
  if (!clientId) {
    alert("Enter a Spotify Client ID in configurations first!");
    elements.settingsDrawer.classList.add("open");
    return;
  }
  localStorage.setItem("spotify_client_id", clientId);

  const verifier = generateRandomString(128);
  localStorage.setItem("spotify_code_verifier", verifier);
  
  const challenge = await generateCodeChallenge(verifier);
  const redirectUri = window.location.origin + "/";
  
  const scope = "user-read-private user-read-email streaming user-modify-playback-state user-read-playback-state";
  const authUrl = new URL("https://accounts.spotify.com/authorize");
  
  authUrl.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: scope,
    code_challenge_method: "S256",
    code_challenge: challenge,
    redirect_uri: redirectUri
  }).toString();
  
  window.location.href = authUrl.toString();
}

async function checkSpotifyOAuthCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  if (code) {
    const clientId = localStorage.getItem("spotify_client_id");
    const verifier = localStorage.getItem("spotify_code_verifier");
    const redirectUri = window.location.origin + "/";
    
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: "authorization_code",
      code: code,
      redirect_uri: redirectUri,
      code_verifier: verifier
    });

    try {
      const res = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body
      });
      const data = await res.json();
      if (data.access_token) {
        localStorage.setItem("spotify_access_token", data.access_token);
        localStorage.setItem("spotify_refresh_token", data.refresh_token);
        localStorage.setItem("spotify_token_expires", Date.now() + (data.expires_in * 1000));
        localStorage.removeItem("spotify_code_verifier");
        
        window.history.replaceState({}, document.title, window.location.pathname);
        updateSpotifyConnectUI(true);
        alert("Spotify Connected!");
        initializeSpotifyPlayer();
      } else {
        alert("OAuth token swap failed: " + (data.error_description || data.error));
      }
    } catch (err) {
      console.error("Spotify token swap network error:", err);
    }
  }
}

// --- Spotify Web Playback SDK ready ---
window.onSpotifyWebPlaybackSDKReady = () => {
  spotifySDKReady = true;
  initializeSpotifyPlayer();
};

function initializeSpotifyPlayer() {
  const token = localStorage.getItem("spotify_access_token");
  if (!token || !spotifySDKReady) return;

  spotifyPlayer = new Spotify.Player({
    name: 'Retrowave 700 Playback Console',
    getOAuthToken: cb => { cb(token); },
    volume: knobSettings.vol.val / 100
  });

  spotifyPlayer.addListener('ready', ({ device_id }) => {
    spotifyDeviceId = device_id;
    console.log('Spotify Device Ready:', device_id);
  });

  spotifyPlayer.addListener('player_state_changed', state => {
    if (!state) return;
    isPlaying = !state.paused;
    updatePlayPauseUI(isPlaying);
    animateCassette(isPlaying);

    const currentPos = state.position;
    const duration = state.duration;
    
    if (duration > 0) {
      const percent = (currentPos / duration) * 100;
      elements.progressFill.style.width = `${percent}%`;
      elements.progressHandle.style.left = `${percent}%`;
      elements.timeCurrent.textContent = formatTime(currentPos / 1000);
      
      updateTapeRolls(currentPos / duration);
      syncLyrics(currentPos / 1000);
    }
  });

  spotifyPlayer.connect();
}

// --- Unified Search Engine ---
async function performSearch() {
  const query = elements.searchInput.value.trim();
  const list = elements.searchResults;
  list.innerHTML = "";

  if (!query) {
    list.innerHTML = `<p class="search-idle">Enter keywords to manifest streams...</p>`;
    return;
  }

  if (activeSearchSource === "youtube") {
    const apiKey = localStorage.getItem("spotify_yt_api_key");
    if (apiKey) {
      try {
        const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=8&q=${encodeURIComponent(query)}&key=${apiKey}`);
        const data = await res.json();
        if (data.items) {
          data.items.forEach(item => {
            renderSearchResultItem({
              title: item.snippet.title,
              artist: item.snippet.channelTitle,
              url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
              source: "youtube",
              artworkUrl: item.snippet.thumbnails.default.url
            });
          });
        }
      } catch (err) {
        console.error("YouTube search error:", err);
      }
    } else {
      // Curated search suggestions
      const mockMatches = [
        { title: "Enemy (Arcane Theme)", artist: "Imagine Dragons", url: "https://www.youtube.com/watch?v=D9G1VOjua_8", source: "youtube", artworkUrl: "https://img.youtube.com/vi/D9G1VOjua_8/default.jpg" },
        { title: "Bones (Official Music Video)", artist: "Imagine Dragons", url: "https://www.youtube.com/watch?v=TO-_3tck2tg", source: "youtube", artworkUrl: "https://img.youtube.com/vi/TO-_3tck2tg/default.jpg" },
        { title: "Get Jinxed (League of Legends)", artist: "League of Legends", url: "https://www.youtube.com/watch?v=0gvWPJD4SgY", source: "youtube", artworkUrl: "https://img.youtube.com/vi/0gvWPJD4SgY/default.jpg" }
      ].filter(t => t.title.toLowerCase().includes(query.toLowerCase()) || t.artist.toLowerCase().includes(query.toLowerCase()));
      
      if (mockMatches.length > 0) {
        mockMatches.forEach(renderSearchResultItem);
      } else {
        list.innerHTML = `<p class="search-idle">No YouTube matches. Enter YouTube API Key in configurations to query full catalogs!</p>`;
      }
    }
  } else if (activeSearchSource === "spotify") {
    const token = localStorage.getItem("spotify_access_token");
    if (!token) {
      list.innerHTML = `<p class="search-idle">Spotify not connected. Open calibrations to link accounts!</p>`;
      return;
    }
    
    try {
      const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=8`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.tracks && data.tracks.items) {
        data.tracks.items.forEach(track => {
          renderSearchResultItem({
            title: track.name,
            artist: track.artists.map(a => a.name).join(", "),
            url: track.uri,
            source: "spotify",
            artworkUrl: track.album.images[2] ? track.album.images[2].url : null
          });
        });
      } else {
        list.innerHTML = `<p class="search-idle">Spotify API Error. Reconnect Spotify in calibrations!</p>`;
      }
    } catch (err) {
      console.error("Spotify search API error:", err);
    }
  } else {
    // Local memory search
    const matches = playlist.filter(track => 
      track.title.toLowerCase().includes(query.toLowerCase()) ||
      track.artist.toLowerCase().includes(query.toLowerCase())
    );

    if (matches.length > 0) {
      matches.forEach(renderSearchResultItem);
    } else {
      list.innerHTML = `<p class="search-idle">No local tracks match query.</p>`;
    }
  }
}

function renderSearchResultItem(item) {
  const list = elements.searchResults;
  const div = document.createElement("div");
  div.className = "search-item";
  
  const imgStyle = item.artworkUrl ? `background-image: url('${item.artworkUrl}');` : `background-color: var(--color-wood-light);`;
  
  div.innerHTML = `
    <div class="search-item-img" style="${imgStyle}"></div>
    <div class="search-item-info">
      <div class="search-item-title" title="${item.title}">${item.title}</div>
      <div class="search-item-artist" title="${item.artist}">${item.artist} (${item.source.toUpperCase()})</div>
    </div>
    <button class="search-item-add" title="Bind Track">➕</button>
  `;

  div.querySelector(".search-item-add").addEventListener("click", () => {
    const lyrics = [
      { time: 0, text: `🔮 [Runic Transmutation Active] 🔮` },
      { time: 5, text: `Listening to ${item.title} by ${item.artist}` }
    ];

    const newTrack = {
      id: `trans_${Date.now()}`,
      title: item.title,
      artist: item.artist,
      url: item.url,
      source: item.source,
      artworkUrl: item.artworkUrl,
      lyrics
    };

    playlist.push(newTrack);
    renderQueue();
    alert(`Bound ${item.title} to soul queue!`);
  });

  list.appendChild(div);
}

// --- Local Drag & Drop File Binding ---
function handleLocalFiles(files) {
  if (!files || files.length === 0) return;

  Array.from(files).forEach(file => {
    const objectUrl = URL.createObjectURL(file);
    
    if (window.jsmediatags) {
      window.jsmediatags.read(file, {
        onSuccess: function(tag) {
          const title = tag.tags.title || file.name.replace(/\.[^/.]+$/, "");
          const artist = tag.tags.artist || "Local Artist";
          let artworkUrl = null;
          
          if (tag.tags.picture) {
            const { data, format } = tag.tags.picture;
            let base64String = "";
            for (let i = 0; i < data.length; i++) {
              base64String += String.fromCharCode(data[i]);
            }
            artworkUrl = `data:${format};base64,${btoa(base64String)}`;
          }

          const track = {
            id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            title,
            artist,
            url: objectUrl,
            source: "local",
            artworkUrl,
            lyrics: [
              { time: 0, text: `🌀 [Local Core Binded: ${title}] 🌀` },
              { time: 5, text: "Playing direct audio with real-time spectrum visualizers." }
            ]
          };

          playlist.push(track);
          renderQueue();
          if (playlist.length === 1) loadTrack(0, true);
        },
        onError: function(error) {
          console.warn("jsmediatags failed. Using file defaults.", error);
          const track = {
            id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            title: file.name.replace(/\.[^/.]+$/, ""),
            artist: "Local Artist",
            url: objectUrl,
            source: "local",
            lyrics: [{ time: 0, text: `🌀 [Local Core: ${file.name}] 🌀` }]
          };
          playlist.push(track);
          renderQueue();
          if (playlist.length === 1) loadTrack(0, true);
        }
      });
    } else {
      const track = {
        id: `local_${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ""),
        artist: "Local Artist",
        url: objectUrl,
        source: "local",
        lyrics: [{ time: 0, text: `🌀 [Local Core: ${file.name}] 🌀` }]
      };
      playlist.push(track);
      renderQueue();
      if (playlist.length === 1) loadTrack(0, true);
    }
  });
}

// --- YouTube IFrame API ---
window.onYouTubeIframeAPIReady = function() {
  ytPlayer = new YT.Player("youtube-player", {
    height: "100%",
    width: "100%",
    videoId: "D9G1VOjua_8",
    playerVars: {
      autoplay: 0,
      controls: 1,
      modestbranding: 1,
      rel: 0
    },
    events: {
      onReady: () => { ytPlayerReady = true; },
      onStateChange: handleYTStateChange
    }
  });
};

function handleYTStateChange(event) {
  if (event.data === YT.PlayerState.PLAYING) {
    isPlaying = true;
    updatePlayPauseUI(true);
    animateCassette(true);
  } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) {
    isPlaying = false;
    updatePlayPauseUI(false);
    animateCassette(false);
    if (event.data === YT.PlayerState.ENDED) {
      playNext();
    }
  }
}

// --- Particle Background Engine ---
function initAmbientBackground() {
  const canvas = elements.ambientCanvas;
  const ctx = canvas.getContext("2d");
  
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const particles = [];
  const maxParticles = 40;

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height + canvas.height;
      this.size = Math.random() * 2 + 1;
      this.speedY = -(Math.random() * 0.8 + 0.2);
      this.speedX = Math.random() * 0.4 - 0.2;
      this.alpha = Math.random() * 0.3 + 0.1;
    }
    update() {
      this.y += this.speedY;
      this.x += this.speedX;
      if (this.y < 0) this.reset();
    }
    draw() {
      ctx.fillStyle = `rgba(224, 169, 64, ${this.alpha})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < maxParticles; i++) particles.push(new Particle());

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });
    requestAnimationFrame(animate);
  }
  animate();
}

// --- Web Audio Pipeline: Equalizers, Balance, Panner ---
function setupWebAudio() {
  if (audioCtx) return;

  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 128;

  // Create Graphic EQ peaking filters connected in a series
  let lastNode = null;
  eqBands.forEach((band, index) => {
    const filter = audioCtx.createBiquadFilter();
    filter.type = index === 0 ? "lowshelf" : index === eqBands.length - 1 ? "highshelf" : "peaking";
    filter.frequency.value = band.freq;
    filter.Q.value = 1.0;
    
    // Calculate gain from current value (0-100 mapped to -12dB to 12dB)
    filter.gain.value = ((band.value - 50) / 50) * 12;
    band.filter = filter;

    if (index === 0) {
      // Connect to start node source later
    } else {
      lastNode.connect(filter);
    }
    lastNode = filter;
  });

  // Create Stereo Panner Node for Balance dial controls
  pannerNode = audioCtx.createStereoPanner();
  const balanceValue = knobSettings.balance.val;
  pannerNode.pan.value = (balanceValue - 50) / 50; // Map 0-100 to -1.0 to 1.0

  // Connect EQ chain output to Panner, and Panner to Analyser/Output
  lastNode.connect(pannerNode);
  pannerNode.connect(analyser);
  analyser.connect(audioCtx.destination);

  // Connect primary audio source element to the first EQ band filter
  sourceNode = audioCtx.createMediaElementSource(audioCore);
  sourceNode.connect(eqBands[0].filter);

  // Run levels spectrum
  startCanvasVisualizer();
}

function updateAudioFilters() {
  if (!audioCtx) return;
  
  // Update graphic EQ bands
  eqBands.forEach(band => {
    if (band.filter) {
      band.filter.gain.value = ((band.value - 50) / 50) * 12;
    }
  });

  // Update Stereo Balance
  if (pannerNode) {
    pannerNode.pan.value = (knobSettings.balance.val - 50) / 50;
  }
}

// Draw spectrum visualizer VU triggers
function startCanvasVisualizer() {
  function draw() {
    requestAnimationFrame(draw);
    animateVU();
  }
  draw();
}

// --- 5-Band Equalizer Sliders Generator ---
function buildEQLayout() {
  const eqWrap = document.getElementById('eq');
  eqWrap.innerHTML = '';
  
  eqBands.forEach((band) => {
    const col = document.createElement('div');
    col.className = 'eq-col';
    
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = '100';
    input.step = '1';
    input.value = String(band.value);
    input.setAttribute('aria-label', band.f + ' hertz band');
    
    const label = document.createElement('span');
    label.className = 'eq-label';
    label.textContent = band.f;
    
    col.appendChild(input);
    col.appendChild(label);
    eqWrap.appendChild(col);
    
    input.addEventListener("input", (e) => {
      band.value = parseInt(e.target.value);
      updateAudioFilters();
    });
  });
}

// --- Click & Drag Rotary Knobs Mechanics ---
function initDials() {
  setupKnob('knob-vol', 'val-vol', 'vol');
  setupKnob('knob-bass', 'val-bass', 'bass');
  setupKnob('knob-treble', 'val-treble', 'treble');
  setupKnob('knob-balance', 'val-balance', 'balance');
}

function setupKnob(id, valId, key) {
  const knob = document.getElementById(id);
  const indicator = knob.querySelector('.knob-indicator');
  const valEl = document.getElementById(valId);
  const setting = knobSettings[key];

  function render() {
    const deg = -135 + (setting.val / 100) * 270;
    indicator.style.transform = 'translateX(-50%) rotate(' + deg + 'deg)';
    valEl.textContent = Math.round(setting.val);
  }
  render();

  let dragging = false;
  let startY = 0;
  let startVal = 0;

  knob.addEventListener('pointerdown', (e) => {
    if (!powered) return;
    dragging = true;
    startY = e.clientY;
    startVal = setting.val;
    knob.setPointerCapture(e.pointerId);
  });

  knob.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const delta = startY - e.clientY;
    setting.val = Math.min(100, Math.max(0, startVal + delta));
    render();
    
    if (key === 'vol') {
      setVolume(setting.val);
    } else {
      updateAudioFilters();
    }
  });

  knob.addEventListener('pointerup', () => { dragging = false; });
  knob.addEventListener('pointercancel', () => { dragging = false; });
}

function setVolume(value) {
  const volFraction = value / 100;
  
  if (audioCore) audioCore.volume = volFraction;
  if (ytPlayer && ytPlayerReady) ytPlayer.setVolume(value);
  if (spotifyPlayer) spotifyPlayer.setVolume(volFraction);

  elements.manaLevel.style.width = `${value}%`;
}

// --- Queue Render ---
function renderQueue() {
  const tbody = elements.queueBody;
  tbody.innerHTML = "";

  playlist.forEach((track, index) => {
    const tr = document.createElement("tr");
    tr.dataset.index = index;
    if (index === currentTrackIndex) tr.classList.add("active-track");

    tr.addEventListener("click", (e) => {
      if (e.target.closest(".btn-sever")) return;
      loadTrack(index, true);
    });

    let sourceIcon = "🎵";
    if (track.source === "youtube") sourceIcon = "❤️‍🔥";
    if (track.source === "spotify") sourceIcon = "🔮";

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td class="source-icon">${sourceIcon}</td>
      <td class="track-title-cell" title="${track.title}">${track.title}</td>
      <td class="track-artist-cell" title="${track.artist}">${track.artist}</td>
      <td><button class="btn-sever" title="Sever Link">❌</button></td>
    `;

    tr.querySelector(".btn-sever").addEventListener("click", () => severTrack(index));
    tbody.appendChild(tr);
  });

  elements.queueCounter.textContent = `${playlist.length} TRACKS BINDED`;
}

function severTrack(index) {
  playlist.splice(index, 1);
  if (playlist.length === 0) {
    elements.nowPlayingTitle.textContent = "SYSTEM OFFLINE";
    elements.deckLabelArtist.textContent = "AETHER CORE COLD";
    elements.lyricsLines.innerHTML = '<p class="lyrics-idle">Load a track from the queue to retrieve its magical lyrics.</p>';
    stopAllAudio();
  } else {
    if (index === currentTrackIndex) {
      const nextIndex = currentTrackIndex >= playlist.length ? 0 : currentTrackIndex;
      loadTrack(nextIndex, isPlaying);
    } else if (index < currentTrackIndex) {
      currentTrackIndex--;
    }
    renderQueue();
  }
}

// --- Unified Playback Engine Loader ---
function loadTrack(index, playOnLoad = true) {
  if (playlist.length === 0 || !powered) return;
  
  stopAllAudio();
  currentTrackIndex = index;
  renderQueue();

  const track = playlist[index];
  
  elements.nowPlayingTitle.textContent = track.title.toUpperCase();
  elements.deckLabelArtist.textContent = track.artist.toUpperCase();
  document.title = `${track.title} | Retrowave 700`;
  
  updateTapeRolls(0);

  elements.spotifyPlayerContainer.classList.add("hidden");
  elements.youtubePlayerContainer.classList.add("hidden");
  elements.directAudioScreen.classList.add("hidden");

  loadLyrics(track.lyrics);

  if (track.source === "youtube") {
    elements.youtubePlayerContainer.classList.remove("hidden");
    const videoId = extractYouTubeId(track.url);
    if (ytPlayer && ytPlayerReady) {
      ytPlayer.cueVideoById(videoId);
      if (playOnLoad) ytPlayer.playVideo();
    }
  } else if (track.source === "spotify") {
    if (spotifyPlayer && spotifyDeviceId) {
      elements.directAudioScreen.classList.remove("hidden");
      elements.screenTitle.textContent = track.title;
      elements.screenArtist.textContent = track.artist;
      if (playOnLoad) playSpotifyTrack(track.url);
    } else {
      elements.spotifyPlayerContainer.classList.remove("hidden");
      elements.spotifyIframe.src = convertSpotifyUrlToEmbed(track.url);
      isPlaying = false;
      updatePlayPauseUI(false);
    }
  } else {
    elements.directAudioScreen.classList.remove("hidden");
    elements.screenTitle.textContent = track.title;
    elements.screenArtist.textContent = track.artist;

    audioCore.src = track.url;
    audioCore.load();
    setupWebAudio();

    if (playOnLoad) {
      audioCore.play()
        .then(() => {
          isPlaying = true;
          updatePlayPauseUI(true);
          animateCassette(true);
        })
        .catch(err => {
          console.warn("Playback blocked by browser.", err);
          isPlaying = false;
          updatePlayPauseUI(false);
        });
    }
  }
  setVolume(knobSettings.vol.val);
}

async function playSpotifyTrack(uri) {
  const token = localStorage.getItem("spotify_access_token");
  if (!token || !spotifyDeviceId) return;

  try {
    await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${spotifyDeviceId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ uris: [uri] })
    });
    isPlaying = true;
    updatePlayPauseUI(true);
    animateCassette(true);
    simulateVisualizer();
  } catch (err) {
    console.error("Spotify playback API error:", err);
  }
}

function stopAllAudio() {
  isPlaying = false;
  updatePlayPauseUI(false);
  animateCassette(false);

  if (audioCore) {
    audioCore.pause();
    audioCore.src = "";
  }
  if (ytPlayer && ytPlayerReady && ytPlayer.stopVideo) {
    ytPlayer.stopVideo();
  }
  if (spotifyPlayer) {
    spotifyPlayer.pause();
  }
  elements.spotifyIframe.src = "";
  stillVU();
}

function togglePlay() {
  if (playlist.length === 0 || !powered) return;
  const track = playlist[currentTrackIndex];

  if (isPlaying) {
    pause();
  } else {
    play();
  }
}

function play() {
  const track = playlist[currentTrackIndex];
  isPlaying = true;
  updatePlayPauseUI(true);
  animateCassette(true);

  if (track.source === "youtube" && ytPlayer && ytPlayerReady) {
    ytPlayer.playVideo();
  } else if (track.source === "spotify") {
    if (spotifyPlayer) spotifyPlayer.resume();
  } else {
    setupWebAudio();
    audioCore.play();
  }
  simulateVisualizer();
}

function pause() {
  const track = playlist[currentTrackIndex];
  isPlaying = false;
  updatePlayPauseUI(false);
  animateCassette(false);

  if (track && track.source === "youtube" && ytPlayer && ytPlayerReady) {
    ytPlayer.pauseVideo();
  } else if (track && track.source === "spotify") {
    if (spotifyPlayer) spotifyPlayer.pause();
  } else {
    audioCore.pause();
  }
  stillVU();
}

function playPrevious() {
  if (playlist.length <= 1 || !powered) return;
  let prevIndex = currentTrackIndex - 1;
  if (prevIndex < 0) prevIndex = playlist.length - 1;
  loadTrack(prevIndex, true);
}

function playNext() {
  if (playlist.length <= 1 || !powered) return;
  let nextIndex = shuffle ? Math.floor(Math.random() * playlist.length) : currentTrackIndex + 1;
  if (nextIndex >= playlist.length) nextIndex = 0;
  loadTrack(nextIndex, true);
}

// --- Cassette Deck Animation ---
function animateCassette(start) {
  if (start) {
    // Left/Right spindles rotation
    if (elements.spindleLeft) elements.spindleLeft.style.animation = "rotate-clockwise 3s linear infinite";
    if (elements.spindleRight) elements.spindleRight.style.animation = "rotate-clockwise 3s linear infinite";
  } else {
    if (elements.spindleLeft) elements.spindleLeft.style.animation = "none";
    if (elements.spindleRight) elements.spindleRight.style.animation = "none";
  }
}

function updateTapeRolls(percentage) {
  if (!elements.tapeRollLeft || !elements.tapeRollRight) return;
  const leftSize = 65 - (percentage * 20);
  const leftPos = -16 + (percentage * 10);
  elements.tapeRollLeft.style.width = `${leftSize}px`;
  elements.tapeRollLeft.style.height = `${leftSize}px`;
  elements.tapeRollLeft.style.top = `${leftPos}px`;
  elements.tapeRollLeft.style.left = `${leftPos}px`;

  const rightSize = 45 + (percentage * 20);
  const rightPos = -6 - (percentage * 10);
  elements.tapeRollRight.style.width = `${rightSize}px`;
  elements.tapeRollRight.style.height = `${rightSize}px`;
  elements.tapeRollRight.style.top = `${rightPos}px`;
  elements.tapeRollRight.style.left = `${rightPos}px`;
}

// --- Playback Progress Bar updates ---
function updatePlaybackProgress() {
  if (playlist.length === 0 || !isPlaying || !powered) return;
  const track = playlist[currentTrackIndex];
  
  let currentTime = 0;
  let totalTime = 0;

  if (track.source === "youtube" && ytPlayer && ytPlayerReady && ytPlayer.getCurrentTime) {
    currentTime = ytPlayer.getCurrentTime();
    totalTime = ytPlayer.getDuration();
  } else if (track.source === "spotify" && spotifyPlayer) {
    return; // Handled asynchronously by SDK listener
  } else if (audioCore) {
    currentTime = audioCore.currentTime;
    totalTime = audioCore.duration || 0;
  }

  if (totalTime > 0) {
    const percent = (currentTime / totalTime) * 100;
    elements.progressFill.style.width = `${percent}%`;
    elements.progressHandle.style.left = `${percent}%`;

    elements.timeCurrent.textContent = formatTime(currentTime);
    updateTapeRolls(currentTime / totalTime);
    syncLyrics(currentTime);
    animateVU(); // Animate VU segments
  }
}

function handleScrubClick(e) {
  if (playlist.length === 0 || !powered) return;
  
  const rect = elements.progressSlider.getBoundingClientRect();
  const percent = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  const track = playlist[currentTrackIndex];
  
  let totalTime = 0;
  if (track.source === "youtube" && ytPlayer && ytPlayerReady) {
    totalTime = ytPlayer.getDuration();
    ytPlayer.seekTo(percent * totalTime, true);
  } else if (track.source === "spotify" && spotifyPlayer) {
    spotifyPlayer.getCurrentState().then(state => {
      if (state) spotifyPlayer.seek(percent * state.duration);
    });
  } else {
    totalTime = audioCore.duration || 0;
    audioCore.currentTime = percent * totalTime;
  }
  
  elements.progressFill.style.width = `${percent * 100}%`;
  elements.progressHandle.style.left = `${percent * 100}%`;
}

// --- Timing and Parsing Format Helpers ---
function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function extractYouTubeId(url) {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

function convertSpotifyUrlToEmbed(url) {
  return url.replace("open.spotify.com/", "open.spotify.com/embed/");
}

function updatePlayPauseUI(playState) {
  const playIcon = elements.btnPlay.querySelector('i');
  if (playState) {
    playIcon.className = 'ti ti-player-pause';
    elements.btnPlay.setAttribute('aria-label', 'Pause');
  } else {
    playIcon.className = 'ti ti-player-play';
    elements.btnPlay.setAttribute('aria-label', 'Play');
  }
}

function handleViewModeToggle(e) {
  if (e.target.checked) {
    elements.audioViewport.classList.remove("active");
    elements.videoViewport.classList.add("active");
  } else {
    elements.videoViewport.classList.remove("active");
    elements.audioViewport.classList.add("active");
  }
}

// --- Timed Lyrics Machine ---
let lyricsData = [];

function loadLyrics(lyrics) {
  elements.lyricsLines.innerHTML = "";
  lyricsData = lyrics || [];

  if (lyricsData.length === 0) {
    elements.lyricsLines.innerHTML = '<p class="lyrics-idle">Instrumentals only. Feel the analog tape frequency coil resonance.</p>';
    return;
  }

  lyricsData.forEach((line, index) => {
    const p = document.createElement("p");
    p.className = "lyrics-line";
    p.textContent = line.text;
    p.dataset.index = index;
    p.dataset.time = line.time;
    p.addEventListener("click", () => seekToTime(line.time));
    elements.lyricsLines.appendChild(p);
  });
}

function syncLyrics(currentTime) {
  if (lyricsData.length === 0) return;

  let activeIndex = -1;
  for (let i = 0; i < lyricsData.length; i++) {
    if (currentTime >= lyricsData[i].time) {
      activeIndex = i;
    } else {
      break;
    }
  }

  if (activeIndex !== -1) {
    const lines = elements.lyricsLines.querySelectorAll(".lyrics-line");
    lines.forEach((line, index) => {
      if (index === activeIndex) {
        if (!line.classList.contains("active")) {
          line.classList.add("active");
          const container = document.querySelector(".lyrics-scroll-container");
          const containerHeight = container.clientHeight;
          const lineTop = line.offsetTop;
          const lineScaleOffset = line.clientHeight / 2;
          
          elements.lyricsLines.scrollTo({
            top: lineTop - (containerHeight / 2) + lineScaleOffset,
            behavior: "smooth"
          });
        }
      } else {
        line.classList.remove("active");
      }
    });
  }
}

function seekToTime(seconds) {
  if (playlist.length === 0 || !powered) return;
  const track = playlist[currentTrackIndex];

  if (track.source === "youtube" && ytPlayer && ytPlayerReady) {
    ytPlayer.seekTo(seconds, true);
  } else if (track.source === "spotify" && spotifyPlayer) {
    spotifyPlayer.seek(seconds * 1000);
  } else {
    audioCore.currentTime = seconds;
  }
}

function triggerOrbPulse() {
  // Bounces VU segment indicator lights on active click
  const vuWrap = document.getElementById('vu');
  const cols = vuWrap.children;
  for (let c = 0; c < cols.length; c++) {
    const segs = cols[c].children;
    for (let i = 0; i < segs.length; i++) {
      segs[i].style.background = segColor(7, i);
    }
  }
  setTimeout(() => {
    if (!isPlaying) stillVU();
  }, 300);
}

// Simulated Visualizer level bounce loops
function simulateVisualizer() {
  const source = playlist[currentTrackIndex] ? playlist[currentTrackIndex].source : "";
  if (source === "local") return; // AudioContext analyser handles rendering
  
  animateVU();
  if (isPlaying && powered) {
    setTimeout(simulateVisualizer, 100);
  } else {
    stillVU();
  }
}

// --- Chrome Extension Message Bridge ---
window.addEventListener("AetherExtractorConnected", () => {
  const banner = document.getElementById("extension-banner");
  if (banner) {
    banner.classList.add("connected");
    const h4 = banner.querySelector("h4");
    const p = banner.querySelector("p");
    if (h4) h4.textContent = "AETHER EXTRACTOR ACTIVE";
    if (p) p.textContent = "Connected. Open any tab with music and start extracting via the browser bar extension!";
  }
});

window.addEventListener("AetherAudioExtracted", (e) => {
  const { title, artist, audioData } = e.detail;
  
  const newTrack = {
    id: `extracted_${Date.now()}`,
    title: title || "Extracted Audio Core",
    artist: artist || "MV3 Aether Extractor",
    url: audioData,
    source: "local", // Plays local HTML5 stream
    artworkUrl: null,
    lyrics: [
      { time: 0, text: "🔮 [Extracted Soundwaves Successfully Decoded] 🔮" },
      { time: 3, text: "Channeling aether stream directly into your soul core." },
      { time: 10, text: "This captured tab stream supports full AudioContext filters." }
    ]
  };

  playlist.push(newTrack);
  renderQueue();
  loadTrack(playlist.length - 1, true);
});
