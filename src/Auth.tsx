import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

/* Store the API key in an interface (Why do these always feel like types instead?) */
interface AuthContextType {
    apiKey: string | null;
    setApiKey: (key: string | null) => void;
}

/* Create a context of type `AuthContextType' up above. */
const AuthContext = createContext<AuthContextType | null>(null);

/* Wrapper for providing an auth context to the rest of the application. */
export const AuthProvider = ({ children }: { children: ReactNode }) => {
    /* Use `useState' for providing the actual mechanism which the AuthContextType interface calls. */
    const [apiKey, setApiKey] = useState<string | null>(null);

    return (  /* And pass it down. */
        <AuthContext.Provider value={{ apiKey, setApiKey }}>
            {children}
        </AuthContext.Provider>
    );
};

/* Convenience function for accessing the aforementioned global auth context. */
export const useAuth = () => {
    const context = useContext(AuthContext);

    /* Wet the bed if we haven't wrapped the router provider (the global dispatcher) within an auth context. */
    if (!context)
        throw new Error("useAuth() can only be used within an AuthProvider!");

    return context;
};