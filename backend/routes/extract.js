const express = require('express');
const axios = require('axios');
const router = express.Router();

// Assuming you have a Contact model imported
const Contact = require('../models/Contact');

// Email and phone regex
const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const phoneRegex = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}/g;

router.post('/', async (req, res) => {
  const { url } = req.body;

  try {
    const response = await axios.get(url);
    const html = response.data;

    const emails = Array.from(new Set(html.match(emailRegex) || []));

    const matchedPhones = html.match(phoneRegex) || [];

    // Step 1: Filter numbers with at least 10 digits
    const filteredPhones = matchedPhones.filter(
      (phone) => phone.replace(/\D/g, '').length >= 10
    );

    // Step 2: Normalize and deduplicate
    const phones = Array.from(new Set(
      filteredPhones.map((phone) => phone.replace(/\D/g, ''))
    ));

    // Save to MongoDB
    await Contact.create({ url, emails, phones });

    res.json({ emails, phones });
  } catch (error) {
    console.error('❌ Extraction failed:', error.message);
    res.status(500).json({ message: 'Failed to fetch or parse the website.' });
  }
});

module.exports = router;
