const axios = require('axios');
const fs = require('fs');
(async () => {
  try {
    const login = await axios.post('http://localhost:3001/api/login', { username: '20675', password: '20675' }, { headers: { 'Content-Type': 'application/json' }, timeout: 20000 });
    const token = login.data.token;
    console.log('token=', token);
    const student = await axios.post('http://localhost:3001/api/student', { regNumber: '192412341' }, {
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      timeout: 20000
    });
    console.log('photoUrl=', student.data.data.photoUrl);
    const url = 'http://localhost:3001' + student.data.data.photoUrl;
    const r = await axios.get(url, {
      headers: { Authorization: 'Bearer ' + token },
      responseType: 'arraybuffer',
      validateStatus: () => true,
      timeout: 20000
    });
    console.log('status=', r.status, 'ctype=', r.headers['content-type'], 'len=', r.data.length);
    if (r.data && r.data.length < 1000) {
      console.log('body=', Buffer.from(r.data).toString('utf8'));
    }
    fs.writeFileSync('tmp-photo-output.bin', Buffer.from(r.data));
    console.log('saved tmp-photo-output.bin');
  } catch (err) {
    console.error('ERR', err.message);
    if (err.response) console.error('RESP', err.response.status, err.response.data);
  }
})();
