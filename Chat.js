import React, { useEffect, useRef, useState } from "react";
import { db } from "../firebase";
import { ref, onValue, push, set, remove } from "firebase/database";

function Chat({ username }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [typingUsers, setTypingUsers] = useState({});
  const bottomRef = useRef();

  useEffect(() => {
    const msgRef = ref(db, "chat/messages");
    const typingRef = ref(db, "chat/typing");

    const unsubMessages = onValue(msgRef, (snap) => {
      const data = snap.val() || {};
      const sorted = Object.values(data).sort(
        (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
      );
      setMessages(sorted);
    });

    const unsubTyping = onValue(typingRef, (snap) => {
      setTypingUsers(snap.val() || {});
    });

    return () => {
      unsubMessages();
      unsubTyping();
      remove(ref(db, `chat/typing/${username}`));
    };
  }, [username]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!text.trim()) return;

    push(ref(db, "chat/messages"), {
      text: text.trim(),
      user: username,
      time: new Date().toLocaleTimeString(),
      createdAt: Date.now(),
    });

    setText("");
    remove(ref(db, `chat/typing/${username}`));
  };

  const handleTyping = (value) => {
    setText(value);

    if (value.trim()) {
      set(ref(db, `chat/typing/${username}`), true);
    } else {
      remove(ref(db, `chat/typing/${username}`));
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-box">
        {messages.map((m, i) => (
          <div key={i} className={`chat-message ${m.user === username ? "own" : ""}`}>
            <div className="chat-user">{m.user}</div>
            <div className="chat-text">{m.text}</div>
            <div className="chat-time">{m.time}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="typing">
        {Object.keys(typingUsers)
          .filter((u) => u !== username)
          .map((u) => (
            <span key={u}>{u} is typing... </span>
          ))}
      </div>

      <div className="chat-input">
        <input
          placeholder="Type a message..."
          value={text}
          onChange={(e) => handleTyping(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
        />
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  );
}

export default Chat;
