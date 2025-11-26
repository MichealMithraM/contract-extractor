const express = require('express');
const axios = require('axios');
const cors = require('cors');
const mongoose = require('mongoose');

// MongoDB connection string (local or Atlas)
// const MONGO_URI = 'mongodb://localhost:27017/contact_extractor'; // or use your Atlas URI
// const MONGO_URI = 'mongodb+srv://nathisha:nathisha@cluster0.cus5s.mongodb.net/contact_extractor?retryWrites=true&w=majority';
// mongodb+srv://mmichealmithra:p0qBufqrHLHieWIZ@cluster0.masrs0y.mongodb.net/?appName=Cluster0
const MONGO_URI = 'mongodb+srv://mmichealmithra:p0qBufqrHLHieWIZ@cluster0.masrs0y.mongodb.net/contact_extractor?retryWrites=true&w=majority&appName=Cluster0';

// Connect to MongoDB
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch((err) => {
  console.error('❌ MongoDB connection error:', err);
});

// Define the Contact model
const contactSchema = new mongoose.Schema({
  url: String,
  emails: [String],
  phones: [String],
  createdAt: { type: Date, default: Date.now }
});

const Contact = mongoose.model('Contact', contactSchema);

// Setup Express
const app = express();
// const PORT = 5000;
const PORT = process.env.PORT || 5000;


app.use(cors());
app.use(express.json());

// Route: Extract contacts from a given URL
app.post('/extract', async (req, res) => {
  const { url } = req.body;

  try {
    const response = await axios.get(url);
    const html = response.data;

    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const phoneRegex = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}/g;

const matchedPhones = html.match(phoneRegex) || [];

// Step 1: Filter numbers with at least 10 digits
const filteredPhones = matchedPhones.filter(
  (phone) => phone.replace(/\D/g, '').length >= 10
);

// Step 2: Normalize and deduplicate
const phones = Array.from(new Set(
  filteredPhones.map((phone) =>
    phone.replace(/\D/g, '') // remove all non-digit characters
  )
));


    const emails = Array.from(new Set(html.match(emailRegex) || []));
   
    // Save to MongoDB
    await Contact.create({ url, emails, phones });

    res.json({ emails, phones });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch or parse the website.' });
  }
});
const mapScraper = require('./routes/mapsScraper');
app.use('/api', mapScraper);

// Start server
// app.listen(PORT, () => {
//   console.log(`🚀 Server running on http://localhost:${PORT}`);
// });
app.listen(PORT, () => console.log(`🚀 Server running on ${PORT}`));


