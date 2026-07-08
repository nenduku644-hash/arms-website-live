const axios = require('axios');
const urls = [
  'https://arms.sse.saveetha.com/Upload/Students/c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/Uploads/Students/c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/FileUpload/StudentPhoto/c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/Upload/Student/c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/Handler/StudentPhoto.ashx?FileName=c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/Handler/Photo.ashx?FileName=c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/Handler/Student.ashx?Page=StudentPhoto&Mode=GETPHOTO&FileName=c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/Handler/Datafile.ashx?Page=StudentPhoto&Mode=GETPHOTO&FileName=c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/Handler/Datafile.ashx?Page=FileDownload&Mode=GETFILE&FileName=c2f01ccf-09cd-420b-b039-534ed8e92727192412341.JPG',
  'https://arms.sse.saveetha.com/Handler/StudentPhoto.ashx?StudentId=17762',
  'https://arms.sse.saveetha.com/Handler/StudentPhoto.ashx?Id=17762',
  'https://arms.sse.saveetha.com/Handler/Photo.ashx?StudentId=17762',
  'https://arms.sse.saveetha.com/Handler/Student.ashx?Page=StudentPhoto&Mode=GETPHOTO&Id=17762',
  'https://arms.sse.saveetha.com/Handler/Datafile.ashx?Page=StudentPhoto&Mode=GETPHOTO&Id=17762'
];

(async () => {
  for (const url of urls) {
    try {
      const r = await axios.get(url, { responseType: 'arraybuffer', validateStatus: () => true, timeout: 20000 });
      const len = r.data && r.data.length ? r.data.length : 0;
      const type = r.headers['content-type'] || 'unknown';
      const prefix = r.data && r.data.length >= 4 ? Buffer.from(r.data).slice(0, 4).toString('hex') : '';
      console.log(url);
      console.log(' status=', r.status, 'ctype=', type, 'len=', len, 'prefix=', prefix);
      if (len > 0 && len < 2000) {
        console.log(' snippet=', Buffer.from(r.data).toString('utf8').slice(0, 400));
      }
      console.log('---');
    } catch (e) {
      console.log(url, 'ERROR', e.message);
      if (e.response) {
        console.log(' response', e.response.status, e.response.headers && e.response.headers['content-type']);
      }
      console.log('---');
    }
  }
})();
