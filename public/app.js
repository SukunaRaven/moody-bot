const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const messagesDiv = document.getElementById('messages');
const btn = document.getElementById('send-btn');

function addBubble(sender) {
    const div = document.createElement('div');
    div.classList.add('bubble', sender);
    const contentDiv = document.createElement('div');
    contentDiv.classList.add('content');
    div.appendChild(contentDiv);
    messagesDiv.appendChild(div);
    return contentDiv;
}

form.onsubmit = async (e) => {
    e.preventDefault();
    const message = input.value;
    if (!message) return;

    const userBubble = addBubble('user');
    userBubble.innerText = message;

    input.value = '';
    btn.disabled = true;

    const botBubble = addBubble('bot');
    let fullText = "";

    const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: message })
    });
    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
            if (line.startsWith('data: ') && line !== 'data: [DONE]') {
                const data = JSON.parse(line.substring(6));
                fullText += data.token;
                botBubble.innerHTML = marked.parse(fullText);
                messagesDiv.scrollTop = messagesDiv.scrollHeight;
            }
        }
    }

    btn.disabled = false;
};