import { useNavigate } from "react-router";
import type { ReactNode } from "react";
import "../styles/MovieCard.css";

interface MovieCardProps {
    movie_id: number;
    poster: string;
    title: string;
    children?: ReactNode;
}

export default function MovieCard({ movie_id, poster, title, children }: MovieCardProps)
{
    const navigate = useNavigate();

    /* Go to the top of the page when a new movie is clicked on. */
    const handleClick = () => {
        navigate(`/movie/${movie_id}`);
        window.scrollTo(0, 0);
    };

    return (
        <div className="movie-card" onClick={handleClick}>
            <img src={poster} alt={`Poster for movie ${movie_id}`} className="movie-card-poster" />
            <h2 className="movie-card-title">{title}</h2>
            {children && <div className="movie-card-extra" onClick={e => e.stopPropagation()}>{children}</div>}
        </div>
    );
}
