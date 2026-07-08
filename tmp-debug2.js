const axios = require('axios');
const util = require('util');
(async () => {
  try {
    const res = await axios.get('http://localhost:3000/api/debug-lookup/192412341', { timeout: 20000 });
    console.log(JSON.stringify(res.data, null, 2));
  } catch (e) {
    console.error('ERR MESSAGE:', e.message);
    console.error('ERR ISAXIOS:', e.isAxiosError);
    console.error('ERR CODE:', e.code);
    if (e.response) {
      console.error('STATUS:', e.response.status);
      try { console.error('BODY:', JSON.stringify(e.response.data, null, 2)); } catch (_){ console.error('BODY RAW:', util.inspect(e.response.data)); }
    } else {
      console.error('NO RESPONSE');
    }
    console.error('FULL ERROR:', util.inspect(e, { depth: 4 }));
  }
})();
