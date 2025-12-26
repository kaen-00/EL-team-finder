import React, { useState } from "react";
import axios from "axios";

export default function CreateProject({ onCreated }) {
  const [title, setTitle] = useState("");
  const [themeId, setThemeId] = useState("");

  const student = JSON.parse(localStorage.getItem("student"));

  const createProject = async () => {
    if (!title) {
      alert("Enter project title");
      return;
    }

    try {
      await axios.post("http://localhost:5000/projects/create", {
        title,
        theme_id: themeId ? Number(themeId) : null,
        student_id: student.id,
      });

      alert("Project created");
      setTitle("");
      setThemeId("");
      onCreated(); // refresh teams list
    } catch {
      alert("Error creating project");
    }
  };

  return (
    <div style={{ marginBottom: "20px" }}>
      <h2>Create Project</h2>

      <input
        placeholder="Project Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <br />
      <br />

      <input
        placeholder="SDG ID (optional)"
        value={themeId}
        onChange={(e) => setThemeId(e.target.value)}
      />

      <br />
      <br />

      <button onClick={createProject}>Create</button>
    </div>
  );
}
