import React, { useState } from "react";
import axios from "axios";

export default function Register() {
  const [form, setForm] = useState({
    student_id: "",
    name: "",
    email: "",
    department_id: "",
  });

  const submit = async () => {
    try {
      await axios.post("http://localhost:5000/register", form);
      alert("Registered!");
    } catch (e) {
      alert(e.response.data.error);
    }
  };

  return (
    <>
      <h2>Register</h2>
      <input
        placeholder="Student ID"
        onChange={(e) => setForm({ ...form, student_id: e.target.value })}
      />
      <input
        placeholder="Name"
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />
      <input
        placeholder="College Email"
        onChange={(e) => setForm({ ...form, email: e.target.value })}
      />
      <input
        placeholder="Department ID"
        onChange={(e) => setForm({ ...form, department_id: e.target.value })}
      />
      <button onClick={submit}>Register</button>
    </>
  );
}
