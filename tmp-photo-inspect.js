const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');

const ARMS_BASE = 'https://arms.sse.saveetha.com';
const LOGIN_URL = ARMS_BASE + '/Login.aspx';
const USER = '20675';
const PASS = '20675';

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

function normalizeUrl(u) {
  if (!u) return u;
  if (u.startsWith('//')) return 'https:' + u;
  if (u.startsWith('http://') || u.startsWith('https://')) return u;
  if (u.startsWith('/')) return ARMS_BASE + u;
  return ARMS_BASE + '/' + u;
}

async function main() {
  try {
    let cookies = '';
    const loginPage = await client.get(LOGIN_URL);
    cookies = grabCookies(loginPage, cookies);
    const $ = cheerio.load(loginPage.data);
    console.log('LOGIN PAGE TITLE:', $('title').text());
    console.log('LOGIN PAGE FORM ACTION:', $('form').attr('action'));
    console.log('LOGIN PAGE hidden count:', $('input[type="hidden"]').length);
    const fields = {};
    $('input[type="text"], input[type="password"], input[type="submit"], button[type="submit"]').each((_, el) => {
      const $el = $(el);
      fields[$el.attr('name') || $el.attr('id') || '(noname)'] = {
        type: $el.attr('type') || 'button',
        id: $el.attr('id') || '',
        value: $el.attr('value') || $el.text() || ''
      };
    });
    console.log('LOGIN PAGE fields:', Object.keys(fields).slice(0, 30));
    const data = {};
    $('input[type="hidden"]').each((_, el) => { const n = $(el).attr('name'); if (n) data[n] = $(el).attr('value') || ''; });
    data['txtusername'] = USER;
    data['txtpassword'] = PASS;
    data['btnlogin'] = 'Login';
    data['btnlogin.x'] = '0';
    data['btnlogin.y'] = '0';
    const resp = await client.post(LOGIN_URL, new URLSearchParams(data).toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies, Referer: LOGIN_URL, Origin: ARMS_BASE },
      maxRedirects: 5,
      validateStatus: () => true
    });
    cookies = grabCookies(resp, cookies);
    console.log('POST login status', resp.status);
    const loginBody = String(resp.data);
    console.log('LOGIN RESPONSE TITLE:', cheerio.load(loginBody)('title').text());
    console.log('LOGIN RESPONSE contains login form?', loginBody.includes('txtusername'));
    console.log('LOGIN RESPONSE contains invalid?', loginBody.toLowerCase().includes('invalid') || loginBody.toLowerCase().includes('error'));
    console.log('COOKIES AFTER LOGIN:', cookies);
    const student360Url = normalizeUrl('/FacultyPortal/Student360View.aspx');
    const r360 = await client.get(student360Url, { headers: { Cookie: cookies, Referer: LOGIN_URL }, validateStatus: () => true });
    cookies = grabCookies(r360, cookies);
    const page = String(r360.data);
    console.log('STUDENT360 status', r360.status, 'content-type', r360.headers['content-type']);
    console.log('STUDENT360 title:', cheerio.load(page)('title').text());
    console.log('STUDENT360 contains login form?', page.includes('txtusername'));
    console.log('STUDENT360 contains Student360View', page.includes('Student360View'));
    console.log('STUDENT360 contains faculty', page.includes('FacultyPortal'));
    console.log('STUDENT360 contains StudentPhoto', page.includes('StudentPhoto'));
    console.log('STUDENT360 contains profile', page.includes('profile'));
    console.log('STUDENT360 has hidden inputs', cheerio.load(page)('input[type="hidden"]').length);
    const imgs = [];
    const $$ = cheerio.load(page);
    $$('img').each((_, el) => {
      const src = $$(el).attr('src') || $$(el).attr('data-src') || $$(el).attr('data-original') || '';
      if (src) imgs.push(src);
    });
    console.log('IMG count', imgs.length);
    imgs.slice(0, 20).forEach((src, idx) => console.log(idx, src));
    const scriptMatches = [...new Set((page.match(/\b(?:StudentPhoto|Photo|Handler|Upload|Student360View|FacultyPortal|Profile|RegNo|RegNumber|DOB|ProfilePicture|ProfilePictureUrl)[^"'\s>]*\.(?:ashx|aspx|jpg|jpeg|png|gif|bmp|webp)/gi) || []))];
    console.log('script+image pattern matches', scriptMatches.slice(0, 80));
    const textMatches = [];
    const mw = ['StudentPhoto', 'StudentImage', 'Photo', 'Profile', 'Image', 'StudentId', 'StudentId', 'declare', 'hdnStudentId', 'ctl00$cphbody$hdnStudentId'];
    for (const token of mw) {
      if (page.includes(token)) textMatches.push(token);
    }
    console.log('page tokens found', textMatches);
    const hiddenKeys = [];
    $$('input[type="hidden"]').each((_, el) => hiddenKeys.push($$(el).attr('name')));
    console.log('hidden input keys', hiddenKeys.slice(0, 80));
    const forms = [];
    $$('form').each((_, el) => { forms.push({ action: $$(el).attr('action') || '', method: ($$(el).attr('method') || 'GET').toUpperCase() }); });
    console.log('forms', forms);
  } catch (error) {
    console.error('ERROR', error.stack || error.message || error);
  }
}

main();
