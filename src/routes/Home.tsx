import { useState, useEffect } from "react";
import NavBar from "../components/NavBar";
import MovieCard from "../components/MovieCard";
import { useAuth } from "../Auth";
import { Navigate } from "react-router";
import "../styles/Home.css";

interface Movie {
    movie_id: number;
    poster: string;
    title: string;
    runtime: string;
}

export default function Home()
{
    const { apiKey } = useAuth();
    const [movies, setMovies] = useState<Movie[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
    const [adding, setAdding] = useState<number | null>(null);

    const moviesPerPage = 25;

    /* Get all the movies and throw them on the home page. */
    useEffect(() => {
        if (!apiKey)
            return;

        fetch("https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/movies", {
            method: "GET",
        })
        .then((res) => {
            if (!res.ok)
                throw new Error("Failed to fetch movies!");
            return res.json();
        })
        .then((data) => setMovies(data))
    }, [apiKey]);

    if (!apiKey)
        return <Navigate to="/login" replace />;

    /* Maintain a list of movies matching the search criteria. */
    const filteredMovies = searchTerm ?
        movies.filter(m => m.title.toLowerCase().includes(searchTerm.toLowerCase())) : movies;

    /* Reset the page to the beginning when the search term changes. */
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    /* Pagination. */
    const indexOfLast = currentPage * moviesPerPage;
    const indexOfFirst = indexOfLast - moviesPerPage;
    const currentMovies = filteredMovies.slice(indexOfFirst, indexOfLast);

    /* Handle adding a movie to the to-watch list. */
    const handleAddToWatchList = async (movie_id: number) => {
        if (!apiKey)
            return;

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
        if (res.status === 400) {
            alert("Movie already in to-watch list!");
        }
        setAdding(null);
    };

    return (
        <>
            <NavBar onSearch={setSearchTerm} />
            <h1 className="heading">Home</h1>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(12.5em, 1fr))", padding: "1em" }}>
                {currentMovies.map((movie) => (
                    <MovieCard key={movie.movie_id} movie_id={movie.movie_id} poster={movie.poster} title={movie.title}>
                        <button className="add-to-watchlist-button"
                            onClick={e => {
                                e.stopPropagation();
                                handleAddToWatchList(movie.movie_id);
                            }}
                            disabled={adding === movie.movie_id}
                        >
                            {adding === movie.movie_id ? "Adding..." : "Add to Watch-List"}
                        </button>
                    </MovieCard>
                ))}
            </div>
            {/* Yes, I know, this is ugly as hell. */}
            <footer>
                <button onClick={() => setCurrentPage(1)}>1</button>
                <button onClick={() => setCurrentPage(2)}>2</button>
                <button onClick={() => setCurrentPage(3)}>3</button>
                <button onClick={() => setCurrentPage(4)}>4</button>
            </footer>
        </>
    );
}