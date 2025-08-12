import { useEffect, useState } from "react";
import { useParams, Navigate } from "react-router";
import NavBar from "../components/NavBar";
import MovieCard from "../components/MovieCard";
import { useAuth } from "../Auth";
import "../styles/Movie.css";
import "../styles/Home.css";

interface MovieData {
    poster: string;
    title: string;
    tagline: string;
    overview: string;
    original_language: string;
    runtime: number;
    vote_average: number;
    vote_count: number;
    budget: number;
    revenue: number;
    homepage: string;
    release_date: string;
    genres: string[];
}

interface MovieListItem {
    movie_id: number;
    poster: string;
    title: string;
    genres?: string[];
}

/* Show more information for a particular movie. */
export default function Movie()
{
    const { id } = useParams();
    const { apiKey } = useAuth();
    const [movie, setMovie] = useState<MovieData | null>(null);
    const [relatedMovies, setRelatedMovies] = useState<MovieListItem[]>([]);
    const [adding, setAdding] = useState<number | null>(null);

    useEffect(() => {
        if (!id || isNaN(Number(id)))
            <Navigate to="/error" replace />;

        /* Fetch a movie's details. */
        fetch(`https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/movies/${id}`)
            .then((res) => {
                if (!res.ok)
                    <Navigate to="/error" replace />;
                return res.json();
            })
            .then((data: MovieData) => setMovie(data))
    }, [id]);

    useEffect(() => {
        if (!movie || !movie.genres || movie.genres.length === 0) return;

        /* Fetch other movies with similar genres. */
        Promise.all(
            movie.genres.map(genre =>
                fetch(`https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/movies?genre=${encodeURIComponent(genre)}`)
                    .then(res => res.json())
            )
        ).then((genreMoviesArrays) => {
            const allMovies = genreMoviesArrays.flat();
            const uniqueMovies: { [id: number]: MovieListItem } = {};
            allMovies.forEach(m => {
                if (m.movie_id !== Number(id)) {
                    uniqueMovies[m.movie_id] = m;
                }
            });
            setRelatedMovies(Object.values(uniqueMovies));
        });
    }, [movie, id]);

    if (!apiKey)
        return <Navigate to="/login" replace />;

    const handleAddToWatchList = async (movie_id: number) => {
        if (!apiKey) return;
        /* Add a movie to the to-watch list. */
        setAdding(movie_id);
        const res = await fetch("https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/towatchlist/entries", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": apiKey,
            },
            body: JSON.stringify({
                movie_id: movie_id,
                priority: 5,
                notes: " "
            }),
        });
        /* Show an error if it's already been added. */
        if (res.status === 400) {
            alert("Movie already in to-watch list!");
        }
        setAdding(null);
    };

    if (!movie)
        return null;

    return (
        <>
            <NavBar />
            <div className="movie-container">
                <div className="movie-poster-wrapper">
                    <img src={movie.poster} alt="Movie Poster" className="movie-poster" />
                </div>
                <div className="movie-details">
                    <h1>{movie.title}</h1>
                    <h3>{movie.tagline}</h3>
                    <p><strong>Overview:</strong> {movie.overview}</p>
                    <p><strong>Language:</strong> {movie.original_language.toUpperCase()}</p>
                    <p><strong>Genres:</strong> {movie.genres && movie.genres.length > 0 ? movie.genres.join(", ") : "N/A"}</p>
                    <p><strong>Runtime:</strong> {movie.runtime} minutes</p>
                    <p><strong>Rating:</strong> {movie.vote_average} ({movie.vote_count} votes)</p>
                    <p><strong>Budget:</strong> ${movie.budget.toLocaleString()}</p>
                    <p><strong>Revenue:</strong> ${movie.revenue.toLocaleString()}</p>
                    <p><strong>Release Date:</strong> {movie.release_date}</p>
                    {movie.homepage && (
                        <p>
                            <strong>Homepage:</strong>{" "}
                            <a href={movie.homepage} target="_blank" rel="noopener noreferrer">
                                {movie.homepage}
                            </a>
                        </p>
                    )}
                </div>
            </div>
            {relatedMovies.length > 0 && (
                <div style={{ marginTop: "2em" }}>
                    <h1 className="related-movies-heading">Other movies with similar genres:</h1>
                    <div className="related-movies">
                        {relatedMovies.map(m => (
                            <MovieCard key={m.movie_id} movie_id={m.movie_id} poster={m.poster} title={m.title}>
                                <button className="add-to-watchlist-button"
                                    onClick={e => {
                                        e.stopPropagation();
                                        handleAddToWatchList(m.movie_id);
                                    }}
                                    disabled={adding === m.movie_id}
                                >
                                    {adding === m.movie_id ? "Adding..." : "Add to Watch-List"}
                                </button>
                            </MovieCard>
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}
