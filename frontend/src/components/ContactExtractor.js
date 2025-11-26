// src/components/ContactExtractor.js
import React, { useState } from 'react';
import axios from 'axios';

const ContactExtractor = () => {
  const [url, setUrl] = useState('');
  const [contacts, setContacts] = useState({ emails: [], phones: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const extractContacts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.post('http://localhost:5000/extract', { url });
      setContacts(response.data);
    } catch (err) {
      setError('❌ Failed to extract contacts. Check the URL or server.');
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="min-h-screen bg-gradient-to-br from-green-100 via-green-200 to-green-300 flex items-center justify-center p-4">
 <div className="w-full max-w-4xl bg-white shadow-xl rounded-xl p-8">
        <h1 className="text-3xl font-bold mb-6 text-center text-blue-700">
          🌐 Website Contact Extractor
        </h1>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <input
            type="text"
            className="flex-1 px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            placeholder="Enter website URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button
            onClick={extractContacts}
            disabled={loading || !url}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Extracting...' : 'Extract'}
          </button>
        </div>

        {error && <p className="text-red-500 mb-4 text-center">{error}</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <div className="bg-gray-50 p-4 rounded shadow-inner">
            <h2 className="text-xl font-semibold text-green-700 mb-3">📧 Emails Found</h2>
            {contacts.emails.length ? (
              <ul className="list-disc list-inside">
                {contacts.emails.map((email, i) => <li key={i}>{email}</li>)}
              </ul>
            ) : <p className="italic text-gray-500">No emails found</p>}
          </div>

          <div className="bg-gray-50 p-4 rounded shadow-inner">
            <h2 className="text-xl font-semibold text-green-700 mb-3">📞 Phone Numbers Found</h2>
            {contacts.phones.length ? (
              <ul className="list-disc list-inside">
                {contacts.phones.map((phone, i) => <li key={i}>{phone}</li>)}
              </ul>
            ) : <p className="italic text-gray-500">No phone numbers found</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactExtractor;
