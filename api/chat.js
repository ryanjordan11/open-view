const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: { message: 'Method not allowed.' } });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: { message: 'GROQ_API_KEY is not configured.' } });
    }

    const payload = req.body;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return res.status(400).json({ error: { message: 'Invalid Groq request payload.' } });
    }

    try {
        const groqPayload = { ...payload, stream: true };
        const groqResponse = await fetch(GROQ_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(groqPayload)
        });

        res.setHeader('Content-Type', groqResponse.headers.get('content-type') || 'text/event-stream');
        res.status(groqResponse.status);
        if (!groqResponse.ok || !groqResponse.body) {
            const responseBody = await groqResponse.text();
            return res.send(responseBody);
        }

        const reader = groqResponse.body.getReader();
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(Buffer.from(value));
        }
        return res.end();
    } catch (error) {
        console.error('Groq proxy failed:', error);
        return res.status(502).json({ error: { message: 'Unable to contact Groq.' } });
    }
};
