const axios = require('axios');
const https = require('https');
const cheerio = require('cheerio');

const ARMS_BASE = 'https://arms.sse.saveetha.com';
const LOGIN_URL = ARMS_BASE + '/Login.aspx';
const USER = '20675';
const PASS = '20675';
const SID = '17762';

const httpsAgent = new https.Agent({ rejectUnauthorized: false });
const client = axios.create({ httpsAgent, maxRedirects: 5, timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' } });

function grabCookies(resp, jar) {
  const raw = resp.headers['set-cookie'];
  if (!raw) return jar;
  for (const c of raw) {
    const p = c.split(';')[0];
    const idx = p.indexOf('=');
    if (idx === -1) continue;
    const k = p.substring(0, idx);
    const v = p.substring(idx + 1);
    jar = jar.split('; ').filter(x => !x.startsWith(k + '=')).join('; ');
    if (jar) jar += '; ';
    jar += k + '=' + v;
  }
  return jar;
}

(async () => {
  try {
    let cookies = '';
    const loginPage = await client.get(LOGIN_URL);
    cookies = grabCookies(loginPage, cookies);

    const $ = cheerio.load(loginPage.data);
    const post = {};
    $('input[type=hidden]').each((_, e) => {
      const n = $(e).attr('name');
      if (n) post[n] = $(e).attr('value') || '';
    });
    const userField = $('input[type=text]').first().attr('name');
    const passField = $('input[type=password]').first().attr('name');
    post[userField] = USER;
    post[passField] = PASS;
    const submit = $('input[type=submit], button[type=submit]').first();
    const submitName = submit.attr('name');
    if (submitName) post[submitName] = submit.attr('value') || '';

    const res = await client.post(LOGIN_URL, new URLSearchParams(post).toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: cookies,
        Referer: LOGIN_URL,
        Origin: ARMS_BASE
      },
      maxRedirects: 5,
      validateStatus: () => true
    });
    cookies = grabCookies(res, cookies);
    console.log('LOGIN', res.status, 'cookies:', cookies.split(';').slice(0, 5).join('; '));

    const endpoints = [
      { name: 'GETATTENDANCE', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETATTENDANCE&StudentId=' + SID },
      { name: 'STUATTSUMMARY', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETSTUDENTATTENDANCESUMMARY&StudentId=' + SID },
      { name: 'STUATTDETAILS', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETSTUDENTATTENDANCEDETAILS&StudentId=' + SID },
      { name: 'COURSEWISE', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETATTENDANCECOURSEWISE&StudentId=' + SID },
      { name: 'STUPERSENT', url: '/Handler/Administration.ashx?Page=CourseDateByProgramStuDean&Mode=ATTENDANCESTUPERSENT&SId=' + SID + '&Id=0' },
      { name: 'PGMPERSENT', url: '/Handler/Administration.ashx?Page=CourseDateByProgramStuDean&Mode=ATTENDANCEPGMPERSENT&Id=0&Sid=' + SID }
    ];

    for (const ep of endpoints) {
      const r = await client.get(ARMS_BASE + ep.url, { headers: { Cookie: cookies, Referer: LOGIN_URL }, validateStatus: () => true, responseType: 'text' });
      console.log('\n---', ep.name, 'GET', r.status, r.headers['content-type']);
      console.log(r.data.slice(0, 1000).replace(/\n/g, '\\n'));
    }

  } catch (err) {
    console.error(err.stack || err);
  }
})();
