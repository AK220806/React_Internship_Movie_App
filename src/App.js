import React, { useState, useEffect } from 'react';
import './App.css';

const API_KEY = process.env.REACT_APP_OMDB_API_KEY; // Get free key from http://www.omdbapi.com/apikey.aspx
const BASE_URL = 'https://www.omdbapi.com/';

function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [activeTab, setActiveTab] = useState('search'); // 'search' or 'favorites'
  const [yearFilter, setYearFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Load favorites from localStorage on mount
  useEffect(() => {
    const savedFavorites = localStorage.getItem('movieFavorites');
    if (savedFavorites) {
      setFavorites(JSON.parse(savedFavorites));
    }
  }, []);

  // Save favorites to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('movieFavorites', JSON.stringify(favorites));
  }, [favorites]);

  const searchMovies = async (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      setError('Please enter a movie title');
      return;
    }

    setLoading(true);
    setError('');
    setMovies([]);
    setSelectedMovie(null);

    try {
      let url = `${BASE_URL}?apikey=${API_KEY}&s=${encodeURIComponent(searchTerm)}`;
      if (yearFilter) url += `&y=${yearFilter}`;
      if (typeFilter && typeFilter !== 'all') url += `&type=${typeFilter}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.Response === 'True') {
        setMovies(data.Search || []);
        if (data.Search && data.Search.length === 0) {
          setError('No movies found');
        }
      } else {
        setError(data.Error || 'Failed to fetch movies');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMovieDetails = async (imdbID) => {
    setLoading(true);
    try {
      const response = await fetch(`${BASE_URL}?apikey=${API_KEY}&i=${imdbID}&plot=full`);
      const data = await response.json();
      if (data.Response === 'True') {
        setSelectedMovie(data);
      } else {
        setError('Failed to load movie details');
      }
    } catch (err) {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const addToFavorites = (movie) => {
    if (!favorites.some(fav => fav.imdbID === movie.imdbID)) {
      setFavorites([...favorites, movie]);
    }
  };

  const removeFromFavorites = (imdbID) => {
    setFavorites(favorites.filter(movie => movie.imdbID !== imdbID));
  };

  const isFavorite = (imdbID) => {
    return favorites.some(movie => movie.imdbID === imdbID);
  };

  // Helper function to get image URL with HTTPS and fallback
  const getImageUrl = (poster) => {
    if (!poster || poster === 'N/A') {
      return 'https://placehold.co/300x450/667eea/white?text=No+Poster';
    }
    // Convert HTTP to HTTPS
    return poster.replace('http://', 'https://');
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1>
            <span className="logo">🎬</span> MovieHub
          </h1>
          <div className="tabs">
            <button
              className={`tab ${activeTab === 'search' ? 'active' : ''}`}
              onClick={() => setActiveTab('search')}
            >
              🔍 Search Movies
            </button>
            <button
              className={`tab ${activeTab === 'favorites' ? 'active' : ''}`}
              onClick={() => setActiveTab('favorites')}
            >
              ❤️ Favorites ({favorites.length})
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {activeTab === 'search' && (
          <>
            <form onSubmit={searchMovies} className="search-section">
              <div className="search-box">
                <input
                  type="text"
                  placeholder="Search for movies... (e.g., Inception, Avatar)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                <button type="submit" className="search-btn">Search</button>
              </div>
              
              <div className="filters">
                <input
                  type="text"
                  placeholder="Year (e.g., 2020)"
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="filter-input"
                />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="">All Types</option>
                  <option value="movie">Movies</option>
                  <option value="series">TV Series</option>
                  <option value="episode">Episodes</option>
                </select>
              </div>
            </form>

            {loading && (
              <div className="loading">
                <div className="spinner"></div>
                <p>Loading movies...</p>
              </div>
            )}

            {error && <div className="error">{error}</div>}

            {!loading && movies.length > 0 && (
              <div className="movies-grid">
                {movies.map((movie) => (
                  <div key={movie.imdbID} className="movie-card">
                    <img
                      src={getImageUrl(movie.Poster)}
                      alt={movie.Title}
                      className="movie-poster"
                      onClick={() => fetchMovieDetails(movie.imdbID)}
                      onError={(e) => {
                        e.target.src = 'https://placehold.co/300x450/667eea/white?text=Image+Not+Found';
                      }}
                    />
                    <div className="movie-info">
                      <h3 className="movie-title">{movie.Title}</h3>
                      <p className="movie-year">{movie.Year}</p>
                      <div className="movie-actions">
                        <button
                          onClick={() => fetchMovieDetails(movie.imdbID)}
                          className="details-btn"
                        >
                          Details
                        </button>
                        {isFavorite(movie.imdbID) ? (
                          <button
                            onClick={() => removeFromFavorites(movie.imdbID)}
                            className="remove-fav-btn"
                          >
                            ❤️ Saved
                          </button>
                        ) : (
                          <button
                            onClick={() => addToFavorites(movie)}
                            className="fav-btn"
                          >
                            ♡ Save
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && movies.length === 0 && !error && (
              <div className="empty-state">
                <div className="empty-icon">🎬</div>
                <p>Search for movies to get started!</p>
                <small>Try: Inception, The Dark Knight, Avatar</small>
              </div>
            )}
          </>
        )}

        {activeTab === 'favorites' && (
          <div className="favorites-section">
            <h2>Your Favorite Movies</h2>
            {favorites.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">❤️</div>
                <p>No favorites yet!</p>
                <small>Search for movies and click the save button to add them here.</small>
              </div>
            ) : (
              <div className="movies-grid">
                {favorites.map((movie) => (
                  <div key={movie.imdbID} className="movie-card">
                    <img
                      src={getImageUrl(movie.Poster)}
                      alt={movie.Title}
                      className="movie-poster"
                      onClick={() => fetchMovieDetails(movie.imdbID)}
                      onError={(e) => {
                        e.target.src = 'https://placehold.co/300x450/667eea/white?text=Image+Not+Found';
                      }}
                    />
                    <div className="movie-info">
                      <h3 className="movie-title">{movie.Title}</h3>
                      <p className="movie-year">{movie.Year}</p>
                      <div className="movie-actions">
                        <button
                          onClick={() => fetchMovieDetails(movie.imdbID)}
                          className="details-btn"
                        >
                          Details
                        </button>
                        <button
                          onClick={() => removeFromFavorites(movie.imdbID)}
                          className="remove-fav-btn"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Movie Details Modal */}
      {selectedMovie && (
        <div className="modal-overlay" onClick={() => setSelectedMovie(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedMovie(null)}>×</button>
            <div className="modal-body">
              <img
                src={getImageUrl(selectedMovie.Poster)}
                alt={selectedMovie.Title}
                className="modal-poster"
                onError={(e) => {
                  e.target.src = 'https://placehold.co/300x450/667eea/white?text=Image+Not+Found';
                }}
              />
              <div className="modal-info">
                <h2>{selectedMovie.Title}</h2>
                <div className="movie-meta">
                  <span>📅 {selectedMovie.Year}</span>
                  <span>⏱️ {selectedMovie.Runtime || 'N/A'}</span>
                  <span>⭐ {selectedMovie.imdbRating || 'N/A'}/10</span>
                </div>
                <p className="movie-plot">{selectedMovie.Plot || 'No plot available'}</p>
                <div className="movie-details">
                  <p><strong>Director:</strong> {selectedMovie.Director || 'N/A'}</p>
                  <p><strong>Cast:</strong> {selectedMovie.Actors || 'N/A'}</p>
                  <p><strong>Genre:</strong> {selectedMovie.Genre || 'N/A'}</p>
                  <p><strong>Country:</strong> {selectedMovie.Country || 'N/A'}</p>
                </div>
                <button
                  onClick={() => {
                    const movieData = {
                      imdbID: selectedMovie.imdbID,
                      Title: selectedMovie.Title,
                      Year: selectedMovie.Year,
                      Poster: selectedMovie.Poster
                    };
                    if (!isFavorite(selectedMovie.imdbID)) {
                      addToFavorites(movieData);
                    } else {
                      removeFromFavorites(selectedMovie.imdbID);
                    }
                  }}
                  className={isFavorite(selectedMovie.imdbID) ? "remove-fav-btn modal-fav" : "fav-btn modal-fav"}
                >
                  {isFavorite(selectedMovie.imdbID) ? '❤️ Remove from Favorites' : '♡ Add to Favorites'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;