// /ร่วมทดสอบ/ only (13 Dec 2026): pass the utm that came with the banner link on to the Play install links
// as Play's referrer, so installs can be told apart by page. Drafted by gpt, checked by Claude.
(function(){
  'use strict';
  // ---- หน้า /ร่วมทดสอบ/: ส่ง utm ที่มากับลิงก์แบนเนอร์ต่อไปยังปุ่มติดตั้งบน Play (13 Dec 2026, ร่างโดย gpt) ----
  function forwardJoinUtm() {
    try {
      if (document.body.dataset.page !== 'ร่วมทดสอบ') return;

      const params = new URLSearchParams(location.search);
      if (!params.has('utm_source')) return;

      const clean = value => value.replace(/[^A-Za-z0-9_.ก-๙-]/g, '').slice(0, 64);
      const src = clean(params.get('utm_source'));
      const medium = clean(params.has('utm_medium') ? params.get('utm_medium') : 'none');
      const campaign = clean(params.has('utm_campaign') ? params.get('utm_campaign') : 'none');
      const referrer = encodeURIComponent(
        'utm_source=' + src + '&utm_medium=' + medium + '&utm_campaign=' + campaign
      );

      Array.from(document.querySelectorAll('a[data-play-pkg]')).forEach(link => {
        link.href = 'https://play.google.com/store/apps/details?id=' +
          encodeURIComponent(link.dataset.playPkg) + '&referrer=' + referrer;
      });
    } catch (error) {
      // Leave the original links usable if forwarding fails.
    }
  }
  forwardJoinUtm();
})();
