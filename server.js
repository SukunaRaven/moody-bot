import express from 'express';
import cors from 'cors';
import { callAssistant } from './chat.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

let chatHistory = [];
let totalTokensUsed = 0;

app.get('/api/chat', async (req, res) => {
    const { message } = req.query;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let responseTokenCount = 0;

    const fullResponse = await callAssistant(message, chatHistory, (token) => {
        responseTokenCount++;
        res.write(`data: ${JSON.stringify({ token })}\n\n`);
    });

    chatHistory.push({ role: 'user', content: message });
    chatHistory.push({ role: 'assistant', content: fullResponse });

    totalTokensUsed += (message.length / 4) + responseTokenCount;
    console.log(`--- Session Stats ---`);
    console.log(`Tokens in deze beurt (schatting): ~${Math.ceil(responseTokenCount)}`);
    console.log(`Totaal verbruik deze sessie: ~${Math.ceil(totalTokensUsed)} tokens`);
    console.log(`---------------------`);

    res.write('data: [DONE]\n\n');
    res.end();
});

app.listen(8000, () => console.log("Moody draait op http://localhost:8000"));