document.addEventListener("DOMContentLoaded", async () => {
  const user = (await HB.ready) || { name: "Builder" };
  const currentUsername = user.name || "Builder";
  const userAvatar = HB.avatarFor(user);

  const chatStream = document.getElementById("chat-stream");
  const currentChatTitle = document.getElementById("current-chat-title");
  const currentChatDesc = document.getElementById("current-chat-desc");
  const currentChatIcon = document.getElementById("current-chat-icon");
  const messageInput = document.getElementById("message-input");
  const composerForm = document.getElementById("composer-form");

  const chatChannels = {
    neurotrace: {
      title: "NeuroTrace",
      desc: "3 members • HackOdisha 2026 Sprint",
      icon: "⚡",
      messages: [
        { sender: "Priya Patel", seed: "Priya", text: "Hey team! The vision diagnostic model training hit 94% accuracy.", time: "11:58 PM", outgoing: false },
        { sender: "Rohan Verma", seed: "Rohan", text: "The UI wireframes are done. Aarav, can we hook up the prediction API endpoint next?", time: "12:04 AM", outgoing: false }
      ]
    },
    chainvote: {
      title: "ChainVote",
      desc: "2 members • EthIndia 2026",
      icon: "🔗",
      messages: [
        { sender: "Neha Gupta", seed: "Neha", text: "Smart contract deployed to Sepolia testnet! Checking gas fees.", time: "Yesterday", outgoing: false }
      ]
    },
    priya: {
      title: "Priya Patel",
      desc: "ML / Python Engineer",
      icon: "🤖",
      messages: [
        { sender: "Priya Patel", seed: "Priya", text: "Sent the PyTorch weights link over Google Drive. Take a look when free!", time: "11:50 PM", outgoing: false }
      ]
    },
    rohan: {
      title: "Rohan Verma",
      desc: "UI/UX Designer",
      icon: "🎨",
      messages: [
        { sender: "Rohan Verma", seed: "Rohan", text: "Let's connect right after the hackathon judging round.", time: "Sep 20", outgoing: false }
      ]
    }
  };

  let activeChatKey = "neurotrace";

  function renderStream(key) {
    const data = chatChannels[key];
    if (!data) return;

    currentChatTitle.textContent = data.title;
    currentChatDesc.textContent = data.desc;
    currentChatIcon.textContent = data.icon;
    messageInput.placeholder = `Message #${data.title}...`;

    chatStream.replaceChildren();
    data.messages.forEach((msg) => appendBubble(msg.sender, msg.seed, msg.text, msg.time, msg.outgoing));
  }

  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Built with DOM nodes and textContent so a message like "<img onerror=...>"
  // is shown as text instead of being executed.
  function appendBubble(sender, seed, text, time, isOutgoing) {
    const group = createEl("div", `message-group ${isOutgoing ? "outgoing" : "incoming"}`);

    const avatar = createEl("img", "msg-avatar");
    avatar.src = isOutgoing
      ? userAvatar
      : `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(seed)}`;
    avatar.alt = sender;

    const author = createEl("div", "msg-author", `${sender} `);
    author.append(createEl("span", "msg-timestamp", time));

    const wrap = createEl("div", "msg-bubble-wrap");
    wrap.append(author, createEl("div", "msg-text", text));

    group.append(avatar, wrap);
    chatStream.appendChild(group);
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  document.querySelectorAll(".chat-item").forEach((item) => {
    item.addEventListener("click", () => {
      document.querySelectorAll(".chat-item").forEach((c) => c.classList.remove("active"));
      item.classList.add("active");
      activeChatKey = item.getAttribute("data-chat-id");
      renderStream(activeChatKey);
    });
  });

  composerForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    appendBubble(currentUsername, currentUsername, text, timeStr, true);

    chatChannels[activeChatKey]?.messages.push({
      sender: currentUsername,
      seed: currentUsername,
      text,
      time: timeStr,
      outgoing: true,
    });

    messageInput.value = "";
  });

  renderStream(activeChatKey);
});