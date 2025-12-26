import React, { useState } from "react";
import axios from "axios";

export default function Login({ onLogin }) {
  const [student_id, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const login = async () => {
    setError("");

    if (!student_id || !email) {
      setError("Please enter Student ID and Email");
      return;
    }

    try {
      const res = await axios.post("http://localhost:5000/login", {
        student_id,
        email,
      });

      // optional: store logged-in student
      localStorage.setItem("student", JSON.stringify(res.data.student));

      onLogin(); // switch to Teams page
    } catch (err) {
      setError("Invalid Student ID or Email");
    }
  };

  return (
    <div style={{ maxWidth: "300px" }}>
      <h2>Login</h2>

      <input
        type="text"
        placeholder="Student ID"
        value={student_id}
        onChange={(e) => setStudentId(e.target.value)}
      />

      <br />
      <br />

      <input
        type="email"
        placeholder="College Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <br />
      <br />

      <button onClick={login}>Login</button>

      {error && <p style={{ color: "red", marginTop: "10px" }}>{error}</p>}
    </div>
  );
}
