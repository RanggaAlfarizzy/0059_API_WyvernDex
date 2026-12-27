const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./src/routes/authRoutes');
const seriesRoutes = require('./src/routes/seriesRoutes');
const monsterRoutes = require('./src/routes/monsterRoutes');
const loadoutRoutes = require('./src/routes/loadoutRoutes');
const huntLogRoutes = require('./src/routes/huntLogRoutes');
const userRoutes = require('./src/routes/userRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Route cek cepat di browser
app.get('/', (req, res) => {
    res.status(200).json({ message: 'WyvernDex REST API is running.' });
});

// Mount seluruh route dengan prefix /api/
app.use('/api/auth', authRoutes);
app.use('/api/series', seriesRoutes);
app.use('/api/monsters', monsterRoutes);
app.use('/api/loadouts', loadoutRoutes);
app.use('/api/hunt-logs', huntLogRoutes);
app.use('/api/users', userRoutes);

// Handler 404 jika endpoint tidak ditemukan
app.use((req, res) => {
    res.status(404).json({ message: `Endpoint ${req.originalUrl} tidak ditemukan.` });
});

app.listen(PORT, () => {
    console.log(`WyvernDex API running on http://localhost:${PORT}`);
});