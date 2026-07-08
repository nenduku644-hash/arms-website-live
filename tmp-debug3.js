const axios = require('axios');
(async () => {
  try {
    const login = await axios.post('http://localhost:3000/api/login', { username: '20675', password: '20675' }, { timeout: 20000 });
    console.log('LOGIN', login.status, login.data);
    if (!login.data.success) return;
    const token = login.data.token;
    const lookup = await axios.get('http://localhost:3000/api/debug-lookup/192412341', { timeout: 20000, headers: { Authorization: 'Bearer ' + token } });
    console.log('LOOKUP', JSON.stringify(lookup.data, null, 2).slice(0, 20000));
    const student = await axios.post('http://localhost:3000/api/student', { regNumber: '192412341' }, { timeout: 20000, headers: { Authorization: 'Bearer ' + token } });
    console.log('STUDENT', JSON.stringify(student.data, null, 2).slice(0, 20000));
  } catch (e) {
    console.error('ERR', e.message);
    if (e.response) {
      console.error('STATUS', e.response.status);
      console.error('DATA', JSON.stringify(e.response.data, null, 2).slice(0, 20000));
    }
  }
})();
