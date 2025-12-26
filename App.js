import React, { useState } from "react";
import Register from "./Register";
import Login from "./Login";
import Teams from "./Teams";
import Admin from "./Admin";

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  return (
    <div style={{ padding: "20px" }}>
      <h1>Project Teammate Finder</h1>

      {!loggedIn ? (
        <>
          <Register />
          <hr />

          {/* Student Login */}
          <Login
            onLogin={() => {
              setLoggedIn(true);
              setIsAdmin(false);
            }}
          />

          <hr />

          {/* Admin Login Button (simple) */}
          <button
            onClick={() => {
              setLoggedIn(true);
              setIsAdmin(true);
            }}
          >
            Login as Admin
          </button>
        </>
      ) : (
        <>
          {isAdmin ? <Admin /> : <Teams />}

          <br />
          <button
            onClick={() => {
              setLoggedIn(false);
              setIsAdmin(false);
              localStorage.clear();
            }}
          >
            Logout
          </button>
        </>
      )}
    </div>
  );
}

export default App;
