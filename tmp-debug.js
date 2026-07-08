const axios = require('axios');
(async () => {
  try {
    const res = await axios.get('http://localhost:3001/api/debug-lookup/192412341', { timeout: 20000 });
    console.log(JSON.stringify(res.data, null, 2).slice(0, 20000));
  } catch (e) {
    console.error('ERR', e.message);
    if (e.response) {
      console.error('STATUS', e.response.status);
      console.error(JSON.stringify(e.response.data, null, 2).slice(0, 20000));
    }
  }
})();
