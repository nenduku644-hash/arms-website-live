const axios = require('axios');
const https = require('https');
const httpsAgent = new https.Agent({ rejectUnauthorized: false });
const ARMS_BASE = 'https://arms.sse.saveetha.com';
const LOGIN_URL = ARMS_BASE + '/Login.aspx';
const USER = '20675';
const PASS = '20675';
const REG = '192412341';
const SID = '17762';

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

const client = axios.create({ httpsAgent, maxRedirects: 5, timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json, text/javascript, text/html, application/xml, */*; q=0.01' } });

async function main() {
  let cookies = '';
  const loginPage = await client.get(LOGIN_URL);
  cookies = grabCookies(loginPage, cookies);
  const resp = await client.post(LOGIN_URL, new URLSearchParams({ __VIEWSTATE: loginPage.data.match(/id="__VIEWSTATE" value="([^"]*)"/)?.[1] || '', __VIEWSTATEGENERATOR: loginPage.data.match(/id="__VIEWSTATEGENERATOR" value="([^"]*)"/)?.[1] || '', __EVENTVALIDATION: loginPage.data.match(/id="__EVENTVALIDATION" value="([^"]*)"/)?.[1] || '', txtusername: USER, txtpassword: PASS, btnlogin: 'Login', 'btnlogin.x': '0', 'btnlogin.y': '0' }).toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookies, Referer: LOGIN_URL, Origin: ARMS_BASE }, maxRedirects: 5, validateStatus: () => true });
  cookies = grabCookies(resp, cookies);
  function dump(label, obj) {
    console.log('---', label, '---');
    console.log('type', typeof obj);
    if (obj === null) { console.log('null'); return; }
    if (Buffer.isBuffer(obj)) { console.log('buffer len', obj.length); console.log(obj.toString('utf8', 0, 500)); return; }
    if (typeof obj === 'string') {
      console.log('string len', obj.length);
      console.log(obj.slice(0, 500));
      return;
    }
    if (typeof obj === 'object') {
      const keys = Object.keys(obj).slice(0, 100);
      console.log('keys', keys);
      if (Array.isArray(obj)) {
        console.log('array len', obj.length);
        obj.slice(0, 5).forEach((item, i) => { console.log('item', i, JSON.stringify(item).slice(0, 500)); });
      } else {
        if (obj.Table) {
          console.log('Table len', Array.isArray(obj.Table) ? obj.Table.length : typeof obj.Table);
          if (Array.isArray(obj.Table)) obj.Table.slice(0, 5).forEach((item, i) => console.log('Table row', i, JSON.stringify(item).slice(0, 500)));
        }
      }
      return;
    }
    console.log(obj);
  }

  console.log('login status', resp.status, resp.headers['content-type']);

  const endpoints = [
    { key: 'profile', url: '/Handler/Administration.ashx?Page=PrincDashInstitute&Mode=StudentDetailsById&Id=' + SID },
    { key: 'enrolled', url: '/Handler/Administration.ashx?Page=PRINCGETENROLLCOURSE&Mode=GETENROLLCOURSE&Id=' + SID },
    { key: 'results', url: '/Handler/Administration.ashx?Page=PRINCGETENROLLCOURSE&Mode=GETRESULT&Id=' + SID },
    { key: 'payments', url: '/Handler/Parents.ashx?Page=StudentDetails&Mode=Paymentlist&StudentId=' + SID },
    { key: 'feesExtra1', url: '/Handler/Administration.ashx?Page=FeeDetails&Mode=GETFEE&StudentId=' + SID },
    { key: 'disciplinary', url: '/Handler/Parents.ashx?Page=StudentDetails&Mode=Disciplinary&StudentId=' + SID },
    { key: 'datacenter', url: '/Handler/Datafile.ashx?Page=PrincDatacenterDetailsStudent&Mode=DATACENTERDETAILSTU&Id=' + SID },
    { key: 'att-stu', url: '/Handler/Administration.ashx?Page=CourseDateByProgramStuDean&Mode=ATTENDANCESTUPERSENT&SId=' + SID + '&Id=0' },
    { key: 'att-pgm', url: '/Handler/Administration.ashx?Page=CourseDateByProgramStuDean&Mode=ATTENDANCEPGMPERSENT&Id=0&Sid=' + SID },
    { key: 'att-getatt', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETATTENDANCE&StudentId=' + SID },
    { key: 'att-summary', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETSTUDENTATTENDANCESUMMARY&StudentId=' + SID },
    { key: 'att-details', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETSTUDENTATTENDANCEDETAILS&StudentId=' + SID },
    { key: 'att-faculty', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETATTENDANCEBYFACULTY&StudentId=' + SID },
    { key: 'att-studata', url: '/Handler/Administration.ashx?Page=CourseDateByProgramStuDean&Mode=ATTENDANCESTUDATA&Id=0&Sid=' + SID },
    { key: 'att-coursewise', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETATTENDANCECOURSEWISE&StudentId=' + SID },
    { key: 'att-program', url: '/Handler/Administration.ashx?Page=AttendanceReport&Mode=GETATTENDANCEBYPROGRAM&StudentId=' + SID },
    { key: 'stu-getatt', url: '/Handler/Student.ashx?Page=StudentView&Mode=GETATTENDANCE&Id=' + SID },
    { key: 'stu-getdata', url: '/Handler/Student.ashx?Page=AttendanceView&Mode=GETDATA&Id=' + SID },
    { key: 'stu-getall', url: '/Handler/Student.ashx?Page=AttendanceView&Mode=GETALLRECORD&Id=' + SID },
    { key: 'fac-getdata', url: '/Handler/Faculty.ashx?Page=Attendance&Mode=GETDATA&StudentId=' + SID },
    { key: 'fac-getall', url: '/Handler/Faculty.ashx?Page=Attendance&Mode=GETALLRECORD&StudentId=' + SID },
    { key: '360-getatt', url: '/Handler/Faculty.ashx?Page=Student360View&Mode=GETATTENDANCE&StudentId=' + SID },
    { key: '360-summary', url: '/Handler/Faculty.ashx?Page=Student360View&Mode=GETATTENDANCESUMMARY&StudentId=' + SID },
    { key: 'dc-getatt', url: '/Handler/Datafile.ashx?Page=PrincDatacenterDetailsStudent&Mode=GETATTENDANCE&Id=' + SID }
  ];

  for (const ep of endpoints) {
    const url = ARMS_BASE + ep.url;
    const res = await client.get(url, { headers: { Cookie: cookies, Referer: LOGIN_URL }, validateStatus: () => true });
    console.log('\nENDPOINT', ep.key, ep.url, 'status', res.status, 'ctype', res.headers['content-type']);
    let data = res.data;
    if (typeof data === 'string') {
      let parsed = null;
      try { parsed = JSON.parse(data); } catch (e) {}
      if (parsed) {
        dump(ep.key, parsed);
      } else {
        dump(ep.key, data);
      }
    } else {
      dump(ep.key, data);
    }
  }
}

main().catch(e => { console.error('FAILED', e.stack || e.message || e); process.exit(1); });
