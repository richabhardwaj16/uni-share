import React, { useEffect, useMemo, useState } from "react";
import { db } from "../firebase";
import { onValue, push, ref, update } from "firebase/database";

function ResourceList({ user, username }) {
  const [resources, setResources] = useState([]);
  const [logs, setLogs] = useState([]);
  const [tab, setTab] = useState("Available");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [department, setDepartment] = useState("");
  const [year, setYear] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const resRef = ref(db, "resources");
    const logRef = ref(db, "logs");

    const unsubResources = onValue(resRef, (snapshot) => {
      const data = snapshot.val() || {};
      setResources(
        Object.keys(data).map((id) => ({
          id,
          ...data[id],
        }))
      );
    });

    const unsubLogs = onValue(logRef, (snapshot) => {
      const data = snapshot.val() || {};
      setLogs(Object.values(data).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    });

    return () => {
      unsubResources();
      unsubLogs();
    };
  }, []);

  const addLog = (text) => {
    push(ref(db, "logs"), {
      text,
      time: new Date().toLocaleString(),
      createdAt: Date.now(),
    });
  };

  const getRequestEntries = (resource) => {
    const requestsMap = resource.requests || {};
    const fromMap = Object.entries(requestsMap).map(([uid, value]) => ({
      uid,
      name: value?.name || "Unknown user",
      createdAt: value?.createdAt || 0,
    }));

    if (fromMap.length > 0) {
      return fromMap.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    }

    if (resource.requestedBy) {
      return [
        {
          uid: resource.requestedBy,
          name: resource.requestedName || "Unknown user",
          createdAt: resource.requestedAt || 0,
        },
      ];
    }

    return [];
  };

  const requestResource = (resource) => {
    if (!resource.ownerId) {
      alert("This resource does not have an owner record, so requests are disabled.");
      return;
    }
    if (resource.ownerId === user) {
      alert("You cannot request your own resource.");
      return;
    }

    const alreadyRequested = getRequestEntries(resource).some((entry) => entry.uid === user);
    if (alreadyRequested) {
      alert("Your request is already pending.");
      return;
    }

    update(ref(db, `resources/${resource.id}`), {
      [`requests/${user}`]: {
        name: username,
        createdAt: Date.now(),
      },
      requestedBy: null,
      requestedName: null,
      requestedAt: null,
    });

    addLog(`${username} requested ${resource.name}`);
  };

  const withdrawRequest = (resource) => {
    const requestEntries = getRequestEntries(resource);
    const myRequest = requestEntries.find((entry) => entry.uid === user);

    if (!myRequest) {
      alert("You do not have a pending request for this resource.");
      return;
    }

    const payload = {
      [`requests/${user}`]: null,
    };

    if (resource.requestedBy === user) {
      payload.requestedBy = null;
      payload.requestedName = null;
      payload.requestedAt = null;
    }

    update(ref(db, `resources/${resource.id}`), payload);
    addLog(`${username} withdrew request for ${resource.name}`);
  };

  const acceptRequest = (resource, requesterId, requesterName) => {
    if (resource.ownerId !== user) {
      alert("Only the owner can accept requests.");
      return;
    }

    update(ref(db, `resources/${resource.id}`), {
      status: "Borrowed",
      borrowedBy: requesterId,
      borrowedName: requesterName,
      requests: null,
      requestedBy: null,
      requestedName: null,
      requestedAt: null,
    });

    addLog(`${username} accepted request for ${resource.name} by ${requesterName}`);
  };

  const rejectRequest = (resource, requesterId, requesterName) => {
    if (resource.ownerId !== user) {
      alert("Only the owner can reject requests.");
      return;
    }

    const payload = {
      [`requests/${requesterId}`]: null,
    };

    if (resource.requestedBy === requesterId) {
      payload.requestedBy = null;
      payload.requestedName = null;
      payload.requestedAt = null;
    }

    update(ref(db, `resources/${resource.id}`), payload);
    addLog(`${username} rejected request for ${resource.name} by ${requesterName}`);
  };

  const returnItem = (resource) => {
    if (resource.borrowedBy !== user) {
      alert("Only the borrower can return this resource.");
      return;
    }

    update(ref(db, `resources/${resource.id}`), {
      status: "Available",
      borrowedBy: null,
      borrowedName: null,
      requests: null,
      requestedBy: null,
      requestedName: null,
      requestedAt: null,
    });

    addLog(`${resource.name} returned by ${username}`);
  };

  const filteredResources = useMemo(
    () =>
      resources
        .filter((resource) => resource.status === tab)
        .filter((resource) => (resource.name || "").toLowerCase().includes(search.toLowerCase()))
        .filter((resource) => (category ? resource.category === category : true))
        .filter((resource) => (department ? resource.department === department : true))
        .filter((resource) => (year ? resource.year === year : true)),
    [resources, tab, search, category, department, year]
  );

  return (
    <div className="card">
      <h2>Resources</h2>

      <div className="row">
        {["Available", "Borrowed", "Activity"].map((itemTab) => (
          <button
            type="button"
            key={itemTab}
            className={`option ${tab === itemTab ? "active" : ""}`}
            onClick={() => setTab(itemTab)}
          >
            {itemTab}
          </button>
        ))}
      </div>

      {tab === "Activity" && (
        <div className="section-gap">
          <h3>Activity Log</h3>
          {logs.length === 0 && <p className="muted">No activity yet.</p>}
          {logs.map((log, index) => (
            <div key={index} className="activity-item">
              <div>{log.text}</div>
              <div className="muted small">{log.time}</div>
            </div>
          ))}
        </div>
      )}

      {tab !== "Activity" && (
        <>
          <input
            placeholder="Search resource..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="section-gap"
          />

          <button className="btn-secondary" onClick={() => setShowFilters(!showFilters)}>
            {showFilters ? "Hide Filters" : "Show Filters"}
          </button>

          {showFilters && (
            <div className="filter-panel">
              <h4>Category</h4>
              <div className="row">
                {["Notes", "Book", "Equipment"].map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`option ${category === item ? "active" : ""}`}
                    onClick={() => setCategory(category === item ? "" : item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <h4>Department</h4>
              <div className="row">
                {["CSE", "ECE", "ME", "Civil"].map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`option ${department === item ? "active" : ""}`}
                    onClick={() => setDepartment(department === item ? "" : item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <h4>Year</h4>
              <div className="row">
                {["1st", "2nd", "3rd", "4th"].map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`option ${year === item ? "active" : ""}`}
                    onClick={() => setYear(year === item ? "" : item)}
                  >
                    {item} Year
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredResources.length === 0 && <p className="muted section-gap">No resources match your filters.</p>}

          {filteredResources.map((resource) => {
            const requestEntries = getRequestEntries(resource);
            const myRequestPending = requestEntries.some((entry) => entry.uid === user);

            return (
              <div key={resource.id} className="resource-card">
                <h4>{resource.name}</h4>
                <p className="muted">
                  {resource.category} | {resource.department} | {resource.year}
                </p>
                <p className="muted small">Shared by: {resource.ownerName || "Unknown owner"}</p>

                {tab === "Available" && (
                  <>
                    {resource.ownerId === user && requestEntries.length === 0 && (
                      <p className="muted">No pending requests yet.</p>
                    )}

                    {resource.ownerId === user && requestEntries.length > 0 && (
                      <>
                        <p>
                          Pending requests: <b>{requestEntries.length}</b>
                        </p>
                        {requestEntries.map((entry) => (
                          <div key={entry.uid} className="activity-item">
                            <p>
                              <b>{entry.name}</b> requested this resource.
                            </p>
                            <div className="row">
                              <button onClick={() => acceptRequest(resource, entry.uid, entry.name)}>Accept</button>
                              <button
                                className="btn-secondary"
                                onClick={() => rejectRequest(resource, entry.uid, entry.name)}
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                      </>
                    )}

                    {resource.ownerId !== user && !resource.ownerId && (
                      <p className="muted">Owner details are missing for this older item.</p>
                    )}

                    {resource.ownerId !== user && resource.ownerId && !myRequestPending && (
                      <button onClick={() => requestResource(resource)}>Request Resource</button>
                    )}

                    {resource.ownerId !== user && myRequestPending && (
                      <div className="row">
                        <p className="muted">Your request is pending approval.</p>
                        <button className="btn-secondary" onClick={() => withdrawRequest(resource)}>
                          Withdraw Request
                        </button>
                      </div>
                    )}
                  </>
                )}

                {tab === "Borrowed" && (
                  <>
                    <p>
                      Borrowed by <b>{resource.borrowedName}</b>
                    </p>
                    {resource.borrowedBy === user && (
                      <button className="btn-secondary" onClick={() => returnItem(resource)}>
                        Return
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

export default ResourceList;
