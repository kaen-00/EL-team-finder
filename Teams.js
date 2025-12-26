import React, { useEffect, useState } from "react";
import axios from "axios";
import CreateProject from "./CreateProject";

export default function Teams() {
  const [teams, setTeams] = useState([]);

  const student = JSON.parse(localStorage.getItem("student"));

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = () => {
    axios
      .get("http://localhost:5000/teams")
      .then((res) => setTeams(res.data))
      .catch((err) => console.error(err));
  };

  const joinTeam = (team_id) => {
    axios
      .post("http://localhost:5000/teams/join", {
        team_id,
        student_id: student.id,
      })
      .then(() => {
        alert("Joined team");
        fetchTeams(); // refresh without reload
      })
      .catch(() => alert("Unable to join team"));
  };

  return (
    <div>
      <h2>Available Teams</h2>

      {teams.map((team) => (
        <div
          key={team.team_id}
          style={{
            border: "1px solid #ccc",
            padding: "15px",
            marginBottom: "15px",
          }}
        >
          <h3>{team.project_title}</h3>
          <p>
            <b>Theme (SDG):</b> {team.theme}
          </p>

          <p>
            <b>Status:</b>{" "}
            <span style={{ color: team.valid ? "green" : "red" }}>
              {team.valid ? "VALID" : "INVALID"}
            </span>
          </p>

          {/* Members */}
          <p>
            <b>Members:</b>
          </p>
          <ul>
            {team.members.map((m, i) => (
              <li key={i}>
                {m.name} ({m.student_id})
              </li>
            ))}
          </ul>

          {/* Show constraint details ONLY if invalid */}
          {!team.valid && team.validityDetails && (
            <>
              <p>
                <b>Required composition:</b>
              </p>
              <ul>
                {team.validityDetails.map((d, i) => (
                  <li key={i}>
                    Dept {d.department_id}: {d.actual}/{d.required}
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Join button */}
          <button onClick={() => joinTeam(team.team_id)}>Join Team</button>
        </div>
      ))}
      <CreateProject onCreated={fetchTeams} />
    </div>
  );
}
