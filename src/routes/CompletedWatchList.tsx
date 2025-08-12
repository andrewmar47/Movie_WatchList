import { useEffect, useState } from "react";
import { useAuth } from "../Auth";
import { Navigate } from "react-router";
import NavBar from "../components/NavBar";
import MovieCard from "../components/MovieCard";
import "../styles/CompletedWatchList.css";

interface CompletedWatchEntry {
    movie_id: number;
    title: string;
    poster: string;
    rating: number;
    notes: string;
    initial_watch_date: string;
    last_watched_date: string;
    num_watched: number;
}

export default function CompletedWatchList()
{
    const { apiKey } = useAuth();
    const [entries, setEntries] = useState<CompletedWatchEntry[]>([]);
    const [sortBy, setSortBy] = useState<"rating" | "title">("rating");
    const [sortAsc, setSortAsc] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        if (!apiKey)
            return;

        /* I totally didn't spend two days on figuring out why this wasn't working. Turns out, I just can't spell long links right! */
        /* If we're searching for something (or not), use the appropriate endpoint. */
        const url = searchTerm
            ? `https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/completedwatchlist/entries?title=${encodeURIComponent(searchTerm)}`
            : `https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/completedwatchlist/entries`;
        fetch(url, {
            mode: "cors",
            method: "GET",
            headers: {
                "x-api-key": apiKey,
                "Content-Type": "application/json"
            }
        })
        .then((res) => {
            if (!res.ok)
                throw new Error("Failed to fetch completed watch-list!");
            return res.json();
        })
        /* Depending on how we go about sorting the results, change the ordering of the entries. */
        .then((data: CompletedWatchEntry[]) => {
            const sorted = [...data].sort((a, b) => {
                let cmp = 0;
                if (sortBy === "rating") {
                    cmp = a.rating - b.rating;
                } else if (sortBy === "title") {
                    cmp = a.title.localeCompare(b.title);
                }
                return sortAsc ? cmp : -cmp;
            });
            setEntries(sorted)
        })
        .catch((err) => { throw new Error(err.message) });
    }, [apiKey, searchTerm, sortBy, sortAsc, refreshKey]);

    if (!apiKey)
        return <Navigate to="/login" replace />;

    /*
     * When we change our rating, make the page reflect that. In an ideal world, I would've made a sidebar
     * (a-la the "Inspector" pane on Mac OS X), but I don't have that kind of skill yet. From a usability
     * perspective, having the cards move about is not 100% ideal, but it works.
     */
    const handleRatingChange = (movie_id: number, newRating: number) => {
        fetch(`https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/completedwatchlist/entries/${movie_id}/rating`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": apiKey!,
                },
                body: JSON.stringify({ rating: newRating })
            })
            .then(() => {
                setEntries((prev) => {
                    const updated = prev.map((entry) =>
                        entry.movie_id === movie_id ? { ...entry, rating: newRating } : entry
                    );
                    return [...updated].sort((a, b) => {
                        let cmp = 0;
                        if (sortBy === "rating") {
                            cmp = a.rating - b.rating;
                        } else if (sortBy === "title") {
                            cmp = a.title.localeCompare(b.title);
                        }
                        return sortAsc ? cmp : -cmp;
                    });
                });
            });
    };

    /*
     * Have we clicked the shiny blue button? Make the card reflect that. I don't really like this at all, but our endpoint
     * only increments the field, so we couldn't have used a field-with-up-and-down-arrow-keys-to-the-right (yeah, I really
     * don't know what these are called).
     */
    const handleWatchNumChange = (movie_id: number) => {
        fetch(`https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/completedwatchlist/entries/${movie_id}/times-watched`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": apiKey!,
                }
            })
            .then(() => {
                setRefreshKey(k => k + 1);
            })
            .catch((err) => {
                alert("Failed to update entry: " + err.message);
            });
    };

    return (
        <>
            <NavBar
                onSearch={(term) => setSearchTerm(term)}
                extraControls={
                    <div className="sort-controls">
                        <button className="sort-button" onClick={() => setSortBy(sortBy === "rating" ? "title" : "rating")} >
                            Sort by {sortBy === "rating" ? "Title" : "Rating"}
                        </button>
                        <button className="sort-button" onClick={() => setSortAsc((asc) => !asc)} >
                            {sortAsc ? "Ascending" : "Descending"}
                        </button>
                    </div>
                }
            />
            <h1 className="heading">Completed Watch List</h1>
            <div className="completedwatchlist-grid">
                {entries.map((entry) => (
                    <MovieCard key={entry.movie_id} movie_id={entry.movie_id} poster={entry.poster} title={entry.title} >
                        <ul className="completed-entry-details">
                            <li className="date-row-labels">
                                <span>Initial</span>
                                <span>Last</span>
                            </li>
                            <li className="date-row-values">
                                <span>{entry.initial_watch_date}</span>
                                <span>{entry.last_watched_date}</span>
                            </li>
                            <li className="watched-rating-group">
                                <div>Times Watched: {entry.num_watched}</div>
                                <label>
                                    <span className="rating-label">Rating:</span>
                                    <input className="rating-input" type="number" min={1} max={10} value={entry.rating}
                                        onChange={(e) =>
                                            handleRatingChange(entry.movie_id, Number(e.target.value))
                                        }
                                    />
                                </label>
                            </li>
                            <li className="notes-row">Notes: {entry.notes}</li>
                        </ul>
                        <button className="increase-button" onClick={() => handleWatchNumChange(entry.movie_id)}>
                            Increase Times Watched
                        </button>
                    </MovieCard>
                ))}
            </div>
        </>
    );
}