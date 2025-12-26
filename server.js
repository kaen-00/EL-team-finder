const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database("./database.db", (err) => {
  if (err) console.error(err);
  else console.log("Connected to SQLite database");
});

db.serialize(() => {
  db.run(`
        CREATE TABLE IF NOT EXISTS departments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            department_id INTEGER,
            FOREIGN KEY (department_id) REFERENCES departments(id)
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS mentors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS themes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            mentor_id INTEGER,
            theme_id INTEGER,
            FOREIGN KEY (mentor_id) REFERENCES mentors(id),
            FOREIGN KEY (theme_id) REFERENCES themes(id)
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS teams (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER,
            FOREIGN KEY (project_id) REFERENCES projects(id)
        )
    `);

  db.run(`
        CREATE TABLE IF NOT EXISTS team_members (
            team_id INTEGER,
            student_id INTEGER,
            PRIMARY KEY (team_id, student_id),
            FOREIGN KEY (team_id) REFERENCES teams(id),
            FOREIGN KEY (student_id) REFERENCES students(id)
        )
    `);
});

// Register student
app.post("/register", (req, res) => {
  const { student_id, name, email, department_id } = req.body;

  if (!email.endsWith("@college.edu")) {
    return res.status(400).json({ error: "Use college email only" });
  }

  const query = `
        INSERT INTO students (student_id, name, email, department_id)
        VALUES (?, ?, ?, ?)
    `;

  db.run(query, [student_id, name, email, department_id], function (err) {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ message: "Registered successfully" });
  });
});

// Simple login
app.post("/login", (req, res) => {
  const { student_id, email } = req.body;

  db.get(
    "SELECT * FROM students WHERE student_id = ? AND email = ?",
    [student_id, email],
    (err, row) => {
      if (!row) return res.status(401).json({ error: "Invalid login" });
      res.json({ message: "Login successful", student: row });
    }
  );
});

// Join a team
app.post("/teams/join", (req, res) => {
  const { team_id, student_id } = req.body;

  // prevent duplicate join
  db.run(
    "INSERT OR IGNORE INTO team_members (team_id, student_id) VALUES (?, ?)",
    [team_id, student_id],
    function (err) {
      if (err) return res.status(500).json(err);
      res.json({ message: "Joined team" });
    }
  );
});

app.post("/admin/constraint", (req, res) => {
  const { project_id, department_id, required_count } = req.body;

  db.run(
    `INSERT INTO team_constraints (project_id, department_id, required_count)
         VALUES (?, ?, ?)`,
    [project_id, department_id, required_count],
    () => res.json({ message: "Constraint added" })
  );
});

app.post("/admin/sdg-constraint", (req, res) => {
  const { sdg_id, department_id, required_count } = req.body;

  db.run(
    `INSERT INTO sdg_constraints (sdg_id, department_id, required_count)
         VALUES (?, ?, ?)`,
    [sdg_id, department_id, required_count],
    () => res.json({ message: "Constraint added" })
  );
});

// Create project (student)
app.post("/projects/create", (req, res) => {
  let { title, theme_id, student_id } = req.body;

  if (!title || !student_id) {
    return res.status(400).json({ error: "Missing fields" });
  }

  // 🔑 Convert empty string to NULL
  if (!theme_id) {
    theme_id = null;
  }

  db.run(
    `INSERT INTO projects (title, theme_id, created_by)
         VALUES (?, ?, ?)`,
    [title, theme_id, student_id],
    function (err) {
      if (err) {
        console.error("CREATE PROJECT ERROR:", err.message);
        return res.status(500).json({ error: err.message });
      }

      const projectId = this.lastID;

      db.run(
        `INSERT INTO teams (project_id) VALUES (?)`,
        [projectId],
        function (err) {
          if (err) {
            console.error(err.message);
            return res.status(500).json({ error: err.message });
          }

          const teamId = this.lastID;

          db.run(
            `INSERT INTO team_members (team_id, student_id)
                         VALUES (?, ?)`,
            [teamId, student_id],
            () => res.json({ message: "Project created" })
          );
        }
      );
    }
  );
});

// List projects
app.get("/projects", (req, res) => {
  db.all(
    `SELECT projects.*, themes.name AS theme
         FROM projects
         LEFT JOIN themes ON projects.theme_id = themes.id`,
    [],
    (err, rows) => {
      res.json(rows);
    }
  );
});

// Get all teams with project + members
app.get("/teams", (req, res) => {
  const query = `
        SELECT 
            teams.id AS team_id,
            projects.title AS project_title,
            themes.name AS theme
        FROM teams
        JOIN projects ON teams.project_id = projects.id
        LEFT JOIN themes ON projects.theme_id = themes.id
    `;

  db.all(query, [], (err, teams) => {
    if (err) return res.status(500).json(err);

    let pending = teams.length;
    const result = [];

    teams.forEach((team) => {
      db.all(
        `SELECT students.name, students.student_id
                 FROM team_members
                 JOIN students ON team_members.student_id = students.id
                 WHERE team_members.team_id = ?`,
        [team.team_id],
        (err, members) => {
          checkTeamValidity(team.team_id, (err, validity) => {
            result.push({
              ...team,
              members,
              valid: validity ? validity.valid : true,
              validityDetails: validity ? validity.details : [],
            });

            pending--;
            if (pending === 0) res.json(result);
          });
        }
      );
    });
  });
});

app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});

function checkTeamValidity(team_id, callback) {
  // Count members per department
  const teamCountQuery = `
        SELECT 
            students.department_id,
            COUNT(*) as count
        FROM team_members
        JOIN students ON team_members.student_id = students.id
        WHERE team_members.team_id = ?
        GROUP BY students.department_id
    `;

  db.all(teamCountQuery, [team_id], (err, teamCounts) => {
    if (err) return callback(err);

    // Get SDG for the team
    db.get(
      `SELECT themes.id AS sdg_id
             FROM teams
             JOIN projects ON teams.project_id = projects.id
             JOIN themes ON projects.theme_id = themes.id
             WHERE teams.id = ?`,
      [team_id],
      (err, row) => {
        if (err || !row) {
          // No SDG → valid by default
          return callback(null, { valid: true, details: [] });
        }

        // Get constraints for SDG
        db.all(
          `SELECT * FROM sdg_constraints WHERE sdg_id = ?`,
          [row.sdg_id],
          (err, constraints) => {
            if (err) return callback(err);

            // 🔑 NO CONSTRAINTS → VALID
            if (constraints.length === 0) {
              return callback(null, { valid: true, details: [] });
            }

            let valid = true;
            let details = [];

            constraints.forEach((rule) => {
              const found = teamCounts.find(
                (c) => c.department_id === rule.department_id
              );

              const actual = found ? found.count : 0;

              if (actual !== rule.required_count) {
                valid = false;
              }

              details.push({
                department_id: rule.department_id,
                required: rule.required_count,
                actual,
              });
            });

            callback(null, { valid, details });
          }
        );
      }
    );
  });
}
