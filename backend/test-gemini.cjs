const https = require('https');

console.log('Starting request...');

const data = JSON.stringify({
  contents: [{ parts: [{ text: "Explain how AI works in a few words" }] }]
});

const options = {
  hostname: 'generativelanguage.googleapis.com',
  path: '/v1beta/models/gemini-flash-latest:generateContent',
  method: 'POST',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
    'X-goog-api-key': 'AIzaSyCahcUtANYNY19mn2NAgDh6bQUHARoq8mc',
    'Content-Length': data.length
  }
};

const req = https.request(options, (res) => {
  console.log('Got response! STATUS:', res.statusCode);
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => console.log('BODY:', body));
});

req.on('timeout', () => {
  console.log('REQUEST TIMED OUT after 8 seconds');
  req.destroy();
});

req.on('error', (e) => console.error('REQUEST ERROR:', e.message));

req.write(data);
req.end();

console.log('Request sent, waiting for response...');