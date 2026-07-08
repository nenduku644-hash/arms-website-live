const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');

const ARMS_BASE = 'https://arms.sse.saveetha.com';
const LOGIN_URL = ARMS_BASE + '/Login.aspx';
const FACULTY_ID = '20675';
const FACULTY_PASS = '20675';
const REG = '192412341';
const STUDENT_ID = '17762';

const agent = new https.Agent({ rejectUnauthorized: false });
const client = axios.create({ httpsAgent: agent, maxRedirects: 5, timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8' } });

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

function getHiddenFields(html) {
  const $ = cheerio.load(html);
  const h = {};
  $('input[type="hidden"]').each((_, el) => {
    const name = $(el).attr('name');
    if (name) h[name] = $(el).attr('value') || '';
  });
  return h;
}

function safeStr(value, limit=500) {
  if (typeof value === 'string') return value.slice(0, limit).replace(/\s+/g, ' ');
  return JSON.stringify(value).slice(0, limit);
}

async function main() {
  let cookies = '';
  const loginPage = await client.get(LOGIN_URL);
  cookies = grabCookies(loginPage, cookies);
  const hidden = getHiddenFields(loginPage.data);
  console.log('hidden fields', Object.keys(hidden));
  const form = { ...hidden, txtusername: FACULTY_ID, txtpassword: FACULTY_PASS, btnlogin: 'Login', 'btnlogin.x': '0', 'btnlogin.y': '0' };
  const loginResp = await client.post(LOGIN_URL, new URLSearchParams(form).toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies, Referer: LOGIN_URL, Origin: ARMS_BASE },
    maxRedirects: 5,
    validateStatus: () => true
  });
  cookies = grabCookies(loginResp, cookies);
  console.log('login status', loginResp.status);
  const loginBody = String(loginResp.data);
  console.log('login title', cheerio.load(loginBody)('title').text());
  console.log('login body snippet', safeStr(loginBody, 400));
  const student360Url = ARMS_BASE + '/FacultyPortal/Student360View.aspx';
  const s360 = await client.get(student360Url, { headers: { Cookie: cookies, Referer: LOGIN_URL }, validateStatus: () => true });
  cookies = grabCookies(s360, cookies);
  console.log('student360 status', s360.status);
  console.log('student360 title', cheerio.load(String(s360.data))('title').text());
  console.log('student360 snippet', safeStr(String(s360.data), 400));
  const $ = cheerio.load(String(s360.data));
  const images = [];
  $('img').each((_, el) => { const src = $(el).attr('src') || $(el).attr('data-src') || $(el).attr('data-original') || ''; if (src) images.push(src); });
  console.log('images', images);
  const match = String(s360.data).match(/\b(?:StudentPhoto|Photo|Handler|Upload|Student360View|ProfilePicture|Image)[^"'\s>]*\.(?:ashx|aspx|jpg|jpeg|png|gif|bmp|webp)/gi);
  console.log('matches', match);
  const endpoints = [
    '/Handler/Administration.ashx?Page=PrincDashInstitute&Mode=StudentDetailsById&Id=' + STUDENT_ID,
    '/Handler/Parents.ashx?Page=StudentDetails&Mode=StudentDetails&StudentId=' + STUDENT_ID,
    '/Handler/Student.ashx?Page=StudentView&Mode=StudentDetails&Id=' + STUDENT_ID,
    '/Handler/Student.ashx?Page=StudentView&Mode=StudentDetails&StudentId=' + STUDENT_ID,
    '/Handler/Student.ashx?Page=StudentView&Mode=GETPROFILE&Id=' + STUDENT_ID,
    '/Handler/Administration.ashx?Page=StudentView&Mode=GETSTUDENTDETAILS&Id=' + STUDENT_ID,
  ];
  for (const endpoint of endpoints) {
    const url = ARMS_BASE + endpoint;
    console.log('fetching', endpoint);
    const res = await client.get(url, { headers: { Cookie: cookies, Referer: student360Url }, validateStatus: () => true });
    console.log(' status', res.status, 'ctype', res.headers['content-type']);
    let data = res.data;
    if (typeof data === 'string') {
      const text = safeStr(data, 1000);
      console.log(' raw text', text);
      try {
        const json = JSON.parse(data);
        console.log(' json keys', Object.keys(json));
        if (json.Table) console.log(' first row', json.Table[0]);
      } catch {};
    } else {
      console.log(' buffer len', data.length);
    }
  }
  const photoUrls = [
    '/Handler/StudentPhoto.ashx?StudentId=' + STUDENT_ID,
    '/Handler/StudentPhoto.ashx?Id=' + STUDENT_ID,
    '/Handler/Photo.ashx?StudentId=' + STUDENT_ID,
    '/Handler/Student.ashx?Page=StudentPhoto&Mode=GETPHOTO&Id=' + STUDENT_ID,
    '/Handler/Datafile.ashx?Page=StudentPhoto&Mode=GETPHOTO&Id=' + STUDENT_ID,
    '/Handler/Datafile.ashx?Page=FileDownload&Mode=GETFILE&FileName=stu' + STUDENT_ID + '.jpg',
  ];
  for (const u of photoUrls) {
    const url = ARMS_BASE + u;
    const res = await client.get(url, { headers: { Cookie: cookies, Referer: student360Url }, responseType: 'arraybuffer', validateStatus: () => true });
    console.log('photo url', u, 'status', res.status, 'ctype', res.headers['content-type'], 'len', res.data.length);
    if (res.data.length < 200) console.log(' snippet', res.data.toString('utf8').slice(0, 300));
  }
}

main().catch(err => { console.error(err.stack || err.message || err); process.exit(1); });
