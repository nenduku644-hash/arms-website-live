const axios = require('axios');
const https = require('https');
const cheerio = require('cheerio');
const httpsAgent = new https.Agent({ rejectUnauthorized: false });
const ARMS_BASE = 'https://arms.sse.saveetha.com';
const LOGIN_URL = ARMS_BASE + '/Login.aspx';
const FACULTY_ID = '20675';
const FACULTY_PASS = '20675';

function grabCookies(resp, jar) {
  const raw = resp.headers['set-cookie'];
  if (!raw) return jar;
  for (const c of raw) {
    const pair = c.split(';')[0];
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.substring(0, idx);
    const val = pair.substring(idx + 1);
    jar = jar.split('; ').filter(x => !x.startsWith(key + '=')).join('; ');
    if (jar) jar += '; ';
    jar += key + '=' + val;
  }
  return jar;
}

(async function() {
  const client = axios.create({ httpsAgent, maxRedirects: 5, timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8' } });
  let cookies = '';
  const loginPage = await client.get(LOGIN_URL);
  cookies = grabCookies(loginPage, cookies);
  const $login = cheerio.load(loginPage.data);
  const hidden = {};
  $login('input[type="hidden"]').each((_, el) => { const name = $login(el).attr('name'); if (name) hidden[name] = $login(el).attr('value') || ''; });
  hidden.txtusername = FACULTY_ID;
  hidden.txtpassword = FACULTY_PASS;
  hidden.btnlogin = 'Login';
  hidden['btnlogin.x'] = '0';
  hidden['btnlogin.y'] = '0';
  const loginResp = await client.post(LOGIN_URL, new URLSearchParams(hidden).toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies, Referer: LOGIN_URL, Origin: ARMS_BASE }, maxRedirects: 5, validateStatus: () => true });
  cookies = grabCookies(loginResp, cookies);
  const student360Url = ARMS_BASE + '/FacultyPortal/Student360View.aspx';
  const pageResp = await client.get(student360Url, { headers: { Cookie: cookies, Referer: LOGIN_URL }, validateStatus: () => true });
  cookies = grabCookies(pageResp, cookies);
  const html = String(pageResp.data);
  const patterns = [
    'StudentPhoto', 'ProfilePictureUrl', 'ProfilePicture', 'Photo', 'FileName', 'StudentId', 'hdnStudentId', 'ctl00$cphbody$hdnStudentId', 'Upload', 'Download', 'Image', 'Handler/Student.ashx', 'Handler/Administration.ashx', 'Handler/Datafile.ashx', 'Handler/Parents.ashx'
  ];
  console.log('STUDENT360 STATUS', pageResp.status);
  console.log('COOKIE', cookies);
  patterns.forEach(pattern => {
    const regex = new RegExp(pattern.replace(/[$^.*+?()[\]{}|]/g, '\\$&'), 'gi');
    const matches = html.match(regex);
    console.log(pattern + ':', matches ? matches.length : 0);
  });
  console.log('\nLINES containing key terms:');
  const lines = html.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/StudentPhoto|ProfilePictureUrl|ProfilePicture|StudentId|hdnStudentId|Handler\/Student\.ashx|Handler\/Administration\.ashx|Handler\/Datafile\.ashx|FileName|Upload|Download/i.test(line)) {
      console.log(i+1, line.trim().slice(0, 400));
    }
  }
})();
