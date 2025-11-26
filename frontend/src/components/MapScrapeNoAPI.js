import React, { useState } from 'react';

const MapScrapeNoAPI = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // To display any errors

  const fetchData = async () => {
    if (!query) return;

    setLoading(true);
    setResults([]); // Clear previous results
    setError(null); // Clear previous errors

    try {
      const response = await fetch(`http://localhost:5000/api/scrape-maps?query=${encodeURIComponent(query)}`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Network response was not ok.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break; // Stream ended
        }

        buffer += decoder.decode(value, { stream: true }); // Decode the chunk and append to buffer

        // Process buffer for complete JSON objects separated by newlines
        const lines = buffer.split('\n');
        buffer = lines.pop(); // Keep the last (incomplete) line in the buffer

        for (const line of lines) {
          if (line.trim()) { // Ensure line is not empty
            try {
              const business = JSON.parse(line);
              setResults(prevResults => [...prevResults, business]); // Add new business to the list
            } catch (parseError) {
              console.warn("Failed to parse JSON chunk:", line, parseError);
              // This might happen if a chunk is split in the middle of a JSON object
              // In this simple newline-separated approach, it's less likely but possible
            }
          }
        }
      }

      // Process any remaining data in the buffer after the stream ends
      if (buffer.trim()) {
          try {
              const business = JSON.parse(buffer);
              setResults(prevResults => [...prevResults, business]);
          } catch (parseError) {
              console.warn("Failed to parse final JSON chunk:", buffer, parseError);
          }
      }

    } catch (err) {
      console.error('Scraping failed:', err);
      setError(err.message || 'Scraping failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white py-10 px-4">
      <div className="max-w-5xl mx-auto bg-white shadow-xl rounded-2xl p-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-center text-blue-700 mb-8">
          🗺️ Google Maps Scraper
        </h1>

        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-center mb-8">
          <input
            type="text"
            className="w-full sm:w-2/3 border border-gray-300 rounded-lg px-4 py-2 text-lg shadow focus:outline-blue-500"
            placeholder="e.g., schools in tuticorin"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            onClick={fetchData}
            disabled={loading || !query}
            className={`transition-all px-6 py-2 text-lg font-semibold rounded-lg shadow ${
              loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {loading ? 'Extracting...' : 'Scrape'}
          </button>
        </div>

        {/* Loading and Error States */}
        {loading && <p className="text-center text-blue-600 mb-4">Extracting results... please wait.</p>}
        {error && <p className="text-center text-red-600 mb-4">Error: {error}</p>}

        {/* Results */}
        <div className="max-h-[500px] overflow-y-auto space-y-6 pr-2">
          {results.length === 0 && !loading && !error && (
            <p className="text-center text-gray-500">No results yet. Try searching something.</p>
          )}

          {results.map((biz, i) => (
            <div
              key={i} // Using index as key is okay here because items are only added, not reordered/deleted
              className="bg-blue-50 border border-blue-100 rounded-xl p-5 shadow-md hover:shadow-lg transition-all"
            >
              <h3 className="text-xl sm:text-2xl font-bold text-blue-900">{biz.name || 'No Name'}</h3>
              <p className="mt-2 text-gray-700"><strong>📍 Address:</strong> {biz.address || 'N/A'}</p>
              <p className="text-gray-700"><strong>📞 Phone:</strong> {biz.phone || 'N/A'}</p>
              <p className="text-gray-700">
                <strong>🌐 Website:</strong>{' '}
                {biz.website && biz.website !== 'N/A' ? (
                  <a
                    href={biz.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline"
                  >
                    Visit
                  </a>
                ) : (
                  'N/A'
                )}
              </p>
              <p className="text-gray-700"><strong>🗺️ Google Maps:</strong>{' '}
                <a href={biz.mapLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">View</a>
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MapScrapeNoAPI;