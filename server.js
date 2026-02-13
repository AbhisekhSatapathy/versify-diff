import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(morgan('dev'));
app.use(cors());
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
}));
app.use(express.json({ limit: '10mb' }));

// Serve static files from React build
app.use(express.static(path.join(__dirname, 'dist')));

// ─── Proxy Endpoints ────────────────────────────────────────

async function proxyRequest(req, res) {
    try {
        const { url, headers = {} } = req.body;

        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'User-Agent': 'Versify-Diff/1.0',
                ...headers,
            },
        });

        const contentType = response.headers.get('content-type') || '';
        let data = null;
        let language = 'text';

        if (response.status === 204) {
            // No Content
            data = null;
        } else if (contentType.includes('application/json')) {
            try {
                data = await response.json();
                language = 'json';
            } catch {
                data = await response.text();
                language = 'text';
            }
        } else {
            data = await response.text();
            language = contentType.includes('xml') ? 'xml' : 'text';
        }

        const responseHeaders = {};
        response.headers.forEach((value, key) => {
            responseHeaders[key] = value;
        });

        res.json({
            status: response.status,
            statusText: response.statusText,
            ok: response.ok,
            data,
            language,
            headers: responseHeaders,
        });
    } catch (error) {
        console.error('Proxy error:', error.message);

        if (error.cause?.code === 'ENOTFOUND') {
            return res.status(404).json({
                status: 404,
                statusText: 'Not Found',
                ok: false,
                data: null,
                language: 'text',
                error: `DNS lookup failed: ${error.message}`,
            });
        }

        res.status(500).json({
            status: 500,
            statusText: 'Proxy Error',
            ok: false,
            data: null,
            language: 'text',
            error: error.message,
        });
    }
}

app.post('/api/proxy/reference', proxyRequest);
app.post('/api/proxy/compare', proxyRequest);

// ─── SPA Fallback ───────────────────────────────────────────

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// ─── Error Handling ─────────────────────────────────────────

app.use((err, req, res, next) => {
    console.error('Server error:', err.message);
    res.status(500).json({ error: 'Internal Server Error' });
});

// ─── Start Server ───────────────────────────────────────────

app.listen(PORT, () => {
    console.log(`✅ Versify-Diff server running on http://localhost:${PORT}`);
});
