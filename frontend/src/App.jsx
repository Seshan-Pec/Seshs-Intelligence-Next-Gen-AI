import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./App.css";

const API_URL =
  "https://seshs-intelligence-backend.seshan-intelligence.workers.dev/api/chat";

function App() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const startNewChat = () => {
    setMessages([]);
    setMessage("");
    inputRef.current?.focus();
  };

  const sendMessage = async (e) => {
    e.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || loading) return;

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: trimmedMessage,
      },
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmedMessage,
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to get a response from the server.");
      }

      const data = await response.json();

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "No response received.",
        },
      ]);
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I'm sorry, something went wrong while processing your request. Please check the backend connection and try again.",
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const isChatStarted = messages.length > 0;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <h2>
            Sesh's Intelligence<sup>+</sup>
          </h2>
          <span>NEXT GEN AI</span>
        </div>

        <button
          className="new-chat-btn"
          onClick={startNewChat}
        >
          <span className="new-chat-icon">+</span>
          New Chat
        </button>

        <div className="sidebar-bottom">
          <p>Developed by R Seshan</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="top-header">
          <div className="workspace-label">
            AI Workspace
          </div>

          <div className="model-status">
            <span className="status-dot"></span>
            Gemini AI
          </div>
        </header>

        <div className="workspace">
          {!isChatStarted ? (
            <section className="welcome-section">
              <div className="welcome-mark">
                SI<sup>+</sup>
              </div>

              <h1>
                How can I help you today?
              </h1>

              <p>
                Your ideas. Your questions. One intelligent workspace.
              </p>

              <div className="prompt-announcement">
                <div className="prompt-announcement-label">
                  <span>✦</span>
                  ADVANCED PROMPT ENGINEERING
                </div>

                <h2>
                  Imagine It. Prompt It.
                </h2>

                <p>
                  Sesh's Intelligence⁺ specialises in creating detailed
                  image-generation prompts.
                </p>
              </div>
            </section>
          ) : (
            <section className="chat-messages">
              {messages.map((msg, index) => (
                <div
                  className={`message ${msg.role}`}
                  key={index}
                >
                  <div className="message-author">
                    {msg.role === "user"
                      ? "You"
                      : "Sesh's Intelligence⁺"}
                  </div>

                  <div className="message-content">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="message assistant">
                  <div className="message-author">
                    Sesh's Intelligence⁺
                  </div>

                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef}></div>
            </section>
          )}

          <section className="chat-area">
            <form
              className="chat-input-container"
              onSubmit={sendMessage}
            >
              <textarea
                ref={inputRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask anything..."
                rows={1}
                disabled={loading}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(e);
                  }
                }}
              />

              <button
                type="submit"
                className="send-button"
                disabled={!message.trim() || loading}
                aria-label="Send message"
              >
                ↑
              </button>
            </form>

            <p className="input-note">
              Sesh's Intelligence⁺ can make mistakes. Verify important information.
            </p>
          </section>
        </div>

        <footer className="footer">
          <p>
            Sesh's Intelligence⁺ · NEXT GEN AI
          </p>

          <p>
            Designed & Developed by R Seshan
          </p>

          <p>
            © 2026 Sesh's Intelligence⁺. All rights reserved.
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;