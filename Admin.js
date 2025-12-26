import { useState } from "react";
import axios from "axios";

export default function Admin() {
  const [sdgId, setSdgId] = useState("");
  const [constraints, setConstraints] = useState([
    { department_id: "", required_count: "" },
  ]);

  const addDept = () => {
    setConstraints([...constraints, { department_id: "", required_count: "" }]);
  };

  const updateField = (index, field, value) => {
    const copy = [...constraints];
    copy[index][field] = value;
    setConstraints(copy);
  };

  const save = async () => {
    for (let c of constraints) {
      await axios.post("http://localhost:5000/admin/sdg-constraint", {
        sdg_id: sdgId,
        department_id: c.department_id,
        required_count: c.required_count,
      });
    }
    alert("Constraints saved");
  };

  return (
    <div>
      <h2>Admin – SDG Team Constraints</h2>

      <input
        placeholder="SDG ID"
        value={sdgId}
        onChange={(e) => setSdgId(e.target.value)}
      />

      <hr />

      {constraints.map((c, index) => (
        <div key={index}>
          <input
            placeholder="Department ID"
            value={c.department_id}
            onChange={(e) =>
              updateField(index, "department_id", e.target.value)
            }
          />
          <input
            placeholder="Required Count"
            value={c.required_count}
            onChange={(e) =>
              updateField(index, "required_count", e.target.value)
            }
          />
        </div>
      ))}

      <br />
      <button onClick={addDept}>Add Dept</button>
      <br />
      <br />
      <button onClick={save}>Save Constraints</button>
    </div>
  );
}
