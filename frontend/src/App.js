// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ContactExtractor from './components/ContactExtractor';
import MapScrapeNoAPI from './components/MapScrapeNoAPI';


function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/extractor" />} />
        <Route path="/extractor" element={<ContactExtractor />} />
        <Route path="/maps" element={<MapScrapeNoAPI />} />

      </Routes>
    </Router>
  );
}

export default App;
