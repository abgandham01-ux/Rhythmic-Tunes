import { useEffect, useState, useRef } from "react";
import axios from "axios";
import "./index.css";

function App() {
  const [selectedPlaylist, setSelectedPlaylist] = useState(null);
  const [songs, setSongs] = useState([]);
  const [search, setSearch] = useState("");
  const [playlists, setPlaylists] = useState([]);
  const [darkMode, setDarkMode] = useState(true); // Default to dark mode for premium look
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
  const [likedSongs, setLikedSongs] = useState([]);
  const [currentSong, setCurrentSong] = useState(null);
  const [showPlaylistModal, setShowPlaylistModal] = useState(null);

  // iTunes Search State
  const [showExploreModal, setShowExploreModal] = useState(false);
  const [itunesSearch, setItunesSearch] = useState("");
  const [itunesResults, setItunesResults] = useState([]);
  const [itunesLoading, setItunesLoading] = useState(false);
  const [importedTrackIds, setImportedTrackIds] = useState(new Set());
  const [previewAudio, setPreviewAudio] = useState(null);
  const previewAudioRef = useRef(null);

  // Audio Player State
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  useEffect(() => {
    if (currentSong) {
      setIsPlaying(true);
    }
  }, [currentSong]);

  const togglePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const formatTime = (timeInSeconds) => {
    if (isNaN(timeInSeconds)) return "0:00";
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  useEffect(() => {
    document.body.className = darkMode ? "dark-theme" : "";
  }, [darkMode]);

  const toggleLike = async (songId) => {
    const isLiked = likedSongs.includes(songId);
    
    if (isLiked) {
      setLikedSongs(likedSongs.filter((id) => id !== songId));
    } else {
      setLikedSongs([...likedSongs, songId]);
    }

    let favouritesPlaylist = playlists.find(p => p.name === "Favourites");
    if (!favouritesPlaylist) {
      try {
        const res = await axios.post("http://127.0.0.1:5000/api/playlists", { name: "Favourites" });
        favouritesPlaylist = res.data;
      } catch (err) {
        console.log(err);
        return;
      }
    }
    
    const endpoint = isLiked ? "remove" : "add";
    axios.post(`http://127.0.0.1:5000/api/playlists/${favouritesPlaylist._id}/${endpoint}`, { songId })
    .then(res => {
       if (selectedPlaylist?._id === favouritesPlaylist._id) setSelectedPlaylist(res.data);
       setPlaylists(prev => {
           const exists = prev.find(p => p._id === res.data._id);
           if (exists) return prev.map(p => p._id === res.data._id ? res.data : p);
           return [...prev, res.data];
       });
    });
  };

  const deleteSong = (songId) => {
    if (!window.confirm("Delete this song?")) return;

    axios
      .delete(`http://127.0.0.1:5000/api/songs/${songId}`)
      .then(() => {
        // remove from UI instantly
        setSongs(songs.filter((song) => song._id !== songId));
        if (currentSong && currentSong._id === songId) {
          setCurrentSong(null);
        }
      })
      .catch((err) => console.log(err));
  };

  // iTunes Search & Import Functions
  const searchItunes = async () => {
    if (!itunesSearch.trim()) return;
    setItunesLoading(true);
    try {
      const res = await axios.get(`http://127.0.0.1:5000/api/itunes/search?q=${encodeURIComponent(itunesSearch)}&limit=20`);
      setItunesResults(res.data.results || []);
    } catch (err) {
      console.error("iTunes search error:", err);
    } finally {
      setItunesLoading(false);
    }
  };

  const importSong = async (itunesSong) => {
    try {
      const res = await axios.post("http://127.0.0.1:5000/api/songs", {
        title: itunesSong.title,
        artist: itunesSong.artist,
        url: itunesSong.url,
        coverImage: itunesSong.coverImage
      });
      setSongs(prev => [...prev, res.data]);
      setImportedTrackIds(prev => new Set([...prev, itunesSong.itunesTrackId]));
    } catch (err) {
      console.error("Import error:", err);
    }
  };

  const togglePreview = (url) => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    if (previewAudio === url) {
      setPreviewAudio(null);
      return;
    }
    const audio = new Audio(url);
    audio.play();
    audio.onended = () => setPreviewAudio(null);
    previewAudioRef.current = audio;
    setPreviewAudio(url);
  };

  const closeExploreModal = () => {
    setShowExploreModal(false);
    setItunesResults([]);
    setItunesSearch("");
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPreviewAudio(null);
  };


  useEffect(() => {
    if(isLoggedIn) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem("token")}`;
      
      axios
        .get("http://127.0.0.1:5000/api/playlists")
        .then((res) => {
          setPlaylists(res.data);
          const fav = res.data.find(p => p.name === "Favourites");
          if (fav) {
            setLikedSongs(fav.songs.map(s => s._id || s));
          }
        })
        .catch((err) => {
          if (err.response && err.response.status === 401) {
            handleLogout();
          }
          console.log(err);
        });

      axios
        .get("http://127.0.0.1:5000/api/songs")
        .then((res) => setSongs(res.data))
        .catch((err) => console.log(err));
    }
  }, [isLoggedIn]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    setIsLoggedIn(false);
    setUserName("");
    setPlaylists([]);
    setCurrentSong(null);
  };

  const deletePlaylist = async (playlistId, playlistName) => {
    if (playlistName === "Favourites") {
      alert("You cannot delete the Favourites playlist.");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete the playlist "${playlistName}"?`)) return;

    try {
      await axios.delete(`http://127.0.0.1:5000/api/playlists/${playlistId}`);
      setPlaylists(playlists.filter(p => p._id !== playlistId));
      if (selectedPlaylist?._id === playlistId) {
        setSelectedPlaylist(null);
      }
    } catch (err) {
      console.log(err);
    }
  };

  const createNewPlaylist = async () => {
    const name = window.prompt("Enter new playlist name:");
    if (!name || name.trim() === "") return;
    if (name.trim().toLowerCase() === "favourites") {
      alert("The name 'Favourites' is reserved.");
      return;
    }

    try {
      const res = await axios.post("http://127.0.0.1:5000/api/playlists", { name: name.trim() });
      setPlaylists([...playlists, res.data]);
    } catch (err) {
      console.log(err);
    }
  };

  const addToPlaylist = (songId, playlistId) => {
    axios
      .post(`http://127.0.0.1:5000/api/playlists/${playlistId}/add`, {
        songId: songId,
      })
      .then((res) => {
        if (selectedPlaylist && selectedPlaylist._id === playlistId) {
            setSelectedPlaylist(res.data);
        }
        setPlaylists(playlists.map(p => p._id === res.data._id ? res.data : p));
        setShowPlaylistModal(null);
      })
      .catch((err) => console.log(err));
  };

  const removeFromPlaylist = (songId, targetPlaylist = selectedPlaylist) => {
    if (!targetPlaylist) return;
    const playlistId = targetPlaylist._id;

    if (targetPlaylist.name === "Favourites") {
      setLikedSongs(prev => prev.filter(id => id !== songId));
    }

    axios
      .post(`http://127.0.0.1:5000/api/playlists/${playlistId}/remove`, {
        songId: songId,
      })
      .then((res) => {
        if (selectedPlaylist?._id === playlistId) setSelectedPlaylist(res.data);
        setPlaylists(playlists.map(p => p._id === res.data._id ? res.data : p));
      })
      .catch((err) => console.log(err));
  };

  const playNextSong = () => {
    if (!currentSong) return;
    const currentList = songs.filter(song => song.title.toLowerCase().includes(search.toLowerCase()) || song.artist.toLowerCase().includes(search.toLowerCase()));
    const currentIndex = currentList.findIndex(s => s._id === currentSong._id);
    if (currentIndex >= 0 && currentIndex < currentList.length - 1) {
      setCurrentSong(currentList[currentIndex + 1]);
    } else if (currentIndex === currentList.length - 1 && currentList.length > 0) {
      setCurrentSong(currentList[0]);
    }
  };

  const playPrevSong = () => {
    if (!currentSong) return;
    const currentList = songs.filter(song => song.title.toLowerCase().includes(search.toLowerCase()) || song.artist.toLowerCase().includes(search.toLowerCase()));
    const currentIndex = currentList.findIndex(s => s._id === currentSong._id);
    if (currentIndex > 0) {
      setCurrentSong(currentList[currentIndex - 1]);
    } else if (currentIndex === 0 && currentList.length > 0) {
      setCurrentSong(currentList[currentList.length - 1]);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    axios
      .post("http://127.0.0.1:5000/api/auth/login", {
        email,
        password,
      })
      .then((res) => {
        const userName = res.data.user?.name || "User";
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("userName", userName);
        setUserName(userName);
        setIsLoggedIn(true);
      })
      .catch((err) => {
        alert("Login failed");
        console.log(err);
      });
  };

  const handleRegister = (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      alert("Please fill in all fields.");
      return;
    }
    axios
      .post("http://127.0.0.1:5000/api/auth/register", {
        name,
        email,
        password,
      })
      .then((res) => {
        alert("Registration successful! Please log in.");
        setIsRegistering(false);
      })
      .catch((err) => {
        alert("Registration failed");
        console.log(err);
      });
  };

  if (!isLoggedIn) {
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background: darkMode ? "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)" : "linear-gradient(135deg, #e0e7ff 0%, #ffffff 100%)",
        position: "relative",
        overflow: "hidden"
      }}>
        {/* Decorative Background Elements */}
        <div style={{ position: "absolute", top: "-10%", left: "-10%", width: "40vw", height: "40vw", background: "var(--accent)", filter: "blur(100px)", opacity: 0.3, borderRadius: "50%" }}></div>
        <div style={{ position: "absolute", bottom: "-10%", right: "-10%", width: "40vw", height: "40vw", background: "#ec4899", filter: "blur(100px)", opacity: 0.3, borderRadius: "50%" }}></div>

        <form onSubmit={isRegistering ? handleRegister : handleLogin} className="glass-panel" style={{
          padding: "40px",
          borderRadius: "24px",
          width: "100%",
          maxWidth: "400px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          position: "relative",
          zIndex: 10
        }}>
          <h2 style={{ textAlign: "center", fontSize: "32px", marginBottom: "10px" }}>
            {isRegistering ? "Create Account" : "Welcome Back"}
          </h2>
          <p style={{ textAlign: "center", color: "var(--text-secondary)", marginBottom: "20px" }}>
            {isRegistering ? "Sign up for RhythmicTunes" : "Log in to RhythmicTunes"}
          </p>
          
          {isRegistering && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                padding: "16px",
                borderRadius: "12px",
                border: "1px solid var(--border-color)",
                background: "var(--bg-secondary)",
                color: "var(--text-primary)",
                fontSize: "16px",
                width: "100%"
              }}
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid var(--border-color)",
              background: "var(--bg-secondary)",
              color: "var(--text-primary)",
              fontSize: "16px",
              width: "100%"
            }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid var(--border-color)",
              background: "var(--bg-secondary)",
              color: "var(--text-primary)",
              fontSize: "16px",
              width: "100%"
            }}
          />
          
          <button type="submit" style={{
            padding: "16px",
            borderRadius: "12px",
            background: "var(--accent)",
            color: "#ffffff",
            fontSize: "16px",
            fontWeight: "600",
            marginTop: "10px",
            boxShadow: "0 4px 14px 0 rgba(99, 102, 241, 0.39)",
            border: "none",
            cursor: "pointer"
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = "var(--accent-hover)"}
          onMouseLeave={(e) => e.currentTarget.style.background = "var(--accent)"}
          >
            {isRegistering ? "Sign Up" : "Log In"}
          </button>

          <p style={{ textAlign: "center", color: "var(--text-secondary)", fontSize: "14px", marginTop: "10px" }}>
            {isRegistering ? "Already have an account? " : "Don't have an account? "}
            <span
              style={{ color: "var(--accent)", cursor: "pointer", fontWeight: "600" }}
              onClick={() => setIsRegistering(!isRegistering)}
            >
              {isRegistering ? "Log In" : "Sign Up"}
            </span>
          </p>
        </form>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      {/* Header */}
      <header className="glass-panel" style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "20px 40px",
        position: "sticky",
        top: 0,
        zIndex: 100,
        borderBottom: "1px solid var(--border-color)",
        borderRadius: "0 0 20px 20px"
      }}>
        <h1 style={{ fontSize: "24px", display: "flex", alignItems: "center", gap: "10px", margin: 0 }}>
          🎧 RhythmicTunes
        </h1>
        
        <div style={{ flex: 1, maxWidth: "500px", margin: "0 20px" }}>
          <input
            type="text"
            placeholder="Search for songs, artists..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              padding: "12px 20px",
              borderRadius: "30px",
              border: "1px solid var(--border-color)",
              background: "var(--bg-secondary)",
              color: "var(--text-primary)",
              fontSize: "16px",
              boxShadow: "inset 0 2px 4px rgba(0,0,0,0.05)"
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
          <span style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "5px" }}>
            Welcome, <span style={{ color: "var(--text-primary)", fontSize: "18px" }}>{userName}</span>! 👋
          </span>
          <button
            onClick={() => setShowExploreModal(true)}
            style={{
              padding: "8px 18px",
              borderRadius: "20px",
              background: "linear-gradient(135deg, #6366f1, #ec4899)",
              color: "#ffffff",
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              border: "none",
              cursor: "pointer",
              fontSize: "14px",
              boxShadow: "0 4px 14px 0 rgba(99, 102, 241, 0.39)",
              transition: "transform 0.2s, box-shadow 0.2s"
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.05)"; e.currentTarget.style.boxShadow = "0 6px 20px 0 rgba(99, 102, 241, 0.5)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.boxShadow = "0 4px 14px 0 rgba(99, 102, 241, 0.39)"; }}
          >
            🔍 Explore
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            style={{
              padding: "8px 16px",
              borderRadius: "20px",
              background: darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)",
              color: "var(--text-primary)",
              fontWeight: "600",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              border: "none",
              cursor: "pointer"
            }}
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
          <button
            onClick={handleLogout}
            style={{
              padding: "8px 16px",
              borderRadius: "20px",
              background: "rgba(239, 68, 68, 0.1)",
              color: "var(--danger)",
              fontWeight: "600",
              border: "none",
              cursor: "pointer",
              transition: "background 0.2s"
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = "rgba(239, 68, 68, 0.2)"}
            onMouseLeave={(e) => e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)"}
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <main style={{ display: "flex", flex: 1, padding: "30px", gap: "30px", overflow: "hidden" }}>
        
        {/* Sidebar - Playlists */}
        <aside style={{ width: "300px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="glass-panel" style={{ padding: "20px", borderRadius: "20px", height: "100%", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 style={{ margin: 0, fontSize: "20px" }}>Your Library</h2>
              <button onClick={createNewPlaylist} style={{ background: "transparent", color: "var(--text-primary)", border: "none", cursor: "pointer", fontSize: "24px", display: "flex", alignItems: "center", justifyContent: "center" }} title="Create Playlist">+</button>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {playlists.map((playlist) => {
                const isSelected = selectedPlaylist?._id === playlist._id;
                return (
                  <div key={playlist._id} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <div
                      style={{
                        padding: "15px",
                        borderRadius: "12px",
                        cursor: "pointer",
                        background: isSelected ? "var(--accent)" : "transparent",
                        color: isSelected ? "#ffffff" : "var(--text-primary)",
                        transition: "all 0.2s ease",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center"
                      }}
                      onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = "var(--bg-secondary)" }}
                      onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = "transparent" }}
                    >
                      <div onClick={() => setSelectedPlaylist(isSelected ? null : playlist)} style={{ flex: 1 }}>
                        <h3 style={{ fontSize: "16px", fontWeight: "600", margin: 0 }}>{playlist.name}</h3>
                        <p style={{ fontSize: "14px", opacity: 0.8, margin: "4px 0 0 0" }}>{playlist.songs?.length || 0} songs</p>
                      </div>
                      {playlist.name !== "Favourites" && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); deletePlaylist(playlist._id, playlist.name); }}
                          style={{ background: "transparent", border: "none", cursor: "pointer", color: isSelected ? "rgba(255,255,255,0.7)" : "var(--danger)", padding: "5px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px" }}
                          title="Delete Playlist"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                    
                    {isSelected && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px", paddingLeft: "15px", marginTop: "5px" }}>
                        {playlist.songs?.length === 0 ? (
                          <p style={{ color: "var(--text-secondary)", fontSize: "12px", padding: "5px" }}>No songs added yet.</p>
                        ) : (
                          playlist.songs?.filter(song => song && song.title).map((song) => (
                            <div key={song._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", borderRadius: "8px", background: "var(--bg-secondary)" }}>
                              <span style={{ fontSize: "12px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "160px" }}>{song.title}</span>
                              <button onClick={() => removeFromPlaylist(song._id, playlist)} style={{ background: "transparent", color: "var(--danger)", padding: "2px", cursor: "pointer", fontSize: "12px" }}>
                                ✕
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Content - Songs */}
        <section style={{ flex: 1, overflowY: "auto", paddingRight: "10px", paddingBottom: currentSong ? "100px" : "0" }}>
          <h2 style={{ marginBottom: "20px", fontSize: "28px" }}>Discover</h2>
          
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: "24px"
          }}>
            {songs
              .filter(song => song.title.toLowerCase().includes(search.toLowerCase()) || song.artist.toLowerCase().includes(search.toLowerCase()))
              .map((song) => (
                <div
                  key={song._id}
                  className="glass-panel"
                  style={{
                    padding: "15px",
                    borderRadius: "16px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    position: "relative",
                    overflow: "hidden",
                    transition: "transform 0.3s ease, box-shadow 0.3s ease"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-5px)";
                    e.currentTarget.style.boxShadow = "var(--card-shadow)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  <div style={{ position: "relative", width: "100%", aspectRatio: "1/1", borderRadius: "12px", overflow: "hidden" }}>
                    <img
                      src={song.coverImage || `https://picsum.photos/seed/${song._id}/300/300`}
                      alt={song.title}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                    {/* Play Overlay */}
                    <div 
                      onClick={() => setCurrentSong(song)}
                      style={{
                        position: "absolute",
                        top: 0, left: 0, right: 0, bottom: 0,
                        background: "rgba(0,0,0,0.4)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        opacity: 0,
                        transition: "opacity 0.2s ease",
                        cursor: "pointer"
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
                      onMouseLeave={(e) => e.currentTarget.style.opacity = 0}
                    >
                      <button style={{ width: "50px", height: "50px", borderRadius: "50%", background: "var(--accent)", color: "white", fontSize: "20px", display: "flex", justifyContent: "center", alignItems: "center", border: "none", cursor: "pointer" }}>
                        ▶
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", margin: 0 }}>{song.title}</h3>
                    <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginTop: "4px", marginBottom: 0 }}>{song.artist}</p>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
                    <button 
                      onClick={() => toggleLike(song._id)}
                      style={{ background: "transparent", fontSize: "20px", color: likedSongs.includes(song._id) ? "#ef4444" : "var(--text-secondary)", border: "none", cursor: "pointer" }}
                    >
                      {likedSongs.includes(song._id) ? "❤️" : "🤍"}
                    </button>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button 
                        onClick={() => setShowPlaylistModal(song._id)}
                        style={{ padding: "6px 12px", borderRadius: "20px", background: "var(--bg-secondary)", color: "var(--text-primary)", fontSize: "12px", border: "1px solid var(--border-color)", cursor: "pointer" }}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </section>
      </main>

      {/* Global Player Modal */}
      {currentSong && (
        <div className="modal-backdrop" style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 3000,
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}>
          <div className="glass-panel modal-expand" style={{
            width: "90%",
            maxWidth: "600px",
            padding: "40px",
            borderRadius: "30px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            position: "relative",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)"
          }}>
            {/* Close Button */}
            <button 
              onClick={() => setCurrentSong(null)} 
              style={{
                position: "absolute",
                top: "20px",
                right: "20px",
                background: "rgba(255, 255, 255, 0.1)",
                color: "var(--text-primary)",
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                fontSize: "20px",
                border: "1px solid var(--glass-border)",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = "rgba(255, 255, 255, 0.2)"}
              onMouseLeave={(e) => e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)"}
            >
              ✕
            </button>

            {/* Cover Image */}
            <div style={{
              width: "250px",
              height: "250px",
              borderRadius: "20px",
              overflow: "hidden",
              marginBottom: "30px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.3)"
            }}>
              <img 
                src={currentSong.coverImage || `https://picsum.photos/seed/${currentSong._id}/300/300`} 
                alt="cover" 
                style={{ width: "100%", height: "100%", objectFit: "cover" }} 
              />
            </div>

            {/* Song Info */}
            <h2 style={{ fontSize: "28px", fontWeight: "700", marginBottom: "8px", textAlign: "center" }}>{currentSong.title}</h2>
            <p style={{ fontSize: "18px", color: "var(--text-secondary)", marginBottom: "40px", textAlign: "center" }}>{currentSong.artist}</p>

            {/* Playback & Audio Controls */}
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "25px", alignItems: "center" }}>
              
              {/* Progress Bar */}
              <div style={{ width: "100%", display: "flex", alignItems: "center", gap: "15px" }}>
                <span style={{ fontSize: "12px", color: "var(--text-secondary)", minWidth: "35px", textAlign: "right", fontFamily: "monospace" }}>{formatTime(progress)}</span>
                <input 
                  type="range" 
                  min="0" 
                  max={duration || 100} 
                  value={progress} 
                  onChange={(e) => {
                    if (audioRef.current) {
                      audioRef.current.currentTime = e.target.value;
                      setProgress(e.target.value);
                    }
                  }}
                  style={{ flex: 1, accentColor: "var(--accent)", height: "4px", borderRadius: "2px", cursor: "pointer", outline: "none", background: "var(--border-color)", WebkitAppearance: "none" }}
                />
                <span style={{ fontSize: "12px", color: "var(--text-secondary)", minWidth: "35px", fontFamily: "monospace" }}>{formatTime(duration)}</span>
              </div>

              {/* Player Controls */}
              <div style={{ display: "flex", gap: "30px", alignItems: "center" }}>
                <button 
                  onClick={playPrevSong} 
                  style={{ background: "transparent", color: "var(--text-secondary)", fontSize: "24px", cursor: "pointer", border: "none", transition: "color 0.2s" }} 
                  onMouseEnter={(e) => e.currentTarget.style.color = "var(--text-primary)"}
                  onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-secondary)"}
                  title="Previous Song"
                >
                  ⏮
                </button>
                
                <button 
                  onClick={togglePlayPause} 
                  style={{ background: "var(--text-primary)", color: "var(--bg-primary)", width: "60px", height: "60px", borderRadius: "50%", display: "flex", justifyContent: "center", alignItems: "center", fontSize: "28px", cursor: "pointer", border: "none", boxShadow: "var(--card-shadow)", transition: "transform 0.1s" }}
                  onMouseDown={(e) => e.currentTarget.style.transform = "scale(0.95)"}
                  onMouseUp={(e) => e.currentTarget.style.transform = "scale(1)"}
                  onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                  title={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? "⏸" : "▶"}
                </button>

                <button 
                  onClick={playNextSong} 
                  style={{ background: "transparent", color: "var(--text-secondary)", fontSize: "24px", cursor: "pointer", border: "none", transition: "color 0.2s" }} 
                  onMouseEnter={(e) => e.currentTarget.style.color = "var(--text-primary)"}
                  onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-secondary)"}
                  title="Next Song"
                >
                  ⏭
                </button>
              </div>

              {/* Hidden Native Audio Element */}
              <audio 
                ref={audioRef} 
                autoPlay 
                src={currentSong.url} 
                onEnded={playNextSong}
                onTimeUpdate={(e) => setProgress(e.target.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.target.duration)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                style={{ display: "none" }}
              />
            </div>
            
            {/* Action Buttons */}
            <div style={{ display: "flex", gap: "20px", marginTop: "30px" }}>
              <button 
                onClick={() => toggleLike(currentSong._id)}
                style={{ 
                  background: "rgba(255, 255, 255, 0.05)", 
                  fontSize: "24px", 
                  padding: "15px",
                  borderRadius: "50%",
                  color: likedSongs.includes(currentSong._id) ? "#ef4444" : "var(--text-primary)", 
                  border: "1px solid var(--glass-border)",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center"
                }}
              >
                {likedSongs.includes(currentSong._id) ? "❤️" : "🤍"}
              </button>
              <button 
                onClick={() => setShowPlaylistModal(currentSong._id)}
                style={{ 
                  background: "var(--accent)", 
                  color: "#fff",
                  fontSize: "16px", 
                  fontWeight: "600",
                  padding: "0 30px",
                  borderRadius: "30px",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  boxShadow: "0 4px 14px 0 rgba(99, 102, 241, 0.39)"
                }}
              >
                + Add to Playlist
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Add to Playlist Modal */}
      {showPlaylistModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.6)", zIndex: 2000,
          display: "flex", justifyContent: "center", alignItems: "center"
        }}>
          <div className="glass-panel" style={{ padding: "30px", borderRadius: "20px", width: "350px", display: "flex", flexDirection: "column", gap: "15px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "20px" }}>Add to Playlist</h3>
              <button onClick={() => setShowPlaylistModal(null)} style={{ background: "transparent", color: "var(--text-secondary)", border: "none", cursor: "pointer", fontSize: "18px" }}>✕</button>
            </div>
            
            {playlists.filter(p => p.name !== "Favourites").length === 0 ? (
              <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>You don't have any custom playlists yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "200px", overflowY: "auto" }}>
                {playlists.filter(p => p.name !== "Favourites").map(p => (
                  <button 
                    key={p._id}
                    onClick={() => addToPlaylist(showPlaylistModal, p._id)}
                    style={{ padding: "12px", borderRadius: "10px", background: "var(--bg-secondary)", color: "var(--text-primary)", border: "1px solid var(--border-color)", cursor: "pointer", textAlign: "left", fontSize: "14px", fontWeight: "600", transition: "background 0.2s" }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "var(--accent)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "var(--bg-secondary)"}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}
            
            <button 
              onClick={createNewPlaylist}
              style={{ marginTop: "10px", padding: "12px", borderRadius: "10px", background: "transparent", color: "var(--accent)", border: "1px solid var(--accent)", cursor: "pointer", fontWeight: "600", transition: "all 0.2s" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--accent)"; e.currentTarget.style.color = "#fff"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--accent)"; }}
            >
              + Create New Playlist
            </button>
          </div>
        </div>
      )}

      {/* iTunes Explore & Import Modal */}
      {showExploreModal && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.7)", zIndex: 4000,
          display: "flex", justifyContent: "center", alignItems: "center",
          backdropFilter: "blur(8px)"
        }}>
          <div className="glass-panel" style={{
            width: "90%", maxWidth: "900px", maxHeight: "85vh",
            padding: "35px", borderRadius: "24px",
            display: "flex", flexDirection: "column", gap: "20px",
            position: "relative",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)"
          }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "24px", display: "flex", alignItems: "center", gap: "10px" }}>
                  🌍 Explore & Import Songs
                </h2>
                <p style={{ margin: "6px 0 0 0", color: "var(--text-secondary)", fontSize: "14px" }}>Search millions of songs from iTunes and add them to your library</p>
              </div>
              <button
                onClick={closeExploreModal}
                style={{
                  background: "rgba(255,255,255,0.1)", color: "var(--text-primary)",
                  width: "40px", height: "40px", borderRadius: "50%",
                  display: "flex", justifyContent: "center", alignItems: "center",
                  fontSize: "18px", border: "1px solid var(--glass-border)", cursor: "pointer"
                }}
              >
                ✕
              </button>
            </div>

            {/* Search Bar */}
            <div style={{ display: "flex", gap: "12px" }}>
              <input
                type="text"
                placeholder="Search for songs, artists, albums..."
                value={itunesSearch}
                onChange={(e) => setItunesSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && searchItunes()}
                style={{
                  flex: 1, padding: "14px 20px", borderRadius: "14px",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-secondary)", color: "var(--text-primary)",
                  fontSize: "16px"
                }}
              />
              <button
                onClick={searchItunes}
                disabled={itunesLoading}
                style={{
                  padding: "14px 28px", borderRadius: "14px",
                  background: "var(--accent)", color: "#fff",
                  fontWeight: "600", fontSize: "15px", border: "none", cursor: "pointer",
                  opacity: itunesLoading ? 0.7 : 1,
                  boxShadow: "0 4px 14px 0 rgba(99, 102, 241, 0.39)"
                }}
              >
                {itunesLoading ? "Searching..." : "Search"}
              </button>
            </div>

            {/* Results */}
            <div style={{ overflowY: "auto", flex: 1, paddingRight: "5px" }}>
              {itunesResults.length === 0 && !itunesLoading && (
                <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-secondary)" }}>
                  <p style={{ fontSize: "48px", marginBottom: "15px" }}>🎶</p>
                  <p style={{ fontSize: "16px" }}>Search for your favourite songs to import them into your library</p>
                  <p style={{ fontSize: "13px", marginTop: "10px", opacity: 0.6 }}>Try: "Taylor Swift", "The Weeknd", "Imagine Dragons"...</p>
                </div>
              )}

              {itunesLoading && (
                <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-secondary)" }}>
                  <p style={{ fontSize: "48px", marginBottom: "15px", animation: "pulse 1.5s infinite" }}>🔍</p>
                  <p style={{ fontSize: "16px" }}>Searching iTunes...</p>
                </div>
              )}

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
                gap: "16px"
              }}>
                {itunesResults.map((track, index) => {
                  const alreadyImported = importedTrackIds.has(track.itunesTrackId) ||
                    songs.some(s => s.title === track.title && s.artist === track.artist);
                  const isPreviewPlaying = previewAudio === track.url;

                  return (
                    <div
                      key={track.itunesTrackId || index}
                      className="glass-panel"
                      style={{
                        padding: "12px", borderRadius: "14px",
                        display: "flex", flexDirection: "column", gap: "10px",
                        transition: "transform 0.3s ease, box-shadow 0.3s ease",
                        opacity: alreadyImported ? 0.6 : 1
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = "var(--card-shadow)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "none"; }}
                    >
                      {/* Cover Art */}
                      <div style={{ position: "relative", width: "100%", aspectRatio: "1/1", borderRadius: "10px", overflow: "hidden" }}>
                        <img
                          src={track.coverImage}
                          alt={track.title}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                        {/* Preview Play Overlay */}
                        <div
                          onClick={() => togglePreview(track.url)}
                          style={{
                            position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
                            background: isPreviewPlaying ? "rgba(99,102,241,0.5)" : "rgba(0,0,0,0.4)",
                            display: "flex", justifyContent: "center", alignItems: "center",
                            opacity: isPreviewPlaying ? 1 : 0,
                            transition: "opacity 0.2s ease", cursor: "pointer"
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
                          onMouseLeave={(e) => { if (!isPreviewPlaying) e.currentTarget.style.opacity = 0; }}
                        >
                          <button style={{
                            width: "42px", height: "42px", borderRadius: "50%",
                            background: isPreviewPlaying ? "#ef4444" : "var(--accent)",
                            color: "white", fontSize: "16px",
                            display: "flex", justifyContent: "center", alignItems: "center",
                            border: "none", cursor: "pointer"
                          }}>
                            {isPreviewPlaying ? "⏸" : "▶"}
                          </button>
                        </div>
                      </div>

                      {/* Track Info */}
                      <div style={{ minHeight: "40px" }}>
                        <h4 style={{ fontSize: "13px", fontWeight: "600", margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {track.title}
                        </h4>
                        <p style={{ fontSize: "12px", color: "var(--text-secondary)", margin: "3px 0 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {track.artist}
                        </p>
                      </div>

                      {/* Import Button */}
                      <button
                        onClick={() => !alreadyImported && importSong(track)}
                        disabled={alreadyImported}
                        style={{
                          padding: "8px", borderRadius: "10px",
                          background: alreadyImported ? "rgba(34, 197, 94, 0.15)" : "var(--accent)",
                          color: alreadyImported ? "#22c55e" : "#fff",
                          fontWeight: "600", fontSize: "12px",
                          border: alreadyImported ? "1px solid rgba(34, 197, 94, 0.3)" : "none",
                          cursor: alreadyImported ? "default" : "pointer",
                          transition: "all 0.2s"
                        }}
                      >
                        {alreadyImported ? "✓ Imported" : "+ Import to Library"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;