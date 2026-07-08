const axios = require('axios');
const https = require('https');
const cheerio = require('cheerio');

const ARMS_BASE = 'https://arms.sse.saveetha.com';
const LOGIN_URL = ARMS_BASE + '/Login.aspx';
const FACULTY_ID = '20675';
const FACULTY_PASS = '20675';
const REG = '192412341';
const SID = '17762';
const FILENAME = 'c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG';

const httpsAgent = new https.Agent({ rejectUnauthorized: false });
const client = axios.create({ httpsAgent, maxRedirects: 5, timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8' } });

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

(async () => {
  let cookies = '';
  const loginPage = await client.get(LOGIN_URL);
  cookies = grabCookies(loginPage, cookies);
  const $ = cheerio.load(loginPage.data);
  const hidden = {};
  $('input[type="hidden"]').each((_, el) => { const name = $(el).attr('name'); if (name) hidden[name] = $(el).attr('value') || ''; });
  const form = { ...hidden, txtusername: FACULTY_ID, txtpassword: FACULTY_PASS, btnlogin: 'Login', 'btnlogin.x': '0', 'btnlogin.y': '0' };
  const loginResp = await client.post(LOGIN_URL, new URLSearchParams(form).toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies, Referer: LOGIN_URL, Origin: ARMS_BASE }, maxRedirects: 5, validateStatus: () => true });
  cookies = grabCookies(loginResp, cookies);
  const student360Url = ARMS_BASE + '/FacultyPortal/Student360View.aspx';
  const page = await client.get(student360Url, { headers: { Cookie: cookies, Referer: LOGIN_URL }, validateStatus: () => true });
  cookies = grabCookies(page, cookies);

  const candidates = [
    `/Handler/StudentPhoto.ashx?StudentId=${SID}`,
    `/Handler/StudentPhoto.ashx?Id=${SID}`,
    `/Handler/Photo.ashx?StudentId=${SID}`,
    `/Handler/Student.ashx?Page=StudentPhoto&Mode=GETPHOTO&Id=${SID}`,
    `/Handler/Datafile.ashx?Page=StudentPhoto&Mode=GETPHOTO&Id=${SID}`,
    `/Handler/Student.ashx?Page=StudentPhoto&Mode=GETPHOTO&FileName=${encodeURIComponent(FILENAME)}`,
    `/Handler/Datafile.ashx?Page=StudentPhoto&Mode=GETPHOTO&FileName=${encodeURIComponent(FILENAME)}`,
    `/Handler/Datafile.ashx?Page=FileDownload&Mode=GETFILE&FileName=${encodeURIComponent(FILENAME)}`,
    `/Content/ProfilePicture/${encodeURIComponent(FILENAME)}`,
    `/Content/ProfilePicture/${encodeURIComponent(FILENAME.toLowerCase())}`,
    `/Upload/Students/${encodeURIComponent(FILENAME)}`,
    `/Uploads/Students/${encodeURIComponent(FILENAME)}`,
    `/Uploads/Photo/${encodeURIComponent(FILENAME)}`,
    `/Upload/Photo/${encodeURIComponent(FILENAME)}`,
    `/Upload/StudentPhoto/${encodeURIComponent(FILENAME)}`,
    `/Upload/Student/${encodeURIComponent(FILENAME)}`,
    `/Photo/${encodeURIComponent(FILENAME)}`,
    `/Photos/${encodeURIComponent(FILENAME)}`,
    `/FileUpload/StudentPhoto/${encodeURIComponent(FILENAME)}`,
    `/FileUpload/${encodeURIComponent(FILENAME)}`,
    `/ProfilePictures/${encodeURIComponent(FILENAME)}`,
    `/Handler/StudentPhoto.ashx?FileName=${encodeURIComponent(FILENAME)}`,
    `/Handler/Photo.ashx?FileName=${encodeURIComponent(FILENAME)}`
  ];

  for (const path of candidates) {
    try {
      const url = ARMS_BASE + path;
      const res = await client.get(url, { headers: { Cookie: cookies, Referer: student360Url }, responseType: 'arraybuffer', validateStatus: () => true });
      const len = res.data ? Buffer.byteLength(res.data) : 0;
      const type = res.headers['content-type'];
      process.stdout.write(`CANDIDATE ${path} -> ${res.status} ${type || ''} ${len}`);
      if (len > 0 && len < 300) {
        process.stdout.write(` body=${Buffer.from(res.data).toString('utf8').replace(/\n/g,' ').slice(0,200)}`);
      }
      process.stdout.write('\n');
    } catch (err) {
      console.log('CANDIDATE', path, 'ERROR', err.message);
    }
  }
})();
