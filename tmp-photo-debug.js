const axios = require('axios');
const fs = require('fs');
(async () => {
  try {
    const login = await axios.post('http://localhost:3001/api/login', { username: '20675', password: '20675' }, { headers: { 'Content-Type': 'application/json' }, timeout: 20000 });
    const token = login.data.token;
    const dbg = await axios.get('http://localhost:3001/api/debug-lookup/192412341', { headers: { Authorization: 'Bearer ' + token }, timeout: 20000 });
    const student = await axios.post('http://localhost:3001/api/student', { regNumber: '192412341' }, { headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, timeout: 20000 });
    const result = {
      token,
      debugLookup: dbg.data,
      studentResponse: student.data,
    };
    fs.writeFileSync('tmp-photo-debug-output.json', JSON.stringify(result, null, 2), 'utf8');
    console.log('wrote tmp-photo-debug-output.json');
    const urls = [
      'http://localhost:3001/api/photo/17762',
      'http://localhost:3001/api/proxy-photo?url=' + encodeURIComponent('https://arms.sse.saveetha.com/Handler/StudentPhoto.ashx?StudentId=17762'),
      'http://localhost:3001/api/proxy-photo?url=' + encodeURIComponent('https://arms.sse.saveetha.com/Handler/StudentPhoto.ashx?Id=17762')
    ];
    for (const u of urls) {
      try {
        const r = await axios.get(u, { headers: { Authorization: 'Bearer ' + token }, responseType: 'arraybuffer', validateStatus: s => true, timeout: 20000 });
        const body = r.data && r.data.length < 500 ? Buffer.from(r.data).toString('utf8') : undefined;
        const item = { url: u, status: r.status, ctype: r.headers['content-type'], len: r.data.length, body };
        fs.appendFileSync('tmp-photo-debug-output.json', '\n' + JSON.stringify(item, null, 2), 'utf8');
      } catch (e) {
        fs.appendFileSync('tmp-photo-debug-output.json', '\n' + JSON.stringify({ url: u, error: e.message }, null, 2), 'utf8');
      }
    }
  } catch (err) {
    fs.writeFileSync('tmp-photo-debug-output.json', JSON.stringify({ error: err.message, stack: err.stack, response: err.response ? err.response.data : undefined }, null, 2), 'utf8');
  }
})();
