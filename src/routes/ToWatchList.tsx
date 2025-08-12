import { useEffect, useState } from "react";
import { useAuth } from "../Auth";
import { Navigate } from "react-router";
import NavBar from "../components/NavBar";
import MovieCard from "../components/MovieCard";
import "../styles/ToWatchList.css";

interface ToWatchEntry {
    movie_id: number;
    title: string;
    poster: string;
    priority: number;
    notes: string;
}

export default function ToWatchList()
{
    const { apiKey } = useAuth();
    const [entries, setEntries] = useState<ToWatchEntry[]>([]);
    const [sortBy, setSortBy] = useState<"priority" | "title">("priority");
    const [sortAsc, setSortAsc] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        if (!apiKey)
            return;

        /* Are we searching for something, or just displaying everything? */
        const url = searchTerm
            ? `https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/towatchlist/entries?title=${encodeURIComponent(searchTerm)}`
            : "https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/towatchlist/entries";

        fetch(url,
        {
            mode: "cors",
            method: "GET",
            headers: {
                "x-api-key": apiKey,
                "Content-Type": "application/json"
            }
        })
        .then((res) => {
            if (!res.ok)
                throw new Error("Failed to fetch to-watch list!");
            return res.json();
        })
        /* Sort either by priority or title. */
        .then((data: ToWatchEntry[]) => {
            const sorted = [...data].sort((a, b) => {
                let cmp = 0;
                if (sortBy === "priority") {
                    cmp = a.priority - b.priority;
                } else if (sortBy === "title") {
                    cmp = a.title.localeCompare(b.title);
                }
                return sortAsc ? cmp : -cmp;
            });
            setEntries(sorted);
        })
        .catch((err) => { throw new Error(err.message) });
    }, [apiKey, searchTerm, sortBy, sortAsc]);

    if (!apiKey)
        return <Navigate to="/login" replace />;

    /* Update priority change if the box's value changes. */
    const handlePriorityChange = (movie_id: number, newPriority: number) => {
        fetch(`https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/towatchlist/entries/${movie_id}/priority`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": apiKey!,
            },
            body: JSON.stringify({ priority: newPriority }),
        })
        /* We don't care about the return value, change the priority for the right movie and resort. */
        .then(() => {
            setEntries((prev) => {
                const updated = prev.map((entry) =>
                    entry.movie_id === movie_id ? { ...entry, priority: newPriority } : entry
                );
                return [...updated].sort((a, b) => {
                    let cmp = 0;
                    if (sortBy === "priority") {
                        cmp = a.priority - b.priority;
                    } else if (sortBy === "title") {
                        cmp = a.title.localeCompare(b.title);
                    }
                    return sortAsc ? cmp : -cmp;
                });
            });
        });
    };

    /* Delete a movie from the to-watch list. */
    const handleRemove = (movie_id: number) => {
        fetch(`https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/towatchlist/entries/${movie_id}`,
        {
            method: "DELETE",
            headers: {
                "x-api-key": apiKey!,
            },
        })
        .then(() => {
            setEntries((prev) => prev.filter((entry) => entry.movie_id !== movie_id));
        });
    };

    const handleMoveToCompleted = async (entry: ToWatchEntry) => {
        if (!apiKey) return;
        const today = new Date();
        const initial_watch_date = today.toISOString().slice(0, 10);

        const res = await fetch("https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/completedwatchlist/entries", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": apiKey,
            },
            body: JSON.stringify({
                movie_id: entry.movie_id,
                rating: 5,
                notes: entry.notes || "",
                initial_watch_date,
            }),
        });

        if (res.ok) {
            handleRemove(entry.movie_id);
        } else {
            alert("Movie already in completed watch-list!");
        }
    };

    return (
        <>
            <NavBar
                onSearch={(term) => setSearchTerm(term)}
                extraControls={
                    <div className="sort-controls">
                        <button className="sort-button" onClick={() => setSortBy(sortBy === "priority" ? "title" : "priority")}>
                            Sort by {sortBy === "priority" ? "Title" : "Priority"}
                        </button>
                        <button className="sort-button" onClick={() => setSortAsc((asc) => !asc)}>
                            {sortAsc ? "Ascending" : "Descending"}
                        </button>
                    </div>
                }
            />
            <h1 className="heading">To-Watch List</h1>
            <div className="towatchlist-grid">
                {entries.map((entry) => (
                    <MovieCard key={entry.movie_id} movie_id={entry.movie_id} poster={entry.poster} title={entry.title} >
                        <div className="moviecard-extra-controls">
                            <label className="priority-label">
                                Priority:
                                <input type="number" min={1} max={10} value={entry.priority}
                                    onChange={(e) =>
                                        handlePriorityChange(entry.movie_id, Number(e.target.value))
                                    }
                                    className="priority-input"
                                />
                            </label>
                            <div className="moviecard-buttons-row">
                                <button className="remove-button" onClick={() => handleRemove(entry.movie_id)} >
                                    Remove
                                </button>
                                <button className="move-completed-button" onClick={() => handleMoveToCompleted(entry)} >
                                    Completed
                                </button>
                            </div>
                        </div>
                    </MovieCard>
                ))}
            </div>
        </>
    );
}
