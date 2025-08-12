import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../Auth";
import type { FormEvent } from "react";
import "../styles/Login.css";

export default function Login()
{
    const [username, setusername] = useState("");
    const [password, setpassword] = useState("");
    const [error, setError] = useState("");
    const { setApiKey } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");

        /* Try getting the user's API key. */
        try {
            const res = await fetch("https://loki.trentu.ca/~paulolteanu/3430/assn/assn2-cmpwi/api/users/session", {
                method: "POST",
                body: JSON.stringify({
                    username: username,
                    password: password,
                }),
            });

            if (!res.ok)
                throw new Error("Invalid credentials!");

            const data = await res.json();
            setApiKey(data.api_key);
            navigate("/");
        } catch (err) {
            setError("Login failed. Please check your credentials!");
        }
    };

    return (
        <form className="login-form" onSubmit={handleSubmit}>
            <h2>Login</h2>
            <input type="text" placeholder="Username" value={username} onChange={(e) => setusername(e.target.value)} required />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setpassword(e.target.value)} required />

            <button type="submit">Go!</button>
            {error && <p style={{ color: "red" }}>{error}</p>}
        </form>
    );
}
