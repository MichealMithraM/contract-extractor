const express = require('express');
const puppeteer = require('puppeteer');
const router = express.Router();

router.get('/scrape-maps', async (req, res) => {
  const { query } = req.query;
  if (!query) return res.status(400).json({ error: 'Missing query' });

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true, // Set to true for production, false for debugging
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-notifications',
        '--disable-features=IsolateOrigins,site-per-process'
      ]
    });

    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
    );

    await page.goto(`https://www.google.com/maps/search/${encodeURIComponent(query)}`, {
      waitUntil: 'networkidle2',
      timeout: 60000
    });

    await page.waitForSelector('.hfpxzc', { timeout: 30000 });

    // Scroll sidebar to load all results dynamically
    let previousHeight;
    while (true) {
      previousHeight = await page.evaluate(() => {
        const el = document.querySelector('.m6QErb.DxyBCb.kA9KIf.dS8AEf.ecceSd');
        return el ? el.scrollHeight : 0;
      });
      await page.evaluate(() => {
        const el = document.querySelector('.m6QErb.DxyBCb.kA9KIf.dS8AEf.ecceSd');
        if (el) el.scrollBy(0, el.scrollHeight); // Scroll to the very bottom
      });
      await new Promise(resolve => setTimeout(resolve, 3000)); // Wait for content to load

      let newHeight = await page.evaluate(() => {
        const el = document.querySelector('.m6QErb.DxyBCb.kA9KIf.dS8AEf.ecceSd');
        return el ? el.scrollHeight : 0;
      });

      // Break condition: if no new content loaded and scroll height hasn't changed
      if (newHeight === previousHeight && newHeight > 0) {
        break;
      }
      // Added a safety break to prevent infinite loops in case of unexpected behavior
      const currentCardsCount = await page.$$eval('.hfpxzc', cards => cards.length);
      if (currentCardsCount > 200) { // Safety break if too many results are loaded
          console.log("Reached safety break, assuming all relevant results loaded or max reached.");
          break;
      }
    }

    // Set headers for streaming data
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Transfer-Encoding': 'chunked',
      'Connection': 'keep-alive'
    });

    let cardElements = await page.$$('.hfpxzc');

    for (let i = 0; i < cardElements.length; i++) {
      try {
        const card = cardElements[i];
        if (!card) continue;

        await card.click();

        await page.waitForSelector('h1.DUwDvf', { timeout: 15000 });
        await page.waitForSelector('button[data-item-id="address"]', { timeout: 5000 }).catch(() => {});
        await page.waitForSelector('button[data-item-id^="phone"]', { timeout: 5000 }).catch(() => {});
        await page.waitForSelector('a[data-item-id="authority"]', { timeout: 5000 }).catch(() => {});
        await new Promise(res => setTimeout(res, 2000));

        await page.evaluate(() => {
          const detailPanel = document.querySelector('[jsaction*="pane.place.info"]');
          if (detailPanel) {
            detailPanel.scrollTop = detailPanel.scrollHeight;
          }
        });
        await new Promise(res => setTimeout(res, 1000));

        const data = await page.evaluate(() => {
          const name = document.querySelector('h1.DUwDvf')?.textContent?.trim() || 'No Name';
          const address = document.querySelector('button[data-item-id="address"]')?.textContent?.trim() || 'N/A';

          let phone = 'N/A';
          const phoneButton = document.querySelector('button[data-item-id^="phone"]');
          if (phoneButton) {
              phone = phoneButton.ariaLabel?.replace('Share phone number ', '').trim() || phoneButton.textContent?.trim() || 'N/A';
          }
          if (phone === 'N/A') {
              const phoneMatch = document.body.innerText.match(/(?:\+\d{1,3}[-\s]?)?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}/);
              if (phoneMatch) phone = phoneMatch[0].trim();
          }

          const website = document.querySelector('a[data-item-id="authority"]')?.href?.trim() || 'N/A';
          const mapLink = document.querySelector('meta[itemprop="url"]')?.content?.trim() || window.location.href;

          return {
            name,
            address,
            phone,
            website,
            mapLink
          };
        });

        // Send each scraped business immediately
        res.write(JSON.stringify(data) + '\n'); // Send as a JSON string followed by a newline

        await page.goBack({ waitUntil: 'networkidle2' });
        await page.waitForSelector('.hfpxzc', { timeout: 30000 });
        cardElements = await page.$$('.hfpxzc');

      } catch (err) {
        console.warn(`⚠️ Skipping item ${i + 1} due to error:`, err.message);
        try {
            await page.goBack({ waitUntil: 'networkidle2' });
            await page.waitForSelector('.hfpxzc', { timeout: 30000 });
            cardElements = await page.$$('.hfpxzc');
        } catch (backErr) {
            console.error("Failed to go back or re-select cards, exiting loop.", backErr.message);
            break;
        }
      }
    }

    res.end(); // End the response when all businesses are sent

  } catch (err) {
    console.error('❌ Scraping failed:', err.message);
    // Ensure the response is ended in case of an error during initial setup
    if (!res.headersSent) {
      res.status(500).json({ error: 'Scraping failed', details: err.message });
    } else {
      res.end(); // If headers already sent, just end the response
    }
  } finally {
    if (browser) {
      await browser.close();
    }
  }
});

module.exports = router;