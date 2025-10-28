let player;
let playlist = [];
let currentIndex = 0;
let isPlaying = false;
let isShuffle = false;
let isRepeat = false;
let isMuted = false;
let progressInterval = null;

document.addEventListener("DOMContentLoaded", () => {
  loadTrendingSongs();
  setupSearchHandler();
  setupControls();
});

// --- Load trending songs ---
async function loadTrendingSongs() {
  const res = await fetch("/api/trending");
  const songs = await res.json();
  playlist = songs;
  displaySongs(songs);
}

// --- Display songs ---
function displaySongs(songs) {
  const list = document.getElementById("songList");
  list.innerHTML = "";
  songs.forEach((song, index) => {
    const div = document.createElement("div");
    div.className = "song-card";
    div.innerHTML = `
      <img src="${song.thumbnail}" alt="${song.title}" />
      <h4>${song.title}</h4>
      <p>${song.channel}</p>
    `;
    div.onclick = () => playSong(index);
    list.appendChild(div);
  });
}

// --- Search handler ---
function setupSearchHandler() {
  const input = document.getElementById("searchInput");
  input.addEventListener("keyup", async (e) => {
    if (e.key === "Enter" && input.value.trim()) {
      const res = await fetch(`/api/search?q=${encodeURIComponent(input.value)}`);
      const songs = await res.json();
      playlist = songs;
      displaySongs(songs);
    }
  });
}

// --- YouTube API Ready ---
function onYouTubeIframeAPIReady() {
  player = new YT.Player("yt-player", {
    height: "0",
    width: "0",
    playerVars: {
      autoplay: 0,
      controls: 0,
      disablekb: 1,
      modestbranding: 1,
    },
    events: { onStateChange: onPlayerStateChange },
  });
}

// --- Play selected song ---
function playSong(index) {
  currentIndex = index;
  const song = playlist[index];
  document.getElementById("thumb").src = song.thumbnail;
  document.getElementById("songTitle").textContent = song.title;
  document.getElementById("songArtist").textContent = song.channel;

  if (player && player.loadVideoById) {
    player.loadVideoById(song.id);
    player.setVolume(100);
  }

  isPlaying = true;
  updatePlayPause();
  startProgressUpdater();
}

// --- Player state change ---
function onPlayerStateChange(e) {
  if (e.data === YT.PlayerState.ENDED) {
    if (isRepeat) playSong(currentIndex);
    else if (isShuffle) playSong(Math.floor(Math.random() * playlist.length));
    else nextSong();
  } else if (e.data === YT.PlayerState.PLAYING) {
    isPlaying = true;
    updatePlayPause();
    startProgressUpdater();
  } else if (e.data === YT.PlayerState.PAUSED) {
    isPlaying = false;
    updatePlayPause();
    stopProgressUpdater();
  }
}

// --- Setup controls ---
function setupControls() {
  document.getElementById("playPauseBtn").onclick = togglePlayPause;
  document.getElementById("nextBtn").onclick = nextSong;
  document.getElementById("prevBtn").onclick = prevSong;
  document.getElementById("shuffleBtn").onclick = () => {
    isShuffle = !isShuffle;
    alert(`Shuffle: ${isShuffle ? "ON" : "OFF"}`);
  };
  document.getElementById("repeatBtn").onclick = () => {
    isRepeat = !isRepeat;
    alert(`Repeat: ${isRepeat ? "ON" : "OFF"}`);
  };

  // Seek bar
  const progressBar = document.getElementById("progressBar");
  progressBar.addEventListener("input", () => {
    const duration = player.getDuration();
    const seekTime = (progressBar.value / 100) * duration;
    player.seekTo(seekTime, true);
  });

  // Volume
  const volumeBar = document.getElementById("volumeBar");
  volumeBar.addEventListener("input", () => {
    const vol = parseInt(volumeBar.value);
    player.setVolume(vol);
    isMuted = vol === 0;
    updateMuteButton();
  });

  // Mute button
  document.getElementById("muteBtn").onclick = toggleMute;
}

// --- Toggle play/pause ---
function togglePlayPause() {
  if (!player) return;
  if (isPlaying) player.pauseVideo();
  else player.playVideo();
}

// --- Update play/pause icon ---
function updatePlayPause() {
  document.getElementById("playPauseBtn").textContent = isPlaying ? "⏸️" : "▶️";
}

// --- Next/Prev ---
function nextSong() {
  currentIndex = (currentIndex + 1) % playlist.length;
  playSong(currentIndex);
}

function prevSong() {
  currentIndex = (currentIndex - 1 + playlist.length) % playlist.length;
  playSong(currentIndex);
}

// --- Progress bar update ---
function startProgressUpdater() {
  stopProgressUpdater(); // Clear previous
  progressInterval = setInterval(() => {
    if (player && player.getCurrentTime && player.getDuration) {
      const currentTime = player.getCurrentTime();
      const duration = player.getDuration();
      if (duration > 0) {
        const progressPercent = (currentTime / duration) * 100;
        document.getElementById("progressBar").value = progressPercent;
        document.getElementById("currentTime").textContent = formatTime(currentTime);
        document.getElementById("duration").textContent = formatTime(duration);
      }
    }
  }, 1000);
}

function stopProgressUpdater() {
  if (progressInterval) clearInterval(progressInterval);
}

// --- Format seconds to mm:ss ---
function formatTime(sec) {
  if (!sec || isNaN(sec)) return "0:00";
  const minutes = Math.floor(sec / 60);
  const seconds = Math.floor(sec % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

// --- Volume & Mute ---
function toggleMute() {
  if (!player) return;
  isMuted = !isMuted;
  if (isMuted) player.mute();
  else player.unMute();
  updateMuteButton();
}

function updateMuteButton() {
  document.getElementById("muteBtn").textContent = isMuted ? "🔇" : "🔊";
}
