import React, { useState } from "react";
import { db } from "../firebase";
import { ref, push } from "firebase/database";

function AddResource({ user, username }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [department, setDepartment] = useState("");
  const [year, setYear] = useState("");

  const addResource = async () => {
    if (!name.trim() || !category || !department || !year) {
      alert("Please fill all fields");
      return;
    }

    await push(ref(db, "resources"), {
      name: name.trim(),
      category,
      department,
      year,
      status: "Available",
      ownerId: user,
      ownerName: username,
      createdAt: Date.now(),
    });

    setName("");
    setCategory("");
    setDepartment("");
    setYear("");
  };

  return (
    <div className="card">
      <h2>Add Resource</h2>
      <p className="muted">Share study materials and tools with the campus community.</p>

      <input
        placeholder="Resource name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <h4>Category</h4>
      <div className="row">
        {["Notes", "Book", "Equipment"].map((c) => (
          <button
            type="button"
            key={c}
            className={`option ${category === c ? "active" : ""}`}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <h4>Department</h4>
      <div className="row">
        {["CSE", "ECE", "ME", "Civil"].map((d) => (
          <button
            type="button"
            key={d}
            className={`option ${department === d ? "active" : ""}`}
            onClick={() => setDepartment(d)}
          >
            {d}
          </button>
        ))}
      </div>

      <h4>Year</h4>
      <div className="row">
        {["1st", "2nd", "3rd", "4th"].map((y) => (
          <button
            type="button"
            key={y}
            className={`option ${year === y ? "active" : ""}`}
            onClick={() => setYear(y)}
          >
            {y} Year
          </button>
        ))}
      </div>

      <button onClick={addResource}>Add Resource</button>
    </div>
  );
}

export default AddResource;
