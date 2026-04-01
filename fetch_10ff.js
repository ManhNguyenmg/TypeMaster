const https = require('https');

https.get('https://10fastfingers.com/typing-test/vietnamese', (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    const wordsMatch = data.match(/<div id="words".*?<\/div>/s);
    const inputMatch = data.match(/<input.*?id="inputfield".*?>/s);
    console.log("WORDS CONTAINER:", wordsMatch ? wordsMatch[0].substring(0, 500) + '...' : 'Not found');
    console.log("INPUT FIELD:", inputMatch ? inputMatch[0] : 'Not found');
  });
}).on('error', (err) => {
  console.log('Error: ' + err.message);
});
