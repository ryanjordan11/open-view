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
        const groqResponse = await fetch(GROQ_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        const responseBody = await groqResponse.text();

        res.setHeader('Content-Type', 'application/json');
        return res.status(groqResponse.status).send(responseBody);
    } catch (error) {
        console.error('Groq proxy failed:', error);
        return res.status(502).json({ error: { message: 'Unable to contact Groq.' } });
    }
};
