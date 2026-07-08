const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');

const ARMS_BASE = 'https://arms.sse.saveetha.com';
const LOGIN_URL = ARMS_BASE + '/Login.aspx';
const USER = '20675';
const PASS = '20675';
const STUDENT_ID = '17762';
const STUDENT_REG = '192412341';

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

function dump(value) {
  if (value === null || value === undefined) return String(value);
  if (typeof value === 'string') return value;
  return JSON.stringify(value, null, 2);
}

async function getLoginFields(html) {
  const $ = cheerio.load(html);
  const hidden = {};
  $('input[type="hidden"]').each((_, el) => {
    const name = $(el).attr('name');
    if (name) hidden[name] = $(el).attr('value') || '';
  });
  let userField = null;
  let passField = null;
  let buttonName = null;
  let buttonVal = '';
  $('input[type="text"]').each((_, el) => {
    const name = $(el).attr('name');
    const id = ($(el).attr('id') || '').toLowerCase();
    if (!userField && name && (id.includes('user') || id.includes('login') || id.includes('id') || id.includes('email') || id.includes('reg') || id.includes('name'))) {
      userField = name;
    }
  });
  $('input[type="password"]').each((_, el) => {
    const name = $(el).attr('name');
    if (!passField && name) passField = name;
  });
  $('input[type="submit"], button[type="submit"]').each((_, el) => {
    const name = $(el).attr('name');
    const id = ($(el).attr('id') || '').toLowerCase();
    const value = ($(el).attr('value') || $(el).text() || '').toLowerCase();
    if (!buttonName && name && (id.includes('login') || id.includes('submit') || id.includes('btn') || value.includes('login') || value.includes('sign') || value.includes('go'))) {
      buttonName = name;
      buttonVal = $(el).attr('value') || '';
    }
  });
  if (!userField) {
    const first = $('input[type="text"]').first();
    if (first.attr('name')) userField = first.attr('name');
  }
  return { hidden, userField, passField, buttonName, buttonVal };
}

function normalizeUrl(u) {
  if (!u) return u;
  if (u.startsWith('//')) return 'https:' + u;
  if (u.startsWith('http://') || u.startsWith('https://')) return u;
  if (u.startsWith('/')) return ARMS_BASE + u;
  return ARMS_BASE + '/' + u;
}

async function tryUrl(url, method = 'GET', data = null) {
  const opts = {
    method,
    url: normalizeUrl(url),
    headers: {
      'Cookie': cookieJar,
      'Referer': student360Url,
      'User-Agent': 'Mozilla/5.0'
    },
    responseType: 'arraybuffer',
    validateStatus: () => true,
    timeout: 20000
  };
  if (data) opts.data = data;
  try {
    const res = await axios(opts);
    return res;
  } catch (err) {
    return { error: err.message };
  }
}

let cookieJar = '';
let student360Url = ARMS_BASE + '/FacultyPortal/Student360View.aspx';

(async () => {
  try {
    console.log('Logging in...');
    const loginPage = await client.get(LOGIN_URL);
    cookieJar = grabCookies(loginPage, cookieJar);
    const fields = await getLoginFields(loginPage.data);
    console.log('login fields', fields);
    const form = Object.assign({}, fields.hidden);
    form[fields.userField] = USER;
    form[fields.passField] = PASS;
    if (fields.buttonName) {
      form[fields.buttonName] = fields.buttonVal || '';
      form[fields.buttonName + '.x'] = '0';
      form[fields.buttonName + '.y'] = '0';
    }
    const resp = await client.post(LOGIN_URL, new URLSearchParams(form).toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cookie': cookieJar,
        'Referer': LOGIN_URL,
        'Origin': ARMS_BASE
      },
      maxRedirects: 5,
      validateStatus: () => true
    });
    console.log('login status', resp.status);
    cookieJar = grabCookies(resp, cookieJar);
    console.log('cookies', cookieJar);
    const body = String(resp.data);
    if (body.toLowerCase().includes('invalid') || body.toLowerCase().includes('error')) {
      console.log('login may have failed; body snippet:', body.slice(0, 500));
    }
    console.log('Navigating to student360...');
    const r360 = await client.get(student360Url, { headers: { 'Cookie': cookieJar, 'Referer': LOGIN_URL }, validateStatus: () => true });
    console.log('student360 status', r360.status, 'content-type', r360.headers['content-type']);
    cookieJar = grabCookies(r360, cookieJar);
    const h = String(r360.data);
    console.log('student360 html length', h.length);
    const $ = cheerio.load(h);
    const images = [];
    $('img').each((_, el) => {
      const src = $(el).attr('src') || $(el).attr('data-src') || $(el).attr('data-original') || '';
      if (src) images.push({ src, norm: normalizeUrl(src) });
    });
    console.log('img count', images.length);
    images.forEach((img, idx) => console.log(idx, img.src, '=>', img.norm));
    const scripts = [];
    $('script').each((_, el) => { const src = $(el).attr('src'); if (src) scripts.push(normalizeUrl(src)); });
    console.log('script count', scripts.length);
    scripts.slice(0, 20).forEach((s, i) => console.log('script', i, s));
    const matches = [...new Set((h.match(/\b(?:StudentPhoto|Photo|Image|Handler|Upload|FacultyPortal|Student360View)[^"'\s>]*\.(?:ashx|jpg|jpeg|png|gif|bmp|webp)/gi) || []))];
    console.log('pattern matches', matches);
    const hiddens = {};
    $('input[type="hidden"]').each((_, el) => { hiddens[$(el).attr('name')] = $(el).attr('value') || ''; });
    console.log('hidden count', Object.keys(hiddens).length);
    console.log('hidden keys', Object.keys(hiddens).slice(0, 50));
    console.log('Now trying photo endpoints...');
    const attempts = [
      `/Handler/StudentPhoto.ashx?StudentId=${STUDENT_ID}`,
      `/Handler/StudentPhoto.ashx?Id=${STUDENT_ID}`,
      `/Handler/Photo.ashx?StudentId=${STUDENT_ID}`,
      `/Handler/Student.ashx?Page=StudentPhoto&Mode=GETPHOTO&Id=${STUDENT_ID}`,
      `/Handler/Datafile.ashx?Page=StudentPhoto&Mode=GETPHOTO&Id=${STUDENT_ID}`,
      `/Handler/Student.ashx?Page=StudentView&Mode=GETRELATEDSTUDENT&Id=${STUDENT_ID}`,
      `/Handler/Student.ashx?Page=StudentPhoto&Mode=GETPHOTO&FileName=${encodeURIComponent('')}`
    ];
    for (const url of attempts) {
      const fullUrl = normalizeUrl(url);
      const getRes = await tryUrl(fullUrl, 'GET');
      console.log('GET', url, getRes.status, getRes.headers?.['content-type'], getRes.data ? getRes.data.length : 0);
      if (getRes.data && getRes.data.length < 200) {
        console.log('GET body snippet', Buffer.from(getRes.data).toString('utf8').slice(0, 500));
      }
      const postRes = await tryUrl(fullUrl, 'POST', new URLSearchParams({ Id: STUDENT_ID, StudentId: STUDENT_ID }).toString());
      console.log('POST', url, postRes.status, postRes.headers?.['content-type'], postRes.data ? postRes.data.length : 0);
      if (postRes.data && postRes.data.length < 200) {
        console.log('POST body snippet', Buffer.from(postRes.data).toString('utf8').slice(0, 500));
      }
    }
  } catch (e) {
    console.error('error', e.stack || e.message || e);
  }
})();
