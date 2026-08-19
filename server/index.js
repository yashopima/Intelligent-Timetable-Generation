require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const Scheduler = require('./scheduler');
const User = require('./models/User');
const Config = require('./models/Config');

const app = express();
const PORT = process.env.PORT || 8000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-timetable-key'; 
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/timetable';

app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

const initUserConfig = async (userId) => {
  const existingConfig = await Config.findOne({ userId });
  if (!existingConfig) {
    await Config.create({ userId });
  }
};

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; 

  if (!token) return res.status(401).json({ message: 'Access denied. No token provided.' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired token.' });
    req.user = user;
    next();
  });
};

// --- AUTH ENDPOINTS ---

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await User.create({ name, email, passwordHash });
    await initUserConfig(newUser._id); 

    const token = jwt.sign({ id: newUser._id, name: newUser.name, email: newUser.email }, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({ 
      token, 
      user: { id: newUser._id, name: newUser.name, email: newUser.email } 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    const token = jwt.sign({ id: user._id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

    res.json({ 
      token, 
      user: { id: user._id, name: user.name, email: user.email } 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required.' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    user.name = name;
    await user.save();

    const token = jwt.sign({ id: user._id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '24h' });

    res.json({ token, user: { id: user._id, name: user.name, email: user.email }, message: 'Profile updated successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.put('/api/auth/password', authenticateToken, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ message: 'Old and new passwords are required.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const validPassword = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!validPassword) {
      return res.status(400).json({ message: 'Incorrect old password.' });
    }

    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    user.passwordHash = newPasswordHash;
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// --- PROTECTED TIMETABLE ENDPOINTS ---

app.get('/api/config', authenticateToken, async (req, res) => {
  try {
    let config = await Config.findOne({ userId: req.user.id });
    if (!config) {
      config = await Config.create({ userId: req.user.id });
    }
    res.json(config);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/config', authenticateToken, async (req, res) => {
  try {
    const updateData = req.body;
    let config = await Config.findOne({ userId: req.user.id });
    if (!config) {
      config = new Config({ userId: req.user.id, ...updateData });
    } else {
      Object.assign(config, updateData);
    }
    await config.save();
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/generate', async (req, res) => {
  try {
    const data = req.body.config;
    if (!data) return res.status(400).json({ success: false, message: 'Configuration data is required.' });

    const scheduler = new Scheduler(data);
    const result = scheduler.generate();

    if (result) {
      const historyEntry = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        department: data.department,
        timetable: result
      };
      
      let savedId = null;

      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];

      if (token) {
        try {
          const user = jwt.verify(token, JWT_SECRET);
          const config = await Config.findOne({ userId: user.id });
          if (config) {
            config.history.unshift(historyEntry);
            if (config.history.length > 5) config.history.pop();
            await config.save();
            savedId = historyEntry.id;
          }
        } catch (err) {
          // Invalid token, do not save
        }
      }

      res.json({ success: true, result, id: savedId });
    } else {
      res.status(400).json({ success: false, message: 'Could not generate a clash-free timetable. Try reducing constraints or adding more teachers/rooms.' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/history', authenticateToken, async (req, res) => {
  try {
    const config = await Config.findOne({ userId: req.user.id });
    if (!config) return res.json([]);
    res.json(config.history);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.get('/api/history/:id', authenticateToken, async (req, res) => {
  try {
    const config = await Config.findOne({ userId: req.user.id });
    if (!config) return res.status(404).json({ message: 'Timetable not found' });

    const timetable = config.history.find(h => h.id === req.params.id);
    if (timetable) {
      res.json(timetable);
    } else {
      res.status(404).json({ message: 'Timetable not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
