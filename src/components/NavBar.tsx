import { Link } from "react-router";
import { useState } from "react";
import type { ChangeEvent } from "react";
import "../styles/NavBar.css";

interface NavBarProps {
    onSearch?: (term: string) => void;
    extraControls?: React.ReactNode;
}

/* The optional onSearch routine is later abused to provide dynamic searching. */
function Search({ onSearch }: { onSearch?: (term: string) => void })
{
    const [value, setValue] = useState("");

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const newVal = e.target.value;
        setValue(newVal);
        if (onSearch)
            onSearch(newVal);
    };

    return (
        <input type="text" placeholder="Search..." value={value} onChange={handleChange} className="navbar-search" />
    );
}

export default function NavBar({ onSearch, extraControls }: NavBarProps)
{
    return (
        <nav className="navbar">
            <div className="navbar-links">
                <Link to="/" className="navbar-link">Home</Link>
                <Link to="/towatchlist" className="navbar-link">To-Watch List</Link>
                <Link to="/completedwatchlist" className="navbar-link">Completed Movies</Link>
            </div>
            <div className="navbar-controls">
                {extraControls}
                <Search onSearch={onSearch} />
            </div>
        </nav>
    );
}
